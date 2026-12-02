import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Volume2, RotateCw, ChevronLeft, ChevronRight, Flame, Trophy, Layers, Puzzle, Headphones, Shuffle, Award, Baby, Briefcase, Check, X, Sparkles, Gauge, RefreshCw, Star, Download } from 'lucide-react';

/* ---------- Dữ liệu bài học ---------- */
const W = (e, w, ipa, vi, ex, exVi) => ({ e, w, ipa, vi, ex, exVi });

const DATA = {
  kids: [
    { id: 'animals', name: 'Động vật', icon: '🦁', words: [
      W('🐱', 'cat', '/kæt/', 'con mèo', 'The cat is sleeping on the sofa.', 'Con mèo đang ngủ trên ghế sô-pha.'),
      W('🐶', 'dog', '/dɔːɡ/', 'con chó', 'My dog likes to run.', 'Con chó của tớ thích chạy.'),
      W('🐘', 'elephant', '/ˈɛləfənt/', 'con voi', 'The elephant has a long nose.', 'Con voi có cái vòi dài.'),
      W('🦁', 'lion', '/ˈlaɪən/', 'sư tử', 'The lion is very strong.', 'Sư tử rất khỏe.'),
      W('🐰', 'rabbit', '/ˈræbɪt/', 'con thỏ', 'The rabbit eats carrots.', 'Con thỏ ăn cà rốt.'),
      W('🐟', 'fish', '/fɪʃ/', 'con cá', 'The fish can swim fast.', 'Con cá bơi rất nhanh.'),
      W('🐦', 'bird', '/bɜːrd/', 'con chim', 'A bird is singing in the tree.', 'Một chú chim đang hót trên cây.'),
      W('🐵', 'monkey', '/ˈmʌŋki/', 'con khỉ', 'The monkey loves bananas.', 'Con khỉ rất thích chuối.'),
    ] },
    { id: 'colors', name: 'Màu sắc', icon: '🌈', words: [
      W('🔴', 'red', '/rɛd/', 'màu đỏ', 'The apple is red.', 'Quả táo màu đỏ.'),
      W('🔵', 'blue', '/bluː/', 'màu xanh dương', 'The sky is blue.', 'Bầu trời màu xanh.'),
      W('🟢', 'green', '/ɡriːn/', 'màu xanh lá', 'The grass is green.', 'Cỏ màu xanh lá.'),
      W('🟡', 'yellow', '/ˈjɛloʊ/', 'màu vàng', 'The sun is yellow.', 'Mặt trời màu vàng.'),
      W('🟠', 'orange', '/ˈɔːrɪndʒ/', 'màu cam', 'I have an orange ball.', 'Tớ có một quả bóng màu cam.'),
      W('🟣', 'purple', '/ˈpɜːrpəl/', 'màu tím', 'She likes purple flowers.', 'Bạn ấy thích hoa màu tím.'),
      W('⚫', 'black', '/blæk/', 'màu đen', 'My cat is black.', 'Con mèo của tớ màu đen.'),
      W('⚪', 'white', '/waɪt/', 'màu trắng', 'The snow is white.', 'Tuyết màu trắng.'),
    ] },
    { id: 'toys', name: 'Đồ chơi', icon: '🧸', words: [
      W('⚽', 'ball', '/bɔːl/', 'quả bóng', "Let's play with the ball.", 'Cùng chơi bóng nào.'),
      W('🧸', 'teddy bear', '/ˈtɛdi bɛr/', 'gấu bông', 'I hug my teddy bear.', 'Tớ ôm gấu bông của tớ.'),
      W('🪁', 'kite', '/kaɪt/', 'con diều', 'We fly a kite in the park.', 'Chúng tớ thả diều ở công viên.'),
      W('🤖', 'robot', '/ˈroʊbɑːt/', 'người máy', 'My robot can dance.', 'Người máy của tớ biết nhảy.'),
      W('🧱', 'blocks', '/blɑːks/', 'khối xếp hình', 'I build a tower with blocks.', 'Tớ xây tháp bằng khối xếp hình.'),
      W('🧩', 'puzzle', '/ˈpʌzəl/', 'trò ghép hình', 'This puzzle is fun.', 'Trò ghép hình này vui quá.'),
      W('🪀', 'yo-yo', '/ˈjoʊjoʊ/', 'con quay yo-yo', 'Can you play with a yo-yo?', 'Bạn có biết chơi yo-yo không?'),
      W('🥁', 'drum', '/drʌm/', 'cái trống', 'He plays the drum.', 'Bạn ấy chơi trống.'),
    ] },
    { id: 'school', name: 'Trường học', icon: '🏫', words: [
      W('📕', 'book', '/bʊk/', 'quyển sách', 'I read a book every day.', 'Ngày nào tớ cũng đọc sách.'),
      W('✏️', 'pencil', '/ˈpɛnsəl/', 'bút chì', 'Can I borrow your pencil?', 'Cho tớ mượn bút chì nhé?'),
      W('👩‍🏫', 'teacher', '/ˈtiːtʃər/', 'giáo viên', 'My teacher is very kind.', 'Cô giáo của tớ rất hiền.'),
      W('🎒', 'bag', '/bæɡ/', 'cặp sách', 'My bag is heavy.', 'Cặp sách của tớ nặng quá.'),
      W('📏', 'ruler', '/ˈruːlər/', 'thước kẻ', 'I draw a line with a ruler.', 'Tớ kẻ đường thẳng bằng thước.'),
      W('✂️', 'scissors', '/ˈsɪzərz/', 'cái kéo', 'Be careful with the scissors.', 'Cẩn thận với cái kéo nhé.'),
      W('⏰', 'clock', '/klɑːk/', 'đồng hồ', 'The clock is on the wall.', 'Đồng hồ treo trên tường.'),
      W('💻', 'computer', '/kəmˈpjuːtər/', 'máy tính', 'We use a computer in class.', 'Chúng tớ dùng máy tính trong lớp.'),
    ] },
  ],
  adults: [
    { id: 'work', name: 'Công việc', icon: '💼', words: [
      W('📅', 'deadline', '/ˈdɛdlaɪn/', 'hạn chót', 'We need to meet the deadline by Friday.', 'Chúng ta cần kịp hạn chót trước thứ Sáu.'),
      W('🗓️', 'schedule a meeting', '/ˈskɛdʒuːl ə ˈmiːtɪŋ/', 'sắp xếp cuộc họp', 'Can we schedule a meeting for next Monday?', 'Mình có thể hẹn họp vào thứ Hai tới không?'),
      W('📨', 'follow up', '/ˈfɑːloʊ ʌp/', 'liên hệ lại, theo dõi tiếp', 'I will follow up with the client tomorrow.', 'Tôi sẽ liên hệ lại với khách hàng vào ngày mai.'),
      W('🤝', 'on the same page', '/ɑːn ðə seɪm peɪdʒ/', 'hiểu ý nhau, cùng quan điểm', "Let's make sure we are on the same page.", 'Hãy chắc rằng chúng ta hiểu ý nhau.'),
      W('📞', 'touch base', '/tʌtʃ beɪs/', 'trao đổi nhanh', "Let's touch base after lunch.", 'Trao đổi nhanh sau bữa trưa nhé.'),
      W('📊', 'workload', '/ˈwɜːrkloʊd/', 'khối lượng công việc', 'My workload is heavy this week.', 'Tuần này tôi nhiều việc quá.'),
      W('🚀', 'take the lead', '/teɪk ðə liːd/', 'dẫn dắt, chủ trì', 'She will take the lead on this project.', 'Cô ấy sẽ dẫn dắt dự án này.'),
      W('↩️', 'get back to you', '/ɡɛt bæk tə juː/', 'phản hồi lại bạn', "I'll get back to you by email.", 'Tôi sẽ phản hồi bạn qua email.'),
    ] },
    { id: 'travel', name: 'Du lịch', icon: '✈️', words: [
      W('🛄', 'check in', '/tʃɛk ɪn/', 'làm thủ tục', 'We need to check in two hours early.', 'Chúng ta cần làm thủ tục sớm hai tiếng.'),
      W('🎫', 'boarding pass', '/ˈbɔːrdɪŋ pæs/', 'thẻ lên máy bay', 'Please show your boarding pass at the gate.', 'Vui lòng xuất trình thẻ lên máy bay tại cửa.'),
      W('🔁', 'round trip', '/raʊnd trɪp/', 'khứ hồi', 'I booked a round trip ticket to Da Nang.', 'Tôi đã đặt vé khứ hồi đi Đà Nẵng.'),
      W('🏨', 'book a room', '/bʊk ə ruːm/', 'đặt phòng', 'I would like to book a room for two nights.', 'Tôi muốn đặt phòng hai đêm.'),
      W('🗺️', 'sightseeing', '/ˈsaɪtsiːɪŋ/', 'tham quan', 'We went sightseeing in the old town.', 'Chúng tôi đi tham quan phố cổ.'),
      W('⏳', 'delayed', '/dɪˈleɪd/', 'bị hoãn', 'Our flight was delayed by an hour.', 'Chuyến bay của chúng tôi bị hoãn một tiếng.'),
      W('💱', 'currency exchange', '/ˈkɜːrənsi ɪksˈtʃeɪndʒ/', 'quầy đổi tiền', 'Where is the nearest currency exchange?', 'Quầy đổi tiền gần nhất ở đâu?'),
      W('🧳', 'luggage', '/ˈlʌɡɪdʒ/', 'hành lý', 'My luggage is too heavy.', 'Hành lý của tôi nặng quá.'),
    ] },
    { id: 'daily', name: 'Đời sống', icon: '🏠', words: [
      W('☕', 'grab a coffee', '/ɡræb ə ˈkɔːfi/', 'đi uống cà phê', 'Do you want to grab a coffee later?', 'Lát nữa đi uống cà phê không?'),
      W('🛒', 'run errands', '/rʌn ˈɛrəndz/', 'đi lo việc vặt', 'I have to run some errands this afternoon.', 'Chiều nay tôi phải đi lo vài việc vặt.'),
      W('🚇', 'commute', '/kəˈmjuːt/', 'quãng đường đi làm', 'My commute takes forty minutes.', 'Tôi mất bốn mươi phút để đi làm.'),
      W('💬', 'catch up', '/kætʃ ʌp/', 'hàn huyên, cập nhật tin', "Let's catch up this weekend.", 'Cuối tuần này gặp nhau hàn huyên nhé.'),
      W('🏋️', 'work out', '/wɜːrk aʊt/', 'tập thể dục', 'I work out three times a week.', 'Tôi tập thể dục ba lần một tuần.'),
      W('😌', 'take it easy', '/teɪk ɪt ˈiːzi/', 'thư giãn, bình tĩnh', 'Take it easy, everything will be fine.', 'Bình tĩnh nào, mọi chuyện sẽ ổn thôi.'),
      W('👍', 'no worries', '/noʊ ˈwɜːriz/', 'không sao đâu', 'No worries, I can help you.', 'Không sao đâu, tôi giúp bạn được.'),
      W('🛏️', 'sleep in', '/sliːp ɪn/', 'ngủ nướng', 'I like to sleep in on Sundays.', 'Tôi thích ngủ nướng vào Chủ nhật.'),
    ] },
  ],
};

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
];

