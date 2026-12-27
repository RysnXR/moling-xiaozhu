import React, { useCallback, useEffect, useRef, useState } from 'react';
import { X, RotateCcw } from 'lucide-react';
import { soundEngine } from '../utils/soundEngine';
import {
  Chart,
  OPEN_RATES,
  PluckNote,
  PUSH_RATIO,
  STRING_NAMES,
  TECH_NAMES,
  buildBeginnerChart,
  buildLaoLiuBanChart,
} from '../games/laoLiuBan';

export interface PipaResult {
  mode: Mode;
  grade: 'S' | 'A' | 'B' | 'C' | 'D';
  accuracy: number;
  maxCombo: number;
  perfect: number;
  great: number;
  good: number;
  miss: number;
}

interface PipaGameProps {
  isNight: boolean;
  petName: string;
  onFinish: (result: PipaResult) => void;
  onClose: () => void;
}

type Judge = 'perfect' | 'great' | 'good' | 'miss';
export type Mode = 'beginner' | 'novice' | 'adept' | 'advanced' | 'normal';

interface ModeConfig {
  label: string;
  /** 這一級比上一級多了什麼 */
  desc: string;
  win: number;
  lunTaps: number;
  /** 提示圈提前出現的秒數 */
  approach: number;
  /** 左手自動按品 */
  leftAuto: boolean;
  /** 撥錯弦或方向反了也算「可」 */
  lenient: boolean;
  build: () => Chart;
}

/**
 * 五個難度，每一級只多一樣新東西（參考 osu! 官方的難度階梯：低難度大多每兩拍或每拍一顆、
 * 要有休息；往上才出現半拍連打和複合操作，相鄰兩級之間不要跳太大）：
 * 1 入門：只彈重拍，每小節一下 → 2 初學：每拍一下、稍快 → 3 熟手：加「挑」，整條旋律都要彈
 * → 4 進階：左手自己按品，加掃弦、輪指，轉快板 → 5 正式：加推弦，接近民間速度
 */
const MODES: Record<Mode, ModeConfig> = {
  beginner: {
    label: '入門', desc: '只用右手往下彈，第一遍每小節一下、第二遍每拍一下。左手自動。',
    win: 1.6, lunTaps: 2, approach: 1.15, leftAuto: true, lenient: true,
    build: () => buildBeginnerChart({ bpm: 76 }),
  },
  novice: {
    label: '初學', desc: '一樣只用「彈」，改成每拍都彈、速度稍快。左手自動。',
    win: 1.5, lunTaps: 2, approach: 1.1, leftAuto: true, lenient: true,
    build: () => buildBeginnerChart({ bpm: 84, everyBeat: true }),
  },
  adept: {
    label: '熟手', desc: '加上「挑」：拍上往下彈、半拍往上挑，整條旋律都要彈。左手自動。',
    win: 1.4, lunTaps: 2, approach: 1.05, leftAuto: true, lenient: false,
    build: () => buildLaoLiuBanChart({ bpm1: 72, bpm2: 72, lun: false, push: false, sao: false }),
  },
  advanced: {
    label: '進階', desc: '左手要自己按品，加上掃弦和輪指，第二遍轉快板。',
    win: 1.25, lunTaps: 2, approach: 1.0, leftAuto: false, lenient: false,
    build: () => buildLaoLiuBanChart({ bpm1: 70, bpm2: 100, push: false }),
  },
  normal: {
    label: '正式', desc: '加上推弦，中板轉快板，接近民間演奏的速度。',
    win: 1, lunTaps: 3, approach: 0.95, leftAuto: false, lenient: false,
    build: () => buildLaoLiuBanChart({ bpm1: 84, bpm2: 126 }),
  },
};

const BASE_WIN = { perfect: 0.06, great: 0.105, good: 0.16 };
const LEAD_IN = 2.4;
const LEFT_GRACE = 0.1;
const MISTOUCH_MS = 160; // 撥中後這段時間內劃到的其他弦不算 // 右手先撥、左手稍晚按到也算
const FRETS = [2, 5]; // 這首曲子用到的品位（半音數）

interface NoteState {
  note: PluckNote;
  judged: Judge | null;
  pendingLeftAt: number | null;
  lunTaps: number;
  lunDone: boolean;
  pushDeadline: number | null;
  pushDone: boolean;
  voice: { push: (r: number) => void } | null;
}

interface PointerInfo {
  zone: 'L' | 'R';
  string: number;
  fret: number;
  startY: number;
  lastY: number;
  pushed: boolean;
  crossings: Array<{ s: number; t: number }>;
  /** 右手落指時正好壓在這根弦上：一動就算撥了這根弦 */
  armed: number;
  fired: Map<number, number>;
  /** 這根手指上一次撥中音的時間：剛撥中後一小段時間內劃過的其他弦不算（避免太用力帶到隔壁弦） */
  lastHitAt: number;
}

const isTouchDevice = () =>
  typeof window !== 'undefined' &&
  (window.matchMedia?.('(pointer: coarse)').matches || 'ontouchstart' in window);

