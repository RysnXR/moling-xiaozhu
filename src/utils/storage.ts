import {
  DEFAULT_AUDIO_SETTINGS,
  clamp,
  createInitialPetState,
  getStageForExp,
  resolveAdultForm,
} from '../constants';
import { AdultForm, ArchiveEntry, AudioSettings, LightingOverride, PetState } from '../types';

const PET_STORAGE_KEY = 'moling_pet_state_v1';
const AUDIO_STORAGE_KEY = 'moling_audio_settings_v1';

const VALID_ADULT_FORMS = new Set<AdultForm>(['luan', 'tortoise', 'qilin', 'fox']);
const VALID_LIGHTING = new Set<LightingOverride>(['auto', 'morning', 'noon', 'dusk', 'night']);
const VALID_STUDY_ARTS = new Set(['qin', 'qi', 'shu', 'hua']);

function isValidAdultForm(v: unknown): v is AdultForm {
  return typeof v === 'string' && VALID_ADULT_FORMS.has(v as AdultForm);
}

function isValidLightingOverride(v: unknown): v is LightingOverride {
  return typeof v === 'string' && VALID_LIGHTING.has(v as LightingOverride);
}

function safeFinite(v: unknown, fallback: number): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

function sanitizeArchive(raw: unknown): ArchiveEntry[] {
  if (!Array.isArray(raw)) return [];
  const valid: ArchiveEntry[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const entry = item as Partial<ArchiveEntry>;
    if (!isValidAdultForm(entry.form)) continue;
    const sc = entry.studyCounts;
    const art = typeof entry.art === 'string' && VALID_STUDY_ARTS.has(entry.art) ? entry.art : 'hua';
    valid.push({
      id: typeof entry.id === 'string' && entry.id.trim() ? entry.id : `arc_${Date.now()}_${valid.length}`,
      name: typeof entry.name === 'string' && entry.name.trim() ? entry.name.trim() : '墨靈',
      form: entry.form,
      art: art as ArchiveEntry['art'],
      archivedAt: safeFinite(entry.archivedAt, Date.now()),
      bornAt: safeFinite(entry.bornAt, Date.now()),
      studyCounts: {
        qin: Math.max(0, safeFinite(sc?.qin, 0)),
        qi: Math.max(0, safeFinite(sc?.qi, 0)),
        shu: Math.max(0, safeFinite(sc?.shu, 0)),
        hua: Math.max(0, safeFinite(sc?.hua, 0)),
      },
      totalExp: Math.max(0, safeFinite(entry.totalExp, 0)),
    });
  }
  return valid;
}

// Decay rates per hour (gentle scholar rhythm, floor at 20)
export const DECAY_PER_HOUR = {
  hunger: 4.8,
  mood: 3.6,
  spirit: 3.0,
};

export const STAT_FLOOR = 20;

export function applyElapsedDecay(state: PetState, elapsedMs: number): PetState {
  if (state.isSleeping || !Number.isFinite(elapsedMs) || elapsedMs <= 0) {
    return { ...state, lastUpdatedAt: Date.now() };
  }
  const hours = elapsedMs / (1000 * 60 * 60);
  const nextHunger =
    state.stats.hunger <= STAT_FLOOR
      ? state.stats.hunger
      : Math.max(STAT_FLOOR, state.stats.hunger - hours * DECAY_PER_HOUR.hunger);
  const nextMood =
    state.stats.mood <= STAT_FLOOR
      ? state.stats.mood
      : Math.max(STAT_FLOOR, state.stats.mood - hours * DECAY_PER_HOUR.mood);
  const nextSpirit =
    state.stats.spirit <= STAT_FLOOR
      ? state.stats.spirit
      : Math.max(STAT_FLOOR, state.stats.spirit - hours * DECAY_PER_HOUR.spirit);

  return {
    ...state,
    stats: {
      hunger: clamp(safeFinite(Number(nextHunger.toFixed(2)), STAT_FLOOR), STAT_FLOOR, 100),
      mood: clamp(safeFinite(Number(nextMood.toFixed(2)), STAT_FLOOR), STAT_FLOOR, 100),
      spirit: clamp(safeFinite(Number(nextSpirit.toFixed(2)), STAT_FLOOR), STAT_FLOOR, 100),
    },
    lastUpdatedAt: Date.now(),
  };
}

