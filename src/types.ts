export type PetStage = 'drop' | 'young' | 'youth' | 'adult';

export type StudyArt = 'qin' | 'qi' | 'shu' | 'hua';

export type AdultForm = 'luan' | 'tortoise' | 'qilin' | 'fox';

export type TimeOfDay = 'morning' | 'noon' | 'dusk' | 'night';

export type LightingOverride = 'auto' | TimeOfDay;

export type RepeatMode = 'off' | 'one' | 'all';

export type FoodId = 'inkstick' | 'osmanthus' | 'tea';

export interface PetStats {
  hunger: number; // 飽足 0-100
  mood: number;   // 心情 0-100
  spirit: number; // 靈氣 0-100
}

export interface StudyCounts {
  qin: number;
  qi: number;
  shu: number;
  hua: number;
}

export interface ArchiveEntry {
  id: string;
  name: string;
  form: AdultForm;
  art: StudyArt;
  archivedAt: number;
  bornAt: number;
  studyCounts: StudyCounts;
  totalExp: number;
}

export interface PetState {
  name: string;
  hasNamed: boolean;
  stats: PetStats;
  exp: number;
  stage: PetStage;
  adultForm: AdultForm | null;
  studyCounts: StudyCounts;
  isSleeping: boolean;
  bornAt: number;
  lastUpdatedAt: number;
  archive: ArchiveEntry[];
  lightingOverride: LightingOverride;
}

export interface AudioSettings {
  masterMuted: boolean;
  ambientEnabled: boolean;
  ambientVolume: number; // 0-1
  sfxEnabled: boolean;
  sfxVolume: number;     // 0-1
  musicVolume: number;   // 0-1
  shuffle: boolean;
  repeatMode: RepeatMode;
}

export interface StoredTrack {
  id: string;
  title: string;
  fileName: string;
  mimeType: string;
  duration: number;
  order: number;
  addedAt: number;
  blob: Blob;
}

export interface TrackMeta {
  id: string;
  title: string;
  fileName: string;
  mimeType: string;
  duration: number;
  order: number;
  addedAt: number;
}

export type ActiveReaction =
  | { type: 'none' }
  | { type: 'pet'; key: number }
  | { type: 'eat'; food: FoodId; key: number }
  | { type: 'study'; art: StudyArt; key: number }
  | { type: 'levelup'; from: PetStage; to: PetStage; key: number }
  | { type: 'play'; score: number; key: number };

export interface FloatingFX {
  id: string;
  kind: 'heart' | 'hint' | 'stat' | 'note' | 'smoke';
  text?: string;
  x: number; // % relative to stage
  y: number; // % relative to stage
}
