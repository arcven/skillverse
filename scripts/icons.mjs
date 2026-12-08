import { deflateSync } from "node:zlib";

const rgba = hex => [0, 2, 4].map(index => parseInt(hex.slice(index, index + 2), 16));
const colors = { background: rgba("10152a"), tile: rgba("211a41"), purple: rgba("a78bfa"),
  cyan: rgba("91ecfe"), orbit: rgba("c4b5fd"), green: rgba("34d399") };

const hexagon = [[96,40], [144,67], [144,125], [96,152], [48,125], [48,67], [96,40]];
const cube = [[96,58], [128,77], [96,96], [64,77], [96,58]];
const faces = [[128,77], [128,114], [96,133], [64,114], [64,77]];
const ellipse = Array.from({length: 70}, (_, index) => {
  const angle = index / 69 * Math.PI * 2, roll = -.32;
  const x = 72 * Math.cos(angle), y = 20 * Math.sin(angle);
  return [96 + x * Math.cos(roll) - y * Math.sin(roll), 108 + x * Math.sin(roll) + y * Math.cos(roll)];
});

function nearSegment(x, y, [ax, ay], [bx, by], thickness) {
  const dx = bx - ax, dy = by - ay;
  const amount = Math.max(0, Math.min(1, ((x-ax)*dx + (y-ay)*dy) / (dx*dx + dy*dy)));
  return (x - ax - amount * dx) ** 2 + (y - ay - amount * dy) ** 2 < thickness ** 2;
}
const nearLine = (x, y, points, width) => points.some((point, index) => index && nearSegment(x, y, points[index-1], point, width));
function pixel(inputX, inputY) {
  const x = inputX, y = inputY;
  if ((x-146) ** 2 + (y-66) ** 2 <= 43) return colors.green;
  if (x < 20 || x > 172 || y < 35 || y > 157) return colors.background;
  if (nearLine(x, y, faces, 2.4) || nearLine(x, y, cube, 2.4) ||
      nearSegment(x, y, [96,96], [96,133], 2.4)) return colors.cyan;
  if (nearLine(x, y, hexagon, 2.7)) return colors.purple;
  if ((x > 140 || x < 51 || y > 124) && nearLine(x, y, ellipse, 1.8)) return colors.orbit;
  const edge = Math.abs(x - 96);
  if (edge < 48 && y > 40 + edge * .56 && y < 152 - edge * .56) return colors.tile;
  return colors.background;
}

const crcTable = Array.from({ length: 256 }, (_, i) => {
  let crc = i;
  for (let bit = 0; bit < 8; bit++) crc = crc & 1 ? 0xedb88320 ^ (crc >>> 1) : crc >>> 1;
  return crc >>> 0;
});
function chunk(type, data) {
  const name = Buffer.from(type);
  const frame = Buffer.alloc(data.length + 12);
  frame.writeUInt32BE(data.length);
  name.copy(frame, 4);
  data.copy(frame, 8);
  let crc = 0xffffffff;
  for (const byte of frame.subarray(4, -4)) crc = crcTable[(crc ^ byte) & 255] ^ (crc >>> 8);
  frame.writeUInt32BE((crc ^ 0xffffffff) >>> 0, frame.length - 4);
  return frame;
}

export function pwaIcon(size) {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header[8] = 8;
  header[9] = 2;
  const bitmap = Buffer.alloc((size * 3 + 1) * size);
  const ratio = 192 / size;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const x0 = x * ratio, y0 = y * ratio;
    const samples = [pixel(x0+.25*ratio, y0+.25*ratio), pixel(x0+.75*ratio, y0+.25*ratio),
      pixel(x0+.25*ratio, y0+.75*ratio), pixel(x0+.75*ratio, y0+.75*ratio)];
    for (let channel = 0; channel < 3; channel++) bitmap[y * (size * 3 + 1) + 1 + x * 3 + channel] =
      Math.round(samples.reduce((sum, sample) => sum + sample[channel], 0) / samples.length);
  }
  return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]), chunk("IHDR", header),
    chunk("IDAT", deflateSync(bitmap)), chunk("IEND", Buffer.alloc(0))]);
}
