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

// 'native' | 'web' | null
export async function detectEngine() {
  if (Capacitor.isNativePlatform()) {
    try { return (await Native.available()).available ? 'native' : null; } catch { return null; }
  }
  return WebSR ? 'web' : null;
}

// Chrome mới có thể nhận giọng nói ngay trên máy (processLocally) sau khi tải gói ngôn ngữ.
// Dùng khi máy chủ của Google không trả chữ (đã gặp trên Chrome 158: nghe thấy tiếng rồi kết thúc, không kết quả, không lỗi).
const LOCAL = { langs: ['en-US'], processLocally: true };
let webLocal = false;
// 'available' | 'downloadable' | 'downloading' | 'unavailable' | null (trình duyệt không hỗ trợ)
export async function localPackState() {
  if (!WebSR?.available) return null;
  try { const st = await WebSR.available(LOCAL); webLocal = st === 'available'; return st; } catch { return null; }
}
export async function installLocalPack() {
  try { await WebSR.install(LOCAL); } catch { /* trả trạng thái bên dưới */ }
  return localPackState();
}

const fail = code => Object.assign(new Error(code), { code });
// Mã lỗi trả về: denied (bị từ chối quyền mic), nospeech (không nghe thấy gì), noresult (nghe thấy tiếng nhưng không ra chữ), network, timeout, error
const codeOf = msg => /permission|not-allowed|service-not-allowed/i.test(msg) ? 'denied'
  : /no match|no speech|no-speech|nomatch/i.test(msg) ? 'nospeech'
  : /network/i.test(msg) ? 'network' : 'error';

// Nghe một lần, trả về danh sách câu máy đoán. onAnalyzing: gọi khi người dùng nói xong (chỉ web báo được).
// Có trình duyệt (Cốc Cốc, Brave, Opera, hoặc khi không tới được máy chủ Google) không trả kết quả cũng không báo lỗi -> tự dừng sau 15 giây.
export function listenOnce(engine, onAnalyzing) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => { if (engine === 'native') Native.stop().catch(() => {}); else webRec?.abort(); reject(fail('timeout')); }, 15000);
  });
  return Promise.race([listenRaw(engine, onAnalyzing), timeout]).finally(() => clearTimeout(timer));
}

async function listenRaw(engine, onAnalyzing) {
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
    if (webLocal) rec.processLocally = true;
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
  else webRec?.stop();
}
