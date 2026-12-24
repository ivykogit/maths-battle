// Generates the PWA PNG icons into public/ using only Node built-ins (no image dependencies).
// Run with: npm.cmd run icons
import { writeFileSync, mkdirSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const BG = [79, 70, 229]; // indigo-600
const FG = [255, 255, 255];
const ACCENT = [251, 191, 36]; // amber-400

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

function encodePng(size, rgba) {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header[8] = 8; // bit depth
  header[9] = 6; // RGBA
  const raw = Buffer.alloc((size * 4 + 1) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0;
    rgba.copy(raw, y * (size * 4 + 1) + 1, y * size * 4, (y + 1) * size * 4);
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

const rect = (x, y, cx, cy, hw, hh) => Math.abs(x - cx) <= hw && Math.abs(y - cy) <= hh;
const disc = (x, y, cx, cy, r) => (x - cx) ** 2 + (y - cy) ** 2 <= r * r;
const bar = (x, y, cx, cy, half, thick, dir) => {
  const u = (x - cx) * dir[0] + (y - cy) * dir[1];
  const v = -(x - cx) * dir[1] + (y - cy) * dir[0];
  return Math.abs(u) <= half && Math.abs(v) <= thick;
};
const D = Math.SQRT1_2;

/** Returns the colour at a point in the 0..1 symbol square, or null for background. */
function symbol(x, y) {
  const t = 0.045;
  const h = 0.14;
  if (rect(x, y, 0.28, 0.28, h, t) || rect(x, y, 0.28, 0.28, t, h)) return FG; // plus
  if (rect(x, y, 0.72, 0.28, h, t)) return FG; // minus
  if (bar(x, y, 0.28, 0.72, h * 1.2, t, [D, D]) || bar(x, y, 0.28, 0.72, h * 1.2, t, [D, -D])) return ACCENT; // times
  if (rect(x, y, 0.72, 0.72, h, t) || disc(x, y, 0.72, 0.6, 0.045) || disc(x, y, 0.72, 0.84, 0.045)) return FG; // divide
  return null;
}

function roundedSquare(x, y, r) {
  const qx = Math.max(Math.abs(x - 0.5) - (0.5 - r), 0);
  const qy = Math.max(Math.abs(y - 0.5) - (0.5 - r), 0);
  return qx * qx + qy * qy <= r * r;
}

function render(size, { maskable, rounded }) {
  const rgba = Buffer.alloc(size * size * 4);
  const ss = 4;
  const symbolScale = maskable ? 0.6 : 0.78;
  const offset = (1 - symbolScale) / 2;
  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      let r = 0;
      let g = 0;
      let b = 0;
      let a = 0;
      for (let sy = 0; sy < ss; sy++) {
        for (let sx = 0; sx < ss; sx++) {
          const x = (px + (sx + 0.5) / ss) / size;
          const y = (py + (sy + 0.5) / ss) / size;
          if (rounded && !roundedSquare(x, y, 0.22)) continue;
          const c = symbol((x - offset) / symbolScale, (y - offset) / symbolScale) ?? BG;
          r += c[0];
          g += c[1];
          b += c[2];
          a += 1;
        }
      }
      const i = (py * size + px) * 4;
      const n = ss * ss;
      rgba[i] = a ? Math.round(r / a) : 0;
      rgba[i + 1] = a ? Math.round(g / a) : 0;
      rgba[i + 2] = a ? Math.round(b / a) : 0;
      rgba[i + 3] = Math.round((a / n) * 255);
    }
  }
  return encodePng(size, rgba);
}

mkdirSync('public', { recursive: true });
const outputs = [
  ['pwa-192x192.png', 192, { maskable: false, rounded: true }],
  ['pwa-512x512.png', 512, { maskable: false, rounded: true }],
  ['maskable-512x512.png', 512, { maskable: true, rounded: false }],
  ['apple-touch-icon.png', 180, { maskable: false, rounded: false }],
];
for (const [name, size, opts] of outputs) {
  writeFileSync(`public/${name}`, render(size, opts));
  console.log(`wrote public/${name}`);
}
