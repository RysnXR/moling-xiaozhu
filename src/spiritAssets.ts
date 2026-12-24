import { AdultForm, PetStage } from './types';

/**
 * ============================================================================
 *  墨靈小築 · 純圖片資產路徑設定表
 * ============================================================================
 *  1. 【背景圖層】
 *     只讀以下兩張圖片，缺檔時自動退回宣紙 / 黛夜純色底（不再用 SVG 畫波浪山丘）：
 *       /public/assets/bg/shanshui_day.png
 *       /public/assets/bg/shanshui_night.png
 *
 *  2. 【靈獸立繪】
 *     只讀 `/public/assets/spirits/{id}_{stage}.png`（缺檔只顯示淡墨底色＋「待匯入立繪」文字）：
 *       - id（拼音）：qingluan / xuangui / qilin / yunhu（未定分支前期預設使用 ink）
 *       - stage：drop / young / youth / adult
 *     現有 4 張成靈工筆立繪已轉存為正式 1024×1024 PNG：
 *       /public/assets/spirits/qingluan_adult.png
 *       /public/assets/spirits/xuangui_adult.png
 *       /public/assets/spirits/qilin_adult.png
 *       /public/assets/spirits/yunhu_adult.png
 *
 *  3. 【可選拆件圖層模式】
 *     基準畫布統一為 1024×1024（1:1 正方形疊放）。若未來於 `parts` 填入分件 PNG 路徑，
 *     系統會自動切換為多部位獨立律動渲染，並依 `origin`（transform-origin 百分比）旋轉。
 * ============================================================================
 */

export const USE_STATIC_PORTRAITS = false;

export const BG_ASSETS = {
  day: `${import.meta.env.BASE_URL}scene/wall.webp`,
  night: `${import.meta.env.BASE_URL}scene/wall.webp`,
} as const;

export const REFERENCE_RIG_CANVAS = {
  width: 1024,
  height: 1024,
  aspectRatio: '1 / 1',
} as const;

export type PartSlotId =
  | 'backTail'
  | 'wingLeft'
  | 'wingRight'
  | 'body'
  | 'head'
  | 'ornament';

export type PartMotion =
  | 'breathe'
  | 'sway'
  | 'flapLeft'
  | 'flapRight'
  | 'bob'
  | 'drift'
  | 'tailWag';

export type EdgeFeatherLevel = 'none' | 'soft' | 'wide';

export interface RiggedPartSlot {
  id: PartSlotId;
  label: string;
  src: string | null;
  origin: string;
  pivotHint: string;
  motion: PartMotion;
  zIndex: number;
}

export interface SpiritAssetConfig {
  id: AdultForm;
  /** 拼音檔名前綴：qingluan / xuangui / qilin / yunhu */
  slug: string;
  fullTitle: string;
  referenceCanvas: typeof REFERENCE_RIG_CANVAS;
  /** 成靈單圖路徑（嚴格對應 /assets/spirits/{slug}_adult.png） */
  defaultSrc: string;
  /** 宣紙底 PNG 用 'multiply'；完全去背透明 PNG 請改 'normal' */
  blendMode: 'multiply' | 'normal';
  edgeFeather: EdgeFeatherLevel;
  ambientShadow: boolean;
  /** 可選單圖疊加微動層（未放入檔案前維持 null，避免 404；補檔後即可與本體不同相位擺動） */
  optionalLayers: {
    tail: string | null;
    tailOrigin: string;
    ornament: string | null;
    ornamentOrigin: string;
  };
  parts: RiggedPartSlot[];
}

