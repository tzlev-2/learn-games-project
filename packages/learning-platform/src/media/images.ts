interface ImageData {
  width: number;
  height: number;
  bytes: Uint8Array<ArrayBuffer>;
}

const crcTable = Uint32Array.from({ length: 256 }, (_, value) => {
  for (let bit = 0; bit < 8; bit++) value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
  return value;
});
function crc32(data: Uint8Array) {
  let crc = 0xffffffff;
  for (const byte of data) crc = crcTable[(crc ^ byte) & 255] ^ (crc >>> 8);
  return ~crc >>> 0;
}

function concatenate(parts: Uint8Array[]) {
  const result = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0));
  let offset = 0;
  for (const part of parts) {
    result.set(part, offset);
    offset += part.length;
  }
  return result;
}

/** בודק מבנה, סדר מקטעים ותקינות CRC. משאיר נתוני תמונה, צבע ושקיפות בלבד. */
export function png(data: Uint8Array): ImageData | undefined {
  const signature = [137, 80, 78, 71, 13, 10, 26, 10];
  if (data.length < 45 || !signature.every((byte, i) => data[i] === byte)) return;
  const view = new DataView(data.buffer, data.byteOffset, data.length);
  const width = view.getUint32(16);
  const height = view.getUint32(20);
  const color = data[25];
  const depths: Record<number, number[]> = {
    0: [1, 2, 4, 8, 16],
    2: [8, 16],
    3: [1, 2, 4, 8],
    4: [8, 16],
    6: [8, 16]
  };
  if (!depths[color]?.includes(data[24]) || data[26] || data[27] || data[28] > 1) return;
  const parts = [data.subarray(0, 8)];
  let paletteSize = 0;
  const zlib: number[] = [];
  let compressed = 0;
  let endOfData = false;
  let chunks = 0;
  for (let offset = 8; offset + 12 <= data.length; ) {
    const size = view.getUint32(offset);
    const end = offset + 12 + size;
    if (
      end > data.length ||
      ++chunks > 4096 ||
      crc32(data.subarray(offset + 4, end - 4)) !== view.getUint32(end - 4)
    )
      return;
    const tag = String.fromCharCode(...data.subarray(offset + 4, offset + 8));
    if ((offset === 8) !== (tag === 'IHDR') || (tag === 'IHDR' && size !== 13)) return;
    if (tag === 'PLTE') {
      if (
        paletteSize ||
        compressed ||
        !size ||
        size > 768 ||
        size % 3 ||
        color === 0 ||
        color === 4
      )
        return;
      paletteSize = size / 3;
      if (color === 3 && paletteSize > 2 ** data[24]) return;
    }
    if (tag === 'IDAT') {
      if (endOfData || (color === 3 && !paletteSize)) return;
      for (let i = 0; i < size && zlib.length < 2; i++) zlib.push(data[offset + 8 + i]);
      compressed += size;
    } else if (compressed) endOfData = true;
    if (
      tag === 'tRNS' &&
      (compressed ||
        !size ||
        !(
          (color === 0 && size === 2) ||
          (color === 2 && size === 6) ||
          (color === 3 && size <= paletteSize)
        ))
    )
      return;
    if (
      (tag === 'sRGB' && size !== 1) ||
      (tag === 'gAMA' && size !== 4) ||
      (tag === 'cHRM' && size !== 32)
    )
      return;
    if (['IHDR', 'PLTE', 'IDAT', 'IEND', 'tRNS', 'sRGB', 'gAMA', 'cHRM'].includes(tag))
      parts.push(data.subarray(offset, end));
    else if (!/^[a-z][A-Za-z]{3}$/.test(tag) || tag === 'acTL') return;
    if (tag === 'IEND') {
      if (size || end !== data.length || compressed < 8) return;
      const [method, flags] = zlib;
      if ((method & 15) !== 8 || method > 120 || flags & 32 || (method * 256 + flags) % 31) return;
      return { width, height, bytes: concatenate(parts) };
    }
    offset = end;
  }
}

/** בודק רצף מקטעי JPEG וסריקות, ומסיר מקטעי יישום והערות, כולל EXIF. */
export function jpeg(data: Uint8Array): ImageData | undefined {
  if (data[0] !== 0xff || data[1] !== 0xd8) return;
  const view = new DataView(data.buffer, data.byteOffset, data.length);
  const parts = [data.subarray(0, 2)];
  let width = 0,
    height = 0,
    scans = 0,
    segments = 0;
  let hasQuantization = false;
  let hasHuffman = false;
  for (let offset = 2; offset + 1 < data.length; ) {
    if (data[offset] !== 0xff || ++segments > 4096) return;
    while (data[offset + 1] === 0xff) offset++;
    const marker = data[offset + 1];
    if (marker === 0xd9) {
      if (!scans || offset + 2 !== data.length) return;
      return { width, height, bytes: concatenate([...parts, data.subarray(offset)]) };
    }
    if (offset + 4 > data.length) return;
    const size = view.getUint16(offset + 2);
    let end = offset + 2 + size;
    if (size < 2 || end > data.length) return;
    if ((marker >= 0xe0 && marker <= 0xef) || marker === 0xfe) {
      offset = end;
      continue;
    }
    if ([0xc0, 0xc1, 0xc2].includes(marker)) {
      if (width || size < 11 || data[offset + 4] !== 8 || size !== 8 + 3 * data[offset + 9]) return;
      width = view.getUint16(offset + 7);
      height = view.getUint16(offset + 5);
    } else if (marker === 0xdb && size >= 67) hasQuantization = true;
    else if (marker === 0xc4 && size >= 20) hasHuffman = true;
    else if (marker === 0xda) {
      if (
        !width ||
        !height ||
        !hasQuantization ||
        !hasHuffman ||
        size < 8 ||
        size !== 6 + 2 * data[offset + 4]
      )
        return;
      scans++;
      const start = end;
      // בתוך סריקה FF00 הוא בית נתונים ו־FFD0..FFD7 הם סימני התחלה מחדש.
      while (end < data.length) {
        if (data[end] !== 0xff) end++;
        else if (data[end + 1] === 0 || (data[end + 1] >= 0xd0 && data[end + 1] <= 0xd7)) end += 2;
        else break;
      }
      if (end === start) return;
    } else if (marker !== 0xdd || size !== 4) return;
    parts.push(data.subarray(offset, end));
    offset = end;
  }
}
