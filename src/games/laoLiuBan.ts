/**
 * 《老六板》琵琶譜面（音遊用）
 *
 * 旋律出處：《弦索十三套》第一集〈老六板〉流行本①。〈老六板〉是全國流傳的傳統民間曲牌（又稱《天下同》），
 * 傳統琵琶小曲絕大多數都是這個「八板」曲牌的變體，數百年前的民間音樂，沒有版權問題。
 * 2/4 拍、26 小節、每拍擊一板。照民間「由慢到快」的習慣彈兩遍：第一遍中板、第二遍快板。
 *
 * 琵琶指法（遊戲改編）：
 * 琵琶定弦 A–d–e–a（老弦、中弦、纏弦、子弦），曲子用 D 調（1 = d）。
 * - 左手「按品」：譜上的音若不是空弦，要按在那根弦的品位上（空弦不用按）。
 * - 右手「彈」（食指向外撥，畫面上往下劃過弦）、「挑」（大指向內撥，往上劃過弦）：
 *   八分音符照琵琶習慣，拍上彈、拍後挑。
 * - 右手「輪」：輪指，四指輪流撥出一串顫音；畫面上在那根弦上連點。用在第一遍句尾長音。
 * - 右手「掃」：一下掃過四根弦的重音，用在開頭、轉快板與結尾。
 * - 左手「推」：按著品把弦往旁邊推，音往上滑一個全音；第二遍的句尾會出現。
 *
 * 簡譜記法：'5,' = 低音 5（下加點），"1'" = 高音 1（上加點）。
 */

export type RightTech = 'tan' | 'tiao' | 'lun' | 'sao';

export interface PluckNote {
  id: number;
  /** 判定時間（秒） */
  time: number;
  tech: RightTech;
  /** 0 老弦、1 中弦、2 纏弦、3 子弦；掃弦為 null */
  string: number | null;
  /** 0 = 空弦；其他是要按的半音數（品位） */
  fret: number;
  /** 簡譜（畫面顯示） */
  label: string;
  /** 音高倍率（相對 zheng.mp3 錄音的 A3） */
  rate: number;
  /** 輪指長度（秒） */
  holdSec?: number;
  /** 左手推弦 */
  push?: boolean;
}

export interface Chart {
  notes: PluckNote[];
  beats: Array<{ time: number; accent: boolean }>;
  pass2Start: number;
  duration: number;
  /** 背景伴奏：胡琴拉旋律、三弦撥低音、堂鼓與小鑼點段落 */
  backing: BackingEvent[];
  /** 畫面右上角的段落名稱：[第一遍, 第二遍] */
  passNames?: [string, string];
  /** 段落開始前浮出的提示字 */
  banners?: Array<{ time: number; text: string }>;
}

export type BackingEvent =
  | { kind: 'erhu'; time: number; rate: number; dur: number; gain: number }
  | { kind: 'sanxian'; time: number; rate: number; gain: number }
  | { kind: 'drum'; time: number; accent: boolean }
  | { kind: 'gong'; time: number };

/**
 * 背景伴奏（每一小節）：
 * - 胡琴：整條旋律照拉，讓玩家就算只彈幾個音，也聽得到完整的曲子。
 * - 三弦：每拍撥一下這一拍的旋律音，低八度。
 * - 堂鼓：每句開頭重擊；fast 時每小節都打。
 */
function backingForBar(
  out: BackingEvent[], bar: Array<[string, number]>, barIdx: number, t: number, spb: number,
  opts: { erhuGain: number; fast: boolean },
) {
  let pos = 0;
  for (const [deg, dur] of bar) {
    const [string, fret] = DEGREE_POS[deg];
    const rate = rateOf(string, fret);
    out.push({ kind: 'erhu', time: t + pos * spb, rate, dur: dur * spb * 0.96, gain: opts.erhuGain });
    if (pos % 1 === 0) out.push({ kind: 'sanxian', time: t + pos * spb, rate: rate / 2, gain: pos === 0 ? 0.3 : 0.2 });
    pos += dur;
  }
  if (barIdx % 4 === 0) out.push({ kind: 'drum', time: t, accent: true });
  else if (opts.fast) out.push({ kind: 'drum', time: t, accent: false });
}

export const STRING_NAMES = ['老弦', '中弦', '纏弦', '子弦'];
/** 四根空弦的音高倍率：A3、D4、E4、A4 */
export const OPEN_RATES = [1, 1.3348, 1.4983, 2];
export const TECH_NAMES: Record<RightTech, string> = { tan: '彈', tiao: '挑', lun: '輪', sao: '掃' };

/** 每個譜上的音在琵琶上怎麼按：[弦, 品位半音] */
const DEGREE_POS: Record<string, [number, number]> = {
  '5,': [0, 0], // 老弦空弦 A3
  '6,': [0, 2], // 老弦按二 B3
  '1': [1, 0], // 中弦空弦 D4
  '2': [2, 0], // 纏弦空弦 E4
  '3': [2, 2], // 纏弦按二 F#4
  '5': [3, 0], // 子弦空弦 A4
  '6': [3, 2], // 子弦按二 B4
  "1'": [3, 5], // 子弦按五 D5
};

