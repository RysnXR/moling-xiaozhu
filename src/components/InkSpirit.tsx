import React, { useEffect, useRef, useState } from 'react';
import { FORM_INFO } from '../constants';
import {
  SPIRIT_ASSETS,
  USE_STATIC_PORTRAITS,
  getSpiritImagePath,
} from '../spiritAssets';
import { AdultForm, PetStage } from '../types';
import { ArticulatedInkRig } from './ArticulatedInkRig';
import { InkSpriteSpirit, spriteKeyFor } from './InkSpriteSpirit';
import { LookOffset } from './rigShared';

interface InkSpiritProps {
  stage: PetStage;
  adultForm: AdultForm | null;
  isNight: boolean;
  isSleeping: boolean;
  isLowStat: boolean;
  isMusicPlaying: boolean;
  /** 撫摸／點擊觸發 1.5 秒關節擺動加速回饋 */
  isExcited?: boolean;
  /** 指標相對於靈獸中心的正規化偏移量 (-1..1)，驅動頭部與視線輕轉 */
  lookOffset?: LookOffset;
  moodAction?: 'none' | 'pet' | 'eat' | 'study' | 'happy';
  signatureAction?: AdultForm | null;
  signatureKey?: number;
  silhouette?: boolean;
  leanOffset?: { x: number; y: number };
  facingLeft?: boolean;
  size?: number;
  staticPreview?: boolean;
  className?: string;
}

interface SpiritSnapshot {
  key: string;
  stage: PetStage;
  adultForm: AdultForm | null;
  silhouette: boolean;
  src: string;
}

const CROSSFADE_MS = 850;

interface SpiritLayerVisualProps {
  snapshot: SpiritSnapshot;
  isNight: boolean;
  isSleeping: boolean;
  isLowStat: boolean;
  isExcited: boolean;
  lookOffset: LookOffset;
  signatureAction: AdultForm | null;
  staticPreview: boolean;
  failedKeys: Record<string, boolean>;
  onImageError: (key: string) => void;
}

/**
 * 單一靈獸圖層：
 * - 預設（USE_STATIC_PORTRAITS = false）：全數形態（4 成靈＋3 前期）皆以純多節點水墨骨架渲染
 * - 墨靈譜未解鎖卡片：維持空白宣紙淡墨留白，搭配外層「？」篆印區隔
 * - 保留停用中的 PNG 立繪分支，未來若需還原舊立繪只需調整旗標
 */
