// Nhận giọng nói: APK dùng SpeechRecognizer của Android (plugin), web dùng Web Speech API, không có thì trả null.
import { Capacitor } from '@capacitor/core';
import { SpeechRecognition as Native } from '@capacitor-community/speech-recognition';

const WebSR = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition);
let webRec = null;

// "Yo-yo!" -> "yo yo"
export const norm = s => s.toLowerCase().replace(/[^a-z0-9']+/g, ' ').replace(/'/g, '').trim();

// Đúng khi một trong các câu nghe được chứa trọn cụm từ mục tiêu (theo từng từ nguyên vẹn, không ăn "cat" trong "category").
export const isMatch = (heardList, target) => {
  const t = norm(target), tSquash = t.replace(/ /g, '');
  return heardList.some(h => { const n = norm(h); return ` ${n} `.includes(` ${t} `) || n.replace(/ /g, '') === tSquash; });
};

// 'native' | 'web' | 'whisper' | null
export async function detectEngine() {
  if (Capacitor.isNativePlatform()) {
    try { return (await Native.available()).available ? 'native' : null; } catch { return null; }
  }
  if (localStorage.getItem('ev-asr') === 'whisper' && canWhisper) return 'whisper';
  return WebSR ? 'web' : null;
}

// Whisper chạy ngay trong trình duyệt: dùng khi nhận giọng của trình duyệt hỏng (Chrome 158 trên laptop người dùng: nghe thấy tiếng mà không trả chữ) hoặc không có (Firefox).
// Lần đầu tải mô hình ~40 MB từ huggingface.co, trình duyệt lưu lại cho lần sau.
export const canWhisper = typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== 'undefined';
let asr = null;
// onProgress(0..1) khi đang tải
export function loadWhisper(onProgress) {
  if (!asr) {
    const files = {};
    asr = import('@huggingface/transformers').then(({ pipeline }) => pipeline('automatic-speech-recognition', 'Xenova/whisper-tiny.en', {
      progress_callback: e => {
        if (e.status !== 'progress' || !e.total) return;
        files[e.file] = [e.loaded, e.total];
        const v = Object.values(files); onProgress?.(v.reduce((a, x) => a + x[0], 0) / v.reduce((a, x) => a + x[1], 0));
      },
    })).then(r => { localStorage.setItem('ev-asr', 'whisper'); return r; }, e => { asr = null; throw e; });
  }
  return asr;
}

// Ghi âm đến khi người dùng ngừng nói 0,9 giây (hoặc bấm dừng), trả về âm thanh 16 kHz cho Whisper
let whisperStop = null;
async function recordSpeech() {
  let stream;
  try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch (e) { throw fail(/NotAllowed|Security/i.test(e.name) ? 'denied' : 'error'); }
  const ctx = new AudioContext(), an = ctx.createAnalyser(), buf = new Float32Array(an.fftSize);
  ctx.createMediaStreamSource(stream).connect(an);
  const rec = new MediaRecorder(stream), chunks = [];
  rec.ondataavailable = e => chunks.push(e.data);
  let spoke = false;
  await new Promise(resolve => {
    const t0 = Date.now(); let loud = t0;
    const tick = setInterval(() => {
      an.getFloatTimeDomainData(buf);
      const rms = Math.sqrt(buf.reduce((a, x) => a + x * x, 0) / buf.length), now = Date.now();
      if (rms > 0.02) { spoke = true; loud = now; }
      if ((spoke && now - loud > 900) || (!spoke && now - t0 > 5000) || now - t0 > 8000) whisperStop();
    }, 100);
    whisperStop = () => { whisperStop = null; clearInterval(tick); rec.onstop = resolve; rec.stop(); };
    rec.start();
  });
  stream.getTracks().forEach(tr => tr.stop());
  ctx.close();
  if (!spoke) throw fail('nospeech');
  const pcm = new AudioContext({ sampleRate: 16000 });
  try { return (await pcm.decodeAudioData(await new Blob(chunks).arrayBuffer())).getChannelData(0); } finally { pcm.close(); }
}

const fail = code => Object.assign(new Error(code), { code });
// Mã lỗi trả về: denied (bị từ chối quyền mic), nospeech (không nghe thấy gì), noresult (nghe thấy tiếng nhưng không ra chữ), network, timeout, error
const codeOf = msg => /permission|not-allowed|service-not-allowed/i.test(msg) ? 'denied'
  : /no match|no speech|no-speech|nomatch/i.test(msg) ? 'nospeech'
  : /network/i.test(msg) ? 'network' : 'error';

// Nghe một lần, trả về danh sách câu máy đoán. onAnalyzing: gọi khi người dùng nói xong (chỉ web báo được).
// Có trình duyệt (Cốc Cốc, Brave, Opera, hoặc khi không tới được máy chủ Google) không trả kết quả cũng không báo lỗi -> tự dừng sau 15 giây.
export function listenOnce(engine, onAnalyzing) {
  if (engine === 'whisper') return listenRaw(engine, onAnalyzing); // tự dừng theo khoảng lặng, không cần hẹn giờ
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => { if (engine === 'native') Native.stop().catch(() => {}); else webRec?.abort(); reject(fail('timeout')); }, 15000);
  });
  return Promise.race([listenRaw(engine, onAnalyzing), timeout]).finally(() => clearTimeout(timer));
}

async function listenRaw(engine, onAnalyzing) {
  if (engine === 'whisper') {
    const audio = await recordSpeech();
    onAnalyzing?.();
    await new Promise(r => setTimeout(r, 50)); // cho màn hình kịp hiện "Đang phân tích…" trước khi Whisper chiếm máy
    const text = (await (await loadWhisper())(audio)).text.trim();
    if (!norm(text)) throw fail('noresult');
    return [text];
  }
  if (engine === 'native') {
    let p = await Native.checkPermissions();
    if (p.speechRecognition !== 'granted') p = await Native.requestPermissions();
    if (p.speechRecognition !== 'granted') throw fail('denied');
    try {
      const r = await Native.start({ language: 'en-US', maxResults: 5, partialResults: false, popup: false });
      if (!r.matches?.length) throw fail('nospeech');
      return r.matches;
    } catch (e) { throw e.code ? e : fail(codeOf(e.message || '')); }
  }
  return new Promise((resolve, reject) => {
    const rec = new WebSR();
    rec.lang = 'en-US'; rec.interimResults = false; rec.maxAlternatives = 5;
    let done = false, spoke = false;
    rec.onspeechstart = () => { spoke = true; };
    rec.onspeechend = () => onAnalyzing?.();
    rec.onresult = e => { done = true; resolve(Array.from(e.results[0], a => a.transcript)); };
    rec.onerror = e => { done = true; reject(fail(codeOf(e.error))); };
    rec.onend = () => { webRec = null; if (!done) reject(fail(spoke ? 'noresult' : 'nospeech')); };
    webRec = rec;
    rec.start(); // trình duyệt tự hỏi quyền mic; từ chối thì onerror 'not-allowed'
  });
}

export function stopListening(engine) {
  if (engine === 'native') Native.stop().catch(() => {});
  else if (engine === 'whisper') whisperStop?.();
  else webRec?.stop();
}
