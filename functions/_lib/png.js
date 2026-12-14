// Tiny dependency-free PNG card generator (1200x630) for link previews. Indexed colour + zlib via CompressionStream.
// Text uses a built-in 5x7 pixel font (capital letters, digits and common punctuation).

const G = {};
const def = (ch, rows) => { G[ch] = rows.map(r => r.split("").map(c => c === "#" ? 1 : 0)); };
const P = (s) => s.trim().split("\n").map(x => x.trim());
def("A", P(`.###.\n#...#\n#...#\n#####\n#...#\n#...#\n#...#`)); def("B", P(`####.\n#...#\n#...#\n####.\n#...#\n#...#\n####.`));
def("C", P(`.###.\n#...#\n#....\n#....\n#....\n#...#\n.###.`)); def("D", P(`####.\n#...#\n#...#\n#...#\n#...#\n#...#\n####.`));
def("E", P(`#####\n#....\n#....\n####.\n#....\n#....\n#####`)); def("F", P(`#####\n#....\n#....\n####.\n#....\n#....\n#....`));
def("G", P(`.###.\n#...#\n#....\n#.###\n#...#\n#...#\n.###.`)); def("H", P(`#...#\n#...#\n#...#\n#####\n#...#\n#...#\n#...#`));
def("I", P(`.###.\n..#..\n..#..\n..#..\n..#..\n..#..\n.###.`)); def("J", P(`..###\n...#.\n...#.\n...#.\n...#.\n#..#.\n.##..`));
def("K", P(`#...#\n#..#.\n#.#..\n##...\n#.#..\n#..#.\n#...#`)); def("L", P(`#....\n#....\n#....\n#....\n#....\n#....\n#####`));
def("M", P(`#...#\n##.##\n#.#.#\n#.#.#\n#...#\n#...#\n#...#`)); def("N", P(`#...#\n##..#\n#.#.#\n#..##\n#...#\n#...#\n#...#`));
def("O", P(`.###.\n#...#\n#...#\n#...#\n#...#\n#...#\n.###.`)); def("P", P(`####.\n#...#\n#...#\n####.\n#....\n#....\n#....`));
def("Q", P(`.###.\n#...#\n#...#\n#...#\n#.#.#\n#..#.\n.##.#`)); def("R", P(`####.\n#...#\n#...#\n####.\n#.#..\n#..#.\n#...#`));
def("S", P(`.####\n#....\n#....\n.###.\n....#\n....#\n####.`)); def("T", P(`#####\n..#..\n..#..\n..#..\n..#..\n..#..\n..#..`));
def("U", P(`#...#\n#...#\n#...#\n#...#\n#...#\n#...#\n.###.`)); def("V", P(`#...#\n#...#\n#...#\n#...#\n#...#\n.#.#.\n..#..`));
def("W", P(`#...#\n#...#\n#...#\n#.#.#\n#.#.#\n##.##\n#...#`)); def("X", P(`#...#\n#...#\n.#.#.\n..#..\n.#.#.\n#...#\n#...#`));
def("Y", P(`#...#\n#...#\n.#.#.\n..#..\n..#..\n..#..\n..#..`)); def("Z", P(`#####\n....#\n...#.\n..#..\n.#...\n#....\n#####`));
def("0", P(`.###.\n#...#\n#..##\n#.#.#\n##..#\n#...#\n.###.`)); def("1", P(`..#..\n.##..\n..#..\n..#..\n..#..\n..#..\n.###.`));
def("2", P(`.###.\n#...#\n....#\n...#.\n..#..\n.#...\n#####`)); def("3", P(`.###.\n#...#\n....#\n..##.\n....#\n#...#\n.###.`));
def("4", P(`...#.\n..##.\n.#.#.\n#..#.\n#####\n...#.\n...#.`)); def("5", P(`#####\n#....\n####.\n....#\n....#\n#...#\n.###.`));
def("6", P(`..##.\n.#...\n#....\n####.\n#...#\n#...#\n.###.`)); def("7", P(`#####\n....#\n...#.\n..#..\n.#...\n.#...\n.#...`));
def("8", P(`.###.\n#...#\n#...#\n.###.\n#...#\n#...#\n.###.`)); def("9", P(`.###.\n#...#\n#...#\n.####\n....#\n...#.\n.##..`));
def("%", P(`##...\n##..#\n...#.\n..#..\n.#...\n#..##\n...##`)); def(".", P(`.....\n.....\n.....\n.....\n.....\n.##..\n.##..`));
def(",", P(`.....\n.....\n.....\n.....\n.##..\n..#..\n.#...`)); def(":", P(`.....\n.##..\n.##..\n.....\n.##..\n.##..\n.....`));
def("-", P(`.....\n.....\n.....\n#####\n.....\n.....\n.....`)); def("!", P(`..#..\n..#..\n..#..\n..#..\n..#..\n.....\n..#..`));
def("?", P(`.###.\n#...#\n....#\n...#.\n..#..\n.....\n..#..`)); def("'", P(`..#..\n..#..\n.#...\n.....\n.....\n.....\n.....`));
def('"', P(`.#.#.\n.#.#.\n.....\n.....\n.....\n.....\n.....`)); def("/", P(`....#\n....#\n...#.\n..#..\n.#...\n#....\n#....`));
def("(", P(`...#.\n..#..\n.#...\n.#...\n.#...\n..#..\n...#.`)); def(")", P(`.#...\n..#..\n...#.\n...#.\n...#.\n..#..\n.#...`));
def("&", P(`.##..\n#..#.\n#.#..\n.#...\n#.#.#\n#..#.\n.##.#`)); def("+", P(`.....\n..#..\n..#..\n#####\n..#..\n..#..\n.....`));
def("#", P(`.#.#.\n.#.#.\n#####\n.#.#.\n#####\n.#.#.\n.#.#.`)); def("_", P(`.....\n.....\n.....\n.....\n.....\n.....\n#####`));
def(" ", P(`.....\n.....\n.....\n.....\n.....\n.....\n.....`));

