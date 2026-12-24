import { AdultForm, AudioSettings, FoodId, PetStage, PetState, StudyArt, StudyCounts, TimeOfDay } from './types';

export const PALETTE = {
  paper: '#F5EFE0',
  paperAged: '#EDE3CC',
  ink: '#1F1E1C',
  inkLight: '#424C50',
  ash: '#75878A',
  bamboo: '#789262',
  vermilion: '#9D2933',
  gold: '#C9A45C',
  night: '#2A2F3A',
} as const;

export const STAGE_ORDER: PetStage[] = ['drop', 'young', 'youth', 'adult'];

export const STAGE_INFO: Record<
  PetStage,
  { label: string; minExp: number; nextExp: number | null; desc: string }
> = {
  drop: {
    label: '墨點',
    minExp: 0,
    nextExp: 100,
    desc: '甫自硯台滴落的一點活墨，對周遭滿懷好奇。',
  },
  young: {
    label: '幼靈',
    minExp: 100,
    nextExp: 260,
    desc: '凝出圓潤形體與靈動雙眸，開始親近筆墨氣韻。',
  },
  youth: {
    label: '少靈',
    minExp: 260,
    nextExp: 480,
    desc: '身姿漸舒，墨氣沉穩，已能領會琴棋書畫之妙。',
  },
  adult: {
    label: '成靈',
    minExp: 480,
    nextExp: null,
    desc: '靈氣圓融，依平生最精之藝化為專屬瑞象。',
  },
};

export const FOODS: Array<{
  id: FoodId;
  name: string;
  desc: string;
  hunger: number;
  mood: number;
  spirit: number;
  exp: number;
}> = [
  {
    id: 'inkstick',
    name: '墨條',
    desc: '松煙老墨，補靈氣亦果腹',
    hunger: 18,
    mood: 6,
    spirit: 22,
    exp: 8,
  },
  {
    id: 'osmanthus',
    name: '桂花糕',
    desc: '清甜軟糯，大增飽足與愉悅',
    hunger: 30,
    mood: 16,
    spirit: 4,
    exp: 6,
  },
  {
    id: 'tea',
    name: '清茶',
    desc: '山泉泡茗，靜心澄明解煩憂',
    hunger: 8,
    mood: 20,
    spirit: 18,
    exp: 7,
  },
];

export const STUDY_ARTS: Array<{
  id: StudyArt;
  label: string;
  fullName: string;
  form: AdultForm;
  hungerCost: number;
  moodDelta: number;
  spiritDelta: number;
  expGain: number;
  poem: string;
}> = [
  {
    id: 'qin',
    label: '琴',
    fullName: '撫琴',
    form: 'luan',
    hungerCost: 10,
    moodDelta: 8,
    spiritDelta: 10,
    expGain: 28,
    poem: '松風入絃，清音繞樑',
  },
  {
    id: 'qi',
    label: '棋',
    fullName: '對弈',
    form: 'tortoise',
    hungerCost: 11,
    moodDelta: 4,
    spiritDelta: 12,
    expGain: 28,
    poem: '黑白落子，靜觀萬象',
  },
  {
    id: 'shu',
    label: '書',
    fullName: '臨帖',
    form: 'qilin',
    hungerCost: 10,
    moodDelta: 5,
    spiritDelta: 11,
    expGain: 28,
    poem: '鐵畫銀鉤，墨韻生輝',
  },
  {
    id: 'hua',
    label: '畫',
    fullName: '寫意',
    form: 'fox',
    hungerCost: 10,
    moodDelta: 9,
    spiritDelta: 9,
    expGain: 28,
    poem: '淡墨留白，煙雲入紙',
  },
];

export const FORM_INFO: Record<
  AdultForm,
  {
    name: string;
    art: StudyArt;
    artLabel: string;
    title: string;
    desc: string;
    seal: string;
  }
