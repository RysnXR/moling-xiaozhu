import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Edit3,
  Flame,
  Gamepad2,
  Moon,
  SlidersHorizontal,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  FOODS,
  FORM_INFO,
  STAGE_INFO,
  STUDY_ARTS,
  TIME_OF_DAY_META,
  clamp,
  createInitialPetState,
  getRealTimeOfDay,
  getStageForExp,
  resolveAdultForm,
} from './constants';
import {
  ActiveReaction,
  ArchiveEntry,
  AudioSettings,
  FloatingFX,
  FoodId,
  LightingOverride,
  PetState,
  StudyArt,
  TimeOfDay,
} from './types';
import {
  applyElapsedDecay,
  loadAudioSettings,
  loadPetState,
  saveAudioSettings,
  savePetState,
} from './utils/storage';
import { soundEngine } from './utils/soundEngine';
import { StudyScene } from './components/StudyScene';
import { BambooLeafGame } from './components/BambooLeafGame';
import { PipaGame, PipaResult } from './components/PipaGame';
import { XiangqiGame, XiangqiSolveInfo } from './components/XiangqiGame';
import { MusicPlayer } from './components/MusicPlayer';
import { BestiaryView } from './components/BestiaryView';
import { NameModal } from './components/NameModal';
import { AudioSettingsPopover } from './components/AudioSettingsPopover';
import { DevToolsDrawer } from './components/DevToolsDrawer';
import { ScrollFrame } from './components/ScrollFrame';
import { FadePresence } from './components/FadePresence';

type ViewTab = 'study' | 'bestiary';

