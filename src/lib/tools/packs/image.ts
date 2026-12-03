import type { ImageSpec, OptionValue, PackOption, Pixels } from "./types";

const create = (width: number, height: number): Pixels => ({ data: new Uint8ClampedArray(width * height * 4), width, height });
const copy = (image: Pixels): Pixels => ({ data: new Uint8ClampedArray(image.data), width: image.width, height: image.height });
const num = (value: OptionValue) => Number(value) || 0;
const luma = (r: number, g: number, b: number) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
const clamp = (value: number) => (value < 0 ? 0 : value > 255 ? 255 : value);
const smoothstep = (edge0: number, edge1: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0 || 1)));
  return t * t * (3 - 2 * t);
};

const range = (id: string, value: number, min: number, max: number, step = 1): PackOption => ({ id, type: "number", value, min, max, step });
const color = (id: string, value: string): PackOption => ({ id, type: "color", value });
const select = (id: string, choices: string[], value = choices[0]): PackOption => ({ id, type: "select", choices, value });
const toggle = (id: string, value: boolean): PackOption => ({ id, type: "toggle", value });

export function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "");
  const full = clean.length === 3 ? clean.split("").map((char) => char + char).join("") : clean.padEnd(6, "0");
  return [0, 2, 4].map((index) => parseInt(full.slice(index, index + 2), 16) || 0) as [number, number, number];
}

function mapPixels(image: Pixels, fn: (r: number, g: number, b: number, a: number) => [number, number, number, number]) {
  const out = create(image.width, image.height);
  const source = image.data;
  const target = out.data;
  for (let index = 0; index < source.length; index += 4) {
    const [r, g, b, a] = fn(source[index], source[index + 1], source[index + 2], source[index + 3]);
    target[index] = r;
    target[index + 1] = g;
    target[index + 2] = b;
    target[index + 3] = a;
  }
  return out;
}

function boxPass(source: Float32Array, target: Float32Array, width: number, height: number, radius: number, horizontal: boolean) {
  const lines = horizontal ? height : width;
  const length = horizontal ? width : height;
  const stride = horizontal ? 4 : width * 4;
  const window = radius * 2 + 1;
  for (let line = 0; line < lines; line += 1) {
    const base = horizontal ? line * width * 4 : line * 4;
    for (let channel = 0; channel < 4; channel += 1) {
      let sum = 0;
      for (let offset = -radius; offset <= radius; offset += 1) sum += source[base + Math.min(length - 1, Math.max(0, offset)) * stride + channel];
      for (let position = 0; position < length; position += 1) {
        target[base + position * stride + channel] = sum / window;
        const add = Math.min(length - 1, position + radius + 1);
        const drop = Math.max(0, position - radius);
        sum += source[base + add * stride + channel] - source[base + drop * stride + channel];
      }
    }
  }
}

export function blur(image: Pixels, radius: number): Pixels {
  const size = Math.max(0, Math.round(radius));
  if (size === 0) return copy(image);
  const a = Float32Array.from(image.data);
  const b = new Float32Array(a.length);
  const passRadius = Math.max(1, Math.round(size / 2));
  for (let pass = 0; pass < 3; pass += 1) {
    boxPass(a, b, image.width, image.height, passRadius, true);
    boxPass(b, a, image.width, image.height, passRadius, false);
  }
  const out = create(image.width, image.height);
  out.data.set(a.map(clamp));
  return out;
}