export function loadPetState(): PetState {
  try {
    const raw = window.localStorage.getItem(PET_STORAGE_KEY);
    if (!raw) return createInitialPetState();
    const parsed = JSON.parse(raw) as Partial<PetState> | null;
    if (!parsed || typeof parsed !== 'object') return createInitialPetState();

    const safeArchive = sanitizeArchive(parsed.archive);
    const base = createInitialPetState(safeArchive);
    const studyCounts = {
      qin: Math.max(0, safeFinite(parsed.studyCounts?.qin, 0)),
      qi: Math.max(0, safeFinite(parsed.studyCounts?.qi, 0)),
      shu: Math.max(0, safeFinite(parsed.studyCounts?.shu, 0)),
      hua: Math.max(0, safeFinite(parsed.studyCounts?.hua, 0)),
    };
    const exp = Math.max(0, safeFinite(parsed.exp, 0));
    const stage = getStageForExp(exp);
    const adultForm =
      stage === 'adult'
        ? isValidAdultForm(parsed.adultForm)
          ? parsed.adultForm
          : resolveAdultForm(studyCounts)
        : null;

    const merged: PetState = {
      ...base,
      name: typeof parsed.name === 'string' && parsed.name.trim() ? parsed.name.trim() : '小墨',
      hasNamed: Boolean(parsed.hasNamed),
      stats: {
        hunger: clamp(safeFinite(parsed.stats?.hunger, base.stats.hunger), 0, 100),
        mood: clamp(safeFinite(parsed.stats?.mood, base.stats.mood), 0, 100),
        spirit: clamp(safeFinite(parsed.stats?.spirit, base.stats.spirit), 0, 100),
      },
      exp,
      stage,
      adultForm,
      studyCounts,
      isSleeping: Boolean(parsed.isSleeping),
      bornAt: safeFinite(parsed.bornAt, base.bornAt),
      lastUpdatedAt: safeFinite(parsed.lastUpdatedAt, Date.now()),
      archive: safeArchive,
      lightingOverride: isValidLightingOverride(parsed.lightingOverride)
        ? parsed.lightingOverride
        : 'auto',
    };

    const elapsed = Math.max(0, Date.now() - merged.lastUpdatedAt);
    return applyElapsedDecay(merged, elapsed);
  } catch {
    return createInitialPetState();
  }
}

export function savePetState(state: PetState): void {
  try {
    window.localStorage.setItem(PET_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage quota or restricted mode; ignore gracefully
  }
}

export function loadAudioSettings(): AudioSettings {
  try {
    const raw = window.localStorage.getItem(AUDIO_STORAGE_KEY);
    if (!raw) return DEFAULT_AUDIO_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AudioSettings> | null;
    if (!parsed || typeof parsed !== 'object') return DEFAULT_AUDIO_SETTINGS;
    return {
      masterMuted: Boolean(parsed.masterMuted ?? DEFAULT_AUDIO_SETTINGS.masterMuted),
      ambientEnabled: Boolean(parsed.ambientEnabled ?? DEFAULT_AUDIO_SETTINGS.ambientEnabled),
      ambientVolume: clamp(safeFinite(parsed.ambientVolume, DEFAULT_AUDIO_SETTINGS.ambientVolume), 0, 1),
      sfxEnabled: Boolean(parsed.sfxEnabled ?? DEFAULT_AUDIO_SETTINGS.sfxEnabled),
      sfxVolume: clamp(safeFinite(parsed.sfxVolume, DEFAULT_AUDIO_SETTINGS.sfxVolume), 0, 1),
      musicVolume: clamp(safeFinite(parsed.musicVolume, DEFAULT_AUDIO_SETTINGS.musicVolume), 0, 1),
      shuffle: Boolean(parsed.shuffle ?? DEFAULT_AUDIO_SETTINGS.shuffle),
      repeatMode:
        parsed.repeatMode === 'off' || parsed.repeatMode === 'one' || parsed.repeatMode === 'all'
          ? parsed.repeatMode
          : DEFAULT_AUDIO_SETTINGS.repeatMode,
    };
  } catch {
    return DEFAULT_AUDIO_SETTINGS;
  }
}

export function saveAudioSettings(settings: AudioSettings): void {
  try {
    window.localStorage.setItem(AUDIO_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage write failure
  }
}
