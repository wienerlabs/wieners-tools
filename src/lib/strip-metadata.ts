export type StripResult = { bytes: Uint8Array; removed: Array<{ kind: string; bytes: number }>; format: "jpeg" | "png" | "webp" };

const concat = (parts: Uint8Array[]) => {
  const out = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0));
  let offset = 0;
  for (const part of parts) {
    out.set(part, offset);
    offset += part.length;
  }
  return out;
};

const ascii = (bytes: Uint8Array, start: number, length: number) => String.fromCharCode(...bytes.subarray(start, start + length));

function readOrientation(segment: Uint8Array) {
  if (ascii(segment, 4, 6) !== "Exif\0\0") return 1;
  const tiff = segment.subarray(10);
  const little = ascii(tiff, 0, 2) === "II";
  const u16 = (at: number) => (little ? tiff[at] | (tiff[at + 1] << 8) : (tiff[at] << 8) | tiff[at + 1]);
  const u32 = (at: number) => (little ? u16(at) + u16(at + 2) * 65536 : u16(at) * 65536 + u16(at + 2));
  const ifd = u32(4);
  if (ifd + 2 > tiff.length) return 1;
  const count = u16(ifd);
  for (let index = 0; index < count; index += 1) {
    const entry = ifd + 2 + index * 12;
    if (entry + 12 > tiff.length) break;
    if (u16(entry) === 0x0112) return u16(entry + 8) || 1;
  }
  return 1;
}

function orientationSegment(orientation: number) {
  const body = [
    0x45, 0x78, 0x69, 0x66, 0x00, 0x00, 0x4d, 0x4d, 0x00, 0x2a, 0x00, 0x00, 0x00, 0x08, 0x00, 0x01, 0x01, 0x12, 0x00, 0x03, 0x00,
    0x00, 0x00, 0x01, 0x00, orientation, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00
  ];
  const length = body.length + 2;
  return Uint8Array.from([0xff, 0xe1, length >> 8, length & 255, ...body]);
}

const JPEG_NAMES: Record<number, string> = { 0xe1: "EXIF or XMP", 0xed: "IPTC", 0xfe: "Comment" };

export function stripJpeg(bytes: Uint8Array): StripResult {
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8) throw new Error("not a JPEG");
  const parts: Uint8Array[] = [bytes.subarray(0, 2)];
  const removed: StripResult["removed"] = [];
  let orientation = 1;
  let offset = 2;
  while (offset + 4 <= bytes.length) {
    if (bytes[offset] !== 0xff) throw new Error("broken JPEG");
    const marker = bytes[offset + 1];
    if (marker === 0xff) {
      offset += 1;
      continue;
    }
    if (marker === 0xda) {
      parts.push(bytes.subarray(offset));
      offset = bytes.length;
      break;
    }
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd8)) {
      parts.push(bytes.subarray(offset, offset + 2));
      offset += 2;
      continue;
    }
    const length = (bytes[offset + 2] << 8) | bytes[offset + 3];
    const segment = bytes.subarray(offset, offset + 2 + length);
    const isApp = marker >= 0xe1 && marker <= 0xef && marker !== 0xe2 && marker !== 0xee;
    if (isApp || marker === 0xfe) {
      if (marker === 0xe1) orientation = Math.max(orientation, readOrientation(segment));
      removed.push({ kind: JPEG_NAMES[marker] ?? `APP${marker - 0xe0}`, bytes: segment.length });
    } else parts.push(segment);
    offset += 2 + length;
  }
  if (orientation > 1 && orientation <= 8) parts.splice(parts[1]?.[1] === 0xe0 ? 2 : 1, 0, orientationSegment(orientation));
  return { bytes: concat(parts), removed, format: "jpeg" };
}

const PNG_DROP = new Set(["tEXt", "zTXt", "iTXt", "eXIf", "tIME"]);

export function stripPng(bytes: Uint8Array): StripResult {
  const signature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (!signature.every((value, index) => bytes[index] === value)) throw new Error("not a PNG");
  const parts: Uint8Array[] = [bytes.subarray(0, 8)];
  const removed: StripResult["removed"] = [];
  let offset = 8;
  while (offset + 12 <= bytes.length) {
    const length = ((bytes[offset] << 24) | (bytes[offset + 1] << 16) | (bytes[offset + 2] << 8) | bytes[offset + 3]) >>> 0;
    const type = ascii(bytes, offset + 4, 4);
    const chunk = bytes.subarray(offset, offset + 12 + length);
    if (PNG_DROP.has(type)) removed.push({ kind: type, bytes: chunk.length });
    else parts.push(chunk);
    offset += 12 + length;
    if (type === "IEND") break;
  }
  return { bytes: concat(parts), removed, format: "png" };
}

export function stripWebp(bytes: Uint8Array): StripResult {
  if (ascii(bytes, 0, 4) !== "RIFF" || ascii(bytes, 8, 4) !== "WEBP") throw new Error("not a WebP");
  const parts: Uint8Array[] = [];
  const removed: StripResult["removed"] = [];
  let offset = 12;
  while (offset + 8 <= bytes.length) {
    const type = ascii(bytes, offset, 4);
    const size = (bytes[offset + 4] | (bytes[offset + 5] << 8) | (bytes[offset + 6] << 16) | (bytes[offset + 7] << 24)) >>> 0;
    const end = offset + 8 + size + (size % 2);
    const chunk = bytes.slice(offset, Math.min(end, bytes.length));
    if (type === "EXIF" || type === "XMP ") removed.push({ kind: type.trim(), bytes: chunk.length });
    else {
      if (type === "VP8X") chunk[8] &= ~0x0c;
      parts.push(chunk);
    }
    offset = end;
  }
  const body = concat(parts);
  const size = body.length + 4;
  const header = Uint8Array.from([0x52, 0x49, 0x46, 0x46, size & 255, (size >> 8) & 255, (size >> 16) & 255, (size >>> 24) & 255, 0x57, 0x45, 0x42, 0x50]);
  return { bytes: concat([header, body]), removed, format: "webp" };
}

export function stripMetadata(bytes: Uint8Array): StripResult {
  if (bytes[0] === 0xff && bytes[1] === 0xd8) return stripJpeg(bytes);
  if (bytes[0] === 0x89 && bytes[1] === 0x50) return stripPng(bytes);
  if (ascii(bytes, 0, 4) === "RIFF") return stripWebp(bytes);
  throw new Error("unsupported");
}
