// Closed-spline circuit builder: every one of the 20 circuits is a shaped
// ring of control points (seeded harmonics), sampled into a Catmull-Rom
// spline with tangent, normal, curvature and named corners. Reverse mode
// simply walks the same samples backwards: 20 x 2 = 40 layouts.

export function rng(seed){ let a = seed>>>0 || 1; return () => {
  a |= 0; a = a + 0x6D2B79F5 | 0;
  let t = Math.imul(a ^ a >>> 15, 1 | a);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
  return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

const CORNER_WORDS = ['Postbox','Hedgerow','Lantern','Orchard','Bell','Terrace',
  'Canal','Windmill','Petal','Cobble','Moss','Kiln','Rainbarrel','Gooseberry',
  'Observatory','Cider','Frost','Market','Sorting','Seedling'];

export function buildTrack(circuit, reverse=false){
  const rand = rng(circuit.seed * 7919 + 13);
  const nCtrl = 10 + (circuit.lobes % 5);
  const phase = rand() * Math.PI * 2, phase2 = rand() * Math.PI * 2;
  const ctrl = [];
  for (let i=0;i<nCtrl;i++){
    const a = i/nCtrl * Math.PI*2;
    const r = 940 * (1
      + circuit.wobble * Math.sin(a*circuit.lobes + phase)
      + circuit.wobble*0.55 * Math.sin(a*(circuit.lobes+2) + phase2)
      + (rand()-0.5)*0.10);
    ctrl.push({ x: Math.cos(a)*r*circuit.sx, y: Math.sin(a)*r*circuit.sy });
  }
  // Catmull-Rom sampling, 28 samples per control segment.
  const pts = [];
  const P = i => ctrl[((i % nCtrl) + nCtrl) % nCtrl];
  for (let i=0;i<nCtrl;i++){
    const p0=P(i-1), p1=P(i), p2=P(i+1), p3=P(i+2);
    for (let j=0;j<28;j++){
      const t=j/28, t2=t*t, t3=t2*t;
      pts.push({
        x: .5*((2*p1.x)+(-p0.x+p2.x)*t+(2*p0.x-5*p1.x+4*p2.x-p3.x)*t2+(-p0.x+3*p1.x-3*p2.x+p3.x)*t3),
        y: .5*((2*p1.y)+(-p0.y+p2.y)*t+(2*p0.y-5*p1.y+4*p2.y-p3.y)*t2+(-p0.y+3*p1.y-3*p2.y+p3.y)*t3),
      });
    }
  }
  if (reverse) pts.reverse();
  const N = pts.length;
  let length = 0;
  for (let i=0;i<N;i++){
    const a=pts[i], b=pts[(i+1)%N], c=pts[(i-1+N)%N];
    a.tx=b.x-c.x; a.ty=b.y-c.y;
    const m=Math.hypot(a.tx,a.ty)||1; a.tx/=m; a.ty/=m;
    a.nx=-a.ty; a.ny=a.tx;
    a.seg=Math.hypot(b.x-a.x,b.y-a.y); length+=a.seg; a.dist=length;
  }
  // Curvature -> named corners (local maxima), grip advice per corner.
  const corners=[];
  for (let i=0;i<N;i++){
    const a=pts[(i-6+N)%N], b=pts[i], c=pts[(i+6)%N];
    const cross=(b.x-a.x)*(c.y-b.y)-(b.y-a.y)*(c.x-b.x);
    b.curve=Math.abs(cross)/9000;
  }
  for (let i=0;i<N && corners.length<14;i+=8){
    let best=i; for(let j=i;j<i+8;j++) if(pts[j%N].curve>pts[best%N].curve) best=j;
    if (pts[best%N].curve>0.16)
      corners.push({ at:best%N, name:CORNER_WORDS[(circuit.idx*3+corners.length)%CORNER_WORDS.length]+' Corner',
        sharp: Math.min(1, pts[best%N].curve) });
  }
  // Decor: seeded trees, houses, lamps, fences placed off the racing line.
  const decor=[]; const dr=rng(circuit.seed*104729+7);
  for (let i=0;i<N;i+=7){
    const p=pts[i], side=dr()<.5?-1:1, off=95+dr()*150;
    decor.push({ x:p.x+p.nx*side*off, y:p.y+p.ny*side*off,
      kind:['tree','tree','house','lamp','hedge','flowers','sign'][Math.floor(dr()*7)],
      s:.7+dr()*.9, hue:dr() });
  }
  // Item boxes: rows of 4 across the road, 6 rows per lap.
  const boxes=[];
  for (let r=0;r<6;r++){ const at=Math.floor((r+.5)/6*N);
    for (const lat of [-52,-18,18,52]) boxes.push({ at, lat, taken:0 }); }
  // Petal gates: drift through one to grow the Bloom Chain.
  const gates=[];
  for (let g=0;g<8;g++) gates.push({ at: Math.floor((g+.28)/8*N), lat:(g%2? -34:34), hit:0 });
  // Petal pickups sprinkled on the racing line.
  const petals=[];
  for (let i=0;i<N;i+=11) petals.push({ at:i, lat:Math.sin(i*.35)*46, taken:0 });
  return { pts, N, length, corners, decor, boxes, gates, petals,
    roadHalf: 78, circuit, reverse };
}

export function pointAt(track, at, lat=0){
  const N=track.N, i=((Math.floor(at)%N)+N)%N, f=at-Math.floor(at);
  const a=track.pts[i], b=track.pts[(i+1)%N];
  return { x:a.x+(b.x-a.x)*f + a.nx*lat, y:a.y+(b.y-a.y)*f + a.ny*lat,
           tx:a.tx, ty:a.ty, nx:a.nx, ny:a.ny, curve:a.curve };
}

// Nearest sample near a hint index (karts move continuously, so a local
// window search is exact and cheap); returns index + lateral offset.
export function nearest(track, x, y, hint){
  const N=track.N; let best=hint, bd=1e18;
  for (let d=-40; d<=40; d++){
    const i=((hint+d)%N+N)%N, p=track.pts[i];
    const dd=(p.x-x)**2+(p.y-y)**2;
    if (dd<bd){ bd=dd; best=i; }
  }
  const p=track.pts[best];
  const lat=(x-p.x)*p.nx+(y-p.y)*p.ny;
  const along=(x-p.x)*p.tx+(y-p.y)*p.ty;
  return { idx:best, lat, along, dist:Math.sqrt(bd) };
}