function convolve(image: Pixels, kernel: number[], offset = 0, keepAlpha = true): Pixels {
  const { width, height, data } = image;
  const out = create(width, height);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      let r = 0;
      let g = 0;
      let b = 0;
      for (let ky = -1; ky <= 1; ky += 1) {
        const yy = Math.min(height - 1, Math.max(0, y + ky));
        for (let kx = -1; kx <= 1; kx += 1) {
          const xx = Math.min(width - 1, Math.max(0, x + kx));
          const weight = kernel[(ky + 1) * 3 + (kx + 1)];
          const index = (yy * width + xx) * 4;
          r += data[index] * weight;
          g += data[index + 1] * weight;
          b += data[index + 2] * weight;
        }
      }
      const index = (y * width + x) * 4;
      out.data[index] = clamp(r + offset);
      out.data[index + 1] = clamp(g + offset);
      out.data[index + 2] = clamp(b + offset);
      out.data[index + 3] = keepAlpha ? data[index + 3] : 255;
    }
  }
  return out;
}

const grayscale = (image: Pixels) => mapPixels(image, (r, g, b, a) => {
  const value = luma(r, g, b);
  return [value, value, value, a];
});

function hueMatrix(degrees: number) {
  const angle = (degrees * Math.PI) / 180;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return [
    0.213 + cos * 0.787 - sin * 0.213, 0.715 - cos * 0.715 - sin * 0.715, 0.072 - cos * 0.072 + sin * 0.928,
    0.213 - cos * 0.213 + sin * 0.143, 0.715 + cos * 0.285 + sin * 0.14, 0.072 - cos * 0.072 - sin * 0.283,
    0.213 - cos * 0.213 - sin * 0.787, 0.715 - cos * 0.715 + sin * 0.715, 0.072 + cos * 0.928 + sin * 0.072
  ];
}

const applyMatrix = (image: Pixels, m: number[]) =>
  mapPixels(image, (r, g, b, a) => [
    clamp(m[0] * r + m[1] * g + m[2] * b),
    clamp(m[3] * r + m[4] * g + m[5] * b),
    clamp(m[6] * r + m[7] * g + m[8] * b),
    a
  ]);

const TO_LINEAR = Float32Array.from({ length: 256 }, (_, value) => {
  const c = value / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
});
const toSrgb = (value: number) => {
  const c = Math.min(1, Math.max(0, value));
  return 255 * (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);
};

const VISION: Record<string, number[]> = {
  protanopia: [0.152286, 1.052583, -0.204868, 0.114503, 0.786281, 0.099216, -0.003882, -0.048116, 1.051998],
  deuteranopia: [0.367322, 0.860646, -0.227968, 0.280085, 0.672501, 0.047413, -0.01182, 0.04294, 0.968881],
  tritanopia: [1.255528, -0.076749, -0.178779, -0.078411, 0.930809, 0.147602, 0.004733, 0.691367, 0.3039]
};

function roundedMask(image: Pixels, radius: number, circle: boolean) {
  const { width, height } = image;
  const out = copy(image);
  const r = circle ? Math.min(width, height) / 2 : Math.min(radius, width / 2, height / 2);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const px = x + 0.5;
      const py = y + 0.5;
      const cx = Math.min(Math.max(px, r), width - r);
      const cy = Math.min(Math.max(py, r), height - r);
      const distance = Math.hypot(px - cx, py - cy);
      const coverage = Math.min(1, Math.max(0, r - distance + 0.5));
      const index = (y * width + x) * 4 + 3;
      out.data[index] = out.data[index] * coverage;
    }
  }
  return out;
}

function squareCrop(image: Pixels) {
  const size = Math.min(image.width, image.height);
  const left = Math.floor((image.width - size) / 2);
  const top = Math.floor((image.height - size) / 2);
  const out = create(size, size);
  for (let y = 0; y < size; y += 1) {
    out.data.set(image.data.subarray(((top + y) * image.width + left) * 4, ((top + y) * image.width + left + size) * 4), y * size * 4);
  }
  return out;
}

