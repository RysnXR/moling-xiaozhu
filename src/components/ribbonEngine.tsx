import React, { useEffect, useRef } from 'react';

export type RibbonPaletteKey =
  | 'foxTail'
  | 'foxTailBack'
  | 'foxTailFront'
  | 'tassel'
  | 'luanPlumeA'
  | 'luanPlumeB'
  | 'luanPlumeC'
  | 'luanWingNear'
  | 'luanWingFar'
  | 'luanCrest'
  | 'qilinTail'
  | 'qilinMane'
  | 'whisker'
  | 'tortoiseMist'
  | 'tortoiseTail'
  | 'tortoiseNeck'
  | 'dropTendrilL'
  | 'dropTendrilR'
  | 'youngTail'
  | 'youthTail';

export interface RibbonBone {
  /** Bone length in SVG viewBox units */
  len: number;
  /** Resting absolute direction in SVG degrees (0=right, -90=up, 90=down, 180=left) */
  baseAngleDeg: number;
  /** Additive swing amplitude at this bone (degrees). Cumulative toward tip! */
  ampDeg: number;
  /** Traveling-wave phase lag in seconds (increases root → tip) */
  delaySec: number;
}

export interface RibbonInnerStroke {
  /** Fractional lateral offset inside [-1..1] of half-width */
  offset: number;
  /** Start parameter along spine [0..1] */
  uStart: number;
  /** End parameter along spine [0..1] */
  uEnd: number;
  width: number;
  opacity: number;
  /** Optional custom stroke color (must stay in strict 9-color palette) */
  color?: string;
}

export interface RibbonTipEyeSpot {
  /** Position along spine [0..1], e.g. 0.84 */
  u: number;
  rx: number;
  ry: number;
  color: string;
  midColor?: string;
  coreColor?: string;
}

export interface RibbonDef {
  id: string;
  root: [number, number];
  bones: RibbonBone[];
  /** Half-width at each bone junction, length === bones.length + 1 */
  widths: number[];
  /** Optional left/right asymmetry (e.g. fluffy curved tail or winged feather edge) */
  leftScale?: number;
  rightScale?: number;
  durationSec: number;
  phaseSec?: number;
  palette: RibbonPaletteKey;
  opacity?: number;
  /** Stroke width of outer continuous contour (0 to hide stroke) */
  edgeWidth?: number;
  /** Starting u along both sides for contour stroke (hides contour inside root!) */
  edgeStartU?: number;
  /** Subtle inner contour stroke opacity override */
  edgeOpacity?: number;
  /** Smooth brush tip rounding factor (0 = sharp calligraphy tip, 1 = plump) */
  tipRound?: number;
  /** Extra live-deformed fur wisps / rachis strokes that follow the curved spine */
  innerStrokes?: RibbonInnerStroke[];
  /** Optional peacock/phoenix eye-spot anchored directly to the live spine */
  eyeSpot?: RibbonTipEyeSpot;
  /** Optional softer blur filter id flag */
  softBlur?: boolean;
}

export interface RibbonGeometry {
  fillPath: string;
  edgePath: string;
  innerPaths: string[];
  root: [number, number];
  tip: [number, number];
  eyeSpotTransform: string;
}

const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;

