import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Volume2, RotateCw, ChevronLeft, ChevronRight, Flame, Trophy, Layers,
  Puzzle, Headphones, Shuffle, Award, Baby, Briefcase, Check, X,
  Sparkles, Gauge, RefreshCw, Star, Download, Mic, MicOff, Bookmark, BookmarkCheck, Loader2, Keyboard, BookOpen
} from 'lucide-react';
import { detectEngine, listenOnce, stopListening, isMatch, norm, canWhisper, loadWhisper } from './speech';
import { DATA } from './data';
import { GRAMMAR } from './grammar';

const BADGES = [
  { id: 'first', e: '🌱', name: 'Khởi đầu', desc: 'Nhận XP đầu tiên', ok: s => s.xp > 0 },
  { id: 'xp100', e: '⭐', name: '100 XP', desc: 'Tích lũy 100 XP', ok: s => s.xp >= 100 },
  { id: 'xp500', e: '🌟', name: '500 XP', desc: 'Tích lũy 500 XP', ok: s => s.xp >= 500 },
  { id: 'streak3', e: '🔥', name: 'Chuỗi 3 ngày', desc: 'Học 3 ngày liên tiếp', ok: s => s.streak >= 3 },
  { id: 'streak7', e: '🏅', name: 'Chuỗi 7 ngày', desc: 'Học 7 ngày liên tiếp', ok: s => s.streak >= 7 },
  { id: 'cards', e: '🃏', name: 'Nhà thám hiểm', desc: 'Lật 20 thẻ từ', ok: s => s.stats.cards >= 20 },
  { id: 'match', e: '🧩', name: 'Bậc thầy ghép', desc: 'Hoàn thành 3 lượt ghép cặp', ok: s => s.stats.match >= 3 },
  { id: 'ears', e: '👂', name: 'Đôi tai thính', desc: 'Nghe đúng 20 lần', ok: s => s.stats.listen >= 20 },
  { id: 'builder', e: '🏗️', name: 'Kiến trúc sư câu', desc: 'Xếp đúng 10 câu', ok: s => s.stats.sentences >= 10 },
  { id: 'speaker', e: '🎙️', name: 'Giọng đọc vàng', desc: 'Phát âm chuẩn 10 từ', ok: s => (s.stats.speech || 0) >= 10 },
];

const PRAISE = ['Great job!', 'Awesome!', 'Well done!', 'Super!', 'You did it!'];

/* ---------- Tiện ích ---------- */
const shuffle = a => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const pickOne = a => a[Math.floor(Math.random() * a.length)];
const dayKey = (d = new Date()) => d.toDateString();
// Hồ sơ đầu tiên ('me') giữ key cũ để không mất tiến độ đã học trước khi có nhiều hồ sơ
// Ôn tập ngắt quãng (Leitner): nhớ thì hộp +1, lần ôn sau cách SRS_GAP[hộp] ngày; quên thì về hộp 0, ôn lại ngày mai
const SRS_GAP = [1, 3, 7, 14, 30, 60];
const today = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5); // số ngày theo giờ máy
const nextSrs = (old, ok) => { const b = ok ? Math.min((old?.b ?? -1) + 1, SRS_GAP.length - 1) : 0; return { b, due: today() + SRS_GAP[b] }; };
console.assert(nextSrs(undefined, true).b === 0 && nextSrs({ b: 5 }, true).b === 5 && nextSrs({ b: 3 }, false).due === today() + 1, 'nextSrs');
const profKey = id => id === 'me' ? 'ev-progress' : `ev-progress-${id}`;
const loadJSON = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const load = id => loadJSON(profKey(id), null);

function speak(text, rate = 1) {
  const s = window.speechSynthesis;
  if (!s) return;
  s.cancel();
  const u = new SpeechSynthesisUtterance(text);
  const voices = s.getVoices();
  u.voice = voices.find(v => v.lang === 'en-US') || voices.find(v => v.lang.startsWith('en')) || null;
  u.lang = 'en-US';
  u.rate = rate;
  s.speak(u);
}

let ac;
function tone(freq, at, dur, type = 'sine', vol = 0.15) {
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    const t0 = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    o.connect(g).connect(ac.destination);
    o.start(t0); o.stop(t0 + dur);
  } catch { /* Bỏ qua nếu trình duyệt chặn */ }
}
const sfx = {
  ok: () => { tone(660, 0, 0.12); tone(880, 0.1, 0.2); },
  bad: () => tone(180, 0, 0.3, 'square', 0.06),
  flip: () => tone(520, 0, 0.06, 'triangle', 0.08),
  tap: () => tone(400, 0, 0.05, 'triangle', 0.06),
  win: () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.11, 0.3, 'triangle', 0.12)),
  badge: () => [784, 988, 1175].forEach((f, i) => tone(f, i * 0.09, 0.25)),
  listen: () => tone(587, 0, 0.15, 'sine', 0.1),
};

/* ---------- Giao diện theo chế độ ---------- */
const THEMES = {
  kids: {
    font: "font-['Baloo_2']", page: 'bg-amber-50 text-slate-800', bar: 'bg-sky-400 text-white',
    card: 'bg-white rounded-[2rem] border-4 border-sky-200 shadow-[0_6px_0_#bae6fd]',
    back: 'bg-yellow-100 rounded-[2rem] border-4 border-yellow-300 shadow-[0_6px_0_#fde047]',
    btn: 'rounded-full bg-orange-400 text-white text-lg font-bold px-6 py-3 shadow-[0_4px_0_#c2410c] active:translate-y-1 active:shadow-none hover:bg-orange-500',
    ghost: 'rounded-full bg-white text-sky-700 text-lg font-bold px-5 py-3 border-4 border-sky-200 hover:bg-sky-50',
    tile: 'rounded-3xl border-4 text-xl font-bold min-h-[64px] px-4 py-3',
    tab: 'rounded-full px-4 py-2 text-base font-bold', tabOn: 'bg-white text-sky-600 shadow', tabOff: 'text-white/90 hover:bg-white/20',
    accent: 'text-orange-500', fill: 'bg-orange-400', track: 'bg-sky-100', h: 'text-3xl sm:text-4xl font-extrabold', emoji: 'text-8xl sm:text-9xl',
  },
  adults: {
    font: "font-['Inter']", page: 'bg-slate-50 text-slate-900', bar: 'bg-white text-slate-900 border-b border-slate-200',
    card: 'bg-white rounded-2xl border border-slate-200 shadow-sm',
    back: 'bg-slate-900 text-white rounded-2xl border border-slate-900',
    btn: 'rounded-lg bg-blue-600 text-white text-sm font-semibold px-4 py-2.5 hover:bg-blue-700',
    ghost: 'rounded-lg bg-white text-slate-700 text-sm font-semibold px-4 py-2.5 border border-slate-300 hover:bg-slate-100',
    tile: 'rounded-xl border text-base font-medium min-h-[52px] px-4 py-3',
    tab: 'rounded-lg px-3 py-2 text-sm font-medium', tabOn: 'bg-slate-900 text-white', tabOff: 'text-slate-600 hover:bg-slate-100',
    accent: 'text-blue-600', fill: 'bg-blue-600', track: 'bg-slate-200', h: 'text-2xl sm:text-3xl font-bold tracking-tight', emoji: 'text-6xl sm:text-7xl',
  },
};

const CSS = `
@keyframes shake{0%,100%{transform:translateX(0)}25%{transform:translateX(-6px)}75%{transform:translateX(6px)}}
.shake{animation:shake .3s 2}
@keyframes pop{0%{transform:scale(.6);opacity:0}100%{transform:scale(1);opacity:1}}
.pop{animation:pop .35s ease-out}
@keyframes pulseRing{0%{box-shadow:0 0 0 0 rgba(239,68,68,0.5)}70%{box-shadow:0 0 0 16px rgba(239,68,68,0)}100%{box-shadow:0 0 0 0 rgba(239,68,68,0)}}
.pulse-mic{animation:pulseRing 1.5s infinite}
@media (prefers-reduced-motion: reduce){.shake,.pop,.pulse-mic,.animate-spin{animation:none}*{transition:none!important}}
button:focus-visible,[role=button]:focus-visible{outline:3px solid #2563eb;outline-offset:2px}
`;