const PRAISE = ['Great job!', 'Awesome!', 'Well done!', 'Super!', 'You did it!'];

/* ---------- Tiện ích ---------- */
const shuffle = a => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const pickOne = a => a[Math.floor(Math.random() * a.length)];
const dayKey = (d = new Date()) => d.toDateString();
const load = () => { try { return JSON.parse(localStorage.getItem('ev-progress')) || null; } catch { return null; } };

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
  } catch { /* trình duyệt không hỗ trợ Web Audio: bỏ qua hiệu ứng */ }
}
const sfx = {
  ok: () => { tone(660, 0, 0.12); tone(880, 0.1, 0.2); },
  bad: () => tone(180, 0, 0.3, 'square', 0.06),
  flip: () => tone(520, 0, 0.06, 'triangle', 0.08),
  tap: () => tone(400, 0, 0.05, 'triangle', 0.06),
  win: () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.11, 0.3, 'triangle', 0.12)),
  badge: () => [784, 988, 1175].forEach((f, i) => tone(f, i * 0.09, 0.25)),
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
@media (prefers-reduced-motion: reduce){.shake,.pop{animation:none}*{transition:none!important}}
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
      className={`${kids ? 'w-14 h-14 bg-sky-400 text-white shadow-[0_4px_0_#0284c7]' : 'w-11 h-11 bg-blue-50 text-blue-600 hover:bg-blue-100'} rounded-full inline-flex items-center justify-center shrink-0`}>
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
function Flashcards({ words, t, kids, rate, award }) {
  const [i, setI] = useState(0);
  const [flip, setFlip] = useState(false);
  const seen = useRef(new Set());
  useEffect(() => { setI(0); setFlip(false); }, [words]);
  const w = words[i];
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
      <div className="w-full max-w-md flex items-center gap-3 text-sm font-semibold opacity-80">
        <span className="whitespace-nowrap">{i + 1}/{words.length}</span><Bar value={(i + 1) / words.length} t={t} label="Tiến độ thẻ" />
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
      <div className="flex gap-3">
        <button className={`${t.ghost} inline-flex items-center gap-1`} onClick={() => go(-1)} aria-label="Thẻ trước"><ChevronLeft size={20} /> Trước</button>
        <button className={`${t.btn} inline-flex items-center gap-1`} onClick={() => go(1)} aria-label="Thẻ sau">Sau <ChevronRight size={20} /></button>
      </div>
    </div>
  );
}