/** Catmull-Rom interpolation for 1D or 2D scalar */
function catmullRom(p0: number, p1: number, p2: number, p3: number, t: number): number {
  const t2 = t * t;
  const t3 = t2 * t;
  return (
    0.5 *
    (2 * p1 +
      (-p0 + p2) * t +
      (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
      (-p0 + 3 * p1 - 3 * p2 + p3) * t3)
  );
}

/** Build a smooth open quadratic Bézier path string through points */
function smoothPolyline(pts: Array<[number, number]>, closeWithTip?: [number, number]): string {
  if (pts.length === 0) return '';
  if (pts.length === 1) return `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const mx = (pts[i][0] + pts[i + 1][0]) * 0.5;
    const my = (pts[i][1] + pts[i + 1][1]) * 0.5;
    d += ` Q${pts[i][0].toFixed(1)} ${pts[i][1].toFixed(1)} ${mx.toFixed(1)} ${my.toFixed(1)}`;
  }
  const last = pts[pts.length - 1];
  if (closeWithTip) {
    d += ` Q${last[0].toFixed(1)} ${last[1].toFixed(1)} ${closeWithTip[0].toFixed(1)} ${closeWithTip[1].toFixed(1)}`;
  } else {
    d += ` L${last[0].toFixed(1)} ${last[1].toFixed(1)}`;
  }
  return d;
}

/** Append a smooth curve continuing from the current pen position */
function appendSmooth(pts: Array<[number, number]>): string {
  if (pts.length === 0) return '';
  let d = '';
  for (let i = 0; i < pts.length - 1; i++) {
    const mx = (pts[i][0] + pts[i + 1][0]) * 0.5;
    const my = (pts[i][1] + pts[i + 1][1]) * 0.5;
    d += ` Q${pts[i][0].toFixed(1)} ${pts[i][1].toFixed(1)} ${mx.toFixed(1)} ${my.toFixed(1)}`;
  }
  const last = pts[pts.length - 1];
  d += ` L${last[0].toFixed(1)} ${last[1].toFixed(1)}`;
  return d;
}

/**
 * Computes the complete continuous skinning mesh of a multi-bone ribbon at time `timeSec`.
 * Outputs ONE single unbroken closed Bézier `<path>` (zero overlapping ovals or seams!).
 */
export function computeRibbonGeometry(
  def: RibbonDef,
  timeSec: number,
  ampScale = 1,
  speedScale = 1
): RibbonGeometry {
  const { root, bones, widths } = def;
  const omega = (Math.PI * 2) / Math.max(0.5, def.durationSec);
  const phase = def.phaseSec ?? 0;

  // 1. Forward Kinematics along bone chain with additive wave propagation
  const joints: Array<[number, number]> = [[root[0], root[1]]];
  let cx = root[0];
  let cy = root[1];
  let cumDelta = 0;

  for (let i = 0; i < bones.length; i++) {
    const b = bones[i];
    const wave = Math.sin(omega * (timeSec * speedScale - b.delaySec) + phase);
    cumDelta += b.ampDeg * ampScale * wave;
    const angleRad = (b.baseAngleDeg + cumDelta) * DEG2RAD;
    cx += Math.cos(angleRad) * b.len;
    cy += Math.sin(angleRad) * b.len;
    joints.push([cx, cy]);
  }

  // 2. Oversample smooth Catmull-Rom spine + smooth width envelope
  const samplesPerBone = 3;
  const n = joints.length;
  const spine: Array<[number, number]> = [];
  const sampleW: number[] = [];

  for (let i = 0; i < n - 1; i++) {
    const p0 = joints[Math.max(0, i - 1)];
    const p1 = joints[i];
    const p2 = joints[i + 1];
    const p3 = joints[Math.min(n - 1, i + 2)];

    const w0 = widths[Math.max(0, i - 1)] ?? widths[0];
    const w1 = widths[i] ?? widths[widths.length - 1];
    const w2 = widths[i + 1] ?? widths[widths.length - 1];
    const w3 = widths[Math.min(n - 1, i + 2)] ?? widths[widths.length - 1];

    const steps = i === n - 2 ? samplesPerBone + 1 : samplesPerBone;
    for (let s = 0; s < steps; s++) {
      const t = s / samplesPerBone;
      const sx = catmullRom(p0[0], p1[0], p2[0], p3[0], t);
      const sy = catmullRom(p0[1], p1[1], p2[1], p3[1], t);
      const sw = Math.max(0, catmullRom(w0, w1, w2, w3, t));
      spine.push([sx, sy]);
      sampleW.push(sw);
    }
  }

  const m = spine.length;
  const normals: Array<[number, number]> = [];
  const tangents: Array<[number, number]> = [];

  for (let k = 0; k < m; k++) {
    const prev = spine[Math.max(0, k - 1)];
    const next = spine[Math.min(m - 1, k + 1)];
    let dx = next[0] - prev[0];
    let dy = next[1] - prev[1];
    const len = Math.hypot(dx, dy) || 1;
    dx /= len;
    dy /= len;
    tangents.push([dx, dy]);
    normals.push([-dy, dx]);
  }

  const leftScale = def.leftScale ?? 1;
  const rightScale = def.rightScale ?? 1;
  const leftEdge: Array<[number, number]> = [];
  const rightEdge: Array<[number, number]> = [];

  for (let k = 0; k < m; k++) {
    const [sx, sy] = spine[k];
    const [nx, ny] = normals[k];
    const w = sampleW[k];
    leftEdge.push([sx + nx * w * leftScale, sy + ny * w * leftScale]);
    rightEdge.push([sx - nx * w * rightScale, sy - ny * w * rightScale]);
  }

  // 3. Build ONE continuous closed silhouette path (leftEdge → rounded/sharp tip → reversed rightEdge → close)
  const tip = spine[m - 1];
  const tipW = sampleW[m - 1];
  const tipRound = def.tipRound ?? 0;
  let fillPath = smoothPolyline(leftEdge);
  if (tipRound > 0.05 && tipW > 0.2) {
    const [tx, ty] = tangents[m - 1];
    const extX = tip[0] + tx * tipW * (0.6 + tipRound * 0.9);
    const extY = tip[1] + ty * tipW * (0.6 + tipRound * 0.9);
    fillPath += ` Q${extX.toFixed(1)} ${extY.toFixed(1)} ${rightEdge[m - 1][0].toFixed(1)} ${rightEdge[m - 1][1].toFixed(1)}`;
  } else {
    fillPath += ` L${tip[0].toFixed(1)} ${tip[1].toFixed(1)}`;
  }
  const revRight = rightEdge.slice().reverse();
  fillPath += appendSmooth(revRight) + ' Z';

  // 4. Build open outer contour stroke (starts past `edgeStartU` so root has ZERO dividing line!)
  let edgePath = '';
  if ((def.edgeWidth ?? 0) > 0) {
    const startIdx = Math.min(m - 2, Math.max(0, Math.round((def.edgeStartU ?? 0.14) * (m - 1))));
    const outerLeft = leftEdge.slice(startIdx);
    const outerRight = rightEdge.slice(startIdx).reverse();
    edgePath = smoothPolyline(outerLeft, tip) + appendSmooth(outerRight);
  }

  // 5. Build live-flexing inner ink wisps / feather rachis lines
  const innerPaths: string[] = [];
  if (def.innerStrokes && def.innerStrokes.length > 0) {
    for (const st of def.innerStrokes) {
      const i0 = Math.max(0, Math.round(st.uStart * (m - 1)));
      const i1 = Math.min(m - 1, Math.round(st.uEnd * (m - 1)));
      if (i1 <= i0) continue;
      const pts: Array<[number, number]> = [];
      for (let k = i0; k <= i1; k++) {
        const [sx, sy] = spine[k];
        const [nx, ny] = normals[k];
        const scale = st.offset >= 0 ? leftScale : rightScale;
        const off = st.offset * sampleW[k] * scale;
        pts.push([sx + nx * off, sy + ny * off]);
      }
      innerPaths.push(smoothPolyline(pts));
    }
  }

  // 6. Optional eye-spot transform locked cleanly to the live spine tangent
  let eyeSpotTransform = '';
  if (def.eyeSpot) {
    const ei = Math.min(m - 1, Math.max(0, Math.round(def.eyeSpot.u * (m - 1))));
    const [ex, ey] = spine[ei];
    const [tx, ty] = tangents[ei];
    const deg = Math.atan2(ty, tx) * RAD2DEG;
    eyeSpotTransform = `translate(${ex.toFixed(1)} ${ey.toFixed(1)}) rotate(${deg.toFixed(1)})`;
  }

  return {
    fillPath,
    edgePath,
    innerPaths,
    root: [root[0], root[1]],
    tip: [tip[0], tip[1]],
    eyeSpotTransform,
  };
}

/** Palette gradient stops (strictly limited to the 9 traditional ink-wash colors) */
export function getRibbonStops(
  palette: RibbonPaletteKey,
  isNight: boolean
): Array<{ offset: string; color: string; opacity: number }> {
  switch (palette) {
    case 'foxTail':
      return [
        { offset: '0%', color: '#F5EFE0', opacity: isNight ? 0.96 : 1 },
        { offset: '42%', color: '#F5EFE0', opacity: isNight ? 0.9 : 0.98 },
        { offset: '68%', color: '#EDE3CC', opacity: isNight ? 0.8 : 0.94 },
        { offset: '86%', color: '#75878A', opacity: isNight ? 0.72 : 0.78 },
        { offset: '100%', color: isNight ? '#2A2F3A' : '#424C50', opacity: 0.94 },
      ];
    case 'foxTailBack':
      return [
        { offset: '0%', color: '#EDE3CC', opacity: isNight ? 0.88 : 0.98 },
        { offset: '46%', color: '#F5EFE0', opacity: isNight ? 0.82 : 0.95 },
        { offset: '76%', color: '#75878A', opacity: isNight ? 0.68 : 0.72 },
        { offset: '100%', color: isNight ? '#2A2F3A' : '#424C50', opacity: 0.88 },
      ];
    case 'foxTailFront':
      return [
        { offset: '0%', color: '#F5EFE0', opacity: 0.99 },
        { offset: '36%', color: '#EDE3CC', opacity: 0.96 },
        { offset: '62%', color: '#C9A45C', opacity: isNight ? 0.42 : 0.32 },
        { offset: '82%', color: '#75878A', opacity: 0.78 },
        { offset: '100%', color: isNight ? '#424C50' : '#1F1E1C', opacity: 0.92 },
      ];
    case 'tassel':
      return [
        { offset: '0%', color: '#C9A45C', opacity: 0.98 },
        { offset: '48%', color: '#C9A45C', opacity: 0.92 },
        { offset: '58%', color: '#9D2933', opacity: 0.96 },
        { offset: '100%', color: '#9D2933', opacity: 0.78 },
      ];
    case 'luanPlumeA':
      return [
        { offset: '0%', color: '#789262', opacity: 0.94 },
        { offset: '48%', color: '#789262', opacity: 0.9 },
        { offset: '82%', color: '#424C50', opacity: 0.92 },
        { offset: '100%', color: '#C9A45C', opacity: 0.92 },
      ];
    case 'luanPlumeB':
      return [
        { offset: '0%', color: '#424C50', opacity: 0.94 },
        { offset: '45%', color: '#789262', opacity: 0.92 },
        { offset: '78%', color: '#C9A45C', opacity: 0.94 },
        { offset: '100%', color: '#9D2933', opacity: 0.86 },
      ];
    case 'luanPlumeC':
      return [
        { offset: '0%', color: '#75878A', opacity: 0.9 },
        { offset: '48%', color: '#789262', opacity: 0.88 },
        { offset: '85%', color: '#C9A45C', opacity: 0.94 },
        { offset: '100%', color: '#424C50', opacity: 0.9 },
      ];
    case 'luanWingNear':
      return [
        { offset: '0%', color: '#789262', opacity: 0.96 },
        { offset: '54%', color: '#424C50', opacity: 0.94 },
        { offset: '88%', color: '#C9A45C', opacity: 0.9 },
        { offset: '100%', color: '#EDE3CC', opacity: 0.82 },
      ];
    case 'luanWingFar':
      return [
        { offset: '0%', color: '#424C50', opacity: 0.92 },
        { offset: '56%', color: '#2A2F3A', opacity: 0.88 },
        { offset: '100%', color: '#C9A45C', opacity: 0.78 },
      ];
    case 'luanCrest':
      return [
        { offset: '0%', color: '#C9A45C', opacity: 0.96 },
        { offset: '62%', color: '#C9A45C', opacity: 0.9 },
        { offset: '100%', color: '#9D2933', opacity: 0.94 },
      ];
    case 'qilinTail':
      return [
        { offset: '0%', color: isNight ? '#424C50' : '#1F1E1C', opacity: 0.98 },
        { offset: '36%', color: '#424C50', opacity: 0.92 },
        { offset: '64%', color: '#75878A', opacity: 0.84 },
        { offset: '84%', color: '#C9A45C', opacity: 0.94 },
        { offset: '100%', color: '#9D2933', opacity: 0.92 },
      ];
    case 'qilinMane':
      return [
        { offset: '0%', color: '#424C50', opacity: 0.94 },
        { offset: '42%', color: '#C9A45C', opacity: 0.9 },
        { offset: '100%', color: '#9D2933', opacity: 0.82 },
      ];
    case 'whisker':
      return [
        { offset: '0%', color: '#C9A45C', opacity: 0.95 },
        { offset: '65%', color: '#EDE3CC', opacity: 0.84 },
        { offset: '100%', color: '#75878A', opacity: 0.35 },
      ];
    case 'tortoiseMist':
      return [
        { offset: '0%', color: '#EDE3CC', opacity: isNight ? 0.36 : 0.62 },
        { offset: '48%', color: '#75878A', opacity: isNight ? 0.38 : 0.4 },
        { offset: '100%', color: '#F5EFE0', opacity: 0.08 },
      ];
    case 'tortoiseTail':
      return [
        { offset: '0%', color: '#424C50', opacity: 0.96 },
        { offset: '65%', color: '#2A2F3A', opacity: 0.92 },
        { offset: '100%', color: '#1F1E1C', opacity: 0.86 },
      ];
    case 'tortoiseNeck':
      return [
        { offset: '0%', color: '#424C50', opacity: 0.96 },
        { offset: '55%', color: '#789262', opacity: 0.96 },
        { offset: '100%', color: '#789262', opacity: 0.98 },
      ];
    case 'dropTendrilL':
      return [
        { offset: '0%', color: isNight ? '#424C50' : '#1F1E1C', opacity: 0.94 },
        { offset: '50%', color: '#75878A', opacity: 0.62 },
        { offset: '100%', color: '#EDE3CC', opacity: 0.14 },
      ];
    case 'dropTendrilR':
      return [
        { offset: '0%', color: isNight ? '#424C50' : '#1F1E1C', opacity: 0.92 },
        { offset: '48%', color: '#75878A', opacity: 0.56 },
        { offset: '80%', color: '#C9A45C', opacity: 0.45 },
        { offset: '100%', color: '#F5EFE0', opacity: 0.1 },
      ];
    case 'youngTail':
      return [
        { offset: '0%', color: '#F5EFE0', opacity: 0.98 },
        { offset: '52%', color: '#EDE3CC', opacity: 0.94 },
        { offset: '82%', color: '#75878A', opacity: 0.72 },
        { offset: '100%', color: '#424C50', opacity: 0.88 },
      ];
    case 'youthTail':
      return [
        { offset: '0%', color: '#F5EFE0', opacity: 0.99 },
        { offset: '45%', color: '#EDE3CC', opacity: 0.95 },
        { offset: '75%', color: '#75878A', opacity: 0.74 },
        { offset: '100%', color: isNight ? '#424C50' : '#1F1E1C', opacity: 0.92 },
      ];
  }
}

export interface RibbonHandles {
  grad: SVGLinearGradientElement | null;
  fill: SVGPathElement | null;
  edge: SVGPathElement | null;
  inners: Array<SVGPathElement | null>;
  eye: SVGGElement | null;
}

/**
 * Renders one continuous deformable ink ribbon whose `<path d>` and root-to-tip
 * `<linearGradient>` coordinates update live in-place without React re-renders.
 */
export interface RibbonGroupProps {
  ribbons: RibbonDef[];
  uid: string;
  isNight: boolean;
  isExcited: boolean;
  isSleeping: boolean;
  staticPreview: boolean;
  softFilterId?: string;
}

/**
 * Manages a single shared `requestAnimationFrame` loop for all ribbons inside one group,
 * keeping animation butter-smooth at 60fps with ZERO React state churn.
 */
export const LiveRibbonGroup: React.FC<RibbonGroupProps> = ({
  ribbons,
  uid,
  isNight,
  isExcited,
  isSleeping,
  staticPreview,
  softFilterId,
}) => {
  const handlesRef = useRef<Record<string, RibbonHandles>>({});
  const stateRef = useRef({ isExcited, isSleeping, speedScale: 1, ampScale: 1 });
  stateRef.current.isExcited = isExcited;
  stateRef.current.isSleeping = isSleeping;

  // Initial static geometries computed synchronously so SSR & first paint look complete
  const initialGeoms = ribbons.map((def) => computeRibbonGeometry(def, 0, 1, 1));

  useEffect(() => {
    if (staticPreview) return;
    if (typeof window === 'undefined') return;
    const reduced =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    let rafId = 0;
    let lastTs = performance.now();
    let virtualTime = 0;

    const applyFrame = (t: number, amp: number, speed: number) => {
      for (const def of ribbons) {
        const h = handlesRef.current[def.id];
        if (!h) continue;
        const g = computeRibbonGeometry(def, t, amp, speed);
        if (h.fill) h.fill.setAttribute('d', g.fillPath);
        if (h.edge && g.edgePath) h.edge.setAttribute('d', g.edgePath);
        if (h.grad) {
          h.grad.setAttribute('x1', g.root[0].toFixed(1));
          h.grad.setAttribute('y1', g.root[1].toFixed(1));
          h.grad.setAttribute('x2', g.tip[0].toFixed(1));
          h.grad.setAttribute('y2', g.tip[1].toFixed(1));
        }
        if (def.innerStrokes) {
          for (let i = 0; i < def.innerStrokes.length; i++) {
            const p = h.inners[i];
            if (p && g.innerPaths[i]) p.setAttribute('d', g.innerPaths[i]);
          }
        }
        if (h.eye && g.eyeSpotTransform) {
          h.eye.setAttribute('transform', g.eyeSpotTransform);
        }
      }
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - lastTs) * 0.001));
      lastTs = now;

      if (!document.hidden) {
        const targetSpeed = stateRef.current.isSleeping
          ? 0.62
          : stateRef.current.isExcited
          ? 2.25
          : 1;
        const targetAmp = stateRef.current.isSleeping
          ? 0.45
          : stateRef.current.isExcited
          ? 1.55
          : 1;
        const blend = 1 - Math.exp(-dt * 5.5);
        stateRef.current.speedScale += (targetSpeed - stateRef.current.speedScale) * blend;
        stateRef.current.ampScale += (targetAmp - stateRef.current.ampScale) * blend;
        virtualTime += dt * stateRef.current.speedScale;
        applyFrame(virtualTime, stateRef.current.ampScale, 1);
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [ribbons, staticPreview]);

  const setHandle = (id: string, key: keyof RibbonHandles, el: unknown, index?: number) => {
    if (!handlesRef.current[id]) {
      handlesRef.current[id] = { grad: null, fill: null, edge: null, inners: [], eye: null };
    }
    if (key === 'inners' && typeof index === 'number') {
      handlesRef.current[id].inners[index] = el as SVGPathElement | null;
    } else {
      (handlesRef.current[id] as unknown as Record<string, unknown>)[key] = el;
    }
  };

  const edgeColor = isNight ? 'rgba(245, 239, 224, 0.28)' : 'rgba(66, 76, 80, 0.36)';

  return (
    <>
      <defs>
        {ribbons.map((def, idx) => {
          const g = initialGeoms[idx];
          const gradId = `${uid}-rb-${def.id}`;
          const stops = getRibbonStops(def.palette, isNight);
          return (
            <linearGradient
              key={gradId}
              ref={(el) => setHandle(def.id, 'grad', el)}
              id={gradId}
              gradientUnits="userSpaceOnUse"
              x1={g.root[0].toFixed(1)}
              y1={g.root[1].toFixed(1)}
              x2={g.tip[0].toFixed(1)}
              y2={g.tip[1].toFixed(1)}
            >
              {stops.map((st, si) => (
                <stop
                  key={si}
                  offset={st.offset}
                  stopColor={st.color}
                  stopOpacity={st.opacity}
                />
              ))}
            </linearGradient>
          );
        })}
      </defs>

      {ribbons.map((def, idx) => {
        const g = initialGeoms[idx];
        const gradId = `${uid}-rb-${def.id}`;
        const defaultInnerColor = isNight ? '#EDE3CC' : '#75878A';

        return (
          <g
            key={def.id}
            opacity={def.opacity ?? 1}
            filter={def.softBlur && softFilterId ? `url(#${softFilterId})` : undefined}
          >
            <path
              ref={(el) => setHandle(def.id, 'fill', el)}
              d={g.fillPath}
              fill={`url(#${gradId})`}
            />
            {def.innerStrokes?.map((st, si) => (
              <path
                key={si}
                ref={(el) => setHandle(def.id, 'inners', el, si)}
                d={g.innerPaths[si] ?? ''}
                fill="none"
                stroke={st.color ?? defaultInnerColor}
                strokeWidth={st.width}
                strokeOpacity={st.opacity}
                strokeLinecap="round"
              />
            ))}
            {(def.edgeWidth ?? 0) > 0 && (
              <path
                ref={(el) => setHandle(def.id, 'edge', el)}
                d={g.edgePath}
                fill="none"
                stroke={edgeColor}
                strokeOpacity={def.edgeOpacity ?? 1}
                strokeWidth={def.edgeWidth}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}
            {def.eyeSpot && (
              <g ref={(el) => setHandle(def.id, 'eye', el)} transform={g.eyeSpotTransform}>
                <ellipse
                  cx={0}
                  cy={0}
                  rx={def.eyeSpot.rx}
                  ry={def.eyeSpot.ry}
                  fill={def.eyeSpot.color}
                  opacity="0.92"
                />
                {def.eyeSpot.midColor && (
                  <ellipse
                    cx={0.4}
                    cy={0}
                    rx={def.eyeSpot.rx * 0.66}
                    ry={def.eyeSpot.ry * 0.66}
                    fill={def.eyeSpot.midColor}
                    opacity="0.92"
                  />
                )}
                {def.eyeSpot.coreColor && (
                  <ellipse
                    cx={0.8}
                    cy={0}
                    rx={def.eyeSpot.rx * 0.34}
                    ry={def.eyeSpot.ry * 0.38}
                    fill={def.eyeSpot.coreColor}
                    opacity="0.95"
                  />
                )}
                <circle
                  cx={-def.eyeSpot.rx * 0.22}
                  cy={-def.eyeSpot.ry * 0.2}
                  r={Math.max(0.8, def.eyeSpot.ry * 0.16)}
                  fill="#F5EFE0"
                  opacity="0.86"
                />
              </g>
            )}
          </g>
        );
      })}
    </>
  );
};