> = {
  luan: {
    name: '青鸞',
    art: 'qin',
    artLabel: '琴',
    title: '知音羽靈',
    desc: '常聽古琴清商之音，雙翼舒展如竹青流嵐，啼聲宛若泛音繚繞。',
    seal: '鸞',
  },
  tortoise: {
    name: '玄龜',
    art: 'qi',
    artLabel: '棋',
    title: '紋盤靜靈',
    desc: '久伴黑白楸枰推演，背甲隱現星羅縱橫之勢，沉穩不驚。',
    seal: '龜',
  },
  qilin: {
    name: '墨麒麟',
    art: 'shu',
    artLabel: '書',
    title: '筆鋒祥靈',
    desc: '浸潤碑帖筋骨而生，鬃尾皆呈飛白奔勢，落蹄如點捺收鋒。',
    seal: '麟',
  },
  fox: {
    name: '雲狐',
    art: 'hua',
    artLabel: '畫',
    title: '煙嵐幻靈',
    desc: '戲遊於水墨留白之間，長尾暈作層層淡嵐，靈黠飄逸。',
    seal: '狐',
  },
};

export const FORM_IMAGE: Record<AdultForm, string> = {
  luan: '/assets/spirits/qingluan_adult.png',
  tortoise: '/assets/spirits/xuangui_adult.png',
  qilin: '/assets/spirits/qilin_adult.png',
  fox: '/assets/spirits/yunhu_adult.png',
};

export const TIME_OF_DAY_META: Record<
  TimeOfDay,
  { label: string; isDark: boolean; desc: string }
> = {
  morning: { label: '晨', isDark: false, desc: '曉光斜照宣紙' },
  noon: { label: '午', isDark: false, desc: '晴日竹影清朗' },
  dusk: { label: '昏', isDark: false, desc: '暮色染舊紙黃' },
  night: { label: '夜', isDark: true, desc: '夜墨點燭相伴' },
};

export const DEFAULT_AUDIO_SETTINGS: AudioSettings = {
  masterMuted: false,
  ambientEnabled: true,
  ambientVolume: 0.25,
  sfxEnabled: true,
  sfxVolume: 0.55,
  musicVolume: 0.72,
  shuffle: false,
  repeatMode: 'all',
};

export function getRealTimeOfDay(date: Date = new Date()): TimeOfDay {
  const hour = date.getHours();
  if (hour >= 5 && hour < 10) return 'morning';
  if (hour >= 10 && hour < 16) return 'noon';
  if (hour >= 16 && hour < 19) return 'dusk';
  return 'night';
}

export function getStageForExp(exp: number): PetStage {
  if (exp >= 480) return 'adult';
  if (exp >= 260) return 'youth';
  if (exp >= 100) return 'young';
  return 'drop';
}

export function resolveAdultForm(counts: StudyCounts): AdultForm {
  const artOrder: StudyArt[] = ['qin', 'qi', 'shu', 'hua'];
  let bestArt: StudyArt = 'hua';
  let max = -1;
  for (const art of artOrder) {
    if (counts[art] > max) {
      max = counts[art];
      bestArt = art;
    }
  }
  const map: Record<StudyArt, AdultForm> = {
    qin: 'luan',
    qi: 'tortoise',
    shu: 'qilin',
    hua: 'fox',
  };
  return map[bestArt];
}

export function createInitialPetState(existingArchive: PetState['archive'] = []): PetState {
  const now = Date.now();
  return {
    name: '小墨',
    hasNamed: false,
    stats: {
      hunger: 78,
      mood: 82,
      spirit: 76,
    },
    exp: 0,
    stage: 'drop',
    adultForm: null,
    studyCounts: { qin: 0, qi: 0, shu: 0, hua: 0 },
    isSleeping: false,
    bornAt: now,
    lastUpdatedAt: now,
    archive: existingArchive,
    lightingOverride: 'auto',
  };
}

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '00:00';
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatDateZh(timestamp: number): string {
  const d = new Date(timestamp);
  return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`;
}