export const DEGREE_LABEL: Record<string, string> = {
  '5,': '5̣', '6,': '6̣', '1': '1', '2': '2', '3': '3', '5': '5', '6': '6', "1'": '1̇',
};

const rateOf = (string: number, fret: number) => OPEN_RATES[string] * Math.pow(2, fret / 12);

/** 《老六板》流行本①，每小節 [音, 拍數] */
export const LAO_LIU_BAN: Array<Array<[string, number]>> = [
  [['3', .5], ['3', .5], ['6,', .5], ['2', .5]],
  [['1', 1], ['5,', .5], ['6,', .5]],
  [['1', 1], ['6,', .5], ['1', .5]],
  [['1', .5], ['3', .5], ['2', 1]],
  [['3', .5], ['3', .5], ['6,', .5], ['2', .5]],
  [['1', 1], ['5,', .5], ['6,', .5]],
  [['1', 1], ['3', .5], ['2', .5]],
  [['1', .5], ['6,', .5], ['5,', 1]],
  [['5', .5], ['5', .5], ['3', .5], ['3', .5]],
  [['5', .5], ['5', .5], ['2', 1]],
  [['3', .5], ['2', .5], ['1', .5], ['1', .5]],
  [['6,', .5], ['1', .5], ['2', 1]],
  [['3', .5], ['2', .5], ['2', .5], ['3', .5]],
  [['5', 1], ['5', .5], ['6', .5]],
  [["1'", 1], ['6', .5], ["1'", .5]],
  [["1'", .5], ['6', .5], ['5', 1]],
  [['5', .5], ['6', .5], ['5', .5], ['3', .5]],
  [['2', 1], ['2', .5], ['3', .5]],
  [['5', 1], ['5', .5], ['6', .5]],
  [['5', .5], ['3', .5], ['2', 1]],
  [['2', .5], ['5', .5], ['5', .5], ['2', .5]],
  [['3', .5], ['2', .5], ['1', 1]],
  [['3', .5], ['3', .5], ['6,', .5], ['2', .5]],
  [['1', 1], ['5,', .5], ['6,', .5]],
  [['1', 1], ['3', .5], ['2', .5]],
  [['1', .5], ['6,', .5], ['5,', 1]],
];

/** 第一遍句尾長音用輪指（小節序號從 0 起） */
const LUN_BARS = new Set([3, 7, 9, 11, 15, 19, 21, 25]);
/** 第二遍句尾的「2」改用推弦：在老弦按五（d）再推上一個全音成 e */
const PUSH_BARS = new Set([3, 9, 11, 19]);

/** 推弦往上推多少：全音 */
export const PUSH_RATIO = 1.1225;

export function buildLaoLiuBanChart(opts: {
  bpm1: number;
  bpm2: number;
  /** 句尾長音用輪指 */
  lun?: boolean;
  /** 第二遍句尾推弦 */
  push?: boolean;
  /** 開頭、轉板、結尾掃弦 */
  sao?: boolean;
}): Chart {
  const useLun = opts.lun ?? true;
  const usePush = opts.push ?? true;
  const useSao = opts.sao ?? true;
  const notes: PluckNote[] = [];
  const beats: Chart['beats'] = [];
  const backing: BackingEvent[] = [];
  let id = 1;
  let t = 0;

  const spb1 = 60 / opts.bpm1;
  const sao = (time: number) => {
    backing.push({ kind: 'gong', time });
    if (useSao) notes.push({ id: id++, time, tech: 'sao', string: null, fret: 0, label: '掃', rate: 1 });
  };

  // 開頭：掃弦起板，空兩拍
  sao(0);
  beats.push({ time: 0, accent: true }, { time: spb1, accent: false });
  t = spb1 * 2;

  const playPass = (pass: 1 | 2, bpm: number) => {
    const spb = 60 / bpm;
    LAO_LIU_BAN.forEach((bar, barIdx) => {
      beats.push({ time: t, accent: true }, { time: t + spb, accent: false });
      backingForBar(backing, bar, barIdx, t, spb, { erhuGain: 0.07, fast: pass === 2 });
      let pos = 0;
      bar.forEach(([deg, dur], noteIdx) => {
        const time = t + pos * spb;
        const isLastLong = noteIdx === bar.length - 1 && dur === 1;
        // 拍上彈、拍後挑
        let tech: RightTech = pos % 1 === 0 ? 'tan' : 'tiao';
        let holdSec: number | undefined;
        let push = false;
        let [string, fret] = DEGREE_POS[deg];
        if (useLun && pass === 1 && isLastLong && LUN_BARS.has(barIdx)) {
          tech = 'lun';
          holdSec = spb * 0.9;
        }
        if (usePush && pass === 2 && isLastLong && PUSH_BARS.has(barIdx) && deg === '2') {
          push = true;
          string = 0;
          fret = 5;
        }
        notes.push({ id: id++, time, tech, string, fret, label: DEGREE_LABEL[deg], rate: rateOf(string, fret), holdSec, push });
        pos += dur;
      });
      t += 2 * spb;
    });
  };

  playPass(1, opts.bpm1);
  sao(t); // 轉快板
  beats.push({ time: t, accent: true });
  t += spb1 * 1.5;
  const pass2Start = t;
  playPass(2, opts.bpm2);
  sao(t); // 收板
  beats.push({ time: t, accent: true });

  notes.sort((a, b) => a.time - b.time);
  const faster = opts.bpm2 > opts.bpm1;
  return {
    notes, beats, pass2Start, duration: t + 1.5, backing,
    passNames: faster ? ['中板', '快板'] : ['第一遍', '第二遍'],
    banners: [{ time: pass2Start, text: faster ? '轉快板' : '第二遍' }],
  };
}

