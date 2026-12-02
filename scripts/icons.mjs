// Vẽ icon app (cú mèo trên nền xanh) ra các file PNG mà PWA, iPhone và Android cần.
import sharp from 'sharp';
import { mkdirSync, existsSync, readdirSync, writeFileSync, renameSync } from 'node:fs';

const owl = full => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
<rect width="512" height="512" rx="${full ? 0 : 112}" fill="#38bdf8"/>
<g transform="translate(256 262) scale(${full ? 0.72 : 0.9})">
  <path d="M-130 -70 L-150 -175 L-60 -115 Z M130 -70 L150 -175 L60 -115 Z" fill="#f97316"/>
  <ellipse cx="0" cy="40" rx="150" ry="160" fill="#f97316"/>
  <ellipse cx="0" cy="95" rx="98" ry="95" fill="#fed7aa"/>
  <circle cx="-62" cy="-30" r="62" fill="#fff"/><circle cx="62" cy="-30" r="62" fill="#fff"/>
  <circle cx="-55" cy="-25" r="28" fill="#1e293b"/><circle cx="55" cy="-25" r="28" fill="#1e293b"/>
  <circle cx="-46" cy="-35" r="9" fill="#fff"/><circle cx="64" cy="-35" r="9" fill="#fff"/>
  <path d="M-22 20 L22 20 L0 52 Z" fill="#facc15"/>
  <text x="0" y="150" font-family="Arial, sans-serif" font-weight="900" font-size="80" text-anchor="middle" fill="#9a3412">ABC</text>
</g></svg>`;

sharp.cache(false); // Windows: không giữ file đang đọc để còn ghi đè
mkdirSync('public', { recursive: true });
mkdirSync('resources', { recursive: true });
const out = [
  ['public/icon-192.png', 192, false],
  ['public/icon-512.png', 512, false],
  ['public/icon-maskable-512.png', 512, true],
  ['public/apple-touch-icon.png', 180, true],
  ['resources/icon-android.png', 432, true],
];
for (const [file, size, full] of out) await sharp(Buffer.from(owl(full))).resize(size, size).png().toFile(file);
console.log('Đã tạo:', out.map(o => o[0]).join(', '));

// Android (sau `npx cap add android`): icon launcher, icon thích ứng và màn hình chờ.
const res = 'android/app/src/main/res';
if (existsSync(res)) {
  const dens = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };
  for (const [d, k] of Object.entries(dens)) {
    const dir = `${res}/mipmap-${d}`;
    await sharp(Buffer.from(owl(false))).resize(48 * k, 48 * k).png().toFile(`${dir}/ic_launcher.png`);
    await sharp(Buffer.from(owl(false))).resize(48 * k, 48 * k).png().toFile(`${dir}/ic_launcher_round.png`);
    await sharp(Buffer.from(owl(true))).resize(108 * k, 108 * k).png().toFile(`${dir}/ic_launcher_foreground.png`);
  }
  writeFileSync(`${res}/values/ic_launcher_background.xml`, '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#38BDF8</color>\n</resources>\n');
  for (const dir of readdirSync(res).filter(d => d.startsWith('drawable'))) {
    const f = `${res}/${dir}/splash.png`;
    if (!existsSync(f)) continue;
    const { width, height } = await sharp(f).metadata();
    const s = Math.round(Math.min(width, height) * 0.45);
    const logo = await sharp(Buffer.from(owl(true))).resize(s, s).png().toBuffer();
    await sharp({ create: { width, height, channels: 4, background: '#38bdf8' } }).composite([{ input: logo, gravity: 'center' }]).png().toFile(f + '.tmp');
    renameSync(f + '.tmp', f);
  }
  console.log('Đã cập nhật icon và màn hình chờ Android');
}
