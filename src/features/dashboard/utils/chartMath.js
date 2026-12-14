/**
 * Smooth SVG cubic-Bezier path builder using Monotone Cubic (Fritsch-Carlson) interpolation
 * so curves glide smoothly without dipping below zero or ringing artificially.
 */
export const buildSmoothLinePath = (pts = [], minY = -Infinity, maxY = Infinity) => {
  const n = pts.length;
  if (n === 0) return "";
  if (n === 1) {
    return `M ${pts[0].x.toFixed(2)} ${pts[0].y.toFixed(2)}`;
  }

  const dx = [];
  const dy = [];
  const slopes = [];

  for (let i = 0; i < n - 1; i += 1) {
    const ddx = pts[i + 1].x - pts[i].x || 1;
    const ddy = pts[i + 1].y - pts[i].y;
    dx.push(ddx);
    dy.push(ddy);
    slopes.push(ddy / ddx);
  }

  const tangents = new Array(n);
  tangents[0] = slopes[0];
  tangents[n - 1] = slopes[n - 2];

  for (let i = 1; i < n - 1; i += 1) {
    if (slopes[i - 1] * slopes[i] <= 0) {
      tangents[i] = 0;
    } else {
      tangents[i] = (slopes[i - 1] + slopes[i]) / 2;
    }
  }

  for (let i = 0; i < n - 1; i += 1) {
    if (Math.abs(slopes[i]) < 1e-9) {
      tangents[i] = 0;
      tangents[i + 1] = 0;
    } else {
      const a = tangents[i] / slopes[i];
      const b = tangents[i + 1] / slopes[i];
      const s = a * a + b * b;
      if (s > 9) {
        const t = 3 / Math.sqrt(s);
        tangents[i] = t * a * slopes[i];
        tangents[i + 1] = t * b * slopes[i];
      }
    }
  }

  const clampY = (y) => Math.max(minY, Math.min(maxY, y));
  let path = `M ${pts[0].x.toFixed(2)} ${clampY(pts[0].y).toFixed(2)}`;

  for (let i = 0; i < n - 1; i += 1) {
    const segDx = dx[i] / 3;
    const cp1x = pts[i].x + segDx;
    const cp1y = clampY(pts[i].y + tangents[i] * segDx);
    const cp2x = pts[i + 1].x - segDx;
    const cp2y = clampY(pts[i + 1].y - tangents[i + 1] * segDx);
    path += ` C ${cp1x.toFixed(2)} ${cp1y.toFixed(2)}, ${cp2x.toFixed(2)} ${cp2y.toFixed(
      2
    )}, ${pts[i + 1].x.toFixed(2)} ${clampY(pts[i + 1].y).toFixed(2)}`;
  }

  return path;
};

export const buildSmoothAreaPath = (pts = [], baselineY = 0, minY = -Infinity) => {
  if (pts.length === 0) return "";
  const line = buildSmoothLinePath(pts, minY, baselineY);
  if (pts.length === 1) return "";
  const first = pts[0];
  const last = pts[pts.length - 1];
  return `${line} L ${last.x.toFixed(2)} ${baselineY.toFixed(2)} L ${first.x.toFixed(
    2
  )} ${baselineY.toFixed(2)} Z`;
};

export const computeNiceAxisMax = (peak) => {
  const val = Number(peak || 0);
  if (!(val > 0)) return 1000;
  const magnitude = 10 ** Math.floor(Math.log10(val));
  const scaled = (val * 1.12) / magnitude;
  if (scaled <= 1.5) return Math.ceil(scaled * 2) * (magnitude / 2);
  return Math.ceil(scaled) * magnitude;
};
