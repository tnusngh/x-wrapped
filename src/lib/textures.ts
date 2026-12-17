// Glitter and liquid backgrounds, painted in the browser on a canvas (no image files to download).
// Domain-warped swirls mapped to a palette, glossy ridges, glitter specks and star glints.
// Each texture is made once per page load and reused.

export type TextureName = keyof typeof TEX;

type Opts = { stops: string[]; seed?: number; freq?: number; warp?: number; shine?: number; glitter?: number; glints?: number; dark?: number; angle?: number };

export const TEX = {
  neon: { stops: ["#ff0f7b", "#ff5f1f", "#ffb800", "#ff2bd6", "#ff0f7b"], seed: 3, glitter: 0.006, glints: 3, shine: 0.7, warp: 1.8 },
  purple: { stops: ["#1d0742", "#5a1fc0", "#a77bff", "#f1d9ff", "#7b3df0", "#2a0b5e"], seed: 5, glitter: 0.05, glints: 7, shine: 0.8 },
  soft: { stops: ["#fff4ec", "#fbd9e6", "#efe4ff", "#ffe9d2", "#fff4ec"], seed: 2, glitter: 0.018, glints: 3, shine: 0.35, warp: 1.2 },
  dark: { stops: ["#2b0a2e", "#7a1240", "#c8325e", "#e8673a", "#1f6f72", "#2b0a2e"], seed: 7, glitter: 0.07, glints: 6, shine: 0.45, dark: 0.38, warp: 1.6 },
  night: { stops: ["#08060f", "#1a1238", "#2d1b5c", "#120c24", "#08060f"], seed: 4, glitter: 0.02, glints: 3, shine: 0.25 },
  tears: { stops: ["#dfe8ff", "#c9d6ff", "#e9dcff", "#bfcff5", "#dfe8ff"], seed: 15, glitter: 0.02, glints: 2, shine: 0.3, warp: 1.1 },
  swirl: { stops: ["#ff9ac8", "#ffb36b", "#ffd36e", "#ff7ab8", "#f9a0d9"], seed: 8, glitter: 0.03, glints: 5, shine: 0.6, warp: 2.1, freq: 1.2 },
  molten: { stops: ["#7a1a00", "#e0400a", "#ff8a00", "#ffc23d", "#ff6a00", "#9e2400"], seed: 6, glitter: 0.004, glints: 4, shine: 0.9, warp: 2.2, freq: 1.1 },
  fine: { stops: ["#07070c", "#141030", "#0d1f2a", "#1b1035", "#07070c"], seed: 9, glitter: 0.03, glints: 3, shine: 0.2 },
  mag: { stops: ["#3a0630", "#a0127a", "#ff2bd6", "#ff8ad8", "#6a0a8a", "#3a0630"], seed: 11, glitter: 0.05, glints: 5, shine: 0.5, dark: 0.12 },
  ember: { stops: ["#0a0710", "#2a1240", "#55205e", "#1a2a40", "#0a0710"], seed: 12, glitter: 0.03, glints: 3, shine: 0.25 },
  blue: { stops: ["#0e0a5c", "#2b3cff", "#6a5cff", "#a9c8ff", "#2b3cff", "#0e0a5c"], seed: 13, glitter: 0.05, glints: 6, shine: 0.55 },
  neon1: { stops: ["#ff0f7b", "#ffde00", "#00e5ff", "#ff5f1f", "#c84bff", "#ff0f7b"], seed: 14, glitter: 0.09, glints: 9, shine: 0.7, warp: 2 },
  neon2: { stops: ["#ff3df0", "#ffe600", "#ff6a00", "#00f0ff", "#ff0f7b", "#ff3df0"], seed: 21, glitter: 0.1, glints: 8, shine: 0.75, warp: 2.2, freq: 1.2 },
} satisfies Record<string, Opts>;

const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.substr(i, 2), 16));

function paint(o: Opts, W: number, H: number): string {
  const { stops, seed = 1, freq = 1, warp = 1.4, shine = 0.55, glitter = 0.03, glints = 5, dark = 0, angle = 0.6 } = o;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const x2 = c.getContext("2d")!;
  const img = x2.createImageData(W, H);
  const d = img.data;
  const P = stops.map(hex);
  const n = P.length - 1;
  let r = seed * 9301 + 49297;
  const rnd = () => (r = (r * 9301 + 49297) % 233280) / 233280;

  for (let y = 0; y < H; y++) {
    const v = (y / H) * 3 * freq;
    for (let x = 0; x < W; x++) {
      const u = (x / W) * 3 * freq;
      const a = Math.sin(v * 2.1 + Math.sin(u * 1.7 + seed) * 1.6 * warp);
      const b = Math.sin(u * 2.3 + Math.sin(v * 1.3 + seed * 2) * 1.8 * warp + a * 1.2);
      const t = (Math.sin((u * angle + v) * 1.4 + a * 2.2 + b * 1.6) + 1) / 2;
      const f = t * n;
      const i = Math.min(n - 1, Math.floor(f));
      const k = f - i;
      const g = Math.pow(Math.abs(Math.sin((u - v) * 2.6 + a * 3 + b * 2)), 28) * shine;
      const o4 = (y * W + x) * 4;
      for (let ch = 0; ch < 3; ch++) {
        let val = P[i][ch] * (1 - k) + P[i + 1][ch] * k;
        val += (255 - val) * g;
        d[o4 + ch] = val * (1 - dark);
      }
      d[o4 + 3] = 255;
    }
  }
  x2.putImageData(img, 0, 0);

  const scale = W / 500;
  const specks = (W * H * glitter) / 4;
  for (let i = 0; i < specks; i++) {
    const s = (rnd() < 0.85 ? 1 : 2) * Math.max(1, Math.round(scale));
    x2.fillStyle = `hsla(${rnd() * 360},100%,${70 + rnd() * 30}%,${0.35 + rnd() * 0.6})`;
    x2.fillRect(rnd() * W, rnd() * H, s, s);
  }
  for (let i = 0; i < glints; i++) {
    const gx = rnd() * W, gy = rnd() * H, R = (10 + rnd() * 22) * scale;
    const gr = x2.createRadialGradient(gx, gy, 0, gx, gy, R);
    gr.addColorStop(0, "rgba(255,255,255,.95)");
    gr.addColorStop(0.25, "rgba(255,250,230,.45)");
    gr.addColorStop(1, "rgba(255,255,255,0)");
    x2.fillStyle = gr;
    x2.fillRect(gx - R, gy - R, R * 2, R * 2);
    x2.fillStyle = "rgba(255,255,255,.85)";
    const w = 1.5 * scale;
    x2.fillRect(gx - R * 1.6, gy - w / 2, R * 3.2, w);
    x2.fillRect(gx - w / 2, gy - R * 1.6, w, R * 3.2);
  }
  return c.toDataURL("image/jpeg", 0.86);
}

const made = new Map<string, string>();

/** A texture as a data: URL. Story pages use 500×1040; the share image paints a bigger one. */
export function texture(name: TextureName, W = 500, H = 1040): string {
  const key = `${name}:${W}x${H}`;
  let url = made.get(key);
  if (!url) {
    url = paint(TEX[name], W, H);
    made.set(key, url);
  }
  return url;
}

/** Paint textures ahead of time when the browser is idle, so the next page never stutters. */
export function warm(names: TextureName[]) {
  const queue = [...new Set(names)];
  const step = () => {
    const n = queue.shift();
    if (!n) return;
    texture(n);
    if (queue.length) (window.requestIdleCallback ?? ((cb: () => void) => setTimeout(cb, 30)))(step);
  };
  step();
}