const SpiritLayerVisual: React.FC<SpiritLayerVisualProps> = ({
  snapshot,
  isNight,
  isSleeping,
  isLowStat,
  isExcited,
  lookOffset,
  signatureAction,
  staticPreview,
  failedKeys,
  onImageError,
}) => {
  const { stage, adultForm, silhouette, key, src } = snapshot;
  const formName = adultForm ? FORM_INFO[adultForm].name : '墨靈';

  // 未解鎖狀態（墨靈譜）：空白宣紙淡墨留白，搭配外層「？」篆印與前期雲絲明確區隔
  if (silhouette) {
    return (
      <div
        className="w-[82%] h-[82%] rounded-sm lighting-transition"
        style={{
          background: isNight
            ? 'radial-gradient(ellipse at center, rgba(117, 135, 138, 0.14) 0%, rgba(42, 47, 58, 0) 74%)'
            : 'radial-gradient(ellipse at center, rgba(66, 76, 80, 0.08) 0%, rgba(245, 239, 224, 0) 74%)',
        }}
        aria-hidden="true"
      />
    );
  }

  // 停用立繪載入，全面使用全身多節點水墨骨架
  if (!USE_STATIC_PORTRAITS) {
    return (
      <div className="relative w-full h-full flex items-center justify-center">
        {/* 墨靈改用 Gemini 水墨插畫逐格動畫（InkSpriteSpirit）；舊骨架 ArticulatedInkRig 保留未刪 */}
        <InkSpriteSpirit
          spriteKey={spriteKeyFor(stage, adultForm)}
          isNight={isNight}
          isSleeping={isSleeping}
          isExcited={isExcited}
          isLowStat={isLowStat}
          staticPreview={staticPreview}
        />
      </div>
    );
  }

  // 舊版立繪載入備用路徑（目前預設關閉）
  if (failedKeys[key]) {
    return (
      <div
        className="w-[82%] h-[82%] flex items-center justify-center rounded-sm px-3 text-center lighting-transition"
        style={{
          backgroundColor: isNight ? 'rgba(66, 76, 80, 0.22)' : 'rgba(66, 76, 80, 0.08)',
          border: `1px solid ${isNight ? 'rgba(117, 135, 138, 0.28)' : 'rgba(66, 76, 80, 0.18)'}`,
        }}
      >
        <span
          className="text-xs font-display tracking-[0.18em] lighting-transition"
          style={{ color: isNight ? 'rgba(245, 239, 224, 0.65)' : '#424C50' }}
        >
          待匯入立繪
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={formName}
      referrerPolicy="no-referrer"
      onError={() => onImageError(key)}
      className="w-[94%] h-[94%] object-contain"
      style={{
        mixBlendMode: adultForm ? SPIRIT_ASSETS[adultForm].blendMode : 'normal',
      }}
    />
  );
};

/**
 * 靈獸雙層重疊 Crossfade 渲染器
 * 切換階段、成靈或解鎖狀態時，同時保留舊圖層（prevLayer）與新圖層（currLayer）：
 *   - 舊圖層：0.8s ease-in-out 淡出（opacity: 1 -> 0）
 *   - 新圖層：0.8s ease-in-out 由微糊轉清晰淡入（opacity: 0 -> 1, blur(4px) -> blur(0)）
 */
export const InkSpirit: React.FC<InkSpiritProps> = ({
  stage,
  adultForm,
  isNight,
  isSleeping,
  isLowStat,
  isMusicPlaying,
  isExcited = false,
  lookOffset = { x: 0, y: 0 },
  moodAction = 'none',
  signatureAction = null,
  signatureKey = 0,
  silhouette = false,
  leanOffset = { x: 0, y: 0 },
  facingLeft = false,
  size = 200,
  staticPreview = false,
  className = '',
}) => {
  const src = getSpiritImagePath(adultForm, stage);
  const nextKey = `${src}:${silhouette ? 'sil' : 'full'}`;

  const [currLayer, setCurrLayer] = useState<SpiritSnapshot>({
    key: nextKey,
    stage,
    adultForm,
    silhouette,
    src,
  });
  const [prevLayer, setPrevLayer] = useState<SpiritSnapshot | null>(null);
  // 用 ref 讀目前圖層：若把 currLayer 放進 effect 依賴，setCurrLayer 後 effect 重跑時的 cleanup 會取消淡入用的 rAF，新形態會一直停在透明（進化或重置後墨靈消失）
  const currLayerRef = useRef(currLayer);
  currLayerRef.current = currLayer;
  const [currActive, setCurrActive] = useState(true);
  const [prevExiting, setPrevExiting] = useState(false);
  const [failedKeys, setFailedKeys] = useState<Record<string, boolean>>({});
  const swapTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (nextKey === currLayerRef.current.key) return;

    if (swapTimerRef.current) {
      window.clearTimeout(swapTimerRef.current);
      swapTimerRef.current = null;
    }

    setPrevLayer(currLayerRef.current);
    setPrevExiting(false);
    setCurrLayer({ key: nextKey, stage, adultForm, silhouette, src });
    setCurrActive(false);

    let raf2 = 0;
    const raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => {
        setPrevExiting(true);
        setCurrActive(true);
      });
    });

    swapTimerRef.current = window.setTimeout(() => {
      setPrevLayer(null);
      setPrevExiting(false);
      swapTimerRef.current = null;
    }, CROSSFADE_MS);

    return () => {
      cancelAnimationFrame(raf1);
      if (raf2) cancelAnimationFrame(raf2);
    };
  }, [nextKey, stage, adultForm, silhouette, src]);

  useEffect(() => {
    return () => {
      if (swapTimerRef.current) window.clearTimeout(swapTimerRef.current);
    };
  }, []);

  const handleImageError = (failedKey: string) => {
    setFailedKeys((prev) => (prev[failedKey] ? prev : { ...prev, [failedKey]: true }));
  };

  const spiritOpacity = isLowStat && !staticPreview && !silhouette ? 0.68 : 1;

  let animClass = '';
  if (signatureAction && !silhouette) {
    if (signatureAction === 'luan') animClass = 'anim-luan-ruffle';
    else if (signatureAction === 'tortoise') animClass = USE_STATIC_PORTRAITS ? 'anim-tortoise-tuck' : '';
    else if (signatureAction === 'qilin') animClass = 'anim-qilin-flick';
    else if (signatureAction === 'fox') animClass = 'anim-fox-wag-body';
  } else if (!staticPreview && !silhouette) {
    if (moodAction === 'eat') animClass = 'anim-eat-chomp';
    else if (moodAction === 'pet' || moodAction === 'happy') animClass = 'anim-happy-hop';
    else if (isSleeping) animClass = 'anim-sleep';
    else if (isLowStat) animClass = 'anim-droop';
    else if (isMusicPlaying) animClass = 'anim-sway-music';
    else animClass = 'anim-breathe';
  }

  return (
    <div
      className={`relative select-none pointer-events-none flex items-center justify-center ${className}`}
      style={{
        width: size,
        height: size,
        opacity: spiritOpacity,
        transform: `translate(${leanOffset.x}px, ${leanOffset.y}px) scaleX(${facingLeft ? -1 : 1})`,
        transition: 'transform 0.45s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.6s ease',
      }}
    >
      {/* 極淡宣紙墨影：隨呼吸同步微幅縮放，減少懸空感 */}
      {!silhouette && (
        <div
          className={`absolute bottom-[3%] left-1/2 -translate-x-1/2 w-[56%] h-[11%] pointer-events-none ${
            staticPreview ? '' : 'anim-shadow-breathe'
          }`}
          style={{
            background: isNight
              ? 'radial-gradient(ellipse at center, rgba(31, 30, 28, 0.48) 0%, rgba(42, 47, 58, 0) 74%)'
              : 'radial-gradient(ellipse at center, rgba(66, 76, 80, 0.24) 0%, rgba(245, 239, 224, 0) 74%)',
            filter: 'blur(3px)',
          }}
          aria-hidden="true"
        />
      )}

      <div
        key={signatureKey}
        className={`relative w-full h-full flex items-center justify-center ${animClass}`}
        style={{ transformOrigin: '50% 82%' }}
      >
        {prevLayer && (
          <div
            key={`prev-${prevLayer.key}`}
            className={`spirit-crossfade-layer ${prevExiting ? 'is-exiting' : 'is-active'}`}
            style={{ zIndex: 1 }}
            aria-hidden="true"
          >
            <SpiritLayerVisual
              snapshot={prevLayer}
              isNight={isNight}
              isSleeping={isSleeping}
              isLowStat={isLowStat}
              isExcited={isExcited}
              lookOffset={lookOffset}
              signatureAction={signatureAction}
              staticPreview={staticPreview}
              failedKeys={failedKeys}
              onImageError={handleImageError}
            />
          </div>
        )}

        <div
          key={`curr-${currLayer.key}`}
          className={`spirit-crossfade-layer ${currActive ? 'is-active' : ''}`}
          style={{ zIndex: 2 }}
        >
          <SpiritLayerVisual
            snapshot={currLayer}
            isNight={isNight}
            isSleeping={isSleeping}
            isLowStat={isLowStat}
            isExcited={isExcited}
            lookOffset={lookOffset}
            signatureAction={signatureAction}
            staticPreview={staticPreview}
            failedKeys={failedKeys}
            onImageError={handleImageError}
          />
        </div>
      </div>
    </div>
  );
};