/* ---------- Thành phần dùng chung ---------- */
function Bar({ value, t, label }) {
  return (
    <div className={`h-3 w-full rounded-full ${t.track} overflow-hidden`} role="progressbar" aria-label={label} aria-valuenow={Math.round(value * 100)} aria-valuemin={0} aria-valuemax={100}>
      <div className={`h-full ${t.fill} transition-all duration-500`} style={{ width: `${Math.min(100, value * 100)}%` }} />
    </div>
  );
}

function SpeakBtn({ text, rate, t, kids, label = 'Nghe phát âm' }) {
  return (
    <button aria-label={label} title={label} onClick={e => { e.stopPropagation(); speak(text, rate); }}
      className={`${kids ? 'w-14 h-14 bg-sky-400 text-white shadow-[0_4px_0_#0284c7]' : 'w-11 h-11 bg-blue-50 text-blue-600 hover:bg-blue-100'} rounded-full inline-flex items-center justify-center shrink-0 transition active:scale-95`}>
      <Volume2 size={kids ? 28 : 20} />
    </button>
  );
}

function Done({ t, kids, title, sub, onAgain }) {
  return (
    <div className={`${t.card} p-8 text-center pop`}>
      <div className="text-6xl mb-2">{kids ? '🎉' : <Trophy className="mx-auto text-amber-500" size={56} />}</div>
      <h3 className={t.h}>{title}</h3>
      <p className="mt-2 opacity-80">{sub}</p>
      <button className={`${t.btn} mt-6 inline-flex items-center gap-2`} onClick={onAgain}><RefreshCw size={18} /> Chơi lượt mới</button>
    </div>
  );
}

function Fireworks({ burst }) {
  const ref = useRef(null);
  useEffect(() => {
    if (!burst || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const c = ref.current, x = c.getContext('2d');
    c.width = window.innerWidth; c.height = window.innerHeight;
    const cols = ['#f43f5e', '#f59e0b', '#10b981', '#3b82f6', '#a855f7', '#facc15'];
    let ps = [], raf;
    const boom = () => {
      const cx = c.width * (0.15 + 0.7 * Math.random()), cy = c.height * (0.15 + 0.35 * Math.random());
      for (let i = 0; i < 80; i++) { const a = Math.random() * Math.PI * 2, s = 1.5 + Math.random() * 5; ps.push({ x: cx, y: cy, vx: Math.cos(a) * s, vy: Math.sin(a) * s, l: 1, c: cols[i % cols.length] }); }
    };
    const timers = [0, 300, 650, 1000, 1350].map(d => setTimeout(boom, d));
    const start = performance.now();
    const tick = now => {
      x.clearRect(0, 0, c.width, c.height);
      for (const p of ps) { p.x += p.vx; p.y += p.vy; p.vy += 0.07; p.vx *= 0.985; p.l -= 0.011; x.globalAlpha = Math.max(p.l, 0); x.fillStyle = p.c; x.fillRect(p.x, p.y, 4, 4); }
      ps = ps.filter(p => p.l > 0);
      if (now - start < 3500) raf = requestAnimationFrame(tick); else x.clearRect(0, 0, c.width, c.height);
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); timers.forEach(clearTimeout); x.clearRect(0, 0, c.width, c.height); };
  }, [burst]);
  return <canvas ref={ref} aria-hidden="true" className="fixed inset-0 pointer-events-none z-50" />;
}

/* ---------- 1. Flashcard ---------- */
function Flashcards({ words, t, kids, rate, award, bookmarks, toggleBookmark, remember }) {
  const [i, setI] = useState(0);
  const [flip, setFlip] = useState(false);
  const seen = useRef(new Set());
  useEffect(() => { setI(0); setFlip(false); }, [words]);
  const w = words[i];
  const isBookmarked = bookmarks.includes(w.w);

  const toggle = () => {
    sfx.flip(); setFlip(f => !f);
    if (!seen.current.has(w.w)) { seen.current.add(w.w); award(2, 'cards'); }
  };
  const go = d => { setFlip(false); setI(n => (n + d + words.length) % words.length); };
  useEffect(() => {
    const k = e => { if (e.target.tagName === 'INPUT') return; if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1); };
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k);
  });

  return (
    <div className="flex flex-col items-center gap-5">
      <div className="w-full max-w-md flex items-center justify-between gap-3 text-sm font-semibold opacity-80">
        <span className="whitespace-nowrap">{i + 1}/{words.length}</span>
        <Bar value={(i + 1) / words.length} t={t} label="Tiến độ thẻ" />
        <button onClick={() => toggleBookmark(w.w)} className="p-1 rounded-full hover:bg-slate-200/50" aria-pressed={isBookmarked}
          aria-label={isBookmarked ? `Bỏ lưu ${w.w}` : `Lưu từ ${w.w}`} title={isBookmarked ? 'Bỏ lưu' : 'Lưu từ này'}>
          {isBookmarked ? <BookmarkCheck className="text-amber-500 fill-amber-500" size={22} /> : <Bookmark className="opacity-60" size={22} />}
        </button>
      </div>
      <div className="[perspective:1200px] w-full max-w-md h-[22rem] sm:h-96 cursor-pointer" role="button" tabIndex={0}
        aria-label={flip ? 'Lật về mặt trước' : 'Lật xem nghĩa'} onClick={toggle} onKeyDown={e => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), toggle())}>
        <div className={`relative w-full h-full transition-transform duration-500 [transform-style:preserve-3d] ${flip ? '[transform:rotateY(180deg)]' : ''}`}>
          <div className={`absolute inset-0 [backface-visibility:hidden] ${t.card} flex flex-col items-center justify-center gap-3 p-6 text-center`}>
            <div className={t.emoji} aria-hidden="true">{w.e}</div>
            <div className={t.h}>{w.w}</div>
            <div className="text-lg opacity-60">{w.ipa}</div>
            <SpeakBtn text={w.w} rate={rate} t={t} kids={kids} />
            <div className="text-xs opacity-50 inline-flex items-center gap-1"><RotateCw size={12} /> Chạm để lật thẻ</div>
          </div>
          <div className={`absolute inset-0 [backface-visibility:hidden] [transform:rotateY(180deg)] ${t.back} flex flex-col items-center justify-center gap-4 p-6 text-center`}>
            <div className={`${t.h} ${kids ? 'text-orange-500' : 'text-blue-300'}`}>{w.vi}</div>
            <div className="flex items-center gap-3 text-left">
              <SpeakBtn text={w.ex} rate={rate} t={t} kids={kids} label="Nghe câu ví dụ" />
              <div>
                <p className="text-lg font-semibold">“{w.ex}”</p>
                <p className="opacity-70 text-sm mt-1">{w.exVi}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
      {flip && (
        <div className="flex gap-3" role="group" aria-label="Bạn đã nhớ từ này chưa?">
          <button className={`${t.ghost} text-rose-600`} onClick={() => { remember(w.w, false); go(1); }}>😕 Chưa nhớ</button>
          <button className={`${t.btn}`} onClick={() => { remember(w.w, true); go(1); }}>😄 Đã nhớ</button>
        </div>
      )}
      <div className="flex gap-3">
        <button className={`${t.ghost} inline-flex items-center gap-1`} onClick={() => go(-1)} aria-label="Thẻ trước"><ChevronLeft size={20} /> Trước</button>
        <button className={`${t.btn} inline-flex items-center gap-1`} onClick={() => go(1)} aria-label="Thẻ sau">Sau <ChevronRight size={20} /></button>
      </div>
    </div>
  );
}

