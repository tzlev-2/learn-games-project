interface AudioData {
  durationMs: number;
  bytes: Uint8Array<ArrayBuffer>;
}

function tag(data: Uint8Array, offset: number, label: string) {
  return String.fromCharCode(...data.subarray(offset, offset + label.length)) === label;
}

/** מקבל PCM חד או דו־ערוצי, ומעתיק רק את תיאור הדגימות ואת הדגימות עצמן. */
export function wav(data: Uint8Array): AudioData | undefined {
  const view = new DataView(data.buffer, data.byteOffset, data.length);
  if (!tag(data, 0, 'RIFF') || !tag(data, 8, 'WAVE') || view.getUint32(4, true) !== data.length - 8)
    return;
  let format = 0,
    samples = 0,
    size = 0,
    rate = 0,
    alignment = 0;
  let offset = 12;
  for (let chunks = 0; offset + 8 <= data.length; chunks++) {
    const length = view.getUint32(offset + 4, true);
    const start = offset + 8;
    const end = start + length + (length % 2);
    if (end > data.length || chunks >= 4096) return;
    if (tag(data, offset, 'fmt ')) {
      if (format || ![16, 18].includes(length) || view.getUint16(start, true) !== 1) return;
      const channels = view.getUint16(start + 2, true);
      const frequency = view.getUint32(start + 4, true);
      rate = view.getUint32(start + 8, true);
      alignment = view.getUint16(start + 12, true);
      const bits = view.getUint16(start + 14, true);
      if (
        ![1, 2].includes(channels) ||
        frequency < 8000 ||
        frequency > 192000 ||
        ![8, 16, 24, 32].includes(bits) ||
        alignment !== (channels * bits) / 8 ||
        rate !== frequency * alignment
      )
        return;
      format = offset;
    } else if (tag(data, offset, 'data')) {
      if (!format || samples || !length || length % alignment) return;
      samples = offset;
      size = length;
    }
    offset = end;
  }
  if (offset !== data.length || !samples) return;
  const bytes = new Uint8Array(44 + size + (size % 2));
  bytes.set(data.subarray(0, 12));
  bytes.set(data.subarray(format, format + 24), 12);
  bytes.set(data.subarray(samples, samples + 8 + size), 36);
  const header = new DataView(bytes.buffer);
  header.setUint32(4, bytes.length - 8, true);
  header.setUint32(16, 16, true);
  return { bytes, durationMs: Math.ceil((size * 1000) / rate) };
}

const mpeg1 = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320];
const mpeg2 = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160];

/** מאמת מסגרות MPEG Layer III גם בקצב משתנה. תגיות ID3 אינן נשמרות. */
export function mp3(data: Uint8Array): AudioData | undefined {
  let start = 0;
  if (tag(data, 0, 'ID3')) {
    if (data.length < 10 || ![2, 3, 4].includes(data[3])) return;
    const length = data.subarray(6, 10);
    if (length.some((byte) => byte >= 128)) return;
    const footer = data[3] === 4 && data[5] & 16 ? 10 : 0;
    start = 10 + length.reduce((n, byte) => n * 128 + byte, 0) + footer;
  }
  const end =
    data.length >= 128 && tag(data, data.length - 128, 'TAG') ? data.length - 128 : data.length;
  let offset = start,
    samples = 0,
    sampleRate = 0;
  while (offset + 4 <= end) {
    const flags = data[offset + 1],
      format = data[offset + 2];
    const version = (flags >> 3) & 3;
    if (data[offset] !== 255 || (flags & 0xe6) !== 0xe2 || version === 1) return;
    const kbps = (version === 3 ? mpeg1 : mpeg2)[format >> 4];
    const frequency =
      [44100, 48000, 32000][(format >> 2) & 3] / (version === 3 ? 1 : version === 2 ? 2 : 4);
    if (!kbps || !frequency || (sampleRate && sampleRate !== frequency)) return;
    sampleRate = frequency;
    const frameSamples = version === 3 ? 1152 : 576;
    samples += frameSamples;
    offset += Math.floor((frameSamples * 125 * kbps) / frequency) + ((format >> 1) & 1);
  }
  if (offset !== end || !samples) return;
  return { bytes: data.slice(start, end), durationMs: Math.ceil((samples * 1000) / sampleRate) };
}