/* ---------- 2. Ghép cặp ---------- */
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

/* ---------- 3. Nghe & chọn ---------- */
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

/* ---------- 4. Xếp chữ thành câu ---------- */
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

/* ---------- 5. Thành tích ---------- */
function Achievements({ prog, t, kids }) {
  const level = Math.floor(prog.xp / 100) + 1;
  const rows = [['Thẻ đã lật', prog.stats.cards], ['Lượt ghép xong', prog.stats.match], ['Nghe đúng', prog.stats.listen], ['Câu xếp đúng', prog.stats.sentences]];
  return (
    <div className="space-y-6">
      <div className={`${t.card} p-6 grid sm:grid-cols-3 gap-6 items-center`}>
        <div>
          <p className="opacity-60 text-sm">Cấp độ</p>
          <p className={`${t.h} ${t.accent}`}>Lv. {level}</p>
          <div className="mt-2"><Bar value={(prog.xp % 100) / 100} t={t} label="Tiến độ lên cấp" /></div>
          <p className="text-sm opacity-60 mt-1">{100 - (prog.xp % 100)} XP nữa để lên cấp {level + 1}</p>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:col-span-2">
          {rows.map(([k, v]) => <div key={k} className={`${kids ? 'bg-sky-50 rounded-2xl' : 'bg-slate-50 rounded-lg'} p-3`}><p className="text-xs opacity-60">{k}</p><p className="text-2xl font-bold">{v}</p></div>)}
        </div>
      </div>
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
    </div>
  );
}