/* ---------- 2. Luyện nói ---------- */
// Lý do lỗi hiện cho người học, theo mã lỗi từ speech.js
const SPEECH_ERR = {
  denied: 'App chưa được dùng micro. Điện thoại: Cài đặt → Ứng dụng → EnglishVui → Quyền → Micro. Máy tính: bấm biểu tượng ổ khóa cạnh thanh địa chỉ → cho phép Micro. Hoặc chuyển sang gõ từ bên dưới.',
  noresult: 'Máy nghe thấy tiếng nhưng không nhận ra chữ: máy chủ nhận giọng nói không trả kết quả. Thử dùng bộ nhận giọng Whisper bên dưới, hoặc chuyển sang gõ từ.',
  timeout: 'Dịch vụ nhận giọng nói không trả kết quả. Bấm dùng bộ nhận giọng Whisper bên dưới (chạy ngay trên máy), dùng Edge, hoặc chuyển sang gõ từ.',
  nospeech: 'Chưa nghe thấy gì. Bấm micro rồi đọc to, rõ hơn nhé.',
  network: 'Mất mạng: máy cần Internet để nhận giọng nói. Thử lại hoặc chuyển sang gõ từ.',
  error: 'Không nhận được giọng nói. Thử lại hoặc chuyển sang gõ từ.',
};

