import { deflateSync } from 'node:zlib';
import { writeFileSync } from 'node:fs';

function crc(buffer) {
  let value = ~0;
  for (const byte of buffer) {
    value ^= byte;
    for (let bit = 0; bit < 8; bit += 1) {
      value = (value >>> 1) ^ (0xedb88320 & -(value & 1));
    }
  }
  return ~value >>> 0;
}

function chunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type), data]);
  const sum = Buffer.alloc(4);
  sum.writeUInt32BE(crc(body));
  return Buffer.concat([length, body, sum]);
}

function png(size, pixels) {
  const stride = size * 4;
  const raw = Buffer.alloc((stride + 1) * size);
  for (let y = 0; y < size; y += 1) {
    raw[y * (stride + 1)] = 0;
    pixels.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header[8] = 8;
  header[9] = 6;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

function rounded(size, mark, inset) {
  const pixels = Buffer.alloc(size * size * 4);
  const set = (x, y, color) => {
    const index = (y * size + x) * 4;
    pixels[index] = color[0];
    pixels[index + 1] = color[1];
    pixels[index + 2] = color[2];
    pixels[index + 3] = 255;
  };
  const left = 48;
  const top = 48;
  const box = 160;
  const radius = 36;
  for (let y = top; y < top + box; y += 1) {
    for (let x = left; x < left + box; x += 1) {
      const dx = x < left + radius ? left + radius - x : x > left + box - radius ? x - (left + box - radius) : 0;
      const dy = y < top + radius ? top + radius - y : y > top + box - radius ? y - (top + box - radius) : 0;
      if (dx * dx + dy * dy <= radius * radius) {
        const bar = (y > 108 && y < 124) || (y > 148 && y < 164);
        const gutter = x > 72 && x < 184;
        set(x, y, bar && gutter ? inset : mark);
      }
    }
  }
  return png(size, pixels);
}

writeFileSync('assets/images/splash-mark-light.png', rounded(256, [22, 138, 96], [247, 248, 246]));
writeFileSync('assets/images/splash-mark-dark.png', rounded(256, [54, 201, 143], [16, 20, 18]));