/* ---------- Ứng dụng ---------- */
const TABS = [
  { id: 'cards', name: 'Flashcard', Icon: Layers },
  { id: 'match', name: 'Ghép cặp', Icon: Puzzle },
  { id: 'listen', name: 'Nghe & Chọn', Icon: Headphones },
  { id: 'build', name: 'Xếp câu', Icon: Shuffle },
  { id: 'badges', name: 'Thành tích', Icon: Award },
];
const EMPTY = { mode: 'kids', xp: 0, streak: 0, last: null, stats: { cards: 0, match: 0, listen: 0, sentences: 0 } };

export default function App() {
  const [prog, setProg] = useState(() => ({ ...EMPTY, ...load() }));
  const kids = prog.mode === 'kids';
  const t = THEMES[prog.mode];
  const topics = DATA[prog.mode];
  const [topicId, setTopicId] = useState(topics[0].id);
  const topic = topics.find(x => x.id === topicId) || topics[0];
  const [tab, setTab] = useState('cards');
  const [rate, setRate] = useState(kids ? 0.7 : 1);
  const [burst, setBurst] = useState(0);
  const [toast, setToast] = useState(null);
  // Cài thành app máy tính qua Claude desktop; ngoài Claude thì window.claude không có và nút bị ẩn.
  const [desk, setDesk] = useState(null);
  const [inst, setInst] = useState(null);
  useEffect(() => {
    let on = true;
    window.claude?.use?.('desktop').then(async d => {
      if (!on || !d?.install || d.fs) return; // d.fs có nghĩa là đang chạy bên trong app rồi
      setDesk(d); setInst(await d.install.state());
    }).catch(() => {});
    // Bản web (PWA): Chrome/Edge trên Android và laptop báo có thể cài
    const onPrompt = e => { e.preventDefault(); setPwa(e); };
    const onInstalled = () => setPwa(null);
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => { on = false; window.removeEventListener('beforeinstallprompt', onPrompt); window.removeEventListener('appinstalled', onInstalled); };
  }, []);
  const [pwa, setPwa] = useState(null);
  const installApp = async () => {
    try {
      if (pwa) { await pwa.prompt(); setPwa(null); return; }
      if (inst === 'installed') return desk.install.open?.();
      await desk.install.request(); setInst(await desk.install.state());
    } catch { /* người dùng hủy cài đặt */ }
  };
  const earned = useRef(new Set(BADGES.filter(b => b.ok(prog)).map(b => b.id)));

  useEffect(() => { try { localStorage.setItem('ev-progress', JSON.stringify(prog)); } catch { /* bộ nhớ bị chặn: vẫn chạy bình thường */ } }, [prog]);
  useEffect(() => { setTopicId(DATA[prog.mode][0].id); setRate(prog.mode === 'kids' ? 0.7 : 1); }, [prog.mode]);
  useEffect(() => {
    const fresh = BADGES.filter(b => b.ok(prog) && !earned.current.has(b.id));
    if (!fresh.length) return;
    fresh.forEach(b => earned.current.add(b.id));
    sfx.badge(); setToast(fresh[0]);
    const id = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(id);
  }, [prog]);
  // Lấy danh sách giọng sớm (Chrome nạp giọng bất đồng bộ)
  useEffect(() => { window.speechSynthesis && window.speechSynthesis.getVoices(); }, []);

  const award = (xp, stat) => setProg(p => {
    const today = dayKey(), yest = dayKey(new Date(Date.now() - 864e5));
    const streak = p.last === today ? p.streak : p.last === yest ? p.streak + 1 : 1;
    return { ...p, xp: p.xp + xp, streak, last: today, stats: { ...p.stats, [stat]: p.stats[stat] + 1 } };
  });
  const celebrate = () => { setBurst(b => b + 1); sfx.win(); if (kids) setTimeout(() => speak('Excellent! You are a star!', rate), 400); };
  const props = { words: topic.words, t, kids, rate, award, celebrate };
  const level = Math.floor(prog.xp / 100) + 1;
  const streakAlive = prog.last === dayKey() || prog.last === dayKey(new Date(Date.now() - 864e5));

  return (
    <div className={`min-h-screen ${t.page} ${t.font}`}>
      <style>{CSS}</style>
      <Fireworks burst={burst} />

      <header className={`${t.bar} sticky top-0 z-40`}>
        <div className="max-w-5xl mx-auto px-4 py-3 flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 mr-auto">
            <span className={`${kids ? 'text-3xl' : 'text-2xl'}`} aria-hidden="true">{kids ? '🦉' : <Sparkles className="text-blue-600" />}</span>
            <span className={`${kids ? 'text-2xl font-extrabold' : 'text-lg font-bold'}`}>EnglishVui</span>
          </div>
          <div className="flex items-center gap-3 text-sm font-bold">
            <span className="inline-flex items-center gap-1" title="Điểm kinh nghiệm"><Star size={18} className={kids ? 'text-yellow-200 fill-yellow-200' : 'text-amber-500 fill-amber-500'} />{prog.xp} XP</span>
            <span className="inline-flex items-center gap-1" title="Chuỗi ngày học"><Flame size={18} className={kids ? 'text-orange-200' : 'text-orange-500'} />{streakAlive ? prog.streak : 0} ngày</span>
            <span className="hidden sm:inline">Lv. {level}</span>
          </div>
          {(pwa || inst === 'available' || (inst === 'installed' && desk?.install.open)) && (
            <button onClick={installApp} className={`inline-flex items-center gap-1 px-3 py-1.5 text-sm font-semibold min-h-[36px] ${kids ? 'rounded-full bg-orange-400 text-white shadow-[0_3px_0_#c2410c]' : 'rounded-lg bg-blue-600 text-white hover:bg-blue-700'}`}>
              <Download size={16} />{!pwa && inst === 'installed' ? 'Mở app' : 'Cài app'}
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

      <main className="max-w-5xl mx-auto px-4 py-6 grid lg:grid-cols-[240px_minmax(0,1fr)] gap-6">
        <aside className="space-y-4">
          <div>
            <p className="text-sm font-semibold opacity-60 mb-2">{kids ? 'Chủ đề' : 'Ngữ cảnh'}</p>
            <div className="flex lg:flex-col gap-2 overflow-x-auto pb-1">
              {topics.map(tp => (
                <button key={tp.id} onClick={() => setTopicId(tp.id)} aria-pressed={tp.id === topic.id}
                  className={`shrink-0 inline-flex items-center gap-2 text-left ${kids ? 'rounded-2xl border-4 px-4 py-2 text-lg font-bold' : 'rounded-lg border px-3 py-2 text-sm font-medium'} ${tp.id === topic.id ? (kids ? 'border-orange-400 bg-orange-50' : 'border-slate-900 bg-white') : (kids ? 'border-transparent bg-white' : 'border-slate-200 bg-white hover:border-slate-400')}`}>
                  <span className={kids ? 'text-2xl' : 'text-lg'} aria-hidden="true">{tp.icon}</span>{tp.name}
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
          <h1 className={`${t.h} mb-4`}>{TABS.find(x => x.id === tab).name}{tab !== 'badges' && <span className="opacity-50 font-medium"> · {topic.name}</span>}</h1>
          {tab === 'cards' && <Flashcards {...props} />}
          {tab === 'match' && <WordMatch {...props} />}
          {tab === 'listen' && <ListenPick {...props} />}
          {tab === 'build' && <SentenceBuilder {...props} />}
          {tab === 'badges' && <Achievements prog={prog} t={t} kids={kids} />}
        </section>
      </main>

      {toast && (
        <div role="status" className={`fixed bottom-5 left-1/2 -translate-x-1/2 z-50 pop ${t.card} px-5 py-3 flex items-center gap-3`}>
          <span className="text-3xl" aria-hidden="true">{toast.e}</span>
          <div><p className="text-xs opacity-60">Huy hiệu mới!</p><p className="font-bold">{toast.name}</p></div>
        </div>
      )}
    </div>
  );
}
