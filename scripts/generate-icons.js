import fs from 'fs';
import zlib from 'zlib';

function crc32(buf) {
  let table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
    }
    table[i] = c;
  }
  let c = 0xFFFFFFFF;
  for (let i = 0; i < buf.length; i++) {
    c = table[(c ^ buf[i]) & 0xFF] ^ (c >>> 8);
  }
  return (c ^ 0xFFFFFFFF) >>> 0;
}

function makeChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const typeAndData = Buffer.concat([typeBuf, data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(typeAndData), 0);
  return Buffer.concat([len, typeAndData, crc]);
}

function createPNG(width, height, isMaskable = false) {
  const rowSize = 1 + width * 4;
  const raw = Buffer.alloc(rowSize * height);

  for (let y = 0; y < height; y++) {
    const rowOffset = y * rowSize;
    raw[rowOffset] = 0; // Filter None

    for (let x = 0; x < width; x++) {
      const pxOffset = rowOffset + 1 + x * 4;

      // Coordinate normalization
      const nx = x / width;
      const ny = y / height;

      // Background
      let r = 255, g = 255, b = 255, a = 255;

      // Gradient background or border
      const dx = (nx - 0.5) * 2;
      const dy = (ny - 0.5) * 2;
      const dist = Math.sqrt(dx * dx + dy * dy);

      if (!isMaskable && dist > 0.96) {
        // Transparent outside rounded corners if not maskable
        r = 0; g = 0; b = 0; a = 0;
      } else {
        // Elegant brand background: Deep purple to magenta gradient at top, clean white card
        if (ny < 0.38) {
          // Purple gradient
          r = Math.round(124 + ny * 60);
          g = Math.round(58 + ny * 20);
          b = Math.round(237 - ny * 50);
        } else {
          r = 250; g = 250; b = 252;
        }

        // Central SS logo badge
        if (nx >= 0.22 && nx <= 0.78 && ny >= 0.28 && ny <= 0.72) {
          // Pink-Red brand box for 'SS'
          r = 229; g = 0; b = 125;
          // White letter highlights
          const inS1 = (nx >= 0.28 && nx <= 0.46 && ny >= 0.36 && ny <= 0.64);
          const inS2 = (nx >= 0.54 && nx <= 0.72 && ny >= 0.36 && ny <= 0.64);
          if (inS1 || inS2) {
            r = 255; g = 255; b = 255;
          }
        }

        // Bottom text bar representation
        if (ny >= 0.78 && ny <= 0.88 && nx >= 0.2 && nx <= 0.8) {
          r = 17; g = 24; b = 39;
        }
      }

      raw[pxOffset] = r;
      raw[pxOffset + 1] = g;
      raw[pxOffset + 2] = b;
      raw[pxOffset + 3] = a;
    }
  }

  const signature = Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // Bit depth
  ihdr[9] = 6; // RGBA color type
  ihdr[10] = 0; // Compression
  ihdr[11] = 0; // Filter
  ihdr[12] = 0; // Interlace

  const ihdrChunk = makeChunk('IHDR', ihdr);
  const compressed = zlib.deflateSync(raw);
  const idatChunk = makeChunk('IDAT', compressed);
  const iendChunk = makeChunk('IEND', Buffer.alloc(0));

  return Buffer.concat([signature, ihdrChunk, idatChunk, iendChunk]);
}

fs.writeFileSync('public/pwa-192x192.png', createPNG(192, 192, false));
fs.writeFileSync('public/pwa-512x512.png', createPNG(512, 512, false));
fs.writeFileSync('public/pwa-maskable-512x512.png', createPNG(512, 512, true));
fs.writeFileSync('public/apple-touch-icon.png', createPNG(180, 180, true));
console.log('PWA icons created successfully');