export const SPIRIT_ASSETS: Record<AdultForm, SpiritAssetConfig> = {
  luan: {
    id: 'luan',
    slug: 'qingluan',
    fullTitle: '天音青鸞',
    referenceCanvas: REFERENCE_RIG_CANVAS,
    defaultSrc: '/assets/spirits/qingluan_adult.png',
    blendMode: 'normal',
    edgeFeather: 'none',
    ambientShadow: true,
    optionalLayers: {
      // 補入去背尾巴圖後可改為 '/assets/spirits/qingluan_tail.png'
      tail: null,
      tailOrigin: '48% 58%',
      // 補入去背飄帶／流蘇圖後可改為 '/assets/spirits/qingluan_ornament.png'
      ornament: null,
      ornamentOrigin: '50% 30%',
    },
    parts: [
      { id: 'backTail', label: '孔雀長尾羽', src: null, origin: '48% 58%', pivotHint: '尾羽根部與臀部銜接處', motion: 'sway', zIndex: 1 },
      { id: 'wingLeft', label: '左翼羽層', src: null, origin: '44% 46%', pivotHint: '左肩翼根關節接縫處', motion: 'flapLeft', zIndex: 2 },
      { id: 'wingRight', label: '右翼羽層', src: null, origin: '56% 46%', pivotHint: '右肩翼根關節接縫處', motion: 'flapRight', zIndex: 2 },
      { id: 'body', label: '青鸞軀幹', src: null, origin: '50% 62%', pivotHint: '胸腹重心（呼吸縮放基準）', motion: 'breathe', zIndex: 3 },
      { id: 'head', label: '羽冠頭部', src: null, origin: '46% 38%', pivotHint: '頸項轉折根部', motion: 'bob', zIndex: 4 },
      { id: 'ornament', label: '金翠飄帶', src: null, origin: '50% 30%', pivotHint: '飄帶繫結於頸冠或翼緣處', motion: 'drift', zIndex: 5 },
    ],
  },
  tortoise: {
    id: 'tortoise',
    slug: 'xuangui',
    fullTitle: '玄冥靈龜',
    referenceCanvas: REFERENCE_RIG_CANVAS,
    defaultSrc: '/assets/spirits/xuangui_adult.png',
    blendMode: 'normal',
    edgeFeather: 'none',
    ambientShadow: true,
    optionalLayers: {
      tail: null,
      tailOrigin: '24% 68%',
      ornament: null,
      ornamentOrigin: '48% 36%',
    },
    parts: [
      { id: 'backTail', label: '玄龜短尾', src: null, origin: '24% 68%', pivotHint: '龜尾根部出殼處', motion: 'sway', zIndex: 1 },
      { id: 'wingLeft', label: '左足（選填）', src: null, origin: '36% 72%', pivotHint: '左前肢關節處', motion: 'flapLeft', zIndex: 2 },
      { id: 'wingRight', label: '右足（選填）', src: null, origin: '62% 72%', pivotHint: '右前肢關節處', motion: 'flapRight', zIndex: 2 },
      { id: 'body', label: '玄甲龜殼與盆景松', src: null, origin: '50% 70%', pivotHint: '龜甲底盤中心', motion: 'breathe', zIndex: 3 },
      { id: 'head', label: '靈龜首部', src: null, origin: '68% 55%', pivotHint: '龜頸出殼接縫處', motion: 'bob', zIndex: 4 },
      { id: 'ornament', label: '松梢靈嵐', src: null, origin: '48% 36%', pivotHint: '古松樹冠處', motion: 'drift', zIndex: 5 },
    ],
  },
  qilin: {
    id: 'qilin',
    slug: 'qilin',
    fullTitle: '墨曜麒麟',
    referenceCanvas: REFERENCE_RIG_CANVAS,
    defaultSrc: '/assets/spirits/qilin_adult.png',
    blendMode: 'normal',
    edgeFeather: 'none',
    ambientShadow: true,
    optionalLayers: {
      tail: null,
      tailOrigin: '72% 48%',
      ornament: null,
      ornamentOrigin: '50% 82%',
    },
    parts: [
      { id: 'backTail', label: '筆鋒火焰尾', src: null, origin: '72% 48%', pivotHint: '尾巴根部與臀脊交界處', motion: 'tailWag', zIndex: 1 },
      { id: 'wingLeft', label: '左肩雲焰鬃（選填）', src: null, origin: '40% 42%', pivotHint: '左肩雲氣鬃毛根部', motion: 'flapLeft', zIndex: 2 },
      { id: 'wingRight', label: '右肩雲焰鬃（選填）', src: null, origin: '58% 42%', pivotHint: '右肩雲氣鬃毛根部', motion: 'flapRight', zIndex: 2 },
      { id: 'body', label: '墨鱗軀幹與四蹄', src: null, origin: '50% 74%', pivotHint: '腹底承托中心', motion: 'breathe', zIndex: 3 },
      { id: 'head', label: '金角龍首與鬃毛', src: null, origin: '34% 36%', pivotHint: '頸脊銜接肩部之處', motion: 'bob', zIndex: 4 },
      { id: 'ornament', label: '祥雲與金紋飾', src: null, origin: '50% 82%', pivotHint: '四蹄下方祥雲中心', motion: 'drift', zIndex: 5 },
    ],
  },
  fox: {
    id: 'fox',
    slug: 'yunhu',
    fullTitle: '煙嵐雲狐',
    referenceCanvas: REFERENCE_RIG_CANVAS,
    defaultSrc: '/assets/spirits/yunhu_adult.png',
    blendMode: 'normal',
    edgeFeather: 'none',
    ambientShadow: true,
    optionalLayers: {
      // 補入去背九尾圖後可改為 '/assets/spirits/yunhu_tail.png'
      tail: null,
      tailOrigin: '42% 68%',
      // 補入去背角冠流蘇圖後可改為 '/assets/spirits/yunhu_ornament.png'
      ornament: null,
      ornamentOrigin: '52% 24%',
    },
    parts: [
      { id: 'backTail', label: '九尾雲嵐群', src: null, origin: '42% 68%', pivotHint: '九條狐尾收束之尾根處', motion: 'tailWag', zIndex: 1 },
      { id: 'wingLeft', label: '左耳／左側流蘇（選填）', src: null, origin: '44% 28%', pivotHint: '左耳根或左飾墜接點', motion: 'flapLeft', zIndex: 2 },
      { id: 'wingRight', label: '右耳／右側流蘇（選填）', src: null, origin: '56% 28%', pivotHint: '右耳根或右飾墜接點', motion: 'flapRight', zIndex: 2 },
      { id: 'body', label: '白狐軀幹與前爪', src: null, origin: '50% 76%', pivotHint: '坐姿重心與宣紙接觸面', motion: 'breathe', zIndex: 3 },
      { id: 'head', label: '狐首與雙耳', src: null, origin: '52% 34%', pivotHint: '頸項與領毛交界處', motion: 'bob', zIndex: 4 },
      { id: 'ornament', label: '金鹿角冠與胭脂流蘇', src: null, origin: '52% 24%', pivotHint: '角冠底部與頭頂銜接處', motion: 'drift', zIndex: 5 },
    ],
  },
};

/** 嚴格依 /assets/spirits/{id}_{stage}.png 規則產生圖片路徑（成靈附上版本參數避免手機快取舊底圖） */
export function getSpiritImagePath(adultForm: AdultForm | null, stage: PetStage): string {
  const id = adultForm ? SPIRIT_ASSETS[adultForm].slug : 'ink';
  return stage === 'adult'
    ? `/assets/spirits/${id}_${stage}.png?v=alpha2`
    : `/assets/spirits/${id}_${stage}.png`;
}

/** 前期階段稱號資料（實際圖檔一律透過 getSpiritImagePath 讀取 /assets/spirits/{id}_{stage}.png） */
export const STAGE_ASSETS: Record<
  Exclude<PetStage, 'adult'>,
  { title: string; subtitle: string }
> = {
  drop: {
    title: '初生墨點',
    subtitle: '一點靈墨・自硯而生',
  },
  young: {
    title: '凝形幼靈',
    subtitle: '煙嵐初聚・待啟靈智',
  },
  youth: {
    title: '化境少靈',
    subtitle: '墨韻漸盛・將化瑞象',
  },
};
