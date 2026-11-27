export const seasons = {
  Spring: {
    warm: 1,
    clear: 1,
    description: "Warm, fresh and clear colours.",
    colours: [
      "#F6D477",
      "#F39C83",
      "#A7C86C",
      "#43B6AA",
      "#F9E7B6",
      "#E87850",
      "#73B9D1",
      "#B88A54",
    ],
  },
  Summer: {
    warm: -1,
    clear: -1,
    description: "Cool, soft and muted colours.",
    colours: [
      "#B9C7DD",
      "#C9A6BC",
      "#9BA9C5",
      "#A0B7AE",
      "#DDD6E5",
      "#9A7195",
      "#6787A0",
      "#C3B4B7",
    ],
  },
  Autumn: {
    warm: 1,
    clear: -1,
    description: "Warm, earthy and softened colours.",
    colours: [
      "#8B914D",
      "#BC6943",
      "#C89C43",
      "#79553D",
      "#376963",
      "#D4B38A",
      "#9A4D39",
      "#65764A",
    ],
  },
  Winter: {
    warm: -1,
    clear: 1,
    description: "Cool, clear and high-contrast colours.",
    colours: [
      "#233C80",
      "#AB164D",
      "#00846D",
      "#623A94",
      "#20232C",
      "#F3F4FA",
      "#E53764",
      "#46A9CD",
    ],
  },
};
export const clamp = (n, min = -1, max = 1) => Math.max(min, Math.min(max, n));
export function rgbToLab(rgb) {
  const [r, g, b] = rgb.map((v) => {
    v /= 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  const f = (v) =>
    v > 216 / 24389 ? Math.cbrt(v) : ((24389 / 27) * v + 16) / 116;
  const x = f((0.4124564 * r + 0.3575761 * g + 0.1804375 * b) / 0.95047),
    y = f(0.2126729 * r + 0.7151522 * g + 0.072175 * b),
    z = f((0.0193339 * r + 0.119192 * g + 0.9503041 * b) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}
export function median(values) {
  const v = [...values].sort((a, b) => a - b),
    i = Math.floor(v.length / 2);
  return v.length % 2 ? v[i] : (v[i - 1] + v[i]) / 2;
}
export function aggregate(samples) {
  return [0, 1, 2].map((i) => median(samples.map((s) => s[i])));
}
export function classify(skin, hair = null, votes = []) {
  const [L, a, b] = skin,
    C = Math.hypot(a, b),
    h = ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360; // Deliberately provisional, not trained thresholds.
  const warm = clamp((b - 0.85 * a - 5) / 15);
  const contrast = hair ? Math.abs(L - hair[0]) : null;
  const clear = clamp(
    (0.65 * (C - 24)) / 20 +
      (contrast === null ? 0 : (0.35 * (contrast - 30)) / 25),
  );
  const scores = Object.entries(seasons)
    .map(([name, s]) => {
      let fit = 50 + 20 * s.warm * warm + 20 * s.clear * clear;
      for (const vote of votes) {
        if (vote === name) fit += 9;
      }
      return { name, fit: clamp(fit, 0, 100) };
    })
    .sort((x, y) => y.fit - x.fit);
  return {
    scores,
    L,
    a,
    b,
    C,
    h,
    warm,
    clear,
    contrast,
    margin: scores[0].fit - scores[1].fit,
  };
}
