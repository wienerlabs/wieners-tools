import { mkdirSync } from "node:fs";
import sharp from "sharp";
import { IMAGE_SPECS } from "../src/lib/tools/packs/image.ts";
import { defaultOptions } from "../src/lib/tools/packs/runtime.ts";
import type { Pixels } from "../src/lib/tools/packs/types.ts";

const WIDTH = 320;
const HEIGHT = 200;
const OUT = "public/previews/effects";

async function raw(input: string | Buffer): Promise<Pixels> {
  const { data, info } = await sharp(input).resize(WIDTH, HEIGHT, { fit: "cover" }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return { data: new Uint8ClampedArray(data), width: info.width, height: info.height };
}

const svg = (body: string) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}">${body}</svg>`);

const SAMPLES: Record<string, () => Promise<Pixels>> = {
  "remove-white-background": () =>
    raw(
      svg(
        '<rect width="320" height="200" fill="#ffffff"/><circle cx="160" cy="104" r="64" fill="#f6bf8e"/><path d="M118 128 L202 128 L188 146 L132 146 Z" fill="#7a3f25"/><rect x="157" y="62" width="5" height="66" fill="#4a2d1f"/><path d="M164 66 L164 122 L196 122 Z" fill="#f6efe2"/><path d="M156 74 L156 122 L128 122 Z" fill="#d7553c"/>'
      )
    ),
  "green-screen-remover": () =>
    raw(
      svg(
        '<rect width="320" height="200" fill="#16b14b"/><circle cx="160" cy="70" r="30" fill="#e8b48f"/><path d="M104 200 C108 130 132 108 160 108 C188 108 212 130 216 200 Z" fill="#2f4a7a"/><path d="M130 58 C134 34 186 34 190 58 C178 48 142 48 130 58 Z" fill="#3b2416"/>'
      )
    )
};

let state = 7;
const random = () => {
  state = (state + 0x6d2b79f5) >>> 0;
  let t = state;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

mkdirSync(OUT, { recursive: true });
const scene = await raw("public/previews/scene.webp");
for (const spec of IMAGE_SPECS) {
  const source = SAMPLES[spec.slug] ? await SAMPLES[spec.slug]() : { ...scene, data: new Uint8ClampedArray(scene.data) };
  const result = spec.apply(source, defaultOptions(spec, "en"), { locale: "en", random, label: (key) => key });
  await sharp(Buffer.from(result.data.buffer, result.data.byteOffset, result.data.byteLength), {
    raw: { width: result.width, height: result.height, channels: 4 }
  })
    .webp({ quality: 80, alphaQuality: 90, effort: 6 })
    .toFile(`${OUT}/${spec.slug}.webp`);
  if (SAMPLES[spec.slug]) {
    await sharp(Buffer.from(source.data.buffer, source.data.byteOffset, source.data.byteLength), {
      raw: { width: source.width, height: source.height, channels: 4 }
    })
      .webp({ quality: 80 })
      .toFile(`${OUT}/${spec.slug}-before.webp`);
  }
}
console.log(`wrote ${IMAGE_SPECS.length} previews to ${OUT}`);