function FoodIcon({ id, isNight }: { id: FoodId; isNight: boolean }) {
  if (id === 'inkstick') {
    return (
      <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
        <rect x="13" y="6" width="14" height="28" rx="2.5" fill="#1F1E1C" stroke="#C9A45C" strokeWidth="1.2" />
        <line x1="17" y1="14" x2="23" y2="14" stroke="#C9A45C" strokeWidth="1.2" />
        <line x1="17" y1="19" x2="23" y2="19" stroke="#C9A45C" strokeWidth="1" opacity="0.7" />
        <circle cx="20" cy="26" r="2.2" fill="#C9A45C" opacity="0.85" />
      </svg>
    );
  }
  if (id === 'osmanthus') {
    return (
      <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
        <path d="M8 22 L20 15 L32 22 L20 29 Z" fill="#EDE3CC" stroke="#C9A45C" strokeWidth="1.2" />
        <path d="M8 22 L20 29 L20 34 L8 27 Z" fill="#C9A45C" opacity="0.55" />
        <path d="M32 22 L20 29 L20 34 L32 27 Z" fill="#C9A45C" opacity="0.38" />
        <circle cx="17" cy="21" r="1.4" fill="#C9A45C" />
        <circle cx="22" cy="20" r="1.6" fill="#9D2933" opacity="0.72" />
        <circle cx="20" cy="24" r="1.3" fill="#C9A45C" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
      <path d="M9 17 H31 L28 30 Q20 33 12 30 Z" fill="#789262" opacity="0.86" />
      <ellipse cx="20" cy="17" rx="11" ry="3.2" fill={isNight ? '#EDE3CC' : '#F5EFE0'} stroke="#789262" strokeWidth="1" />
      <ellipse cx="20" cy="17" rx="8.2" ry="2" fill="#789262" opacity="0.45" />
      <path d="M16 11 Q14 8 16 6" stroke="#75878A" strokeWidth="1.3" strokeLinecap="round" fill="none" />
      <path d="M23 12 Q25 9 23 7" stroke="#75878A" strokeWidth="1.3" strokeLinecap="round" fill="none" />
    </svg>
  );
}

export default function App() {
  const [pet, setPet] = useState<PetState>(() => loadPetState());
  const [audioSettings, setAudioSettings] = useState<AudioSettings>(() => loadAudioSettings());
  const [view, setView] = useState<ViewTab>('study');
  const [settledView, setSettledView] = useState<ViewTab>('study');
  const [nowTick, setNowTick] = useState(() => new Date());
  const [isMusicPlaying, setIsMusicPlaying] = useState(false);

  const [nameModalOpen, setNameModalOpen] = useState(() => !pet.hasNamed);
  const [audioPopoverOpen, setAudioPopoverOpen] = useState(false);
  const [gameOpen, setGameOpen] = useState(false);
  const [qinOpen, setQinOpen] = useState(false);
  const [qiOpen, setQiOpen] = useState(false);
  const [devOpen, setDevOpen] = useState(false);
  const [toast, setToast] = useState<string>('');
  const [toastOpen, setToastOpen] = useState(false);

  const [reaction, setReaction] = useState<ActiveReaction>({ type: 'none' });
  const [floatingFX, setFloatingFX] = useState<FloatingFX[]>([]);

  // Drag-to-feed state
  const [draggingFood, setDraggingFood] = useState<{
    id: FoodId;
    x: number;
    y: number;
    startX: number;
    startY: number;
    moved: boolean;
  } | null>(null);

  const draggingFoodRef = useRef<{
    id: FoodId;
    x: number;
    y: number;
    startX: number;
    startY: number;
    moved: boolean;
  } | null>(null);
  const spiritDropZoneRef = useRef<HTMLDivElement | null>(null);
  const sealTapCountRef = useRef<number>(0);
  const viewSettleTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (viewSettleTimerRef.current) window.clearTimeout(viewSettleTimerRef.current);
    viewSettleTimerRef.current = window.setTimeout(() => {
      setSettledView(view);
    }, 460);
    return () => {
      if (viewSettleTimerRef.current) window.clearTimeout(viewSettleTimerRef.current);
    };
  }, [view]);
  const sealTapTimerRef = useRef<number | null>(null);
  const reactionClearRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const petCooldownRef = useRef<number>(0);

  const timeOfDay: TimeOfDay =
    pet.lightingOverride === 'auto' ? getRealTimeOfDay(nowTick) : pet.lightingOverride;
  const isNight = timeOfDay === 'night';

  const showToast = useCallback((msg: string, ms = 2800) => {
    setToast(msg);
    setToastOpen(true);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastOpen(false), ms);
  }, []);

  const pushFX = useCallback((items: Omit<FloatingFX, 'id'>[]) => {
    const withIds = items.map((item) => ({
      ...item,
      id: `fx_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    }));
    setFloatingFX((prev) => [...prev.slice(-14), ...withIds]);
    window.setTimeout(() => {
      const ids = new Set(withIds.map((w) => w.id));
      setFloatingFX((prev) => prev.filter((f) => !ids.has(f.id)));
    }, 1450);
  }, []);

  const triggerReaction = useCallback((next: ActiveReaction, durationMs = 1350) => {
    setReaction(next);
    if (reactionClearRef.current) window.clearTimeout(reactionClearRef.current);
    reactionClearRef.current = window.setTimeout(() => {
      setReaction({ type: 'none' });
    }, durationMs);
  }, []);

  // Persist pet state
  useEffect(() => {
    savePetState(pet);
  }, [pet]);

  // Persist audio settings
  useEffect(() => {
    saveAudioSettings(audioSettings);
  }, [audioSettings]);

  // Sync sound engine configuration (handles ~1s fade-out/in when music plays/pauses)
  useEffect(() => {
    soundEngine.updateConfig({
      isNight,
      isSleeping: pet.isSleeping,
      musicPlaying: isMusicPlaying,
      masterMuted: audioSettings.masterMuted,
      ambientEnabled: audioSettings.ambientEnabled,
      ambientVolume: audioSettings.ambientVolume,
      sfxEnabled: audioSettings.sfxEnabled,
      sfxVolume: audioSettings.sfxVolume,
    });
  }, [isNight, pet.isSleeping, isMusicPlaying, audioSettings]);

  // Real-time clock refresh every 60s
  useEffect(() => {
    const timer = window.setInterval(() => setNowTick(new Date()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  // Periodic stat decay every 30s (never below 20, paused when sleeping)
  useEffect(() => {
    const timer = window.setInterval(() => {
      setPet((prev) => {
        const elapsed = Date.now() - prev.lastUpdatedAt;
        return applyElapsedDecay(prev, elapsed);
      });
    }, 30_000);
    return () => window.clearInterval(timer);
  }, []);

  // Catch-up decay & pause CSS micro-animations when tab is hidden on mobile
  useEffect(() => {
    const syncHiddenAttr = () => {
      document.documentElement.dataset.docHidden =
        document.visibilityState === 'hidden' ? 'true' : 'false';
    };
    syncHiddenAttr();

    const onVis = () => {
      syncHiddenAttr();
      if (document.visibilityState === 'visible') {
        setNowTick(new Date());
        setPet((prev) => {
          const elapsed = Date.now() - prev.lastUpdatedAt;
          return applyElapsedDecay(prev, elapsed);
        });
      }
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      document.removeEventListener('visibilitychange', onVis);
      delete document.documentElement.dataset.docHidden;
    };
  }, []);

  // Unlock Web Audio API on first user gesture anywhere
  const unlockAudio = useCallback(() => {
    soundEngine.unlock();
  }, []);

  useEffect(() => {
    const onFirstGesture = () => {
      soundEngine.unlock();
      window.removeEventListener('pointerdown', onFirstGesture);
      window.removeEventListener('keydown', onFirstGesture);
    };
    window.addEventListener('pointerdown', onFirstGesture, { passive: true });
    window.addEventListener('keydown', onFirstGesture, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', onFirstGesture);
      window.removeEventListener('keydown', onFirstGesture);
    };
  }, []);

  // Apply EXP & check stage evolution
  const applyPetUpdateWithExp = useCallback(
    (updater: (prev: PetState) => { next: PetState; gainedExp: number }) => {
      let levelUpMsg: string | null = null;
      let levelUpEvent: { from: PetState['stage']; to: PetState['stage'] } | null = null;

      setPet((prev) => {
        const { next } = updater(prev);
        const targetStage = getStageForExp(next.exp);
        if (targetStage !== prev.stage) {
          const evolvedForm =
            targetStage === 'adult' ? resolveAdultForm(next.studyCounts) : next.adultForm;
          levelUpEvent = { from: prev.stage, to: targetStage };
          levelUpMsg =
            targetStage === 'adult' && evolvedForm
              ? `${next.name}已成靈，化為「${FORM_INFO[evolvedForm].name}」`
              : `${next.name}長大為「${STAGE_INFO[targetStage].label}」`;
          return {
            ...next,
            stage: targetStage,
            adultForm: evolvedForm,
            lastUpdatedAt: Date.now(),
          };
        }
        return { ...next, lastUpdatedAt: Date.now() };
      });

      if (levelUpEvent) {
        soundEngine.playGuqinHarmonic();
        triggerReaction({ type: 'levelup', ...(levelUpEvent as { from: PetState['stage']; to: PetState['stage'] }), key: Date.now() }, 1800);
        if (levelUpMsg) showToast(levelUpMsg, 4200);
      }
    },
    [showToast, triggerReaction]
  );

  // Petting handler
  const handlePetStroke = useCallback(
    (xPct: number, yPct: number) => {
      unlockAudio();
      if (pet.isSleeping) {
        showToast(`${pet.name}正在熟睡，點燃燭火即可喚醒`);
        return;
      }
      const now = Date.now();
      if (now - petCooldownRef.current < 320) return;
      petCooldownRef.current = now;

      soundEngine.playBrushRustle();
      triggerReaction({ type: 'pet', key: now }, 720);
      pushFX([
        { kind: 'heart', x: clamp(xPct + (Math.random() - 0.5) * 14, 15, 85), y: clamp(yPct - 10, 18, 65) },
        { kind: 'stat', text: '心情 +3', x: clamp(xPct, 20, 80), y: clamp(yPct - 18, 12, 55) },
      ]);

      applyPetUpdateWithExp((prev) => ({
        gainedExp: 2,
        next: {
          ...prev,
          stats: {
            ...prev.stats,
            mood: clamp(prev.stats.mood + 3, 0, 100),
          },
          exp: prev.exp + 2,
        },
      }));
    },
    [applyPetUpdateWithExp, pet.isSleeping, pet.name, pushFX, showToast, triggerReaction, unlockAudio]
  );

  // Feed handler
  const feedPet = useCallback(
    (foodId: FoodId) => {
      unlockAudio();
      if (pet.isSleeping) {
        showToast(`${pet.name}睡著了，先點燭叫醒再餵食吧`);
        return;
      }
      const food = FOODS.find((f) => f.id === foodId);
      if (!food) return;

      soundEngine.playFeedSound(foodId);
      triggerReaction({ type: 'eat', food: foodId, key: Date.now() }, 1250);
      pushFX([
        { kind: 'stat', text: `${food.name} · 飽足 +${food.hunger}`, x: 50, y: 34 },
      ]);

      applyPetUpdateWithExp((prev) => ({
        gainedExp: food.exp,
        next: {
          ...prev,
          stats: {
            hunger: clamp(prev.stats.hunger + food.hunger, 0, 100),
            mood: clamp(prev.stats.mood + food.mood, 0, 100),
            spirit: clamp(prev.stats.spirit + food.spirit, 0, 100),
          },
          exp: prev.exp + food.exp,
        },
      }));
    },
    [applyPetUpdateWithExp, pet.isSleeping, pet.name, pushFX, showToast, triggerReaction, unlockAudio]
  );

  // Global drag listeners for drag-to-feed (stable subscription using ref)
  const isDraggingFood = draggingFood !== null;
  useEffect(() => {
    if (!isDraggingFood) return;

    const onMove = (e: PointerEvent) => {
      const prev = draggingFoodRef.current;
      if (!prev) return;
      const dist = Math.hypot(e.clientX - prev.startX, e.clientY - prev.startY);
      const updated = { ...prev, x: e.clientX, y: e.clientY, moved: prev.moved || dist > 8 };
      draggingFoodRef.current = updated;
      setDraggingFood(updated);
    };

    const onUp = (e: PointerEvent) => {
      const current = draggingFoodRef.current;
      draggingFoodRef.current = null;
      setDraggingFood(null);
      if (!current) return;

      // Simple tap without drag also feeds for touch/accessibility comfort
      if (!current.moved) {
        feedPet(current.id);
        return;
      }

      const zone = spiritDropZoneRef.current?.getBoundingClientRect();
      if (zone) {
        const pad = 42;
        const inside =
          e.clientX >= zone.left - pad &&
          e.clientX <= zone.right + pad &&
          e.clientY >= zone.top - pad &&
          e.clientY <= zone.bottom + pad;
        if (inside) {
          feedPet(current.id);
        }
      }
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, [isDraggingFood, feedPet]);

  // Toggle sleep (blow out / relight candle)
  const handleToggleSleep = useCallback(() => {
    unlockAudio();
    soundEngine.playCandlePuff();
    setPet((prev) => {
      const sleeping = !prev.isSleeping;
      showToast(sleeping ? `燭火熄滅，${prev.name}安心入眠（數值暫不下降）` : `燭火重燃，${prev.name}醒來了`);
      return {
        ...prev,
        isSleeping: sleeping,
        lastUpdatedAt: Date.now(),
      };
    });
  }, [showToast, unlockAudio]);

  // 修習成果入帳：琴（琵琶音遊）、棋（象棋殘局）玩完才給；書、畫仍是點一下
  const applyStudyReward = useCallback(
    (artId: StudyArt, expGain: number, scale = 1, poem?: string) => {
      const art = STUDY_ARTS.find((a) => a.id === artId);
      if (!art) return;
      soundEngine.playStudySound(artId);
      triggerReaction({ type: 'study', art: artId, key: Date.now() }, 1400);
      pushFX([{ kind: 'stat', text: `${art.fullName} · 修為 +${expGain}`, x: 50, y: 28 }]);
      showToast(poem ?? art.poem, 2600);
      applyPetUpdateWithExp((prev) => ({
        gainedExp: expGain,
        next: {
          ...prev,
          stats: {
            hunger: clamp(prev.stats.hunger - art.hungerCost, 20, 100),
            mood: clamp(prev.stats.mood + Math.round(art.moodDelta * scale), 0, 100),
            spirit: clamp(prev.stats.spirit + Math.round(art.spiritDelta * scale), 0, 100),
          },
          studyCounts: {
            ...prev.studyCounts,
            [artId]: prev.studyCounts[artId] + 1,
          },
          exp: prev.exp + expGain,
        },
      }));
    },
    [applyPetUpdateWithExp, pushFX, showToast, triggerReaction]
  );

  // Study art handler (琴棋書畫)
  const handleStudy = useCallback(
    (artId: StudyArt) => {
      unlockAudio();
      if (pet.isSleeping) {
        showToast(`${pet.name}睡著了，醒來再一起修習吧`);
        return;
      }
      const art = STUDY_ARTS.find((a) => a.id === artId);
      if (!art) return;
      if (pet.stats.hunger < 22) {
        showToast(`${pet.name}有些餓了，先餵點東西再修習吧`);
        return;
      }
      if (artId === 'qin') {
        setQinOpen(true);
        return;
      }
      if (artId === 'qi') {
        setQiOpen(true);
        return;
      }
      applyStudyReward(artId, art.expGain);
    },
    [applyStudyReward, pet.isSleeping, pet.name, pet.stats.hunger, showToast, unlockAudio]
  );

  // 琵琶曲終：看評等給修為
  const handlePipaFinish = useCallback(
    (res: PipaResult) => {
      const table = { S: 42, A: 36, B: 30, C: 22, D: 12 } as const;
      const scale = { S: 1.3, A: 1.15, B: 1, C: 0.8, D: 0.5 }[res.grade];
      // 難度越高修為越多：入門五成、初學六成半、熟手八成、進階九成、正式全額
      const modeMul = { beginner: 0.5, novice: 0.65, adept: 0.8, advanced: 0.9, normal: 1 }[res.mode];
      const modeName = { beginner: '入門', novice: '初學', adept: '熟手', advanced: '進階', normal: '正式' }[res.mode];
      applyStudyReward('qin', Math.round(table[res.grade] * modeMul), scale, `琵琶一曲《老六板》（${modeName}），評等 ${res.grade}`);
    },
    [applyStudyReward]
  );

  // 殘局解開：步數越多修為越多；用了提示減半；解過的題再解只給一點
  const handleXiangqiSolve = useCallback(
    ({ puzzle, firstTime, usedHint }: XiangqiSolveInfo) => {
      let exp = 10 + puzzle.moves * 8;
      if (usedHint) exp = Math.round(exp / 2);
      if (!firstTime) exp = Math.min(exp, 6);
      applyStudyReward('qi', exp, firstTime ? 1 : 0.4, `解開殘局「${puzzle.name}」`);
    },
    [applyStudyReward]
  );

  // Mini-game finish reward
  const handleGameFinish = useCallback(
    (res: { score: number; caught: number; moodGain: number; spiritGain: number; expGain: number }) => {
      applyPetUpdateWithExp((prev) => ({
        gainedExp: res.expGain,
        next: {
          ...prev,
          stats: {
            ...prev.stats,
            mood: clamp(prev.stats.mood + res.moodGain, 0, 100),
            spirit: clamp(prev.stats.spirit + res.spiritGain, 0, 100),
          },
          exp: prev.exp + res.expGain,
        },
      }));
      triggerReaction({ type: 'play', score: res.score, key: Date.now() }, 1300);
    },
    [applyPetUpdateWithExp, triggerReaction]
  );

  // Archive 成靈 into 墨靈譜 and restart from a fresh drop of ink
  const handleArchiveCurrent = useCallback(() => {
    unlockAudio();
    if (pet.stage !== 'adult' || !pet.adultForm) return;
    const form = pet.adultForm;
    const entry: ArchiveEntry = {
      id: `arc_${Date.now()}`,
      name: pet.name,
      form,
      art: FORM_INFO[form].art,
      archivedAt: Date.now(),
      bornAt: pet.bornAt,
      studyCounts: { ...pet.studyCounts },
      totalExp: pet.exp,
    };
    const nextArchive = [entry, ...pet.archive];
    setPet({
      ...createInitialPetState(nextArchive),
      lightingOverride: pet.lightingOverride,
    });
    setView('study');
    setNameModalOpen(true);
    soundEngine.playGuqinHarmonic();
    showToast(`已將「${entry.name}」收入墨靈譜，新墨已落紙`, 3800);
  }, [pet, showToast, unlockAudio]);

  // Secret 5-tap trigger on header vermilion seal for Dev Testing Drawer
  const handleSealTap = () => {
    unlockAudio();
    sealTapCountRef.current += 1;
    if (sealTapTimerRef.current) window.clearTimeout(sealTapTimerRef.current);
    sealTapTimerRef.current = window.setTimeout(() => {
      sealTapCountRef.current = 0;
    }, 1800);
    if (sealTapCountRef.current >= 5) {
      sealTapCountRef.current = 0;
      setDevOpen(true);
    }
  };

  // Update audio settings
  const updateAudioSettings = useCallback((patch: Partial<AudioSettings>) => {
    setAudioSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  // Derived stage progress math
  const stageInfo = STAGE_INFO[pet.stage];
  const stageProgressPct =
    stageInfo.nextExp === null
      ? 100
      : clamp(((pet.exp - stageInfo.minExp) / (stageInfo.nextExp - stageInfo.minExp)) * 100, 0, 100);

  const stageLabel =
    pet.stage === 'adult' && pet.adultForm ? FORM_INFO[pet.adultForm].name : stageInfo.label;

  // Color tokens driven strictly by the 9-color palette
  const pageBg = isNight ? '#2A2F3A' : '#F5EFE0';
  const borderCol = isNight ? 'rgba(117, 135, 138, 0.22)' : 'rgba(117, 135, 138, 0.65)';
  const primaryText = isNight ? '#F5EFE0' : '#1F1E1C';
  const mutedText = isNight ? '#75878A' : '#424C50';

  const statRows = [
    { key: 'hunger', label: '飽足', val: Math.round(pet.stats.hunger), color: pet.stats.hunger < 40 ? '#9D2933' : isNight ? '#C9A45C' : '#1F1E1C' },
    { key: 'mood', label: '心情', val: Math.round(pet.stats.mood), color: pet.stats.mood < 40 ? '#9D2933' : '#789262' },
    { key: 'spirit', label: '靈氣', val: Math.round(pet.stats.spirit), color: pet.stats.spirit < 40 ? '#9D2933' : '#C9A45C' },
  ];

  return (
    <div
      className={`relative min-h-screen flex flex-col lighting-transition ${isNight ? 'night-mode' : ''}`}
      style={{ backgroundColor: pageBg, color: primaryText }}
    >
      {/* 全域宣紙與黛夜紋理雙層疊放，支援 1.0s 平滑光影切換 */}
      <div
        className="fixed inset-0 z-0 pointer-events-none paper-grain lighting-transition"
        style={{ opacity: isNight ? 0 : 1 }}
        aria-hidden="true"
      />
      <div
        className="fixed inset-0 z-0 pointer-events-none night-grain lighting-transition"
        style={{ opacity: isNight ? 1 : 0 }}
        aria-hidden="true"
      />

      {/* Compact single-row sticky top header (~52px) */}
      <header
        className="sticky top-0 z-30 backdrop-blur-md lighting-transition"
        style={{
          backgroundColor: isNight ? 'rgba(42, 47, 58, 0.88)' : 'rgba(245, 239, 224, 0.9)',
          borderBottom: `1px solid ${borderCol}`,
        }}
      >
        <div className="max-w-6xl mx-auto px-3 sm:px-6 h-[52px] flex items-center justify-between gap-2 sm:gap-6">
          {/* Brand zone */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleSealTap}
              aria-label="墨靈小築印章"
              className="seal-stamp w-6 h-6 text-xs flex items-center justify-center rounded-sm cursor-pointer select-none"
            >
              墨
            </button>
            <span className="text-base sm:text-lg font-display font-semibold tracking-wider whitespace-nowrap shrink-0">
              墨靈小築
            </span>
          </div>

          {/* Primary nav tabs */}
          <nav className="flex items-center gap-1 sm:gap-2" aria-label="主選單">
            <button
              type="button"
              onClick={() => setView('study')}
              className="px-3 min-h-[38px] rounded-lg text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              style={{
                color: view === 'study' ? (isNight ? '#F5EFE0' : '#1F1E1C') : mutedText,
                borderBottom: view === 'study' ? `2px solid ${isNight ? '#C9A45C' : '#789262'}` : '2px solid transparent',
              }}
            >
              書齋
            </button>
            <button
              type="button"
              onClick={() => setView('bestiary')}
              className="px-3 min-h-[38px] rounded-lg text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              style={{
                color: view === 'bestiary' ? (isNight ? '#F5EFE0' : '#1F1E1C') : mutedText,
                borderBottom: view === 'bestiary' ? `2px solid ${isNight ? '#C9A45C' : '#789262'}` : '2px solid transparent',
              }}
            >
              墨靈譜
            </button>
          </nav>

          {/* Compact audio controls */}
          <div className="flex items-center gap-0.5 sm:gap-1 shrink-0">
            <button
              type="button"
              onClick={() => {
                unlockAudio();
                setAudioPopoverOpen(true);
              }}
              aria-label="聲音設定"
              className="w-10 h-10 flex items-center justify-center rounded-lg cursor-pointer"
              style={{ color: mutedText }}
            >
              <SlidersHorizontal className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                unlockAudio();
                updateAudioSettings({ masterMuted: !audioSettings.masterMuted });
              }}
              aria-label={audioSettings.masterMuted ? '取消靜音' : '總靜音'}
              className="w-10 h-10 flex items-center justify-center rounded-lg cursor-pointer"
              style={{ color: audioSettings.masterMuted ? '#9D2933' : primaryText }}
            >
              {audioSettings.masterMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </header>

      {/* Main scrollable content — both Study & Bestiary stay mounted for smooth 0.45s fade switch */}
      <main className="relative z-10 w-full flex-1 max-w-6xl mx-auto px-3 sm:px-6 pt-4 sm:pt-6 pb-8">
        <div className="relative">
          {/* 墨靈譜分頁（保留 DOM 節點，僅以 .is-active 控制 0.45s 完整淡入淡出） */}
          <div
            className={`fade-presence fade-presence--fade-up ${
              view === 'bestiary'
                ? 'is-active relative z-10'
                : settledView === view
                ? 'absolute inset-x-0 top-0 z-0 h-0 overflow-hidden'
                : 'absolute inset-x-0 top-0 z-0'
            }`}
            aria-hidden={view !== 'bestiary'}
          >
            <BestiaryView
              pet={pet}
              isNight={isNight}
              onArchiveCurrent={handleArchiveCurrent}
              onBackToStudy={() => setView('study')}
            />
          </div>

          {/* 書齋分頁（保留 DOM 節點，僅以 .is-active 控制 0.45s 完整淡入淡出） */}
          <div
            className={`fade-presence fade-presence--fade-up ${
              view === 'study'
                ? 'is-active relative z-10'
                : settledView === view
                ? 'absolute inset-x-0 top-0 z-0 h-0 overflow-hidden'
                : 'absolute inset-x-0 top-0 z-0'
            }`}
            aria-hidden={view !== 'study'}
          >
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Left / Top dominant anchor: Study Desk Scene */}
            <div className="lg:col-span-7 space-y-3">
              <StudyScene
                pet={pet}
                timeOfDay={timeOfDay}
                isNight={isNight}
                isMusicPlaying={isMusicPlaying}
                isDragFoodActive={draggingFood !== null}
                draggingFoodId={draggingFood?.id ?? null}
                reaction={reaction}
                floatingFX={floatingFX}
                onPetStroke={handlePetStroke}
                onToggleSleep={handleToggleSleep}
                spiritDropZoneRef={spiritDropZoneRef}
              />

              {/* Quick desk interaction strip: Play & Sleep + Time info */}
              <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                <span className="text-xs tracking-wide" style={{ color: mutedText }}>
                  {TIME_OF_DAY_META[timeOfDay].label} · {TIME_OF_DAY_META[timeOfDay].desc} · 輕撫墨靈可增心情
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      unlockAudio();
                      if (pet.isSleeping) {
                        showToast(`${pet.name}睡著了，先點燭叫醒再玩吧`);
                        return;
                      }
                      setGameOpen(true);
                    }}
                    className="seal-btn-solid inline-flex items-center gap-1.5 px-3.5 min-h-[42px] rounded-[2px] text-sm cursor-pointer whitespace-nowrap"
                  >
                    <Gamepad2 className="w-4 h-4" />
                    接竹葉
                  </button>
                  <button
                    type="button"
                    onClick={handleToggleSleep}
                    className="seal-btn inline-flex items-center gap-1.5 px-3.5 min-h-[42px] rounded-[2px] text-sm cursor-pointer whitespace-nowrap"
                  >
                    {pet.isSleeping ? <Flame className="w-4 h-4" style={{ color: '#C9A45C' }} /> : <Moon className="w-4 h-4" />}
                    {pet.isSleeping ? '點燭喚醒' : '熄燭安眠'}
                  </button>
                </div>
              </div>
            </div>

            {/* Right / Bottom column: Pet Identity, Stats, Feeding Tray, Study Arts */}
            <div className="lg:col-span-5 space-y-4">
              {/* Identity & Stage progress wrapped in traditional double-line scroll frame */}
              <ScrollFrame isNight={isNight} highlight={pet.stage === 'adult'}>
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h1 className="text-xl font-display font-semibold tracking-[0.12em] truncate">
                          {pet.name}
                        </h1>
                        <button
                          type="button"
                          onClick={() => setNameModalOpen(true)}
                          aria-label="修改墨靈名字"
                          className="w-8 h-8 flex items-center justify-center rounded-[2px] cursor-pointer shrink-0"
                          style={{ color: mutedText }}
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <p className="text-xs mt-0.5 tabular-nums tracking-wider" style={{ color: mutedText }}>
                        境界：{stageLabel} · 修為 {pet.exp}
                        {stageInfo.nextExp !== null ? ` / ${stageInfo.nextExp}` : '（圓滿）'}
                      </p>
                    </div>

                    <div
                      className={`fade-presence fade-presence--fade shrink-0 ${
                        pet.stage === 'adult' && pet.adultForm ? 'is-active' : ''
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setView('bestiary')}
                        tabIndex={pet.stage === 'adult' && pet.adultForm ? 0 : -1}
                        className="seal-btn-solid px-3 min-h-[38px] rounded-[2px] text-xs cursor-pointer whitespace-nowrap"
                      >
                        前往歸卷
                      </button>
                    </div>
                  </div>

                  {/* EXP brush bar */}
                  <div
                    className="h-1.5 rounded-[1px] overflow-hidden"
                    style={{ backgroundColor: isNight ? 'rgba(117, 135, 138, 0.22)' : 'rgba(66, 76, 80, 0.16)' }}
                  >
                    <div
                      className="h-full transition-all duration-500"
                      style={{
                        width: `${stageProgressPct}%`,
                        backgroundColor: pet.stage === 'adult' ? '#C9A45C' : '#789262',
                      }}
                    />
                  </div>

                  {/* Three ink-brush stats */}
                  <div className="space-y-3 pt-1">
                    {statRows.map((row) => (
                      <div key={row.key} className="space-y-1">
                        <div className="flex items-center justify-between text-xs font-display tracking-wider">
                          <span style={{ color: row.val < 40 ? '#9D2933' : primaryText }}>
                            {row.label}
                            {row.val < 40 && ' · 偏低'}
                          </span>
                          <span className="tabular-nums" style={{ color: mutedText }}>
                            {row.val} / 100
                          </span>
                        </div>
                        <div
                          className="h-2 rounded-[1px] overflow-hidden"
                          style={{
                            backgroundColor: isNight
                              ? 'rgba(117, 135, 138, 0.18)'
                              : 'rgba(66, 76, 80, 0.15)',
                          }}
                        >
                          <div
                            className="h-full transition-all duration-500"
                            style={{
                              width: `${row.val}%`,
                              backgroundColor: row.color,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </ScrollFrame>

              {/* Feeding Tray (Drag onto spirit or tap) */}
              <ScrollFrame isNight={isNight}>
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-sm font-display font-semibold tracking-[0.14em]">茶點餵食</h2>
                    <span className="text-[11px]" style={{ color: mutedText }}>
                      拖曳至靈獸或輕點
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    {FOODS.map((food) => (
                      <div
                        key={food.id}
                        role="button"
                        tabIndex={0}
                        aria-label={`餵食${food.name}：${food.desc}`}
                        onPointerDown={(e) => {
                          unlockAudio();
                          const nextDrag = {
                            id: food.id,
                            x: e.clientX,
                            y: e.clientY,
                            startX: e.clientX,
                            startY: e.clientY,
                            moved: false,
                          };
                          draggingFoodRef.current = nextDrag;
                          setDraggingFood(nextDrag);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            feedPet(food.id);
                          }
                        }}
                        className="flex flex-col items-center justify-center gap-1 py-2.5 px-1.5 rounded-[2px] cursor-grab active:cursor-grabbing touch-none select-none transition-transform active:scale-95"
                        style={{
                          backgroundColor: isNight
                            ? 'rgba(42, 47, 58, 0.55)'
                            : 'rgba(245, 239, 224, 0.85)',
                          border: `1px solid ${isNight ? 'rgba(201, 164, 92, 0.28)' : 'rgba(201, 164, 92, 0.48)'}`,
                        }}
                      >
                        <FoodIcon id={food.id} isNight={isNight} />
                        <span className="text-xs font-display font-medium whitespace-nowrap">{food.name}</span>
                        <span className="text-[10px] tabular-nums whitespace-nowrap" style={{ color: mutedText }}>
                          飽+{food.hunger} 靈+{food.spirit}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </ScrollFrame>

              {/* Four Scholarly Study Arts (琴棋書畫) as carved Jin-Shi vermilion seals */}
              <ScrollFrame isNight={isNight}>
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-sm font-display font-semibold tracking-[0.14em]">修習琴棋書畫</h2>
                    <span className="text-[11px]" style={{ color: mutedText }}>
                      決定成靈瑞象
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {STUDY_ARTS.map((art) => {
                      const count = pet.studyCounts[art.id];
                      const formName = FORM_INFO[art.form].name;
                      return (
                        <button
                          key={art.id}
                          type="button"
                          onClick={() => handleStudy(art.id)}
                          className="group flex flex-col items-center justify-center gap-1 py-2.5 px-2 min-h-[78px] rounded-[2px] cursor-pointer transition-transform active:scale-95"
                          style={{
                            backgroundColor: isNight
                              ? 'rgba(42, 47, 58, 0.55)'
                              : 'rgba(245, 239, 224, 0.88)',
                            border: '1px solid rgba(201, 164, 92, 0.52)',
                          }}
                        >
                          <span className="seal-stamp w-8 h-8 text-base flex items-center justify-center rounded-[1px] transition-colors duration-[250ms] group-hover:bg-vermilion group-hover:text-paper">
                            {art.label}
                          </span>
                          <span className="text-[11px] font-display whitespace-nowrap" style={{ color: mutedText }}>
                            {formName}
                          </span>
                          <span className="text-[10px] tabular-nums" style={{ color: '#789262' }}>
                            {art.id === 'qin' ? '彈琵琶 · ' : art.id === 'qi' ? '解殘局 · ' : ''}已習 {count}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </ScrollFrame>
            </div>
          </div>
          </div>
        </div>
      </main>

      {/* Dragged floating food preview */}
      <div
        className="fixed z-50 pointer-events-none transition-opacity duration-[250ms]"
        style={{
          left: draggingFood?.x ?? -999,
          top: draggingFood?.y ?? -999,
          opacity: draggingFood ? 1 : 0,
          transform: `translate(-50%, -65%) scale(${draggingFood ? 1.22 : 0.9})`,
        }}
        aria-hidden="true"
      >
        {draggingFood && <FoodIcon id={draggingFood.id} isNight={isNight} />}
      </div>

      {/* Subtle transient feedback toast (kept mounted via FadePresence) */}
      <FadePresence
        open={toastOpen}
        variant="toast"
        className="fixed top-16 left-1/2 z-40 px-4 py-2 rounded-xl text-xs sm:text-sm whitespace-nowrap max-w-[92vw] truncate pointer-events-none"
        style={{
          backgroundColor: '#1F1E1C',
          color: '#F5EFE0',
          border: '1px solid rgba(201, 164, 92, 0.55)',
        }}
        role="status"
        aria-live="polite"
      >
        {toast}
      </FadePresence>

      {/* Persistent collapsible local music player */}
      <MusicPlayer
        isNight={isNight}
        audioSettings={audioSettings}
        onUpdateAudioSettings={updateAudioSettings}
        onPlayingChange={setIsMusicPlaying}
        onUserInteract={unlockAudio}
      />

      {/* Modals & Drawers */}
      <NameModal
        open={nameModalOpen}
        isFirstTime={!pet.hasNamed}
        initialName={pet.hasNamed ? pet.name : ''}
        isNight={isNight}
        onSave={(newName) => {
          unlockAudio();
          setPet((prev) => ({ ...prev, name: newName, hasNamed: true, lastUpdatedAt: Date.now() }));
          setNameModalOpen(false);
          soundEngine.playGuqinHarmonic();
          showToast(`自此以後，便喚作「${newName}」`);
        }}
        onClose={pet.hasNamed ? () => setNameModalOpen(false) : undefined}
      />

      {/* 接竹葉小遊戲進出：以 FadePresence 延遲 450ms 待退場淡出播完才卸載重置 */}
      <FadePresence
        open={gameOpen}
        variant="fade"
        unmountAfterExit
        className="fixed inset-0 z-50"
      >
        <BambooLeafGame
          stage={pet.stage}
          adultForm={pet.adultForm}
          petName={pet.name}
          isNight={isNight}
          onFinish={handleGameFinish}
          onClose={() => setGameOpen(false)}
        />
      </FadePresence>

      {qinOpen && (
        <PipaGame
          isNight={isNight}
          petName={pet.name}
          onFinish={handlePipaFinish}
          onClose={() => setQinOpen(false)}
        />
      )}

      {qiOpen && (
        <XiangqiGame
          isNight={isNight}
          petName={pet.name}
          onSolve={handleXiangqiSolve}
          onClose={() => setQiOpen(false)}
        />
      )}

      <AudioSettingsPopover
        open={audioPopoverOpen}
        isNight={isNight}
        isMusicPlaying={isMusicPlaying}
        settings={audioSettings}
        onUpdate={updateAudioSettings}
        onClose={() => setAudioPopoverOpen(false)}
      />

      <DevToolsDrawer
        open={devOpen}
        isNight={isNight}
        lightingOverride={pet.lightingOverride}
        onClose={() => setDevOpen(false)}
        onFastForwardHours={(hours) => {
          setPet((prev) => applyElapsedDecay({ ...prev, isSleeping: false }, hours * 3600 * 1000));
          showToast(`已模擬經過 ${hours} 小時`);
        }}
        onAddExp={(amount) => {
          applyPetUpdateWithExp((prev) => ({
            gainedExp: amount,
            next: { ...prev, exp: prev.exp + amount },
          }));
          showToast(`修為 +${amount}`);
        }}
        onAddStudy={(art, count) => {
          setPet((prev) => ({
            ...prev,
            studyCounts: { ...prev.studyCounts, [art]: prev.studyCounts[art] + count },
          }));
          showToast(`修習次數 +${count}`);
        }}
        onSetStats={(val) => {
          setPet((prev) => ({
            ...prev,
            stats: { hunger: val, mood: val, spirit: val },
          }));
          showToast(`數值已設為 ${val}`);
        }}
        onSetLighting={(mode: LightingOverride) => {
          setPet((prev) => ({ ...prev, lightingOverride: mode }));
        }}
        onResetPet={() => {
          setPet((prev) => createInitialPetState(prev.archive));
          setNameModalOpen(true);
          setDevOpen(false);
          showToast('已重置為一滴新墨');
        }}
      />
    </div>
  );
}