/**
 * 入門譜（獨立重寫，不是把正式譜刪一半）
 *
 * 參考音遊低難度譜的通則（例如 osu!taiko 的 Kantan 規範：主要用每兩拍一顆的節奏、
 * 偶爾每拍一顆，連續每拍一顆最多 7 顆就要接至少 3 拍的休息；同一段不換顏色/操作）：
 * - 只有一種指法「彈」（往下劃），沒有挑、輪、掃、推。
 * - 左手自動按品，玩家只管右手。
 * - 全曲同一個速度，不轉快板。
 * - 第一遍：每小節第一拍彈一下（每兩拍一顆），每 8 小節的句尾空一下喘口氣。
 * - 第二遍：每拍彈一下，每句前三小節連彈 6 顆，句尾那一小節休息（3 拍）；最後一句中間先喘一拍再收尾。
 * - 背景胡琴整條旋律照拉，讓曲子還是聽得出是《老六板》。
 */
export function buildBeginnerChart(opts: {
  bpm: number;
  /** 初學：兩遍都每拍彈一下（只在每 8 小節的句尾休息） */
  everyBeat?: boolean;
}): Chart {
  const notes: PluckNote[] = [];
  const beats: Chart['beats'] = [];
  const backing: BackingEvent[] = [];
  const spb = 60 / opts.bpm;
  let id = 1;
  let t = spb * 2; // 開頭空兩拍

  beats.push({ time: 0, accent: true }, { time: spb, accent: false });

  // 第二遍每句的「休息小節」：句尾長音那一小節
  const REST_BARS_P2 = new Set([3, 7, 11, 15, 19, 21]);
  // 第一遍每 8 小節左右空一下
  const REST_BARS_P1 = new Set([7, 15, 21]);

  const playPass = (pass: 1 | 2) => {
    LAO_LIU_BAN.forEach((bar, barIdx) => {
      beats.push({ time: t, accent: true }, { time: t + spb, accent: false });
      // 這一小節玩家要彈哪幾拍
      backingForBar(backing, bar, barIdx, t, spb, { erhuGain: 0.1, fast: pass === 2 });
      let playBeats: number[];
      if (opts.everyBeat) playBeats = REST_BARS_P1.has(barIdx) ? [] : [0, 1];
      else if (pass === 1) playBeats = REST_BARS_P1.has(barIdx) ? [] : [0];
      else if (barIdx === 24) playBeats = [0]; // 最後一句連彈太長，這裡先喘一拍
      else if (barIdx === 25) playBeats = [0, 1]; // 最後一小節彈到收尾的長音
      else playBeats = REST_BARS_P2.has(barIdx) ? [] : [0, 1];

      let pos = 0;
      bar.forEach(([deg, dur]) => {
        const time = t + pos * spb;
        const [string, fret] = DEGREE_POS[deg];
        const rate = rateOf(string, fret);
        if (playBeats.includes(pos)) {
          notes.push({ id: id++, time, tech: 'tan', string, fret, label: DEGREE_LABEL[deg], rate });
        }
        pos += dur;
      });
      t += 2 * spb;
    });
  };

  backing.push({ kind: 'gong', time: spb * 2 });
  playPass(1);
  // 兩遍之間空一小節
  beats.push({ time: t, accent: true }, { time: t + spb, accent: false });
  t += 2 * spb;
  const pass2Start = t;
  backing.push({ kind: 'gong', time: t });
  playPass(2);
  backing.push({ kind: 'gong', time: t });

  notes.sort((a, b) => a.time - b.time);
  return {
    notes, beats, pass2Start, duration: t + 1.5, backing,
    passNames: ['第一遍', '第二遍'],
    banners: opts.everyBeat
      ? [{ time: spb * 2, text: '每拍彈一下' }, { time: pass2Start, text: '第二遍' }]
      : [{ time: spb * 2, text: '每小節彈一下' }, { time: pass2Start, text: '第二遍：每拍彈一下' }],
  };
}