function SpeechLab({ words, t, kids, rate, award, celebrate }) {
  const [i, setI] = useState(0);
  const [engine, setEngine] = useState(undefined); // undefined: đang kiểm tra, null: không có -> gõ từ
  const [typing, setTyping] = useState(false);
  const [phase, setPhase] = useState('idle'); // idle | listening | analyzing | ok | bad | fail
  const [heard, setHeard] = useState('');
  const [err, setErr] = useState('');
  const [typed, setTyped] = useState('');
  const [bonus, setBonus] = useState(0);
  const scored = useRef(new Set()); // mỗi từ chỉ cộng XP một lần
  const [wload, setWload] = useState(null); // tiến độ tải Whisper 0..1, 'err' khi tải hỏng
  const w = words[i];

  useEffect(() => { detectEngine().then(setEngine); }, []);
  const useWhisper = async () => {
    setWload(0);
    try { await loadWhisper(setWload); setWload(null); setEngine('whisper'); setTyping(false); setPhase('idle'); } catch { setWload('err'); }
  };
  // Trên web, khi nhận giọng của trình duyệt lỗi hoặc không có thì mời chuyển sang Whisper
  const offerWhisper = canWhisper && engine !== undefined && engine !== 'native' && engine !== 'whisper' && (phase === 'fail' || engine === null || wload !== null);
  useEffect(() => { setI(0); }, [words]);
  useEffect(() => { setPhase('idle'); setHeard(''); setTyped(''); }, [w]);
  useEffect(() => () => engine && stopListening(engine), [engine]);

  const typeMode = engine === null || typing;
  // Có kết quả thì cuộn để thấy cả kết quả lẫn nút "Từ tiếp theo", khỏi phải kéo chuột
  const nextRef = useRef(null);
  useEffect(() => { if (['ok', 'bad', 'fail'].includes(phase)) nextRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, [phase]);
  const busy = phase === 'listening' || phase === 'analyzing';

  const judge = (ok, said, stat) => {
    setHeard(said);
    setPhase(ok ? 'ok' : 'bad');
    setBonus(0);
    if (!ok) return sfx.bad();
    sfx.ok();
    if (!scored.current.has(w.w)) { const xp = stat === 'speech' ? 15 : 10; scored.current.add(w.w); setBonus(xp); award(xp, stat); celebrate(); }
  };

  const record = async () => {
    if (busy) { stopListening(engine); return; }
    setPhase('listening'); setHeard(''); sfx.listen();
    try {
      const list = await listenOnce(engine, () => setPhase('analyzing'));
      judge(isMatch(list, w.w), list[0], 'speech');
    } catch (e) {
      setErr(SPEECH_ERR[e.code] || SPEECH_ERR.error); setPhase('fail');
    }
  };

  const checkTyped = e => {
    e.preventDefault();
    if (norm(typed)) judge(isMatch([typed], w.w), typed, 'listen');
  };

  const done = phase === 'ok' || phase === 'bad';

  return (
    <div className="flex flex-col items-center gap-5 max-w-md mx-auto">
      <div className="w-full flex items-center gap-3 text-sm font-semibold opacity-80">
        <span className="whitespace-nowrap">Từ {i + 1}/{words.length}</span>
        <Bar value={(i + 1) / words.length} t={t} label="Tiến độ luyện nói" />
      </div>

      <div className={`${t.card} w-full p-6 sm:p-8 flex flex-col items-center text-center gap-3`}>
        <div className={t.emoji} aria-hidden="true">{w.e}</div>
        <div className={t.h}>{w.w}</div>
        <p className="text-sm opacity-60">{w.ipa} — {w.vi}</p>
        <SpeakBtn text={w.w} rate={rate} t={t} kids={kids} label="Nghe mẫu" />

        {engine === undefined ? (
          <Loader2 className="animate-spin opacity-50 mt-4" aria-label="Đang kiểm tra micro" />
        ) : typeMode ? (
          <form onSubmit={checkTyped} className="w-full mt-3 space-y-2">
            <p className="text-sm opacity-70">
              {engine === null ? 'Máy này chưa nhận được giọng nói. ' : ''}Nghe mẫu, đọc to theo, rồi gõ lại từ để kiểm tra:
            </p>
            <div className="flex gap-2">
              <input value={typed} onChange={e => setTyped(e.target.value)} disabled={phase === 'ok'} autoCapitalize="none" autoCorrect="off" spellCheck={false}
                aria-label="Gõ từ vừa nghe" placeholder="Gõ từ tiếng Anh…"
                className={`flex-1 min-w-0 px-3 py-2 border-2 ${kids ? 'rounded-2xl text-lg border-sky-200' : 'rounded-lg border-slate-300'} focus:outline-none focus:border-blue-500`} />
              <button className={t.btn} disabled={!typed.trim() || phase === 'ok'}>Kiểm tra</button>
            </div>
            {engine && <button type="button" onClick={() => { setTyping(false); setPhase('idle'); }} className="text-sm underline opacity-70 inline-flex items-center gap-1"><Mic size={14} /> Quay lại nói</button>}
          </form>
        ) : (
          <div className="mt-3 flex flex-col items-center gap-2">
            <button onClick={record} disabled={phase === 'analyzing'} aria-label={busy ? 'Dừng nghe' : 'Bấm để đọc'}
              className={`w-20 h-20 rounded-full flex items-center justify-center text-white transition ${phase === 'listening' ? 'bg-rose-500 pulse-mic' : phase === 'analyzing' ? 'bg-amber-400' : kids ? 'bg-sky-400 hover:bg-sky-500 shadow-[0_4px_0_#0284c7]' : 'bg-blue-600 hover:bg-blue-700'}`}>
              {phase === 'listening' ? <MicOff size={36} /> : phase === 'analyzing' ? <Loader2 size={36} className="animate-spin" /> : <Mic size={36} />}
            </button>
            <p className="text-sm font-medium opacity-70" aria-live="polite">
              {phase === 'listening' ? 'Đang nghe… đọc to từ này!' : phase === 'analyzing' ? 'Đang phân tích…' : 'Chạm vào micro và đọc to'}
            </p>
            <button onClick={() => { setTyping(true); setPhase('idle'); }} className="text-sm underline opacity-70 inline-flex items-center gap-1"><Keyboard size={14} /> Không nói được? Gõ từ</button>
          </div>
        )}

        {phase === 'fail' && <p role="alert" className="w-full mt-1 p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-sm pop">{err}</p>}
        {offerWhisper && (
          <div className="w-full flex flex-col items-center gap-1">
            <button onClick={useWhisper} disabled={typeof wload === 'number'} className={`${t.btn} inline-flex items-center gap-1`}>
              {typeof wload === 'number' ? <><Loader2 size={18} className="animate-spin" /> Đang tải Whisper… {Math.round(wload * 100)}%</> : <><Download size={18} /> Dùng bộ nhận giọng Whisper (tải ~40 MB một lần)</>}
            </button>
            {wload === 'err' && <p role="alert" className="text-sm text-rose-600">Tải không được. Kiểm tra mạng rồi bấm lại.</p>}
          </div>
        )}
        {done && (
          <div role="status" className={`mt-1 p-3 rounded-xl w-full pop ${phase === 'ok' ? 'bg-emerald-50 border border-emerald-200 text-emerald-800' : 'bg-rose-50 border border-rose-200 text-rose-800 shake'}`}>
            <p className="font-bold inline-flex items-center gap-1">
              {phase === 'ok' ? <><Check size={18} /> {kids ? 'Giỏi quá!' : 'Chính xác!'}{bonus > 0 && ` +${bonus} XP`}</> : <><X size={18} /> Chưa đúng, thử lại nhé!</>}
            </p>
            {heard && <p className="text-xs opacity-75 mt-1">{typeMode ? 'Bạn gõ' : 'Máy nghe được'}: “{heard}”</p>}
            {phase === 'bad' && !typeMode && <p className="text-xs opacity-75 mt-1">Mẹo: đọc rõ cả âm cuối, hoặc nói cả cụm “{w.w.includes(' ') ? w.w : `a ${w.w}`}”.</p>}
          </div>
        )}
      </div>

      <button ref={nextRef} className={`${t.btn} inline-flex items-center gap-1`} disabled={busy} onClick={() => setI(n => (n + 1) % words.length)}>Từ tiếp theo <ChevronRight size={18} /></button>
    </div>
  );
}

/* ---------- 3. Ghép cặp ---------- */
function WordMatch({ words, t, kids, rate, award, celebrate }) {
  const [round, setRound] = useState(0);
  const set = useMemo(() => shuffle(words).slice(0, kids ? 4 : 5), [words, round]);
  const right = useMemo(() => shuffle(set), [set]);
  const [sel, setSel] = useState(null);
  const [done, setDone] = useState([]);
  const [bad, setBad] = useState(null);
  useEffect(() => { setSel(null); setDone([]); }, [set]);
  const finished = done.length === set.length;

  const pickRight = r => {
    if (!sel || done.includes(r.w)) return;
    if (sel === r.w) {
      sfx.ok(); const nd = [...done, r.w]; setDone(nd); setSel(null);
      if (nd.length === set.length) { award(20, 'match'); celebrate(); }
    } else { sfx.bad(); setBad(r.w); setTimeout(() => setBad(null), 600); }
  };
  if (finished) return <Done t={t} kids={kids} title="Ghép đúng hết rồi!" sub="+20 XP thưởng hoàn thành lượt" onAgain={() => setRound(r => r + 1)} />;

  const cls = (on, ok, wrong) => `${t.tile} w-full transition ${ok ? 'opacity-30 border-emerald-300 bg-emerald-50' : wrong ? 'shake border-rose-400 bg-rose-50' : on ? (kids ? 'border-orange-400 bg-orange-50' : 'border-blue-600 bg-blue-50') : (kids ? 'border-sky-200 bg-white hover:border-sky-400' : 'border-slate-200 bg-white hover:border-slate-400')}`;
  return (
    <div className="space-y-4">
      <p className="opacity-80">{kids ? 'Chọn một từ, rồi chọn hình đúng với nó nhé!' : 'Chọn cụm từ, sau đó chọn nghĩa tương ứng.'}</p>
      <Bar value={done.length / set.length} t={t} label="Tiến độ ghép cặp" />
      <div className="grid grid-cols-2 gap-3 sm:gap-5">
        <div className="space-y-3">
          {set.map(w => (
            <button key={w.w} disabled={done.includes(w.w)} aria-pressed={sel === w.w} className={cls(sel === w.w, done.includes(w.w))}
              onClick={() => { sfx.tap(); setSel(w.w); speak(w.w, rate); }}>{w.w}</button>
          ))}
        </div>
        <div className="space-y-3">
          {right.map(w => (
            <button key={w.w} disabled={done.includes(w.w)} className={cls(false, done.includes(w.w), bad === w.w)} onClick={() => pickRight(w)}
              aria-label={kids ? `Hình ${w.vi}` : w.vi}>
              {kids ? <span className="text-4xl">{w.e}</span> : w.vi}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ---------- 4. Nghe & chọn ---------- */
function ListenPick({ words, t, kids, rate, award, celebrate }) {
  const make = () => shuffle(words).slice(0, Math.min(8, words.length)).map(target => ({ target, opts: shuffle([target, ...shuffle(words.filter(x => x !== target)).slice(0, 3)]) }));
  const [qs, setQs] = useState(make);
  const [n, setN] = useState(0);
  const [picked, setPicked] = useState(null);
  const [score, setScore] = useState(0);
  const reset = () => { setQs(make()); setN(0); setPicked(null); setScore(0); };
  useEffect(reset, [words]);
  const q = qs[n];
  useEffect(() => { if (q) { const id = setTimeout(() => speak(q.target.w, rate), 350); return () => clearTimeout(id); } }, [q]);

  if (!q) {
    return <Done t={t} kids={kids} title={`Đúng ${score}/${qs.length} câu`} sub={score >= qs.length / 2 ? 'Tai nghe tốt lắm!' : 'Luyện thêm một lượt nữa nhé!'} onAgain={reset} />;
  }
  const choose = o => {
    if (picked) return;
    setPicked(o.w);
    if (o === q.target) { sfx.ok(); setScore(s => s + 1); award(10, 'listen'); if (kids) setTimeout(() => speak(pickOne(PRAISE), rate), 300); }
    else sfx.bad();
  };
  const next = () => {
    setPicked(null);
    if (n + 1 === qs.length && score >= qs.length / 2) celebrate();
    setN(n + 1);
  };
  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3 text-sm font-semibold opacity-80"><span className="whitespace-nowrap">Câu {n + 1}/{qs.length}</span><Bar value={n / qs.length} t={t} label="Tiến độ nghe" /></div>
      <div className={`${t.card} p-6 sm:p-8 flex flex-col items-center gap-3 text-center`}>
        <button onClick={() => speak(q.target.w, rate)} aria-label="Phát lại âm thanh"
          className={`${kids ? 'w-28 h-28 bg-sky-400 shadow-[0_6px_0_#0284c7]' : 'w-20 h-20 bg-blue-600'} rounded-full text-white inline-flex items-center justify-center hover:scale-105 transition`}>
          <Headphones size={kids ? 52 : 36} />
        </button>
        <button onClick={() => speak(q.target.w, Math.max(0.4, rate * 0.6))} className="text-sm underline opacity-70">Nghe chậm hơn</button>
      </div>
      <div className="grid grid-cols-2 gap-3">
        {q.opts.map(o => {
          const right = picked && o === q.target, wrong = picked === o.w && o !== q.target;
          return (
            <button key={o.w} onClick={() => choose(o)} disabled={!!picked}
              className={`${t.tile} transition flex flex-col items-center justify-center gap-1 ${right ? 'border-emerald-500 bg-emerald-50' : wrong ? 'shake border-rose-400 bg-rose-50' : kids ? 'border-sky-200 bg-white hover:border-sky-400' : 'border-slate-200 bg-white hover:border-slate-400'}`}>
              {kids && <span className="text-4xl" aria-hidden="true">{o.e}</span>}
              <span>{o.w}</span>
              {picked && right && <Check className="text-emerald-600" size={20} />}
              {wrong && <X className="text-rose-500" size={20} />}
            </button>
          );
        })}
      </div>
      {picked && (
        <div className="flex items-center justify-between gap-3 pop">
          <p className={`font-semibold ${picked === q.target.w ? 'text-emerald-600' : 'text-rose-600'}`}>
            {picked === q.target.w ? (kids ? 'Giỏi quá! +10 XP' : 'Chính xác! +10 XP') : `Đáp án: ${q.target.w} — ${q.target.vi}`}
          </p>
          <button className={t.btn} onClick={next}>{n + 1 === qs.length ? 'Xem kết quả' : 'Tiếp tục'}</button>
        </div>
      )}
    </div>
  );
}

/* ---------- 5. Xếp chữ thành câu ---------- */
function SentenceBuilder({ words, t, kids, rate, award, celebrate }) {
  const [round, setRound] = useState(0);
  const list = useMemo(() => shuffle(words).slice(0, 5), [words, round]);
  const [n, setN] = useState(0);
  const [pool, setPool] = useState([]);
  const [ans, setAns] = useState([]);
  const [status, setStatus] = useState('idle');
  const s = list[n];
  useEffect(() => { setN(0); }, [list]);
  useEffect(() => {
    if (!s) return;
    const toks = s.ex.split(' ').map((x, id) => ({ x, id }));
    let sh = shuffle(toks);
    while (toks.length > 1 && sh.every((tk, k) => tk.id === k)) sh = shuffle(toks);
    setPool(sh); setAns([]); setStatus('idle');
  }, [s]);

  if (!s) return <Done t={t} kids={kids} title="Hoàn thành 5 câu!" sub="Ngữ pháp phản xạ của bạn đang tiến bộ." onAgain={() => setRound(r => r + 1)} />;

  const move = (tk, from) => {
    if (status === 'ok') return;
    sfx.tap(); setStatus('idle');
    if (from === 'pool') { setPool(p => p.filter(x => x !== tk)); setAns(a => [...a, tk]); }
    else { setAns(a => a.filter(x => x !== tk)); setPool(p => [...p, tk]); }
  };
  const check = () => {
    if (ans.map(x => x.x).join(' ') === s.ex) { sfx.ok(); setStatus('ok'); award(15, 'sentences'); speak(s.ex, rate); }
    else { sfx.bad(); setStatus('bad'); }
  };
  const next = () => { if (n + 1 === list.length) celebrate(); setN(n + 1); };
  const chip = `${kids ? 'rounded-2xl border-4 border-b-8 text-lg px-4 py-2 font-bold' : 'rounded-lg border text-base px-3 py-2 font-medium'} transition`;

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3 text-sm font-semibold opacity-80"><span className="whitespace-nowrap">Câu {n + 1}/{list.length}</span><Bar value={n / list.length} t={t} label="Tiến độ xếp câu" /></div>
      <div className={`${t.card} p-5 sm:p-6`}>
        <p className="text-sm opacity-60 mb-1">Dịch câu này sang tiếng Anh:</p>
        <div className="flex items-center gap-3">
          <p className={`${kids ? 'text-2xl font-bold' : 'text-xl font-semibold'} flex-1`}>{kids && <span className="mr-2">{s.e}</span>}{s.exVi}</p>
          <SpeakBtn text={s.ex} rate={rate} t={t} kids={kids} label="Nghe gợi ý câu tiếng Anh" />
        </div>
      </div>
      <div className={`min-h-[84px] p-3 rounded-2xl border-2 border-dashed flex flex-wrap gap-2 items-start ${status === 'ok' ? 'border-emerald-400 bg-emerald-50' : status === 'bad' ? 'border-rose-400 bg-rose-50 shake' : 'border-slate-300'}`}
        aria-label="Câu của bạn">
        {ans.length === 0 && <span className="opacity-50 p-2">Chạm vào các khối từ bên dưới để xếp câu…</span>}
        {ans.map(tk => <button key={tk.id} onClick={() => move(tk, 'ans')} className={`${chip} ${kids ? 'bg-orange-100 border-orange-300' : 'bg-blue-50 border-blue-300'}`}>{tk.x}</button>)}
      </div>
      <div className="flex flex-wrap gap-2 min-h-[56px]">
        {pool.map(tk => <button key={tk.id} onClick={() => move(tk, 'pool')} className={`${chip} ${kids ? 'bg-white border-sky-300 hover:bg-sky-50' : 'bg-white border-slate-300 hover:bg-slate-100'}`}>{tk.x}</button>)}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        {status === 'ok'
          ? <><p className="font-semibold text-emerald-600 flex-1">Chuẩn rồi! +15 XP</p><button className={t.btn} onClick={next}>{n + 1 === list.length ? 'Hoàn thành' : 'Câu tiếp'}</button></>
          : <>
              <button className={t.btn} onClick={check} disabled={!ans.length}>Kiểm tra</button>
              <button className={t.ghost} onClick={() => { setPool(p => [...p, ...ans]); setAns([]); setStatus('idle'); }}>Làm lại</button>
              {status === 'bad' && <p className="text-rose-600 font-semibold">Chưa đúng, thử đổi thứ tự xem!</p>}
            </>}
      </div>
    </div>
  );
}

/* ---------- 6. Thành tích & Sổ tay ---------- */
function Achievements({ prog, t, kids, bookmarks, toggleBookmark }) {
  const level = Math.floor(prog.xp / 100) + 1;
  const rows = [
    ['Thẻ đã lật', prog.stats.cards],
    ['Lượt ghép xong', prog.stats.match],
    ['Nghe đúng', prog.stats.listen],
    ['Câu xếp đúng', prog.stats.sentences],
    ['Phát âm chuẩn', prog.stats.speech || 0],
    ['Câu ngữ pháp đúng', prog.stats.grammar || 0],
  ];

  return (
    <div className="space-y-6">
      <div className={`${t.card} p-6 grid sm:grid-cols-3 gap-6 items-center`}>
        <div>
          <p className="opacity-60 text-sm">Cấp độ</p>
          <p className={`${t.h} ${t.accent}`}>Lv. {level}</p>
          <div className="mt-2"><Bar value={(prog.xp % 100) / 100} t={t} label="Tiến độ lên cấp" /></div>
          <p className="text-sm opacity-60 mt-1">{100 - (prog.xp % 100)} XP nữa để lên cấp {level + 1}</p>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:col-span-2">
          {rows.map(([k, v]) => <div key={k} className={`${kids ? 'bg-sky-50 rounded-2xl' : 'bg-slate-50 rounded-lg'} p-3`}><p className="text-xs opacity-60">{k}</p><p className="text-2xl font-bold">{v}</p></div>)}
        </div>
      </div>

      {bookmarks.length > 0 && (
        <div className={`${t.card} p-6`}>
          <h2 className="text-xl font-bold mb-3 flex items-center gap-2"><Bookmark className="text-amber-500" /> Sổ tay từ vựng đã lưu ({bookmarks.length})</h2>
          <div className="flex flex-wrap gap-2">
            {bookmarks.map(word => (
              <span key={word} className={`inline-flex items-center gap-1.5 px-3 py-1.5 ${kids ? 'rounded-full bg-amber-100 text-amber-900 font-bold' : 'rounded-md bg-slate-100 text-slate-800 text-sm font-medium'}`}>
                {word}
                <button onClick={() => toggleBookmark(word)} className="opacity-50 hover:opacity-100" aria-label={`Bỏ lưu ${word}`}><X size={14} /></button>
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {BADGES.map(b => {
          const got = b.ok(prog);
          return (
            <div key={b.id} className={`${t.card} p-4 text-center ${got ? '' : 'opacity-40 grayscale'}`}>
              <div className="text-5xl" aria-hidden="true">{b.e}</div>
              <p className="font-bold mt-1">{b.name}</p>
              <p className="text-xs opacity-70">{b.desc}</p>
              <p className={`text-xs mt-1 font-semibold ${got ? 'text-emerald-600' : ''}`}>{got ? 'Đã đạt' : 'Chưa mở khóa'}</p>
            </div>
          );
        })}
      </div>
      <p className="text-xs opacity-60">Nguồn dữ liệu: The CEFR-J Wordlist Version 1.5, compiled by Yukio Tono, Tokyo University of Foreign Studies · Câu ví dụ từ Tatoeba (tatoeba.org, CC BY 2.0 FR) · Phiên âm từ CMU Pronouncing Dictionary.</p>
    </div>
  );
}

/* ---------- 6. Ngữ pháp ---------- */
// Trẻ em chỉ học bài Dễ
function Grammar({ t, kids, rate, award, celebrate }) {
  const list = GRAMMAR.filter(l => !kids || l.lv === 0);
  const [lesson, setLesson] = useState(null);
  const [n, setN] = useState(0);
  const [picked, setPicked] = useState(null);
  const [score, setScore] = useState(0);
  const open = l => { setLesson(l); setN(0); setPicked(null); setScore(0); };
  const tileOff = kids ? 'border-sky-200 bg-white hover:border-sky-400' : 'border-slate-200 bg-white hover:border-slate-400';

  if (!lesson) return (
    <div className="grid sm:grid-cols-2 gap-3">
      {list.map(l => (
        <button key={l.id} onClick={() => { sfx.tap(); open(l); }} className={`${t.tile} ${tileOff} flex items-center gap-3 text-left`}>
          <span className="text-3xl" aria-hidden="true">{l.icon}</span>
          <span className="flex-1">{l.name}<span className="block text-xs font-medium opacity-60">{LEVELS[l.lv].icon} {LEVELS[l.lv].name} · {l.qs.length} câu</span></span>
        </button>
      ))}
    </div>
  );
  const back = <button className={`${t.ghost} inline-flex items-center gap-1`} onClick={() => setLesson(null)}><ChevronLeft size={18} /> Danh sách bài</button>;
  const q = lesson.qs[n];
  if (!q) return (
    <div className="space-y-4">
      <Done t={t} kids={kids} title={`Đúng ${score}/${lesson.qs.length} câu`} sub={score >= lesson.qs.length - 1 ? 'Bạn đã nắm vững bài này!' : 'Đọc lại phần giải thích rồi làm lại nhé!'} onAgain={() => open(lesson)} />
      {back}
    </div>
  );
  const choose = k => {
    if (picked !== null) return;
    setPicked(k);
    if (k === q.a) { sfx.ok(); setScore(x => x + 1); award(10, 'grammar'); } else sfx.bad();
  };
  const next = () => {
    if (n + 1 === lesson.qs.length && score >= lesson.qs.length - 1) celebrate();
    setPicked(null); setN(n + 1);
  };
  const [before, after] = q.q.split('___');
  return (
    <div className="space-y-5">
      {back}
      <details className={`${t.card} p-5`} open={n === 0}>
        <summary className="font-bold cursor-pointer">{lesson.icon} {lesson.name}</summary>
        <p className="mt-3 leading-relaxed">{lesson.tip}</p>
        <ul className="mt-3 space-y-2">
          {lesson.ex.map(e => <li key={e} className="flex items-center gap-2"><SpeakBtn text={e} rate={rate} t={t} kids={kids} label={`Nghe: ${e}`} /><span className="font-semibold">{e}</span></li>)}
        </ul>
      </details>
      <div className="flex items-center gap-3 text-sm font-semibold opacity-80"><span className="whitespace-nowrap">Câu {n + 1}/{lesson.qs.length}</span><Bar value={n / lesson.qs.length} t={t} label="Tiến độ bài" /></div>
      <p className={`${t.card} p-6 text-xl sm:text-2xl font-bold text-center`}>
        {before}<span className={`inline-block min-w-[4rem] border-b-4 px-1 ${picked === null ? 'border-current opacity-40' : picked === q.a ? 'border-emerald-500 text-emerald-600' : 'border-rose-400 text-rose-600'}`}>{picked === null ? ' ' : q.o[picked]}</span>{after}
      </p>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {q.o.map((o, k) => {
          const right = picked !== null && k === q.a, wrong = picked === k && k !== q.a;
          return (
            <button key={o} onClick={() => choose(k)} disabled={picked !== null}
              className={`${t.tile} transition inline-flex items-center justify-center gap-1 ${right ? 'border-emerald-500 bg-emerald-50' : wrong ? 'shake border-rose-400 bg-rose-50' : tileOff}`}>
              {o}{right && <Check className="text-emerald-600" size={20} />}{wrong && <X className="text-rose-500" size={20} />}
            </button>
          );
        })}
      </div>
      {picked !== null && (
        <div className="flex items-center justify-between gap-3 pop">
          <p className={`font-semibold ${picked === q.a ? 'text-emerald-600' : 'text-rose-600'}`}>{picked === q.a ? 'Đúng rồi! +10 XP. ' : `Đáp án: ${q.o[q.a]}. `}<span className="font-medium opacity-80">{q.why}</span></p>
          <button className={t.btn} onClick={next}>{n + 1 === lesson.qs.length ? 'Xem kết quả' : 'Tiếp tục'}</button>
        </div>
      )}
    </div>
  );
}

/* ---------- Ứng dụng chính ---------- */
const TABS = [
  { id: 'cards', name: 'Flashcard', Icon: Layers },
  { id: 'speak', name: 'Luyện nói', Icon: Mic },
  { id: 'match', name: 'Ghép cặp', Icon: Puzzle },
  { id: 'listen', name: 'Nghe & Chọn', Icon: Headphones },
  { id: 'build', name: 'Xếp câu', Icon: Shuffle },
  { id: 'grammar', name: 'Ngữ pháp', Icon: BookOpen },
  { id: 'badges', name: 'Thành tích', Icon: Award },
];
const EMPTY = { mode: 'kids', xp: 0, streak: 0, last: null, bookmarks: [], stats: { cards: 0, match: 0, listen: 0, sentences: 0, speech: 0 } };

const AVATARS = ['🦉', '🐱', '🐶', '🐼', '🦊', '🐸', '🐯', '🐰', '🦄', '🐙', '🚀', '⚽'];
const MEDALS = ['🥇', '🥈', '🥉'];

/* ---------- Hồ sơ người học & bảng xếp hạng (lưu trên máy) ---------- */
function Profiles({ t, kids, learners, me, onSelect, onAdd, onRemove, onClose }) {
  const [name, setName] = useState('');
  const [avatar, setAvatar] = useState(AVATARS[1]);
  useEffect(() => { const k = e => e.key === 'Escape' && onClose(); window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, []);
  const ranked = learners.map(l => ({ ...l, p: { ...EMPTY, ...load(l.id) } })).sort((a, b) => b.p.xp - a.p.xp);
  const add = e => { e.preventDefault(); if (name.trim()) { onAdd(name.trim().slice(0, 20), avatar); setName(''); } };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-end sm:items-center justify-center p-3" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label="Người học" onClick={e => e.stopPropagation()}
        className={`${t.card} w-full max-w-md max-h-[90vh] overflow-y-auto p-5 space-y-4 pop`}>
        <div className="flex items-center justify-between">
          <h2 className={`${kids ? 'text-2xl font-extrabold' : 'text-lg font-bold'}`}>Ai đang học? · Bảng xếp hạng</h2>
          <button onClick={onClose} aria-label="Đóng" className="p-2 rounded-full hover:bg-slate-100"><X size={20} /></button>
        </div>
        <ul className="space-y-2">
          {ranked.map((l, i) => (
            <li key={l.id} className={`flex items-center gap-2 p-2 border-2 ${kids ? 'rounded-2xl' : 'rounded-lg'} ${l.id === me.id ? (kids ? 'border-orange-400 bg-orange-50' : 'border-blue-600 bg-blue-50') : 'border-slate-200'}`}>
              <span className="w-7 text-center" aria-label={`Hạng ${i + 1}`}>{MEDALS[i] || i + 1}</span>
              <button onClick={() => onSelect(l.id)} aria-current={l.id === me.id} className="flex-1 min-w-0 flex items-center gap-2 text-left">
                <span className="text-3xl" aria-hidden="true">{l.avatar}</span>
                <span className="min-w-0">
                  <span className="block font-bold truncate">{l.name}</span>
                  <span className="block text-xs opacity-60">Lv. {Math.floor(l.p.xp / 100) + 1} · {l.p.xp} XP · 🔥 {l.p.last === dayKey() || l.p.last === dayKey(new Date(Date.now() - 864e5)) ? l.p.streak : 0} ngày</span>
                </span>
              </button>
              {learners.length > 1 && (
                <button onClick={() => window.confirm(`Xóa ${l.name} và toàn bộ tiến độ học? Không khôi phục được.`) && onRemove(l.id)}
                  aria-label={`Xóa ${l.name}`} className="p-2 opacity-40 hover:opacity-100"><X size={16} /></button>
              )}
            </li>
          ))}
        </ul>
        <form onSubmit={add} className="space-y-2 border-t pt-4">
          <p className="text-sm font-semibold opacity-70">Thêm người học</p>
          <div className="flex flex-wrap gap-1" role="radiogroup" aria-label="Ảnh đại diện">
            {AVATARS.map(a => (
              <button type="button" key={a} role="radio" aria-checked={avatar === a} onClick={() => setAvatar(a)}
                className={`text-2xl w-10 h-10 rounded-full ${avatar === a ? 'bg-sky-100 ring-2 ring-sky-400' : 'hover:bg-slate-100'}`}>{a}</button>
            ))}
          </div>
          <div className="flex gap-2">
            <input value={name} onChange={e => setName(e.target.value)} maxLength={20} placeholder="Tên (vd: Bé Na)" aria-label="Tên người học"
              className={`flex-1 min-w-0 px-3 py-2 border-2 ${kids ? 'rounded-2xl border-sky-200' : 'rounded-lg border-slate-300'} focus:outline-none focus:border-blue-500`} />
            <button className={t.btn} disabled={!name.trim()}>Thêm</button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function App() {
  const [learners, setLearners] = useState(() => loadJSON('ev-learners', [{ id: 'me', name: 'Bạn', avatar: '🦉' }]));
  const [cur, setCur] = useState(() => loadJSON('ev-current', 'me'));
  const [open, setOpen] = useState(false);
  const me = learners.find(l => l.id === cur) || learners[0];
  useEffect(() => { try { localStorage.setItem('ev-learners', JSON.stringify(learners)); localStorage.setItem('ev-current', JSON.stringify(me.id)); } catch { /* đầy bộ nhớ */ } }, [learners, me.id]);

  const profiles = {
    learners, me, onClose: () => setOpen(false),
    onSelect: id => { setCur(id); setOpen(false); },
    onAdd: (name, avatar) => { const id = Date.now().toString(36); setLearners(ls => [...ls, { id, name, avatar }]); setCur(id); setOpen(false); },
    onRemove: id => { try { localStorage.removeItem(profKey(id)); } catch { /* bỏ qua */ } setLearners(ls => ls.filter(l => l.id !== id)); },
  };
  // key: đổi người học thì dựng lại toàn bộ app với tiến độ của người đó
  return <Learner key={me.id} me={me} open={open} onOpen={() => setOpen(true)} profiles={profiles} />;
}

const LEVELS = [{ name: 'Dễ', icon: '🌱' }, { name: 'Vừa', icon: '🌿' }, { name: 'Khó', icon: '🌳' }];
// Bỏ dấu để gõ "dong vat" cũng tìm ra "Động vật"
const fold = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase();

function Learner({ me, open, onOpen, profiles }) {
  const [prog, setProg] = useState(() => ({ ...EMPTY, ...load(me.id) }));
  const kids = prog.mode === 'kids';
  const t = THEMES[prog.mode];
  const [topicId, setTopicId] = useState(DATA[prog.mode][0].id);
  const srs = prog.srs || {};
  const allWords = useMemo(() => [...new Map(DATA[prog.mode].flatMap(tp => tp.words).map(w => [w.w, w])).values()], [prog.mode]);
  const dueWords = allWords.filter(w => srs[w.w] && srs[w.w].due <= today());
  // Danh sách ôn chốt lúc bấm vào, để chấm nhớ/quên không làm thẻ biến mất giữa chừng
  const [review, setReview] = useState(null);
  const startReview = () => { setReview({ id: 'review', name: 'Ôn tập hôm nay', icon: '🔁', words: dueWords, review: true }); setTopicId('review'); };
  // Trò chơi cần ít nhất 4 từ để có đáp án nhiễu
  const topics = dueWords.length >= 4 || topicId === 'review' ? [...(review && topicId === 'review' ? [review] : [{ id: 'review', name: `Ôn tập hôm nay (${dueWords.length})`, icon: '🔁', words: dueWords, review: true }]), ...DATA[prog.mode]] : DATA[prog.mode];
  const topic = topics.find(x => x.id === topicId) || topics.find(x => !x.review);
  // Từ nhập có sẵn lv (theo CEFR-J); 16 chủ đề tự soạn chưa có thì chia theo vị trí: 8 từ đầu Dễ, 6 Vừa, 6 Khó
  const byLv = useMemo(() => {
    if (topic.review) return [topic.words, [], []];
    const g = LEVELS.map((_, k) => topic.words.filter((w, i) => (w.lv ?? (i < 8 ? 0 : i < 14 ? 1 : 2)) === k));
    // Cấp dưới 4 từ thì gộp vào cấp dễ hơn: trò chơi cần ít nhất 4 từ để có đáp án nhiễu
    for (let k = 1; k < g.length; k++) if (g[k].length && g[k].length < 4) { g[k - 1] = [...g[k - 1], ...g[k]]; g[k] = []; }
    return g;
  }, [topic]);
  const lvl = topic.review ? 0 : byLv[prog.lvl || 0].length ? prog.lvl || 0 : byLv.findIndex(x => x.length);
  const words = byLv[lvl];
  const [q, setQ] = useState('');
  const shown = q ? topics.filter(tp => fold(tp.name + ' ' + tp.words.map(w => w.w + ' ' + w.vi).join(' ')).includes(fold(q))) : topics;
  const [tab, setTab] = useState('cards');
  const [rate, setRate] = useState(kids ? 0.7 : 1);
  const [burst, setBurst] = useState(0);
  const [toast, setToast] = useState(null);

  // PWA: Chrome/Edge trên Android và laptop báo có thể cài thì hiện nút "Cài app"
  const [pwa, setPwa] = useState(null);
  useEffect(() => {
    const onPrompt = e => { e.preventDefault(); setPwa(e); };
    const onInstalled = () => setPwa(null);
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => { window.removeEventListener('beforeinstallprompt', onPrompt); window.removeEventListener('appinstalled', onInstalled); };
  }, []);
  const installApp = () => { pwa.prompt().catch(() => {}); setPwa(null); };
  const earned = useRef(new Set(BADGES.filter(b => b.ok(prog)).map(b => b.id)));

  useEffect(() => { try { localStorage.setItem(profKey(me.id), JSON.stringify(prog)); } catch { /* Bỏ qua nếu lỗi */ } }, [prog]);
  useEffect(() => { setTopicId(DATA[prog.mode][0].id); setRate(prog.mode === 'kids' ? 0.7 : 1); }, [prog.mode]);
  useEffect(() => {
    const fresh = BADGES.filter(b => b.ok(prog) && !earned.current.has(b.id));
    if (!fresh.length) return;
    fresh.forEach(b => earned.current.add(b.id));
    sfx.badge(); setToast(fresh[0]);
    const id = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(id);
  }, [prog]);

  useEffect(() => { window.speechSynthesis && window.speechSynthesis.getVoices(); }, []);

  const award = (xp, stat) => setProg(p => {
    const today = dayKey(), yest = dayKey(new Date(Date.now() - 864e5));
    const streak = p.last === today ? p.streak : p.last === yest ? p.streak + 1 : 1;
    return { ...p, xp: p.xp + xp, streak, last: today, stats: { ...p.stats, [stat]: (p.stats[stat] || 0) + 1 } };
  });

  const toggleBookmark = word => setProg(p => {
    const b = p.bookmarks || [];
    return { ...p, bookmarks: b.includes(word) ? b.filter(x => x !== word) : [...b, word] };
  });

  const celebrate = () => { setBurst(b => b + 1); sfx.win(); if (kids) setTimeout(() => speak('Excellent! You are a star!', rate), 400); };
  const bookmarks = prog.bookmarks || [];
  const remember = (word, ok) => setProg(p => ({ ...p, srs: { ...p.srs, [word]: nextSrs(p.srs?.[word], ok) } }));
  const props = { words, t, kids, rate, award, celebrate, bookmarks, toggleBookmark, remember };
  const level = Math.floor(prog.xp / 100) + 1;
  const streakAlive = prog.last === dayKey() || prog.last === dayKey(new Date(Date.now() - 864e5));

  return (
    <div className={`min-h-screen ${t.page} ${t.font}`}>
      <style>{CSS}</style>
      <Fireworks burst={burst} />

      {/* Màn hình thấp (laptop nhỏ) thì thanh trên không dính, để phần giữa không bị che */}
      <header className={`${t.bar} sticky top-0 z-40 [@media(max-height:700px)]:static`}>
        <div className="max-w-5xl mx-auto px-4 py-3 flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 mr-auto min-w-0">
            <span className={`hidden sm:inline ${kids ? 'text-2xl font-extrabold' : 'text-lg font-bold'}`}>{!kids && <Sparkles className="inline text-blue-600 mr-1" />}EnglishVui</span>
            <button onClick={onOpen} aria-label={`Người học: ${me.name}. Đổi người học hoặc xem xếp hạng`}
              className={`inline-flex items-center gap-1.5 min-w-0 pl-1 pr-3 py-1 font-bold ${kids ? 'rounded-full bg-white/25 hover:bg-white/35 text-lg' : 'rounded-lg border border-slate-200 hover:bg-slate-100 text-sm'}`}>
              <span className={kids ? 'text-3xl' : 'text-2xl'} aria-hidden="true">{me.avatar}</span><span className="truncate max-w-[8rem]">{me.name}</span>
            </button>
          </div>
          <div className="flex items-center gap-3 text-sm font-bold">
            <span className="inline-flex items-center gap-1" title="Điểm kinh nghiệm"><Star size={18} className={kids ? 'text-yellow-200 fill-yellow-200' : 'text-amber-500 fill-amber-500'} />{prog.xp} XP</span>
            <span className="inline-flex items-center gap-1" title="Chuỗi ngày học"><Flame size={18} className={kids ? 'text-orange-200' : 'text-orange-500'} />{streakAlive ? prog.streak : 0} ngày</span>
            <span className="hidden sm:inline">Lv. {level}</span>
          </div>
          {pwa && (
            <button onClick={installApp} className={`inline-flex items-center gap-1 px-3 py-1.5 text-sm font-semibold min-h-[36px] ${kids ? 'rounded-full bg-orange-400 text-white shadow-[0_3px_0_#c2410c]' : 'rounded-lg bg-blue-600 text-white hover:bg-blue-700'}`}>
              <Download size={16} />Cài app
            </button>
          )}
          <div className={`flex p-1 ${kids ? 'bg-sky-600/40 rounded-full' : 'bg-slate-100 rounded-lg'}`} role="radiogroup" aria-label="Chế độ học">
            {[['kids', 'Trẻ em', Baby], ['adults', 'Người lớn', Briefcase]].map(([m, label, Icon]) => (
              <button key={m} role="radio" aria-checked={prog.mode === m} onClick={() => { sfx.tap(); setProg(p => ({ ...p, mode: m })); }}
                className={`inline-flex items-center gap-1 px-3 py-1.5 text-sm font-semibold min-h-[36px] ${kids ? 'rounded-full' : 'rounded-md'} ${prog.mode === m ? (kids ? 'bg-white text-sky-600' : 'bg-white text-slate-900 shadow') : (kids ? 'text-white' : 'text-slate-500')}`}>
                <Icon size={16} />{label}
              </button>
            ))}
          </div>
        </div>
        <nav className="max-w-5xl mx-auto px-4 pb-3 flex gap-1 overflow-x-auto" aria-label="Hoạt động">
          {TABS.map(({ id, name, Icon }) => (
            <button key={id} onClick={() => setTab(id)} aria-current={tab === id ? 'page' : undefined}
              className={`${t.tab} ${tab === id ? t.tabOn : t.tabOff} inline-flex items-center gap-1.5 whitespace-nowrap`}><Icon size={kids ? 20 : 16} />{name}</button>
          ))}
        </nav>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-6 grid grid-cols-1 lg:grid-cols-[240px_minmax(0,1fr)] gap-6">
        <aside className="space-y-4">
          <div>
            <p className="text-sm font-semibold opacity-60 mb-2">{kids ? 'Chủ đề' : 'Ngữ cảnh'} ({topics.length})</p>
            {topics.length > 10 && (
              <input type="search" value={q} onChange={e => setQ(e.target.value)} placeholder="Tìm chủ đề hoặc từ…" aria-label="Tìm chủ đề hoặc từ"
                className={`w-full mb-2 px-3 py-2 border ${kids ? 'rounded-2xl border-sky-200' : 'rounded-lg border-slate-200'} bg-white text-sm`} />
            )}
            {!shown.length && <p className="text-sm opacity-60">Không tìm thấy.</p>}
            <div className="flex lg:flex-col gap-2 overflow-x-auto lg:max-h-[45vh] lg:overflow-y-auto pb-1">
              {shown.map(tp => (
                <button key={tp.id} onClick={() => tp.review ? startReview() : setTopicId(tp.id)} aria-pressed={tp.id === topic.id}
                  className={`shrink-0 inline-flex items-center gap-2 text-left ${kids ? 'rounded-2xl border-4 px-4 py-2 text-lg font-bold' : 'rounded-lg border px-3 py-2 text-sm font-medium'} ${tp.id === topic.id ? (kids ? 'border-orange-400 bg-orange-50' : 'border-slate-900 bg-white') : (kids ? 'border-transparent bg-white' : 'border-slate-200 bg-white hover:border-slate-400')}`}>
                  <span className={kids ? 'text-2xl' : 'text-lg'} aria-hidden="true">{tp.icon}</span>{tp.name}
                </button>
              ))}
            </div>
          </div>
          <div>
            {!topic.review && <p className="text-sm font-semibold opacity-60 mb-2">Cấp độ</p>}
            <div className="flex gap-2" role="radiogroup" aria-label="Cấp độ">
              {!topic.review && LEVELS.map((L, k) => byLv[k].length > 0 && (
                <button key={k} role="radio" aria-checked={lvl === k} onClick={() => { sfx.tap(); setProg(p => ({ ...p, lvl: k })); }}
                  className={`flex-1 px-2 py-2 font-bold ${kids ? 'rounded-2xl border-4 text-base' : 'rounded-lg border text-sm'} ${lvl === k ? (kids ? 'border-orange-400 bg-orange-50' : 'border-slate-900 bg-white') : (kids ? 'border-transparent bg-white' : 'border-slate-200 bg-white hover:border-slate-400')}`}>
                  {L.icon} {L.name} <span className="opacity-50 font-medium">{byLv[k].length}</span>
                </button>
              ))}
            </div>
          </div>
          <label className={`${t.card} p-4 block`}>
            <span className="text-sm font-semibold inline-flex items-center gap-1"><Gauge size={16} /> Tốc độ đọc: {rate.toFixed(1)}×</span>
            <input type="range" min="0.4" max="1.4" step="0.1" value={rate} onChange={e => setRate(+e.target.value)} className="w-full mt-2 accent-blue-600" />
            {!window.speechSynthesis && <span className="text-xs text-rose-600">Trình duyệt này không hỗ trợ đọc giọng nói.</span>}
          </label>
        </aside>

        <section className="min-w-0">
          <h1 className={`${t.h} mb-4`}>{TABS.find(x => x.id === tab).name}{tab !== 'badges' && tab !== 'grammar' && <span className="opacity-50 font-medium"> · {topic.name}{!topic.review && ` · ${LEVELS[lvl].name}`}</span>}</h1>
          <div key={`${topic.id}-${lvl}`}>{/* đổi chủ đề/cấp thì làm mới trò chơi, tránh chỉ số cũ vượt số từ */}
          {tab === 'cards' && <Flashcards {...props} />}
          {tab === 'speak' && <SpeechLab {...props} />}
          {tab === 'match' && <WordMatch {...props} />}
          {tab === 'listen' && <ListenPick {...props} />}
          {tab === 'build' && <SentenceBuilder {...props} />}
          </div>
          {tab === 'grammar' && <Grammar key={prog.mode} t={t} kids={kids} rate={rate} award={award} celebrate={celebrate} />}
          {tab === 'badges' && <Achievements prog={prog} t={t} kids={kids} bookmarks={bookmarks} toggleBookmark={toggleBookmark} />}
        </section>
      </main>

      {open && <Profiles t={t} kids={kids} {...profiles} />}
      {toast && (
        <div role="status" className={`fixed bottom-5 left-1/2 -translate-x-1/2 z-50 pop ${t.card} px-5 py-3 flex items-center gap-3`}>
          <span className="text-3xl" aria-hidden="true">{toast.e}</span>
          <div><p className="text-xs opacity-60">Huy hiệu mới!</p><p className="font-bold">{toast.name}</p></div>
        </div>
      )}
    </div>
  );
}
