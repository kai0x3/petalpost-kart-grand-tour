// Closed-spline circuit geometry: seeded control points, Catmull-Rom sampling,
// arc-length table so karts, gates and item boxes share one progress measure.

export function seededRandom(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function buildTrack(circuit, reverse) {
  const rand = seededRandom(circuit.seed);
  const points = [];
  const n = circuit.turns + 6;
  for (let i = 0; i < n; i++) {
    const angle = (i / n) * Math.PI * 2;
    const wobble = 0.62 + rand() * 0.55;
    points.push({
      x: Math.cos(angle) * circuit.radius * wobble,
      y: Math.sin(angle) * circuit.radius * 0.74 * (0.7 + rand() * 0.45),
    });
  }
  if (reverse) points.reverse();

  const samples = [];
  const perSegment = 26;
  for (let i = 0; i < n; i++) {
    const p0 = points[(i - 1 + n) % n];
    const p1 = points[i];
    const p2 = points[(i + 1) % n];
    const p3 = points[(i + 2) % n];
    for (let j = 0; j < perSegment; j++) {
      const t = j / perSegment;
      const t2 = t * t;
      const t3 = t2 * t;
      samples.push({
        x: 0.5 * (2 * p1.x + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
        y: 0.5 * (2 * p1.y + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3),
      });
    }
  }

  let length = 0;
  for (let i = 0; i < samples.length; i++) {
    const a = samples[i];
    const b = samples[(i + 1) % samples.length];
    a.dist = length;
    length += Math.hypot(b.x - a.x, b.y - a.y);
    a.angle = Math.atan2(b.y - a.y, b.x - a.x);
  }
  return { samples, length, width: 150 };
}

// Point + heading at arc distance d, offset sideways by lateral pixels.
export function trackPoint(track, d, lateral = 0) {
  const total = track.length;
  const wrapped = ((d % total) + total) % total;
  const samples = track.samples;
  let lo = 0;
  let hi = samples.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (samples[mid].dist <= wrapped) lo = mid;
    else hi = mid - 1;
  }
  const a = samples[lo];
  const b = samples[(lo + 1) % samples.length];
  const segLen = Math.max(1, ((b.dist - a.dist) + total) % total);
  const t = Math.min(1, (wrapped - a.dist) / segLen);
  const x = a.x + (b.x - a.x) * t;
  const y = a.y + (b.y - a.y) * t;
  const angle = a.angle;
  return {
    x: x + Math.cos(angle + Math.PI / 2) * lateral,
    y: y + Math.sin(angle + Math.PI / 2) * lateral,
    angle,
  };
}

// Curvature ahead, used by AI braking and drift prompts.
export function curvatureAt(track, d) {
  const a = trackPoint(track, d).angle;
  const b = trackPoint(track, d + 190).angle;
  let diff = b - a;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return Math.abs(diff);
}
