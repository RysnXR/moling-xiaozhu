import React, { useEffect, useRef, useState } from 'react';
import { FORM_INFO, STAGE_INFO } from '../constants';
import { SPIRIT_ASSETS, STAGE_ASSETS } from '../spiritAssets';
import { ActiveReaction, FloatingFX, PetState, TimeOfDay } from '../types';
import { InkSpirit } from './InkSpirit';
import { LayeredSpiritStage } from './LayeredSpiritStage';

interface StudySceneProps {
  pet: PetState;
  timeOfDay: TimeOfDay;
  isNight: boolean;
  isMusicPlaying: boolean;
  isDragFoodActive: boolean;
  draggingFoodId: string | null;
  reaction: ActiveReaction;
  floatingFX: FloatingFX[];
  onPetStroke: (xPct: number, yPct: number) => void;
  onToggleSleep: () => void;
  spiritDropZoneRef: React.RefObject<HTMLDivElement | null>;
}

/**
 * 書齋主舞台：基於「三層景深＋UI 裝飾覆層」的古風仙俠水墨畫軸容器
 * 全數狀態元素（晨／午／昏／夜光影層、燭火／光暈／熄燭煙嵐、安眠遮罩、音符、低狀態提示、拖曳光圈）
 * 皆常駐 DOM 並透過 CSS opacity / transform 平滑淡入淡出（光影 1.0s ease-in-out、提示 0.45s ease）。
 */