export const PipaGame: React.FC<PipaGameProps> = ({ isNight, petName, onFinish, onClose }) => {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [phase, setPhase] = useState<'intro' | 'playing' | 'result'>('intro');
  const [mode, setMode] = useState<Mode>(() => {
    const saved = typeof localStorage !== 'undefined' ? localStorage.getItem('moling.pipa.mode') : null;
    return saved && saved in MODES ? (saved as Mode) : 'beginner';
  });
  useEffect(() => {
    try {
      localStorage.setItem('moling.pipa.mode', mode);
    } catch {
      // 無痕模式等情況存不了，沒關係
    }
  }, [mode]);
  const [touch] = useState(isTouchDevice);
  const [portrait, setPortrait] = useState(() => window.innerHeight > window.innerWidth);
  const [hud, setHud] = useState({ score: 0, progress: 0, pass: '' });
  const [result, setResult] = useState<PipaResult | null>(null);

  const chartRef = useRef<Chart | null>(null);
  const notesRef = useRef<NoteState[]>([]);
  const songStartRef = useRef(0);
  const pointersRef = useRef<Map<number, PointerInfo>>(new Map());
  const keysDownRef = useRef<Set<string>>(new Set());
  const statsRef = useRef({ perfect: 0, great: 0, good: 0, miss: 0, combo: 0, maxCombo: 0, points: 0 });
  const popupsRef = useRef<Array<{ text: string; color: string; x: number; y: number; born: number }>>([]);
  const stringFlashRef = useRef<number[]>([0, 0, 0, 0]);
  const scheduledBeatRef = useRef(0);
  const scheduledBackingRef = useRef(0);
  const modeRef = useRef<ModeConfig>(MODES.beginner);
  const leftAutoRef = useRef(!touch); // 電腦版暫時左手自動
  const demoRef = useRef(false); // 示範演奏：自動照譜彈，不給修為
  const finishedRef = useRef(false);
  const rafRef = useRef(0);
  const sizeRef = useRef({ w: 800, h: 400, dpr: 1 });

  useEffect(() => {
    const onResize = () => setPortrait(window.innerHeight > window.innerWidth);
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onResize);
    };
  }, []);

  const blocked = touch && portrait;
  const songTime = () => soundEngine.gameTime() - songStartRef.current;

  // ───────── 版面 ─────────
  const stripH = () => Math.max(46, sizeRef.current.h * 0.19);
  const stringY = (s: number) => {
    const { h } = sizeRef.current;
    const top = stripH();
    return top + (h - top) * (0.17 + s * 0.215);
  };
  const stringGap = () => (sizeRef.current.h - stripH()) * 0.215;
  const fretX = (n: number) => {
    const { w } = sizeRef.current;
    const frac = (1 - Math.pow(2, -n / 12)) / (1 - Math.pow(2, -7 / 12));
    return w * (0.035 + 0.385 * frac);
  };
  const pluckX = () => sizeRef.current.w * 0.765;

  const nearestString = (y: number) => {
    let best = -1;
    let bestD = Infinity;
    for (let s = 0; s < 4; s++) {
      const d = Math.abs(y - stringY(s));
      if (d < bestD) {
        bestD = d;
        best = s;
      }
    }
    return bestD <= stringGap() * 0.62 ? best : -1;
  };
  const nearestFret = (x: number) => {
    let best = 0;
    let bestD = Infinity;
    for (const f of FRETS) {
      const d = Math.abs(x - fretX(f));
      if (d < bestD) {
        bestD = d;
        best = f;
      }
    }
    return best;
  };

  const addPopup = (text: string, color: string, x: number, y: number) => {
    popupsRef.current.push({ text, color, x, y, born: performance.now() });
    if (popupsRef.current.length > 8) popupsRef.current.shift();
  };

  const judgeColor: Record<Judge, string> = { perfect: '#C9A45C', great: '#789262', good: '#75878A', miss: '#9D2933' };
  const judgeText: Record<Judge, string> = { perfect: '絕', great: '妙', good: '可', miss: '失' };

  const record = (j: Judge, x: number, y: number, label?: string) => {
    const s = statsRef.current;
    s[j] += 1;
    s.points += j === 'perfect' ? 100 : j === 'great' ? 70 : j === 'good' ? 40 : 0;
    if (j === 'miss') s.combo = 0;
    else {
      s.combo += 1;
      s.maxCombo = Math.max(s.maxCombo, s.combo);
    }
    if (label !== '') addPopup(label ?? judgeText[j], judgeColor[j], x, y);
  };

  const timingJudge = (dt: number): Judge => {
    const k = modeRef.current.win;
    const a = Math.abs(dt);
    if (a <= BASE_WIN.perfect * k) return 'perfect';
    if (a <= BASE_WIN.great * k) return 'great';
    return 'good';
  };

  /** 左手目前按在哪些 (弦, 品) */
  const leftPressing = (string: number, fret: number) => {
    if (leftAutoRef.current) return true;
    for (const p of pointersRef.current.values()) {
      if (p.zone === 'L' && p.string === string && p.fret === fret) return true;
    }
    return false;
  };

  const leftOk = (n: PluckNote) => n.fret === 0 || n.string === null || leftPressing(n.string, n.fret);

  const sound = (ns: NoteState) => {
    ns.voice = soundEngine.pluckPipa(ns.note.rate, { gain: 0.85, ring: 0.8 });
  };

  const resolve = (ns: NoteState, now: number) => {
    const j = timingJudge(now - ns.note.time);
    ns.judged = j;
    sound(ns);
    const s = ns.note.string ?? 1;
    stringFlashRef.current[s] = performance.now();
    record(j, pluckX(), stringY(s) - 26);
    if (ns.note.push) ns.pushDeadline = now + 0.55;
    if (ns.note.tech === 'lun') ns.lunTaps = 1;
  };

  /** 右手的一個動作：劃過弦（down = 往下＝彈、up = 往上＝挑）或點弦（輪） */
  /** 回傳 true 表示這一下有對到（或判錯）某個音 */
  const rightAction = (string: number, kind: 'down' | 'up' | 'tap'): boolean => {
    if (finishedRef.current) return false;
    const now = songTime();
    stringFlashRef.current[string] = performance.now();
    const win = BASE_WIN.good * modeRef.current.win;

    // 輪指進行中：在這根弦上連點都算
    for (const ns of notesRef.current) {
      if (ns.note.tech === 'lun' && ns.judged !== null && !ns.lunDone && ns.note.string === string) {
        ns.lunTaps += 1;
        for (let i = 0; i < 3; i++) soundEngine.pluckPipa(ns.note.rate, { when: soundEngine.gameTime() + i * 0.045, gain: 0.45, ring: 0.2 });
        return true;
      }
    }

    const wantTech = kind === 'down' ? 'tan' : kind === 'up' ? 'tiao' : 'lun';
    const target = notesRef.current.find(
      (ns) => ns.judged === null && ns.pendingLeftAt === null && ns.note.string === string &&
        Math.abs(ns.note.time - now) <= win &&
        (ns.note.tech === wantTech || (ns.note.tech === 'lun' && kind !== 'tap')),
    );
    if (!target && modeRef.current.lenient && kind !== 'tap') {
      // 入門：弦撥錯或方向反了也算「可」，照樣響正確的音，並提示怎麼做比較好
      const near = notesRef.current
        .filter((ns) => ns.judged === null && ns.note.string !== null && Math.abs(ns.note.time - now) <= win)
        .sort((a, b) => Math.abs(a.note.time - now) - Math.abs(b.note.time - now))[0];
      if (near) {
        near.judged = 'good';
        sound(near);
        const ns2 = near.note.string ?? 1;
        stringFlashRef.current[ns2] = performance.now();
        record('good', pluckX(), stringY(ns2) - 26, near.note.string !== string ? `可・${STRING_NAMES[ns2]}` : '可・往下彈');
        return true;
      }
    }
    if (!target) {
      // 指法做反了：附近有這根弦的音，但方向不對
      const wrong = notesRef.current.find(
        (ns) => ns.judged === null && ns.note.string === string && Math.abs(ns.note.time - now) <= win && ns.note.tech !== 'sao',
      );
      if (wrong && kind !== 'tap') {
        wrong.judged = 'miss';
        soundEngine.pluckPipa(wrong.note.rate, { gain: 0.4, ring: 0.3 });
        record('miss', pluckX(), stringY(string) - 26, wrong.note.tech === 'tan' ? '要往下彈' : wrong.note.tech === 'tiao' ? '要往上挑' : '失');
        if (wrong.note.tech === 'lun') wrong.lunDone = true;
        return true;
      }
      // 空撥：照弦響一下，不扣分
      if (kind !== 'tap') soundEngine.pluckPipa(OPEN_RATES[string], { gain: 0.3, ring: 0.35 });
      return false;
    }
    if (!leftOk(target.note)) {
      target.pendingLeftAt = now;
      return true;
    }
    resolve(target, now);
    return true;
  };

  const trySao = () => {
    const now = songTime();
    const win = 0.22 * modeRef.current.win;
    const target = notesRef.current.find((ns) => ns.judged === null && ns.note.tech === 'sao' && Math.abs(ns.note.time - now) <= win);
    soundEngine.strumPipa(OPEN_RATES, target ? 0.62 : 0.32);
    stringFlashRef.current = [1, 1, 1, 1].map(() => performance.now());
    if (target) {
      target.judged = timingJudge(now - target.note.time);
      record(target.judged, pluckX(), stripH() + 18, '掃');
    }
  };

  const onLeftPress = (string: number, fret: number) => {
    const now = songTime();
    for (const ns of notesRef.current) {
      if (ns.pendingLeftAt !== null && ns.note.string === string && ns.note.fret === fret && now - ns.pendingLeftAt <= LEFT_GRACE) {
        ns.pendingLeftAt = null;
        resolve(ns, now - 0.02);
      }
    }
  };

  const tryPush = (string: number) => {
    const now = songTime();
    for (const ns of notesRef.current) {
      if (ns.pushDeadline !== null && !ns.pushDone && ns.note.string === string && now <= ns.pushDeadline) {
        ns.pushDone = true;
        ns.pushDeadline = null;
        ns.voice?.push(PUSH_RATIO);
        record('perfect', fretX(ns.note.fret), stringY(string) - 26, '推');
      }
    }
  };

  // ───────── 開始 / 結束 ─────────
  const start = useCallback(async (demo = false) => {
    soundEngine.unlock();
    demoRef.current = demo;
    leftAutoRef.current = demo || !touch || MODES[mode].leftAuto;
    if (touch && !demo) {
      try {
        if (!document.fullscreenElement && rootRef.current?.requestFullscreen) await rootRef.current.requestFullscreen();
        const o = screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> };
        await o.lock?.('landscape');
      } catch {
        // iPhone Safari 不支援全螢幕或鎖定方向，照樣玩
      }
    }
    const m = MODES[mode];
    modeRef.current = m;
    const chart = m.build();
    chartRef.current = chart;
    notesRef.current = chart.notes.map((note) => ({
      note, judged: null, pendingLeftAt: null, lunTaps: 0, lunDone: false, pushDeadline: null, pushDone: false, voice: null,
    }));
    statsRef.current = { perfect: 0, great: 0, good: 0, miss: 0, combo: 0, maxCombo: 0, points: 0 };
    popupsRef.current = [];
    pointersRef.current.clear();
    scheduledBeatRef.current = 0;
    scheduledBackingRef.current = 0;
    finishedRef.current = false;
    await new Promise((r) => setTimeout(r, 60));
    songStartRef.current = soundEngine.gameTime() + LEAD_IN;
    setResult(null);
    setHud({ score: 0, progress: 0, pass: (chart.passNames ?? ['第一遍', '第二遍'])[0] });
    setPhase('playing');
  }, [mode, touch]);

  const finish = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    const s = statsRef.current;
    const total = notesRef.current.reduce((n, ns) => n + 1 + (ns.note.tech === 'lun' ? 1 : 0) + (ns.note.push ? 1 : 0), 0);
    const accuracy = total ? s.points / (total * 100) : 0;
    const grade: PipaResult['grade'] =
      accuracy >= 0.95 ? 'S' : accuracy >= 0.88 ? 'A' : accuracy >= 0.75 ? 'B' : accuracy >= 0.6 ? 'C' : 'D';
    const res: PipaResult = {
      mode: (Object.keys(MODES) as Mode[]).find((k) => MODES[k] === modeRef.current) ?? 'normal',
      grade, accuracy, maxCombo: s.maxCombo, perfect: s.perfect, great: s.great, good: s.good,
      miss: Math.max(0, total - s.perfect - s.great - s.good),
    };
    setResult(res);
    setPhase('result');
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
    if (!demoRef.current && res.accuracy >= 0.3) onFinish(res);
  }, [onFinish]);

  useEffect(() => {
    if (phase === 'playing' && blocked) {
      finishedRef.current = true;
      setPhase('intro');
    }
  }, [blocked, phase]);

  // ───────── 電腦版（簡易）：左手自動，右手 J 彈、K 挑、L 輪、空白鍵掃 ─────────
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
        return;
      }
      if (phase !== 'playing') return;
      const k = e.key.toLowerCase();
      if (!['j', 'k', 'l', ' '].includes(k)) return;
      e.preventDefault();
      if (e.repeat || keysDownRef.current.has(k)) return;
      keysDownRef.current.add(k);
      if (k === ' ') {
        trySao();
        return;
      }
      // 找最近一個該彈的音所在的弦
      const now = songTime();
      const want = k === 'j' ? 'tan' : k === 'k' ? 'tiao' : 'lun';
      const lunActive = notesRef.current.find((ns) => ns.note.tech === 'lun' && ns.judged !== null && !ns.lunDone);
      let near = lunActive && k === 'l' ? lunActive : notesRef.current.find(
        (ns) => ns.judged === null && ns.note.tech === want && Math.abs(ns.note.time - now) < 0.35,
      );
      if (!near) near = notesRef.current.find((ns) => ns.judged === null && ns.note.string !== null && Math.abs(ns.note.time - now) < 0.35);
      const s = near?.note.string ?? 1;
      rightAction(s, k === 'j' ? 'down' : k === 'k' ? 'up' : 'tap');
      // 推弦自動
      if (near?.note.push) window.setTimeout(() => tryPush(s), 160);
    };
    const up = (e: KeyboardEvent) => keysDownRef.current.delete(e.key.toLowerCase());
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, onClose]);

  // ───────── 觸控：左邊琴頸按品、右邊琴身撥弦 ─────────
  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (phase !== 'playing') return;
    e.preventDefault();
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const { w } = sizeRef.current;
    if (y < stripH() * 0.8) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    if (x < w * 0.46) {
      const s = nearestString(y);
      const f = x < fretX(1) ? 0 : nearestFret(x);
      pointersRef.current.set(e.pointerId, { zone: 'L', string: s, fret: f, startY: y, lastY: y, pushed: false, crossings: [], armed: -1, fired: new Map(), lastHitAt: -1e9 });
      if (s >= 0 && f > 0) onLeftPress(s, f);
    } else if (x > w * 0.52) {
      const s = nearestString(y);
      const onString = s >= 0 && Math.abs(y - stringY(s)) < stringGap() * 0.32;
      pointersRef.current.set(e.pointerId, {
        zone: 'R', string: -1, fret: 0, startY: y, lastY: y, pushed: false, crossings: [],
        armed: onString ? s : -1, fired: new Map(), lastHitAt: -1e9,
      });
      // 落指就在弦上：算一次點弦（輪指用）
      if (onString) rightAction(s, 'tap');
    }
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const p = pointersRef.current.get(e.pointerId);
    if (!p) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    if (p.zone === 'L') {
      // 左手：橫向滑到別的品位、或縱向滑得夠遠到別的弦，就換按的位置；
      // 縱向小幅移動（推弦）則保留原位置並觸發推弦
      const f = x < fretX(1) ? 0 : nearestFret(x);
      const movedFar = Math.abs(y - p.startY) > stringGap() * 0.5;
      const s = movedFar ? nearestString(y) : p.string;
      if (f !== p.fret || s !== p.string) {
        p.string = s;
        p.fret = f;
        p.startY = y;
        p.pushed = false;
        if (s >= 0 && f > 0) onLeftPress(s, f);
      } else if (!p.pushed && p.string >= 0 && Math.abs(y - p.startY) > 16) {
        // 按著往旁邊推 = 推弦
        p.pushed = true;
        tryPush(p.string);
      }
      p.lastY = y;
      return;
    }
    // 右手：落指壓在弦上，一往下或往上動就算撥了那根弦
    const t0 = performance.now();
    if (p.armed >= 0 && Math.abs(y - p.startY) > 10) {
      const s = p.armed;
      p.armed = -1;
      p.fired.set(s, t0);
      p.crossings.push({ s, t: t0 });
      if (rightAction(s, y > p.startY ? 'down' : 'up')) p.lastHitAt = t0;
    }
    // 劃過哪根弦、往哪個方向
    const prev = p.lastY;
    for (let s = 0; s < 4; s++) {
      const ys = stringY(s);
      if ((prev < ys && y >= ys) || (prev > ys && y <= ys)) {
        const dir = y > prev ? 'down' : 'up';
        const t = performance.now();
        if (t - (p.fired.get(s) ?? -1e9) < 200) continue;
        p.fired.set(s, t);
        p.crossings = p.crossings.filter((c) => t - c.t < 280);
        p.crossings.push({ s, t });
        const distinct = new Set(p.crossings.map((c) => c.s));
        if (distinct.size >= 3) {
          p.crossings = [];
          trySao();
        } else if (t - p.lastHitAt < MISTOUCH_MS) {
          // 剛撥中一根弦，手順勢帶過隔壁弦：不出聲、不判定
          continue;
        } else if (rightAction(s, dir)) {
          p.lastHitAt = t;
        }
      }
    }
    p.lastY = y;
  };

  const onPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    pointersRef.current.delete(e.pointerId);
  };

  // ───────── 主迴圈 ─────────
  useEffect(() => {
    if (phase !== 'playing') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      sizeRef.current = { w, h, dpr };
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    };
    resize();
    window.addEventListener('resize', resize);

    const paper = isNight ? '#2A2F3A' : '#F5EFE0';
    const ink = isNight ? '#F5EFE0' : '#1F1E1C';
    const gold = '#C9A45C';
    const wood = isNight ? '#5B4632' : '#B98A56';
    const woodDark = isNight ? '#3B2D20' : '#7A5634';
    const serif = '"Noto Serif TC", serif';
    let hudTick = 0;

    const loop = () => {
      const chart = chartRef.current;
      if (!chart) return;
      const now = songTime();
      const { w, h, dpr } = sizeRef.current;
      const k = modeRef.current.win;
      const top = stripH();
      const gap = stringGap();

      // 拍板
      while (scheduledBeatRef.current < chart.beats.length && chart.beats[scheduledBeatRef.current].time < now + 0.25) {
        const b = chart.beats[scheduledBeatRef.current];
        soundEngine.tapClapper(songStartRef.current + b.time, b.accent);
        scheduledBeatRef.current++;
      }
      // 背景伴奏：胡琴、三弦、堂鼓、小鑼
      const bk = chart.backing;
      while (scheduledBackingRef.current < bk.length && bk[scheduledBackingRef.current].time < now + 0.3) {
        const e = bk[scheduledBackingRef.current];
        scheduledBackingRef.current++;
        if (e.time < now - 0.05) continue;
        const when = songStartRef.current + e.time;
        if (e.kind === 'erhu') soundEngine.playErhu(e.rate, when, e.dur, e.gain);
        else if (e.kind === 'sanxian') soundEngine.pluckSanxian(e.rate, when, e.gain);
        else if (e.kind === 'drum') soundEngine.hitDrum(when, e.accent);
        else soundEngine.hitGong(when);
      }

      // 示範演奏：時間一到就照譜彈
      if (demoRef.current) {
        for (const ns of notesRef.current) {
          const n = ns.note;
          if (ns.judged === null && ns.pendingLeftAt === null && now >= n.time) {
            if (n.tech === 'sao') trySao();
            else rightAction(n.string ?? 0, n.tech === 'tan' ? 'down' : n.tech === 'tiao' ? 'up' : 'tap');
          }
          if (n.tech === 'lun' && ns.judged !== null && !ns.lunDone && now - n.time > ns.lunTaps * 0.11) {
            rightAction(n.string ?? 0, 'tap');
          }
          if (ns.pushDeadline !== null && !ns.pushDone && now > n.time + 0.12) tryPush(n.string ?? 0);
        }
      }

      // 逾時
      for (const ns of notesRef.current) {
        const n = ns.note;
        const s = n.string ?? 1;
        if (ns.pendingLeftAt !== null && now - ns.pendingLeftAt > LEFT_GRACE) {
          ns.pendingLeftAt = null;
          ns.judged = 'miss';
          soundEngine.pluckPipa(0.5, { gain: 0.16, ring: 0.06 });
          record('miss', fretX(n.fret), stringY(s) - 26, '沒按品');
          if (n.tech === 'lun') ns.lunDone = true;
          if (n.push) {
            ns.pushDone = true;
            record('miss', 0, 0, '');
          }
        }
        if (ns.judged === null && ns.pendingLeftAt === null && now - n.time > BASE_WIN.good * k * (n.tech === 'sao' ? 1.4 : 1)) {
          ns.judged = 'miss';
          record('miss', pluckX(), n.tech === 'sao' ? top + 18 : stringY(s) - 26);
          if (n.tech === 'lun') {
            ns.lunDone = true;
            record('miss', 0, 0, '');
          }
          if (n.push) {
            ns.pushDone = true;
            record('miss', 0, 0, '');
          }
        }
        if (ns.pushDeadline !== null && !ns.pushDone && now > ns.pushDeadline) {
          ns.pushDone = true;
          ns.pushDeadline = null;
          record('miss', fretX(n.fret), stringY(s) - 26, '沒推');
        }
        if (n.tech === 'lun' && ns.judged !== null && ns.judged !== 'miss' && !ns.lunDone && now >= n.time + (n.holdSec ?? 0)) {
          ns.lunDone = true;
          if (ns.lunTaps >= modeRef.current.lunTaps) record('perfect', pluckX(), stringY(s) - 26, '輪');
          else record('miss', pluckX(), stringY(s) - 26, '輪不夠');
        }
      }

      // ── 畫面 ──
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = paper;
      ctx.fillRect(0, 0, w, h);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      // 上方譜帶：簡譜和指法往左捲
      const nowX = w * 0.09;
      const pxs = (w - nowX) / 3.2;
      ctx.fillStyle = isNight ? 'rgba(245,239,224,0.05)' : 'rgba(201,164,92,0.10)';
      ctx.fillRect(0, 0, w, top);
      ctx.strokeStyle = '#9D2933';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(nowX, 4);
      ctx.lineTo(nowX, top - 4);
      ctx.stroke();
      for (const b of chart.beats) {
        const bx = nowX + (b.time - now) * pxs;
        if (bx < 0 || bx > w) continue;
        ctx.strokeStyle = isNight ? 'rgba(245,239,224,0.12)' : 'rgba(31,30,28,0.10)';
        ctx.lineWidth = b.accent ? 1.5 : 1;
        ctx.beginPath();
        ctx.moveTo(bx, top * (b.accent ? 0.15 : 0.35));
        ctx.lineTo(bx, top * 0.85);
        ctx.stroke();
      }
      for (const ns of notesRef.current) {
        const n = ns.note;
        const x = nowX + (n.time - now) * pxs;
        if (x < -20 || x > w + 20) continue;
        ctx.globalAlpha = ns.judged !== null ? 0.3 : 1;
        ctx.fillStyle = n.tech === 'sao' ? '#9D2933' : ink;
        ctx.font = `700 ${top * 0.32}px ${serif}`;
        ctx.fillText(n.label, x, top * 0.4);
        ctx.font = `500 ${top * 0.2}px ${serif}`;
        ctx.fillStyle = n.push ? '#9D2933' : '#789262';
        ctx.fillText(n.push ? '推' : n.tech === 'sao' ? '' : TECH_NAMES[n.tech], x, top * 0.75);
      }
      ctx.globalAlpha = 1;

      // 琴頸與琴身
      const neckTop = stringY(0) - gap * 0.55;
      const neckBot = stringY(3) + gap * 0.55;
      ctx.fillStyle = woodDark;
      ctx.beginPath();
      ctx.roundRect(w * 0.02, neckTop, w * 0.46, neckBot - neckTop, 8);
      ctx.fill();
      ctx.fillStyle = wood;
      ctx.beginPath();
      ctx.ellipse(w * 0.76, (neckTop + neckBot) / 2, w * 0.25, (neckBot - neckTop) * 0.62, 0, 0, Math.PI * 2);
      ctx.fill();
      // 鳳眼
      ctx.fillStyle = woodDark;
      for (const fy of [neckTop + (neckBot - neckTop) * 0.12, neckBot - (neckBot - neckTop) * 0.12]) {
        ctx.beginPath();
        ctx.ellipse(w * 0.6, fy, w * 0.012, gap * 0.12, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      // 覆手
      ctx.fillStyle = woodDark;
      ctx.fillRect(w * 0.93, neckTop + gap * 0.2, w * 0.018, neckBot - neckTop - gap * 0.4);

      // 品（相、品的木條）
      for (let n = 1; n <= 7; n++) {
        const fx = fretX(n);
        ctx.fillStyle = FRETS.includes(n) ? '#E8D5A8' : isNight ? 'rgba(232,213,168,0.35)' : 'rgba(232,213,168,0.55)';
        ctx.fillRect(fx - 3, neckTop + 3, 6, neckBot - neckTop - 6);
      }
      ctx.fillStyle = isNight ? '#E8D5A8' : woodDark;
      ctx.font = `600 ${Math.max(10, gap * 0.22)}px ${serif}`;
      for (const f of FRETS) ctx.fillText(f === 2 ? '二品' : '五品', fretX(f), neckTop - Math.max(8, gap * 0.14));

      // 左手按著的位置
      for (const p of pointersRef.current.values()) {
        if (p.zone !== 'L' || p.string < 0) continue;
        ctx.fillStyle = 'rgba(201,164,92,0.55)';
        ctx.beginPath();
        ctx.arc(p.fret > 0 ? fretX(p.fret) : fretX(0.6), stringY(p.string), gap * 0.3, 0, Math.PI * 2);
        ctx.fill();
      }

      // 弦
      for (let s = 0; s < 4; s++) {
        const y = stringY(s);
        const fl = Math.max(0, 1 - (performance.now() - stringFlashRef.current[s]) / 220);
        const vib = fl * 2.5 * Math.sin(performance.now() / 18);
        ctx.strokeStyle = fl > 0 ? `rgba(255,236,190,${0.75 + fl * 0.25})` : isNight ? '#D9CDB0' : '#F7EBCF';
        ctx.lineWidth = 2.6 - s * 0.45;
        ctx.beginPath();
        ctx.moveTo(w * 0.02, y);
        ctx.quadraticCurveTo(w * 0.6, y + vib, w * 0.94, y);
        ctx.stroke();
        ctx.fillStyle = '#F5E6C4';
        ctx.font = `600 ${Math.max(10, gap * 0.2)}px ${serif}`;
        ctx.globalAlpha = 0.9;
        ctx.fillText(STRING_NAMES[s], w * 0.07, y - gap * 0.2);
        ctx.globalAlpha = 1;
      }

      // 提示圈：右手（撥弦處）與左手（品位）
      const baseR = Math.min(gap * 0.36, w * 0.04);
      // 最先要彈的那一個畫實心，後面排隊的只畫淡淡的圈，避免快板時疊成一團
      let soonest = Infinity;
      for (const ns of notesRef.current) {
        if (ns.judged === null && ns.note.tech !== 'sao' && ns.note.time < soonest) soonest = ns.note.time;
      }
      // 由後往前畫：越快要彈的越晚畫，疊在最上面
      for (let ni = notesRef.current.length - 1; ni >= 0; ni--) {
        const ns = notesRef.current[ni];
        const n = ns.note;
        const dt = n.time - now;
        const approach = modeRef.current.approach;
        const showing = ns.judged === null && dt <= approach && dt > -BASE_WIN.good * k;
        const lunActive = n.tech === 'lun' && ns.judged !== null && ns.judged !== 'miss' && !ns.lunDone;
        if (!showing && !lunActive && !(ns.pushDeadline !== null && !ns.pushDone)) continue;
        const shrink = Math.max(0, dt / approach);
        const ringR = baseR * (1 + 2.3 * shrink);
        const alpha = Math.min(1, 1.4 - shrink);

        if (n.tech === 'sao') {
          if (!showing) continue;
          const y0 = stringY(0) - gap * 0.45;
          const y1 = stringY(3) + gap * 0.45;
          const hw = baseR * (0.9 + 2.2 * shrink);
          ctx.globalAlpha = alpha;
          ctx.strokeStyle = '#9D2933';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.roundRect(pluckX() - hw, y0, hw * 2, y1 - y0, hw);
          ctx.stroke();
          ctx.fillStyle = '#9D2933';
          ctx.font = `700 ${baseR * 1.1}px ${serif}`;
          ctx.fillText('掃', pluckX(), y0 - baseR * 0.7);
          ctx.globalAlpha = 1;
          continue;
        }
        const s = n.string ?? 0;
        const y = stringY(s);
        // 左手目標
        if (n.fret > 0 && !modeRef.current.leftAuto && (showing || ns.pushDeadline !== null)) {
          const fx = fretX(n.fret);
          ctx.globalAlpha = alpha;
          ctx.fillStyle = 'rgba(157,41,51,0.25)';
          ctx.beginPath();
          ctx.arc(fx, y, baseR, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#9D2933';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(fx, y, showing ? ringR : baseR, 0, Math.PI * 2);
          ctx.stroke();
          if (n.push) {
            ctx.fillStyle = '#9D2933';
            ctx.font = `700 ${baseR * 0.8}px ${serif}`;
            ctx.fillText('推↕', fx, y - baseR * 1.6);
          }
          ctx.globalAlpha = 1;
        }
        // 右手目標
        if (!showing && !lunActive) continue;
        const px = pluckX();
        const col = n.tech === 'tan' ? (isNight ? '#C9A45C' : '#1F1E1C') : n.tech === 'tiao' ? '#789262' : '#4E6B45';
        if (!lunActive && n.time > soonest + 0.001) {
          // 排隊中的音：只畫圈和小字
          ctx.globalAlpha = alpha * 0.55;
          ctx.strokeStyle = col;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(px, y, ringR, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = col;
          ctx.font = `700 ${baseR * 0.6}px ${serif}`;
          ctx.fillText(TECH_NAMES[n.tech], px + ringR * 0.72, y - ringR * 0.72);
          ctx.globalAlpha = 1;
          continue;
        }
        ctx.globalAlpha = alpha;
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(px, y, baseR * 0.9, 0, Math.PI * 2);
        ctx.fill();
        if (!lunActive) {
          ctx.strokeStyle = col;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(px, y, ringR, 0, Math.PI * 2);
          ctx.stroke();
        } else {
          // 輪指：點的次數
          const need = modeRef.current.lunTaps;
          ctx.fillStyle = gold;
          for (let i = 0; i < need; i++) {
            ctx.globalAlpha = i < ns.lunTaps ? 1 : 0.3;
            ctx.beginPath();
            ctx.arc(px + baseR * 1.4 + i * baseR * 0.55, y, baseR * 0.18, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.globalAlpha = alpha;
        }
        ctx.fillStyle = n.tech === 'tan' && isNight ? '#1F1E1C' : '#F5EFE0';
        ctx.font = `700 ${baseR * 0.85}px ${serif}`;
        ctx.fillText(TECH_NAMES[n.tech], px, y + 1);
        // 方向箭頭
        ctx.fillStyle = col;
        ctx.font = `700 ${baseR * 0.9}px ${serif}`;
        if (n.tech === 'tan') ctx.fillText('↓', px - baseR * 1.55, y);
        if (n.tech === 'tiao') ctx.fillText('↑', px - baseR * 1.55, y);
        if (n.tech === 'lun' && !lunActive) ctx.fillText('⋯', px - baseR * 1.6, y);
        ctx.globalAlpha = 1;
      }

      // 倒數、轉快板
      if (now < 0) {
        ctx.fillStyle = gold;
        ctx.font = `700 ${h * 0.12}px ${serif}`;
        ctx.fillText(String(Math.ceil(-now)), w * 0.5, top + (h - top) * 0.5);
      }
      for (const b of chart.banners ?? []) {
        if (now > b.time - 2 && now < b.time + 0.3) {
          ctx.fillStyle = '#9D2933';
          ctx.font = `700 ${h * 0.065}px ${serif}`;
          ctx.fillText(b.text, w * 0.5, top + 20);
        }
      }

      // 連擊
      const st = statsRef.current;
      if (st.combo >= 5) {
        ctx.fillStyle = gold;
        ctx.font = `700 ${h * 0.06}px ${serif}`;
        ctx.fillText(`${st.combo} 連`, w * 0.76, h - gap * 0.5);
      }

      // 判定字
      const pt = performance.now();
      popupsRef.current = popupsRef.current.filter((p) => pt - p.born < 650);
      for (const p of popupsRef.current) {
        const age = (pt - p.born) / 650;
        ctx.globalAlpha = 1 - age;
        ctx.fillStyle = p.color;
        ctx.font = `700 ${Math.max(15, h * 0.05)}px ${serif}`;
        ctx.fillText(p.text, p.x, p.y - age * 22);
      }
      ctx.globalAlpha = 1;

      // 操作提示
      ctx.fillStyle = ink;
      ctx.globalAlpha = 0.5;
      ctx.font = `500 ${Math.max(10, Math.min(13, w * 0.015))}px ${serif}`;
      if (modeRef.current.leftAuto && modeRef.current.lenient) {
        ctx.fillText('左手自動按品', w * 0.24, h - 9);
        ctx.fillText(touch ? '右手：圈縮到弦上時往下劃過那根弦' : '圈縮到弦上時按 J', w * 0.74, h - 9);
      } else if (modeRef.current.leftAuto) {
        ctx.fillText('左手自動按品', w * 0.24, h - 9);
        ctx.fillText(touch ? '右手：彈往下劃、挑往上劃' : 'J 彈　K 挑', w * 0.74, h - 9);
      } else if (touch) {
        ctx.fillText('左手：按紅圈的品位', w * 0.24, h - 9);
        ctx.fillText('右手：彈往下劃、挑往上劃、輪連點、掃一路劃過四弦', w * 0.74, h - 9);
      } else {
        ctx.fillText('電腦簡易版：左手自動　J 彈　K 挑　L 輪（連按）　空白鍵 掃', w * 0.5, h - 9);
      }
      ctx.globalAlpha = 1;

      hudTick++;
      if (hudTick % 6 === 0) {
        const names = chart.passNames ?? ['第一遍', '第二遍'];
        setHud({ score: Math.round(st.points), progress: Math.max(0, Math.min(1, now / chart.duration)), pass: now >= chart.pass2Start ? names[1] : names[0] });
      }
      if (now > chart.duration && !finishedRef.current) {
        finish();
        return;
      }
      if (!finishedRef.current) rafRef.current = requestAnimationFrame(loop);
    };
    rafRef.current = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(rafRef.current);
      window.removeEventListener('resize', resize);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, isNight, finish, touch]);

  useEffect(() => () => {
    finishedRef.current = true;
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
  }, []);

  const panelBg = isNight ? '#2A2F3A' : '#F5EFE0';
  const textColor = isNight ? '#F5EFE0' : '#1F1E1C';
  const muted = isNight ? '#75878A' : '#424C50';
  const cardBg = isNight ? 'rgba(245,239,224,0.06)' : '#EDE3CC';

  return (
    <div
      ref={rootRef}
      className="fixed inset-0 z-50 flex items-center justify-center"
      style={{ backgroundColor: phase === 'playing' ? panelBg : 'rgba(42, 47, 58, 0.72)', color: textColor }}
      role="dialog"
      aria-modal="true"
      aria-label="撫琴：琵琶彈《老六板》"
    >
      {phase === 'playing' && (
        <>
          <canvas
            ref={canvasRef}
            className="absolute inset-0 w-full h-full touch-none select-none"
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            onContextMenu={(e) => e.preventDefault()}
          />
          <div className="absolute top-0 left-0 h-[3px] pointer-events-none" style={{ width: `${hud.progress * 100}%`, backgroundColor: '#C9A45C' }} />
          <div className="absolute top-1 right-12 text-xs tabular-nums pointer-events-none font-display" style={{ color: muted }}>
            {hud.pass} · {hud.score}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="結束撫琴"
            className="absolute top-0.5 right-1 w-9 h-9 flex items-center justify-center rounded-lg cursor-pointer"
            style={{ color: muted }}
          >
            <X className="w-5 h-5" />
          </button>
        </>
      )}

      {phase !== 'playing' && (
        <div
          className="relative w-[min(600px,94vw)] max-h-[94vh] overflow-y-auto rounded-2xl p-5 sm:p-6 space-y-4 anim-fade-in"
          style={{ backgroundColor: panelBg, border: isNight ? '1px solid rgba(117, 135, 138, 0.28)' : '1px solid #75878A' }}
        >
          <button
            type="button"
            onClick={onClose}
            aria-label="關閉"
            className="absolute top-3 right-3 w-9 h-9 flex items-center justify-center rounded-lg cursor-pointer"
            style={{ color: muted }}
          >
            <X className="w-5 h-5" />
          </button>

          {phase === 'intro' && (
            <>
              <div className="space-y-1 pr-8">
                <div className="seal-stamp inline-block px-2 py-0.5 text-xs rounded-sm">撫琴</div>
                <h2 className="text-xl font-display font-semibold tracking-wide">琵琶 ·《老六板》</h2>
                <p className="text-xs leading-relaxed" style={{ color: muted }}>
                  傳統民間曲牌，譜出《弦索十三套》。彈兩遍，陪{petName}修一段琴心。
                </p>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-medium">難度</p>
                <div className="grid grid-cols-5 gap-1.5">
                  {(Object.keys(MODES) as Mode[]).map((m, i) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setMode(m)}
                      aria-pressed={mode === m}
                      className="min-h-[44px] rounded-lg px-1 py-1.5 text-center cursor-pointer"
                      style={{
                        border: mode === m ? '1.5px solid #C9A45C' : '1px solid rgba(117,135,138,0.45)',
                        backgroundColor: mode === m ? 'rgba(201,164,92,0.14)' : 'transparent',
                      }}
                    >
                      <span className="block text-[10px] tabular-nums" style={{ color: muted }}>{'一二三四五'[i]}</span>
                      <span className="block text-sm font-display font-semibold">{MODES[m].label}</span>
                    </button>
                  ))}
                </div>
                <p className="text-xs leading-relaxed" style={{ color: muted }}>{MODES[mode].desc}</p>
              </div>

              {MODES[mode].leftAuto ? (
                <div className="rounded-lg p-3 space-y-1 text-xs leading-relaxed" style={{ backgroundColor: cardBg }}>
                  <p className="font-display font-semibold">怎麼彈</p>
                  <p style={{ color: muted }}>
                    {MODES[mode].lenient
                      ? `圈縮到哪根弦上，就在那根弦上${touch ? '往下劃一下' : '按 J'}。${touch ? '撥錯弦也算「可」。' : ''}`
                      : touch
                        ? '圈縮到弦上時，「彈」往下劃過那根弦、「挑」往上劃過那根弦。'
                        : '圈縮到弦上時，「彈」按 J、「挑」按 K。'}
                    背景有胡琴、三弦和鼓一起合奏，跟著胡琴的旋律彈就對了。
                  </p>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-2 gap-3 text-xs leading-relaxed">
                    <div className="rounded-lg p-3 space-y-1" style={{ backgroundColor: cardBg }}>
                      <p className="font-display font-semibold">左手 · 琴頸按品</p>
                      <p style={{ color: muted }}>紅圈出現在哪根弦的哪一品，就按住那裡；沒有紅圈是空弦，不用按。看到「推」時按著往旁邊推。</p>
                    </div>
                    <div className="rounded-lg p-3 space-y-1" style={{ backgroundColor: cardBg }}>
                      <p className="font-display font-semibold">右手 · 琴身撥弦</p>
                      <p style={{ color: muted }}>圈縮到弦上時：「彈」往下劃過弦、「挑」往上劃過弦、「輪」在弦上連點、「掃」一路劃過四根弦。</p>
                    </div>
                  </div>
                  {!touch && (
                    <p className="text-xs leading-relaxed rounded-lg p-3" style={{ backgroundColor: cardBg, color: muted }}>
                      這是為手機、平板橫放設計的玩法。電腦先用簡易版：左手自動按品，右手 J 彈、K 挑、L 輪（連按）、空白鍵掃。
                    </p>
                  )}
                </>
              )}

              {blocked ? (
                <div className="rounded-lg p-4 text-center space-y-1" style={{ border: '1px dashed #9D2933' }}>
                  <p className="text-base font-display font-semibold" style={{ color: '#9D2933' }}>請將裝置轉為橫向</p>
                  <p className="text-xs" style={{ color: muted }}>琵琶要兩手分開彈，橫放才能開始。</p>
                </div>
              ) : (
                <div className="grid grid-cols-[1fr_auto] gap-2">
                  <button
                    type="button"
                    onClick={() => void start(false)}
                    className="min-h-[48px] rounded-lg text-sm font-medium cursor-pointer hover:opacity-90"
                    style={{ backgroundColor: '#789262', color: '#F5EFE0' }}
                  >
                    起板開彈
                  </button>
                  <button
                    type="button"
                    onClick={() => void start(true)}
                    className="min-h-[48px] px-4 rounded-lg text-sm font-medium cursor-pointer"
                    style={{ border: '1px solid #789262', color: isNight ? '#F5EFE0' : '#789262' }}
                  >
                    聽示範
                  </button>
                </div>
              )}
            </>
          )}

          {phase === 'result' && result && (
            <div className="text-center space-y-4">
              <div className="seal-stamp inline-block px-2 py-0.5 text-xs rounded-sm">{demoRef.current ? '示範曲終' : '曲終'}</div>
              {demoRef.current && <p className="text-xs" style={{ color: muted }}>示範演奏不計修為，換你彈一次吧。</p>}
              {!demoRef.current && result.accuracy < 0.3 && (
                <p className="text-xs" style={{ color: '#9D2933' }}>準確不到三成，這次不計修為，再彈一次吧。</p>
              )}
              <p className="text-5xl font-display font-bold" style={{ color: '#C9A45C' }}>{result.grade}</p>
              <p className="text-sm tabular-nums">準確 {(result.accuracy * 100).toFixed(1)}% · 最高 {result.maxCombo} 連</p>
              <div className="flex justify-center gap-3 text-xs tabular-nums" style={{ color: muted }}>
                <span style={{ color: '#C9A45C' }}>絕 {result.perfect}</span>
                <span style={{ color: '#789262' }}>妙 {result.great}</span>
                <span>可 {result.good}</span>
                <span style={{ color: '#9D2933' }}>失 {result.miss}</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => void start(false)}
                  disabled={blocked}
                  className="min-h-[44px] rounded-lg text-sm font-medium cursor-pointer flex items-center justify-center gap-1.5"
                  style={{ border: '1px solid #789262', color: isNight ? '#F5EFE0' : '#789262', opacity: blocked ? 0.5 : 1 }}
                >
                  <RotateCcw className="w-4 h-4" />再彈一次
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-[44px] rounded-lg text-sm font-medium cursor-pointer hover:opacity-90"
                  style={{ backgroundColor: '#789262', color: '#F5EFE0' }}
                >
                  回到書齋
                </button>
              </div>
              {blocked && <p className="text-xs" style={{ color: '#9D2933' }}>請將裝置轉為橫向再彈一次</p>}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