export const IMAGE_SPECS: ImageSpec[] = [
  {
    slug: "grayscale-image",
    icon: "Contrast",
    group: "effects",
    options: [select("method", ["luminance", "average", "lightness"])],
    apply: (image, options) =>
      mapPixels(image, (r, g, b, a) => {
        const value =
          options.method === "average" ? (r + g + b) / 3 : options.method === "lightness" ? (Math.max(r, g, b) + Math.min(r, g, b)) / 2 : luma(r, g, b);
        return [value, value, value, a];
      })
  },
  {
    slug: "sepia-filter",
    icon: "Coffee",
    group: "effects",
    options: [range("intensity", 100, 0, 100)],
    apply: (image, options) => {
      const t = num(options.intensity) / 100;
      return mapPixels(image, (r, g, b, a) => [
        clamp(r + t * (0.393 * r + 0.769 * g + 0.189 * b - r)),
        clamp(g + t * (0.349 * r + 0.686 * g + 0.168 * b - g)),
        clamp(b + t * (0.272 * r + 0.534 * g + 0.131 * b - b)),
        a
      ]);
    }
  },
  {
    slug: "invert-image",
    icon: "SquareSplitHorizontal",
    group: "effects",
    apply: (image) => mapPixels(image, (r, g, b, a) => [255 - r, 255 - g, 255 - b, a])
  },
  {
    slug: "duotone-generator",
    icon: "Blend",
    group: "effects",
    options: [color("shadows", "#1b2a6b"), color("highlights", "#f6bf8e")],
    apply: (image, options) => {
      const dark = hexToRgb(String(options.shadows));
      const light = hexToRgb(String(options.highlights));
      return mapPixels(image, (r, g, b, a) => {
        const t = luma(r, g, b) / 255;
        return [dark[0] + (light[0] - dark[0]) * t, dark[1] + (light[1] - dark[1]) * t, dark[2] + (light[2] - dark[2]) * t, a];
      });
    }
  },
  {
    slug: "posterize-image",
    icon: "Layers",
    group: "effects",
    options: [range("levels", 4, 2, 32)],
    apply: (image, options) => {
      const levels = Math.max(2, Math.round(num(options.levels)));
      const step = 255 / (levels - 1);
      const quantize = (value: number) => Math.round(value / step) * step;
      return mapPixels(image, (r, g, b, a) => [quantize(r), quantize(g), quantize(b), a]);
    }
  },
  {
    slug: "threshold-image",
    icon: "SunMoon",
    group: "effects",
    options: [range("cutoff", 150, 0, 255)],
    apply: (image, options) =>
      mapPixels(image, (r, g, b, a) => {
        const value = luma(r, g, b) >= num(options.cutoff) ? 255 : 0;
        return [value, value, value, a];
      })
  },
  {
    slug: "emboss-image",
    icon: "Stamp",
    group: "effects",
    options: [toggle("gray", true)],
    apply: (image, options) => {
      const source = options.gray ? grayscale(image) : image;
      return convolve(source, [-2, -1, 0, -1, 1, 1, 0, 1, 2], 0);
    }
  },
  {
    slug: "edge-detection",
    icon: "ScanLine",
    group: "effects",
    options: [toggle("invert", true), range("strength", 100, 10, 300)],
    apply: (image, options) => {
      const { width, height, data } = image;
      const gray = new Float32Array(width * height);
      for (let index = 0; index < gray.length; index += 1) gray[index] = luma(data[index * 4], data[index * 4 + 1], data[index * 4 + 2]);
      const out = create(width, height);
      const strength = num(options.strength) / 100;
      for (let y = 0; y < height; y += 1) {
        for (let x = 0; x < width; x += 1) {
          const at = (dx: number, dy: number) => gray[Math.min(height - 1, Math.max(0, y + dy)) * width + Math.min(width - 1, Math.max(0, x + dx))];
          const gx = -at(-1, -1) - 2 * at(-1, 0) - at(-1, 1) + at(1, -1) + 2 * at(1, 0) + at(1, 1);
          const gy = -at(-1, -1) - 2 * at(0, -1) - at(1, -1) + at(-1, 1) + 2 * at(0, 1) + at(1, 1);
          const magnitude = clamp(Math.hypot(gx, gy) * strength);
          const value = options.invert ? 255 - magnitude : magnitude;
          const index = (y * width + x) * 4;
          out.data[index] = value;
          out.data[index + 1] = value;
          out.data[index + 2] = value;
          out.data[index + 3] = data[index + 3];
        }
      }
      return out;
    }
  },
  {
    slug: "photo-to-sketch",
    icon: "Pencil",
    group: "effects",
    options: [range("radius", 12, 1, 40), range("darkness", 50, 0, 100)],
    apply: (image, options) => {
      const exponent = 1 + num(options.darkness) / 25;
      const gray = grayscale(image);
      const inverted = mapPixels(gray, (r, g, b, a) => [255 - r, 255 - g, 255 - b, a]);
      const blurred = blur(inverted, num(options.radius));
      const out = create(image.width, image.height);
      for (let index = 0; index < out.data.length; index += 4) {
        const base = gray.data[index];
        const top = blurred.data[index];
        const dodge = top >= 255 ? 255 : clamp((base * 255) / (255 - top));
        const value = 255 * (dodge / 255) ** exponent;
        out.data[index] = value;
        out.data[index + 1] = value;
        out.data[index + 2] = value;
        out.data[index + 3] = image.data[index + 3];
      }
      return out;
    }
  },
  {
    slug: "halftone-generator",
    icon: "Grip",
    group: "effects",
    options: [range("cell", 8, 3, 48), toggle("colorDots", false)],
    apply: (image, options) => {
      const { width, height, data } = image;
      const cell = Math.max(3, Math.round(num(options.cell)));
      const columns = Math.ceil(width / cell);
      const rows = Math.ceil(height / cell);
      const averages = new Float32Array(columns * rows * 4);
      for (let row = 0; row < rows; row += 1) {
        for (let column = 0; column < columns; column += 1) {
          let r = 0;
          let g = 0;
          let b = 0;
          let count = 0;
          for (let y = row * cell; y < Math.min(height, (row + 1) * cell); y += 1) {
            for (let x = column * cell; x < Math.min(width, (column + 1) * cell); x += 1) {
              const index = (y * width + x) * 4;
              r += data[index];
              g += data[index + 1];
              b += data[index + 2];
              count += 1;
            }
          }
          const at = (row * columns + column) * 4;
          averages[at] = r / count;
          averages[at + 1] = g / count;
          averages[at + 2] = b / count;
          averages[at + 3] = luma(r / count, g / count, b / count);
        }
      }
      const out = create(width, height);
      for (let y = 0; y < height; y += 1) {
        for (let x = 0; x < width; x += 1) {
          const column = Math.floor(x / cell);
          const row = Math.floor(y / cell);
          const at = (row * columns + column) * 4;
          const radius = (1 - averages[at + 3] / 255) * cell * 0.72;
          const distance = Math.hypot(x + 0.5 - (column + 0.5) * cell, y + 0.5 - (row + 0.5) * cell);
          const ink = Math.min(1, Math.max(0, radius - distance + 0.5));
          const index = (y * width + x) * 4;
          const dot = options.colorDots ? [averages[at], averages[at + 1], averages[at + 2]] : [16, 24, 40];
          out.data[index] = 255 + (dot[0] - 255) * ink;
          out.data[index + 1] = 255 + (dot[1] - 255) * ink;
          out.data[index + 2] = 255 + (dot[2] - 255) * ink;
          out.data[index + 3] = data[index + 3];
        }
      }
      return out;
    }
  },
  {
    slug: "colorize-image",
    icon: "PaintBucket",
    group: "effects",
    options: [color("tint", "#2f6fd6"), range("amount", 80, 0, 100)],
    apply: (image, options) => {
      const [tr, tg, tb] = hexToRgb(String(options.tint));
      const amount = num(options.amount) / 100;
      return mapPixels(image, (r, g, b, a) => {
        const value = luma(r, g, b) / 255;
        return [r + (tr * value - r) * amount, g + (tg * value - g) * amount, b + (tb * value - b) * amount, a];
      });
    }
  },
  {
    slug: "vignette-effect",
    icon: "Aperture",
    group: "effects",
    options: [range("amount", 60, 0, 100), range("size", 55, 10, 100)],
    apply: (image, options) => {
      const { width, height } = image;
      const out = copy(image);
      const amount = num(options.amount) / 100;
      const inner = num(options.size) / 100;
      const cx = width / 2;
      const cy = height / 2;
      const maxDistance = Math.hypot(cx, cy);
      for (let y = 0; y < height; y += 1) {
        for (let x = 0; x < width; x += 1) {
          const factor = 1 - amount * smoothstep(inner * 0.75, 1.05, Math.hypot(x - cx, y - cy) / maxDistance);
          const index = (y * width + x) * 4;
          out.data[index] *= factor;
          out.data[index + 1] *= factor;
          out.data[index + 2] *= factor;
        }
      }
      return out;
    }
  },
  {
    slug: "film-grain",
    icon: "Sparkle",
    group: "effects",
    options: [range("amount", 30, 0, 100), toggle("monochrome", true)],
    apply: (image, options, { random }) => {
      const strength = num(options.amount) * 0.9;
      return mapPixels(image, (r, g, b, a) => {
        const shared = (random() - 0.5) * strength;
        if (options.monochrome) return [clamp(r + shared), clamp(g + shared), clamp(b + shared), a];
        return [clamp(r + (random() - 0.5) * strength), clamp(g + (random() - 0.5) * strength), clamp(b + (random() - 0.5) * strength), a];
      });
    }
  },
  {
    slug: "blur-image",
    icon: "Droplets",
    group: "effects",
    options: [range("radius", 8, 1, 60)],
    apply: (image, options) => blur(image, num(options.radius))
  },
  {
    slug: "sharpen-image",
    icon: "Focus",
    group: "effects",
    options: [range("amount", 120, 10, 400), range("radius", 2, 1, 10)],
    apply: (image, options) => {
      const soft = blur(image, num(options.radius));
      const amount = num(options.amount) / 100;
      const out = create(image.width, image.height);
      for (let index = 0; index < out.data.length; index += 4) {
        for (let channel = 0; channel < 3; channel += 1) {
          const original = image.data[index + channel];
          out.data[index + channel] = clamp(original + (original - soft.data[index + channel]) * amount);
        }
        out.data[index + 3] = image.data[index + 3];
      }
      return out;
    }
  },
  {
    slug: "gamma-correction",
    icon: "SunDim",
    group: "effects",
    options: [range("gamma", 1.6, 0.2, 5, 0.05)],
    apply: (image, options) => {
      const gamma = Math.max(0.05, num(options.gamma));
      const table = Uint8ClampedArray.from({ length: 256 }, (_, value) => 255 * (value / 255) ** (1 / gamma));
      return mapPixels(image, (r, g, b, a) => [table[r], table[g], table[b], a]);
    }
  },
  {
    slug: "hue-shift",
    icon: "Palette",
    group: "effects",
    options: [range("degrees", 120, -180, 180)],
    apply: (image, options) => applyMatrix(image, hueMatrix(num(options.degrees)))
  },
  {
    slug: "solarize-image",
    icon: "Sun",
    group: "effects",
    options: [range("cutoff", 176, 0, 255)],
    apply: (image, options) => {
      const cutoff = num(options.cutoff);
      const flip = (value: number) => (value > cutoff ? 255 - value : value);
      return mapPixels(image, (r, g, b, a) => [flip(r), flip(g), flip(b), a]);
    }
  },
  {
    slug: "image-color-blindness",
    icon: "EyeOff",
    group: "effects",
    options: [select("vision", ["deuteranopia", "protanopia", "tritanopia", "achromatopsia"])],
    apply: (image, options) => {
      if (options.vision === "achromatopsia") return grayscale(image);
      const m = VISION[String(options.vision)] ?? VISION.deuteranopia;
      return mapPixels(image, (r, g, b, a) => {
        const [lr, lg, lb] = [TO_LINEAR[r], TO_LINEAR[g], TO_LINEAR[b]];
        return [
          toSrgb(m[0] * lr + m[1] * lg + m[2] * lb),
          toSrgb(m[3] * lr + m[4] * lg + m[5] * lb),
          toSrgb(m[6] * lr + m[7] * lg + m[8] * lb),
          a
        ];
      });
    }
  },
  {
    slug: "rounded-corners",
    icon: "SquareRoundCorner",
    group: "frames",
    alpha: true,
    options: [range("radius", 12, 1, 50)],
    apply: (image, options) => roundedMask(image, (Math.min(image.width, image.height) * num(options.radius)) / 100, false)
  },
  {
    slug: "circle-crop",
    icon: "CircleUserRound",
    group: "frames",
    alpha: true,
    apply: (image) => roundedMask(squareCrop(image), 0, true)
  },
  {
    slug: "image-border",
    icon: "Frame",
    group: "frames",
    options: [range("padding", 6, 0, 40), color("background", "#ffffff"), range("radius", 4, 0, 30)],
    apply: (image, options) => {
      const pad = Math.round((Math.min(image.width, image.height) * num(options.padding)) / 100);
      const framed = roundedMask(image, (Math.min(image.width, image.height) * num(options.radius)) / 100, false);
      const out = create(image.width + pad * 2, image.height + pad * 2);
      const [br, bg, bb] = hexToRgb(String(options.background));
      for (let index = 0; index < out.data.length; index += 4) {
        out.data[index] = br;
        out.data[index + 1] = bg;
        out.data[index + 2] = bb;
        out.data[index + 3] = 255;
      }
      for (let y = 0; y < image.height; y += 1) {
        for (let x = 0; x < image.width; x += 1) {
          const from = (y * image.width + x) * 4;
          const to = ((y + pad) * out.width + x + pad) * 4;
          const alpha = framed.data[from + 3] / 255;
          for (let channel = 0; channel < 3; channel += 1) out.data[to + channel] = framed.data[from + channel] * alpha + out.data[to + channel] * (1 - alpha);
        }
      }
      return out;
    }
  },
  {
    slug: "remove-white-background",
    icon: "Eraser",
    group: "background",
    alpha: true,
    options: [range("tolerance", 12, 0, 100), range("softness", 8, 0, 50)],
    apply: (image, options) => {
      const tolerance = (num(options.tolerance) / 100) * 255;
      const softness = Math.max(1, (num(options.softness) / 100) * 255);
      return mapPixels(image, (r, g, b, a) => {
        const distance = 255 - Math.min(r, g, b);
        const keep = smoothstep(tolerance, tolerance + softness, distance);
        return [r, g, b, a * keep];
      });
    }
  },
  {
    slug: "green-screen-remover",
    icon: "Clapperboard",
    group: "background",
    alpha: true,
    options: [select("key", ["green", "blue"]), range("tolerance", 40, 0, 100), toggle("spill", true)],
    apply: (image, options) => {
      const blue = options.key === "blue";
      const tolerance = num(options.tolerance) / 100;
      return mapPixels(image, (r, g, b, a) => {
        const keyChannel = blue ? b : g;
        const other = blue ? Math.max(r, g) : Math.max(r, b);
        const dominance = (keyChannel - other) / 255;
        const keep = 1 - smoothstep(0.35 - tolerance * 0.3, 0.45 - tolerance * 0.3, dominance);
        const spill = options.spill && keyChannel > other ? other : keyChannel;
        return blue ? [r, g, spill, a * keep] : [r, spill, b, a * keep];
      });
    }
  }
];