export const StudyScene: React.FC<StudySceneProps> = ({
  pet,
  timeOfDay,
  isNight,
  isMusicPlaying,
  isDragFoodActive,
  reaction,
  floatingFX,
  onPetStroke,
  onToggleSleep,
  spiritDropZoneRef,
}) => {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [wanderPos, setWanderPos] = useState({ x: 50, facingLeft: false });
  const [lean, setLean] = useState({ x: 0, y: 0 });
  const [lookOffset, setLookOffset] = useState({ x: 0, y: 0 });
  const [justBlewOut, setJustBlewOut] = useState(false);
  const [lowHintText, setLowHintText] = useState('靈糧微缺，待補松煙…');
  const [isExcited, setIsExcited] = useState(false);
  const [sigAction, setSigAction] = useState<{ form: PetState['adultForm']; key: number } | null>(null);
  const lastStrokeRef = useRef<number>(0);
  const excitedTimerRef = useRef<number | null>(null);
  const sigTimerRef = useRef<number | null>(null);

  const triggerExcited = (withSignature = false) => {
    if (pet.isSleeping) return;
    setIsExcited(true);
    if (excitedTimerRef.current) window.clearTimeout(excitedTimerRef.current);
    excitedTimerRef.current = window.setTimeout(() => {
      setIsExcited(false);
      excitedTimerRef.current = null;
    }, 1500);

    if (withSignature && pet.stage === 'adult' && pet.adultForm) {
      setSigAction({ form: pet.adultForm, key: Date.now() });
      if (sigTimerRef.current) window.clearTimeout(sigTimerRef.current);
      sigTimerRef.current = window.setTimeout(() => {
        setSigAction(null);
        sigTimerRef.current = null;
      }, 1350);
    }
  };

  useEffect(() => {
    return () => {
      if (excitedTimerRef.current) window.clearTimeout(excitedTimerRef.current);
      if (sigTimerRef.current) window.clearTimeout(sigTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (
      reaction.type === 'pet' ||
      reaction.type === 'play' ||
      reaction.type === 'levelup'
    ) {
      triggerExcited();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reaction]);

  // 取消大幅度左右橫移，讓成靈立繪安穩居於畫軸中央專注呼吸微動
  useEffect(() => {
    setWanderPos({ x: 50, facingLeft: false });
  }, [pet.stage, pet.adultForm]);

  // Brief smoke wisp when candle blown out
  useEffect(() => {
    if (pet.isSleeping) {
      setJustBlewOut(true);
      setIsExcited(false);
      setLookOffset({ x: 0, y: 0 });
      setLean({ x: 0, y: 0 });
      const t = window.setTimeout(() => setJustBlewOut(false), 2600);
      return () => window.clearTimeout(t);
    }
    setJustBlewOut(false);
  }, [pet.isSleeping]);

  const minStat = Math.min(pet.stats.hunger, pet.stats.mood, pet.stats.spirit);
  const isLowStat = minStat < 40;
  const computedLowHint =
    pet.stats.hunger < 40
      ? '靈糧微缺，待補松煙…'
      : pet.stats.mood < 40
      ? '心緒微倦，輕撫慰之…'
      : pet.stats.spirit < 40
      ? '墨氣漸淡，宜息宜茶…'
      : null;

  useEffect(() => {
    if (computedLowHint) setLowHintText(computedLowHint);
  }, [computedLowHint]);

  const moodAction =
    reaction.type === 'eat'
      ? 'eat'
      : reaction.type === 'pet'
      ? 'pet'
      : reaction.type === 'levelup' || reaction.type === 'play'
      ? 'happy'
      : reaction.type === 'study'
      ? 'study'
      : 'none';

  const splashKey =
    reaction.type === 'study' || reaction.type === 'levelup' ? reaction.key : 0;

  const updateGaze = (clientX: number, clientY: number) => {
    if (pet.isSleeping) return;
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return;
    const spiritCenterX = rect.left + (rect.width * wanderPos.x) / 100;
    const spiritCenterY = rect.top + rect.height * 0.56;
    const nx = Math.max(-1, Math.min(1, (clientX - spiritCenterX) / (rect.width * 0.42)));
    const ny = Math.max(-1, Math.min(1, (clientY - spiritCenterY) / (rect.height * 0.42)));
    setLookOffset({ x: nx, y: ny });
    setLean({ x: nx * 2.4, y: ny * 1.8 });
  };

  const handleStagePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    updateGaze(e.clientX, e.clientY);
  };

  const handleSpiritPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pet.isSleeping) return;
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return;
    updateGaze(e.clientX, e.clientY);

    if (e.buttons > 0 || e.pointerType === 'touch') {
      const now = Date.now();
      if (now - lastStrokeRef.current > 360) {
        lastStrokeRef.current = now;
        const xPct = ((e.clientX - rect.left) / rect.width) * 100;
        const yPct = ((e.clientY - rect.top) / rect.height) * 100;
        triggerExcited(false);
        onPetStroke(xPct, yPct);
      }
    }
  };

  const handleSpiritPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return;
    lastStrokeRef.current = Date.now();
    updateGaze(e.clientX, e.clientY);
    const xPct = ((e.clientX - rect.left) / rect.width) * 100;
    const yPct = ((e.clientY - rect.top) / rect.height) * 100;
    triggerExcited(true);
    onPetStroke(xPct, yPct);
  };

  // 手機寬（< 640px）時墨靈縮小，避免蓋住月洞窗和桌上道具
  const [isNarrow, setIsNarrow] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(max-width: 639px)').matches
  );
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 639px)');
    const onChange = () => setIsNarrow(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const baseSpiritSize =
    pet.stage === 'drop' ? 164 : pet.stage === 'young' ? 190 : pet.stage === 'youth' ? 212 : 254;
  const spiritSize = Math.round(baseSpiritSize * (isNarrow ? 0.74 : 1));

  const plaqueTitle =
    pet.stage === 'adult' && pet.adultForm
      ? `${SPIRIT_ASSETS[pet.adultForm].fullTitle}・成靈`
      : pet.stage !== 'adult'
      ? `${STAGE_ASSETS[pet.stage].title}・${STAGE_INFO[pet.stage].label}`
      : `${STAGE_INFO.adult.label}`;

  const plaqueSeal =
    pet.stage === 'adult' && pet.adultForm ? FORM_INFO[pet.adultForm].seal : '靜';

  const overlayUI = (
    <div className="absolute top-4 left-4 right-4 flex items-start justify-between gap-2">
      <div
        className="flex items-center gap-2 px-2.5 py-1.5 rounded-[2px] lighting-transition"
        style={{
          backgroundColor: isNight ? 'rgba(42, 47, 58, 0.72)' : 'rgba(245, 239, 224, 0.8)',
          border: `1px solid ${isNight ? 'rgba(201, 164, 92, 0.42)' : 'rgba(201, 164, 92, 0.68)'}`,
        }}
      >
        <span className="seal-stamp w-5 h-5 text-[11px] flex items-center justify-center rounded-[1px] shrink-0">
          {plaqueSeal}
        </span>
        <span
          className="text-xs sm:text-sm font-display tracking-[0.14em] whitespace-nowrap lighting-transition"
          style={{ color: isNight ? '#F5EFE0' : '#1F1E1C' }}
        >
          {plaqueTitle}
        </span>
      </div>

      <span
        className="text-[11px] tracking-[0.2em] hidden sm:inline px-2 py-1 lighting-transition"
        style={{
          color: isNight ? 'rgba(245, 239, 224, 0.56)' : 'rgba(66, 76, 80, 0.75)',
        }}
      >
        {pet.isSleeping ? '熄燭靜眠' : isMusicPlaying ? '聞樂翩然' : '山水墨韻'}
      </span>
    </div>
  );

  const optionalLayers =
    pet.stage === 'adult' && pet.adultForm ? SPIRIT_ASSETS[pet.adultForm].optionalLayers : null;

  return (
    <div
      ref={stageRef}
      onPointerMove={handleStagePointerMove}
      onPointerLeave={() => {
        setLean({ x: 0, y: 0 });
        setLookOffset({ x: 0, y: 0 });
      }}
      className="w-full h-[380px] sm:h-[440px] lg:h-[490px] touch-none"
    >
      <LayeredSpiritStage
        isNight={isNight}
        isSleeping={pet.isSleeping}
        density="stage"
        splashKey={splashKey}
        tailLayer={optionalLayers?.tail ?? null}
        tailOrigin={optionalLayers?.tailOrigin}
        ornamentLayer={optionalLayers?.ornament ?? null}
        ornamentOrigin={optionalLayers?.ornamentOrigin}
        overlayUI={overlayUI}
        className="w-full h-full"
      >
        {/* 晨／午／昏／夜 四層光影疊層常駐 DOM，切換時以 1.0s ease-in-out 平滑融接 */}
        <div
          className="absolute inset-0 pointer-events-none lighting-transition"
          style={{
            background: 'linear-gradient(125deg, rgba(245, 239, 224, 0.34) 0%, rgba(201, 164, 92, 0.08) 100%)',
            opacity: timeOfDay === 'morning' ? 1 : 0,
          }}
          aria-hidden="true"
        />
        <div
          className="absolute inset-0 pointer-events-none lighting-transition"
          style={{
            background: 'radial-gradient(circle at 72% 18%, rgba(245, 239, 224, 0.36) 0%, rgba(237, 227, 204, 0.14) 100%)',
            opacity: timeOfDay === 'noon' ? 1 : 0,
          }}
          aria-hidden="true"
        />
        <div
          className="absolute inset-0 pointer-events-none lighting-transition"
          style={{
            background: 'linear-gradient(145deg, rgba(201, 164, 92, 0.18) 0%, rgba(157, 41, 51, 0.08) 60%, rgba(42, 47, 58, 0.18) 100%)',
            opacity: timeOfDay === 'dusk' ? 1 : 0,
          }}
          aria-hidden="true"
        />
        <div
          className="absolute inset-0 pointer-events-none lighting-transition"
          style={{
            // 夜色改由下方「夜晚光線」乘色層負責（照試排 3），這層舊的平塗夜色停用，避免畫面變灰、道具發白
            background: 'transparent',
            opacity: timeOfDay === 'night' ? 1 : 0,
          }}
          aria-hidden="true"
        />

        {/* 月洞窗：Gemini 水墨竹林裁成圓形，外框為木作月洞窗 */}
        <div
          className="absolute pointer-events-none"
          style={{ left: '50%', top: '4%', height: '64%', aspectRatio: '1 / 1', transform: 'translateX(-50%)' }}
          aria-hidden="true"
        >
          <div className="absolute rounded-full overflow-hidden" style={{ inset: '13%' }}>
            <div
              className="absolute anim-bamboo-sway"
              style={{ inset: '-6%', backgroundImage: `url(${import.meta.env.BASE_URL}scene/bamboo.webp)`, backgroundSize: 'cover', backgroundPosition: '40% 50%', transformOrigin: '50% 100%' }}
            />
          </div>
          <img
            src={`${import.meta.env.BASE_URL}scene/window.webp`}
            alt=""
            draggable={false}
            className="absolute inset-0 w-full h-full select-none"
            style={{ filter: 'drop-shadow(4px 8px 10px rgba(60, 45, 30, 0.35))' }}
          />
        </div>

        {/* 書桌：木紋桌面＋前緣 */}
        <div className="absolute left-0 right-0 bottom-0 pointer-events-none" style={{ height: '25%' }} aria-hidden="true">
          <img src={`${import.meta.env.BASE_URL}scene/desk_top.webp`} alt="" draggable={false} className="absolute left-0 top-0 w-full select-none" style={{ height: '62%' }} />
          <img src={`${import.meta.env.BASE_URL}scene/desk_edge.webp`} alt="" draggable={false} className="absolute left-0 bottom-0 w-full select-none" style={{ height: '44%' }} />
        </div>

        {/* 書桌道具（Gemini 水墨插畫）：後排筆架、古書；前排硯台、畫軸、紙鎮；手機寬只留筆架與硯台 */}
        <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
          {[
            { src: 'brushrack', left: '20.8%', bottom: '18%', h: '30%', z: 1, cls: '' },
            { src: 'books', left: '77.5%', bottom: '18.75%', h: '15.6%', z: 1, cls: 'hidden sm:block' },
            { src: 'inkstone', left: '12.5%', bottom: '7.75%', h: '15.6%', z: 2, cls: '' },
            { src: 'scroll', left: '32.9%', bottom: '7.25%', h: '11.5%', z: 2, cls: 'hidden sm:block' },
            { src: 'paperweight', left: '75%', bottom: '6.9%', h: '10%', z: 2, cls: 'hidden sm:block' },
          ].map((p) => (
            <img
              key={p.src}
              src={`${import.meta.env.BASE_URL}scene/${p.src}.webp`}
              alt=""
              draggable={false}
              className={`absolute select-none ${p.cls}`}
              style={{ left: p.left, bottom: p.bottom, height: p.h, transform: 'translateX(-50%)', zIndex: p.z, filter: 'drop-shadow(0 6px 5px rgba(50, 35, 20, 0.28))' }}
            />
          ))}
        </div>

        {/* Interactive Candle Holder (吹熄 / 點燃燭火，全部元素常駐以平滑淡入淡出) */}
        <button
          type="button"
          onClick={onToggleSleep}
          aria-label={pet.isSleeping ? '點燃燭火喚醒墨靈' : '吹熄燭火讓墨靈安眠'}
          title={pet.isSleeping ? '點燃燭火' : '吹熄燭火'}
          className="absolute right-3 sm:right-6 bottom-5 sm:bottom-7 z-30 flex flex-col items-center cursor-pointer group focus:outline-none focus-visible:ring-2 focus-visible:ring-gold rounded-sm p-1 min-w-[54px] min-h-[104px] justify-end"
        >
          {/* Ambient candle halo (1.0s fade) */}
          <div
            className="pointer-events-none absolute -top-6 w-36 h-36 sm:w-44 sm:h-44 rounded-full lighting-transition"
            style={{ opacity: pet.isSleeping ? 0 : 1 }}
          >
            <div
              className="w-full h-full rounded-full anim-candle-glow lighting-transition"
              style={{
                background: isNight
                  ? 'radial-gradient(circle, rgba(201, 164, 92, 0.42) 0%, rgba(157, 41, 51, 0.14) 44%, transparent 72%)'
                  : 'radial-gradient(circle, rgba(201, 164, 92, 0.24) 0%, rgba(237, 227, 204, 0.08) 50%, transparent 72%)',
              }}
            />
          </div>

          {/* Smoke wisp after blowing out */}
          <div
            className="pointer-events-none -mb-2 transition-opacity duration-[600ms] ease-in-out"
            style={{ opacity: pet.isSleeping && justBlewOut ? 1 : 0 }}
          >
            <svg viewBox="0 0 36 56" className={`w-8 h-12 ${justBlewOut ? 'anim-smoke' : ''}`} aria-hidden="true">
              <path d="M18 52 C10 38, 26 24, 16 6" stroke="#75878A" strokeWidth="2.4" strokeLinecap="round" fill="none" />
            </svg>
          </div>

          {/* 燭台（Gemini 水墨插畫）：底座＋獨立火苗層，熄燭時火苗淡出 */}
          <div
            className="relative h-[110px] sm:h-[140px] lg:h-[160px] transition-transform duration-300 group-hover:scale-105"
            style={{ aspectRatio: '347 / 439' }}
          >
            <img
              src={`${import.meta.env.BASE_URL}scene/candle_base.webp`}
              alt=""
              draggable={false}
              className="absolute inset-0 w-full h-full select-none"
              style={{ filter: 'drop-shadow(0 6px 5px rgba(50, 35, 20, 0.28))' }}
            />
            <div
              className="absolute inset-0"
              style={{ opacity: pet.isSleeping ? 0 : 1, transition: 'opacity 1s ease-in-out' }}
            >
              {/* 閃爍動畫放在內層：anim-candle-flicker 的關鍵影格會改 opacity，若和熄燭淡出放同一層，會蓋掉熄燭時的透明度 */}
              <img
                src={`${import.meta.env.BASE_URL}scene/candle_flame.webp`}
                alt=""
                draggable={false}
                className="absolute inset-0 w-full h-full select-none anim-candle-flicker"
                style={{ transformOrigin: '49.9% 19.1%' }}
              />
            </div>
          </div>
          <span
            className="absolute -top-5 left-1/2 -translate-x-1/2 text-[11px] tracking-[0.14em] whitespace-nowrap font-display opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity duration-300"
            style={{ color: '#424C50', backgroundColor: 'rgba(245, 239, 224, 0.88)', padding: '1px 6px', borderRadius: '3px' }}
          >
            {pet.isSleeping ? '點燭' : '熄燭'}
          </span>
        </button>

        {/* Center Interactive Mythical Beast Layer (Layer 2) */}
        <div
          ref={spiritDropZoneRef}
          className="absolute z-10 flex flex-col items-center cursor-grab active:cursor-grabbing group"
          style={{
            left: `${wanderPos.x}%`,
            bottom: pet.stage === 'adult' ? '44px' : '74px',
            transform: 'translateX(-50%)',
            transition: 'left 2800ms cubic-bezier(0.22, 1, 0.36, 1), bottom 0.8s ease-in-out',
          }}
          onPointerMove={handleSpiritPointerMove}
          onPointerDown={handleSpiritPointerDown}
          role="button"
          tabIndex={0}
          aria-label={`撫摸${pet.name}`}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              triggerExcited(true);
              onPetStroke(wanderPos.x, 54);
            }
          }}
        >
          {/* Drag-food rectangular gilded frame highlight (no dashed circle) */}
          <div
            className="absolute inset-0 -m-2 rounded-sm border pointer-events-none"
            style={{
              borderColor: 'rgba(201, 164, 92, 0.85)',
              backgroundColor: 'rgba(201, 164, 92, 0.06)',
              opacity: isDragFoodActive ? 1 : 0,
              transform: isDragFoodActive ? 'scale(1)' : 'scale(0.97)',
              transition: 'opacity 0.45s ease, transform 0.45s ease',
            }}
          />

          {/* Low stat whisper hint (always mounted, smooth fade) */}
          <div
            className={`fade-presence fade-presence--fade mb-1 px-2.5 py-0.5 text-[11px] rounded-[2px] whitespace-nowrap pointer-events-none font-display tracking-wider ${
              !pet.isSleeping && isLowStat ? 'is-active' : ''
            }`}
            style={{
              backgroundColor: isNight ? 'rgba(42, 47, 58, 0.88)' : 'rgba(237, 227, 204, 0.94)',
              color: '#9D2933',
              border: '1px solid rgba(157, 41, 51, 0.42)',
            }}
          >
            {lowHintText}
          </div>

          {/* Sleep Zzz markers (always mounted, smooth fade) */}
          <div
            className="absolute -top-2 right-6 pointer-events-none lighting-transition"
            style={{ opacity: pet.isSleeping ? 1 : 0 }}
            aria-hidden="true"
          >
            <span className="absolute text-sm font-display anim-zzz" style={{ color: isNight ? 'rgba(245, 239, 224, 0.78)' : '#424C50' }}>
              眠
            </span>
            <span className="absolute text-xs font-display anim-zzz" style={{ color: isNight ? 'rgba(245, 239, 224, 0.6)' : '#424C50', animationDelay: '1.1s', left: '16px' }}>
              z
            </span>
          </div>

          {/* Music floating note (always mounted, smooth fade) */}
          <div
            className="absolute -top-1 left-4 pointer-events-none"
            style={{
              opacity: isMusicPlaying && !pet.isSleeping ? 1 : 0,
              transition: 'opacity 0.6s ease',
            }}
            aria-hidden="true"
          >
            <svg viewBox="0 0 20 20" className="w-4 h-4 anim-zzz" style={{ color: '#C9A45C' }} fill="currentColor">
              <path d="M14 3v9.1a3.2 3.2 0 1 1-1.5-2.7V5.8L7.5 7v6.6A3.2 3.2 0 1 1 6 10.9V5.2L14 3z" />
            </svg>
          </div>

          <div className="transition-transform duration-300 group-hover:scale-[1.03]">
            <InkSpirit
              stage={pet.stage}
              adultForm={pet.adultForm}
              isNight={isNight}
              isSleeping={pet.isSleeping}
              isLowStat={isLowStat}
              isMusicPlaying={isMusicPlaying}
              isExcited={isExcited}
              lookOffset={lookOffset}
              signatureAction={sigAction?.form ?? null}
              signatureKey={sigAction?.key ?? 0}
              moodAction={moodAction}
              leanOffset={lean}
              facingLeft={wanderPos.facingLeft}
              size={spiritSize}
            />
          </div>
        </div>

        {/* Floating interaction feedback */}
        {floatingFX.map((fx) => (
          <div
            key={fx.id}
            className="absolute z-30 pointer-events-none anim-float-up"
            style={{ left: `${fx.x}%`, top: `${fx.y}%`, transform: 'translate(-50%, -50%)' }}
          >
            {fx.kind === 'heart' ? (
              <svg viewBox="0 0 24 24" className="w-5 h-5" fill="#9D2933" opacity="0.88">
                <path d="M12 20.5s-7-4.4-9.2-8.7C1.2 8.6 3.2 5 6.8 5c2.1 0 3.9 1.1 5.2 2.9C13.3 6.1 15.1 5 17.2 5c3.6 0 5.6 3.6 4 6.8-2.2 4.3-9.2 8.7-9.2 8.7z" />
              </svg>
            ) : (
              <span
                className="text-xs font-display tracking-wider whitespace-nowrap"
                style={{ color: isNight ? '#C9A45C' : '#789262' }}
              >
                {fx.text}
              </span>
            )}
          </div>
        ))}

        {/* 夜晚光線（照試排 3）：黛夜乘色疊在牆、窗、桌、道具與墨靈上（z-20，在墨靈 z-10 之上、燭台 z-30 之下），
            燭台附近換成暖色；兩個光暈：火苗旁的牆面＋往下壓到桌面的扁橢圓，越遠越淡 */}
        <div
          className="absolute inset-0 z-20 pointer-events-none lighting-transition"
          style={{
            backgroundColor: 'rgb(107, 120, 153)',
            backgroundImage: pet.isSleeping
              ? 'none'
              : [
                  'radial-gradient(ellipse 47% 70% at 90% 59%, rgba(255, 240, 184, 1) 0%, rgba(255, 240, 184, 0.6) 25%, rgba(255, 240, 184, 0.29) 50%, rgba(255, 240, 184, 0.08) 75%, rgba(255, 240, 184, 0) 100%)',
                  'radial-gradient(ellipse 77% 47% at 87% 85%, rgba(255, 240, 184, 1) 0%, rgba(255, 240, 184, 0.62) 25%, rgba(255, 240, 184, 0.35) 50%, rgba(255, 240, 184, 0.12) 75%, rgba(255, 240, 184, 0) 100%)',
                ].join(', '),
            mixBlendMode: 'multiply',
            opacity: isNight ? 1 : 0,
          }}
          aria-hidden="true"
        />
        {/* 加亮混合（screen）：燭光照到的牆面、桌面、道具與墨靈靠燭台那側變暖；熄燭時淡出 */}
        <div
          className="absolute inset-0 z-20 pointer-events-none lighting-transition"
          style={{
            background: [
              'radial-gradient(ellipse 47% 70% at 90% 59%, rgba(255, 190, 110, 0.42) 0%, rgba(255, 190, 110, 0.23) 25%, rgba(255, 190, 110, 0.1) 50%, rgba(255, 190, 110, 0.023) 75%, rgba(255, 190, 110, 0) 100%)',
              'radial-gradient(ellipse 77% 47% at 87% 85%, rgba(255, 190, 110, 0.42) 0%, rgba(255, 190, 110, 0.24) 25%, rgba(255, 190, 110, 0.12) 50%, rgba(255, 190, 110, 0.035) 75%, rgba(255, 190, 110, 0) 100%)',
            ].join(', '),
            mixBlendMode: 'screen',
            opacity: isNight && !pet.isSleeping ? 1 : 0,
          }}
          aria-hidden="true"
        />

        {/* Rest / sleep ambient veil (1.0s ease-in-out) */}
        <div
          className="absolute inset-0 pointer-events-none lighting-transition"
          style={{
            backgroundColor: '#2A2F3A',
            opacity: pet.isSleeping ? (isNight ? 0.36 : 0.52) : 0,
          }}
        />
      </LayeredSpiritStage>
    </div>
  );
};