const norm = s => String(s == null ? "" : s).normalize("NFD").replace(/[\u0300-\u036f]/g, "")
  .replace(/[’‘`´]/g, "'").replace(/[“”]/g, '"').replace(/[–—−·•|]/g, "-").replace(/\s+/g, " ").trim().toUpperCase()
  .split("").filter(c => G[c]).join("");
const textW = (s, k) => s.length ? s.length * 6 * k - k : 0;

function wrap(s, k, maxW, maxLines) {
  const words = norm(s).split(" ").filter(Boolean), lines = []; let cur = "";
  for (const w of words) { const t = cur ? cur + " " + w : w; if (textW(t, k) <= maxW) cur = t; else { if (cur) lines.push(cur); cur = w; } }
  if (cur) lines.push(cur);
  if (lines.length > maxLines) { const out = lines.slice(0, maxLines); let l = out[maxLines - 1]; while (l.length && textW(l + "...", k) > maxW) l = l.slice(0, -1); out[maxLines - 1] = l.trimEnd() + "..."; return out; }
  return lines;
}

const hex = h => /^#[0-9a-f]{6}$/i.test(h || "") ? [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)) : [91, 140, 255];
const mix = (a, b, t) => a.map((x, i) => Math.round(x + (b[i] - x) * t));

let CRC; const crc32 = buf => { if (!CRC) { CRC = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; CRC[n] = c >>> 0; } }
  let c = 0xFFFFFFFF; for (let i = 0; i < buf.length; i++) c = CRC[(c ^ buf[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
const u32 = n => new Uint8Array([n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255]);
const chunk = (type, data) => { const t = new TextEncoder().encode(type), body = new Uint8Array(4 + data.length); body.set(t, 0); body.set(data, 4);
  return [u32(data.length), body, u32(crc32(body))]; };
const concat = parts => { const n = parts.reduce((a, p) => a + p.length, 0), o = new Uint8Array(n); let k = 0; for (const p of parts) { o.set(p, k); k += p.length; } return o; };

async function deflate(bytes) {
  const cs = new CompressionStream("deflate"), w = cs.writable.getWriter(); w.write(bytes); w.close();
  return new Uint8Array(await new Response(cs.readable).arrayBuffer());
}

/* card({ kicker, title, pct, line, accent, site }) -> Uint8Array (PNG) */
export async function card({ kicker = "", title = "", pct = 0, line = "", accent = "#5b8cff", site = "" }) {
  const W = 1200, H = 630, A = hex(accent), GR = [46, 230, 160];
  const pal = [];   // 0 bg, 1 panel, 2 track, 3 text, 4 muted, 5 accent, 6 green, then 7..38 gradient (32 steps), 39..54 bg gradient
  const BG1 = [9, 12, 24], BG2 = mix(A, [9, 12, 24], 0.72);
  pal.push(BG1, [20, 27, 51], [38, 48, 79], [232, 236, 245], [154, 164, 184], A, GR);
  for (let i = 0; i < 32; i++) pal.push(mix(A, GR, i / 31));
  for (let i = 0; i < 16; i++) pal.push(mix(BG2, BG1, i / 15));
  const px = new Uint8Array(W * H);
  const rect = (x, y, w, h, c) => { x = Math.max(0, x | 0); y = Math.max(0, y | 0); const x2 = Math.min(W, (x + w) | 0), y2 = Math.min(H, (y + h) | 0); for (let j = y; j < y2; j++) px.fill(c, j * W + x, j * W + x2); };
  for (let y = 0; y < H; y++) px.fill(39 + Math.min(15, Math.floor((y / H) * 16)), y * W, (y + 1) * W);
  // soft diagonal glow in the top-right
  for (let y = 0; y < H; y++) for (let x = 760; x < W; x++) { const d = (x - 1200) ** 2 + (y - 0) ** 2; if (d < 420 ** 2) { const t = d / 420 ** 2; if (t < 0.5) px[y * W + x] = 39 + Math.min(15, Math.floor(t * 2 * 5)); } }
  const text = (s, x, y, k, c) => { s = norm(s); for (const ch of s) { const g = G[ch]; if (g) for (let r = 0; r < 7; r++) for (let q = 0; q < 5; q++) if (g[r][q]) rect(x + q * k, y + r * k, k, k, c); x += 6 * k; } };
  const textR = (s, xr, y, k, c) => text(s, xr - textW(norm(s), k), y, k, c);
  rect(0, 0, 14, H, 5); rect(14, 0, 4, H, 6);
  rect(60, 52, 8, 8, 6); text(kicker || site, 84, 46, 4, 4);
  let tk = 8, lines = [];   // pick the biggest title size that fits in 3 lines
  for (const k of [8, 7, 6, 5, 4]) { tk = k; lines = wrap(title, k, 640, 99); if (lines.length <= 3 && lines.every(l => textW(l, k) <= 640)) break; }
  if (lines.length > 3) lines = wrap(title, tk, 640, 3);
  lines.forEach((l, i) => text(l, 60, 130 + i * (tk * 9), tk, 3));
  // big percentage on the right
  const ps = String(Math.max(0, Math.min(100, Math.round(pct)))) + "%", k = ps.length > 3 ? 20 : 24;
  textR(ps, 1140, 120, k, 3);
  const bx = 60, by = 440, bw = 1080, bh = 56;
  rect(bx - 4, by - 4, bw + 8, bh + 8, 2); rect(bx, by, bw, bh, 1);
  const fw = Math.round(bw * Math.max(0, Math.min(100, pct)) / 100);
  for (let i = 0; i < fw; i += 6) rect(bx + i, by, Math.min(6, fw - i), bh, 7 + Math.min(31, Math.floor((i / bw) * 32)));
  if (line) text(line, 60, 518, 5, 4);
  if (site) textR(site, 1140, 580, 3, 4);
  // PNG
  const raw = new Uint8Array((W + 1) * H);
  for (let y = 0; y < H; y++) { raw[y * (W + 1)] = 0; raw.set(px.subarray(y * W, (y + 1) * W), y * (W + 1) + 1); }
  const ihdr = concat([u32(W), u32(H), new Uint8Array([8, 3, 0, 0, 0])]);
  const plte = new Uint8Array(pal.length * 3); pal.forEach((c, i) => plte.set(c, i * 3));
  const idat = await deflate(raw);
  return concat([new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]), ...chunk("IHDR", ihdr), ...chunk("PLTE", plte), ...chunk("IDAT", idat), ...chunk("IEND", new Uint8Array(0))]);
}
