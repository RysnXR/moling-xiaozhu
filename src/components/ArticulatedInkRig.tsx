import React, { useEffect, useId, useState } from 'react';
import { AdultSpeciesRig } from './ArticulatedAdultRigs';
import { DropRig, YoungRig, YouthRig } from './ArticulatedEarlyRigs';
import { ArticulatedInkRigProps, InkRigDefs, createRigIds } from './rigShared';

/**
 * 全身多節點水墨骨架渲染器
 * - 涵蓋四種成靈（雲狐、青鸞、玄龜、麒麟）與三個前期階段（墨點、幼靈、少靈）
 * - 內建自然隨機眨眼排程（2.8s～5.8s）、安眠自動閉眼與關節收斂、1.5s 亢奮加速回饋
 */
export const ArticulatedInkRig: React.FC<ArticulatedInkRigProps> = ({
  stage,
  adultForm,
  isNight,
  isSleeping,
  isLowStat,
  isExcited,
  staticPreview = false,
  lookOffset = { x: 0, y: 0 },
  signatureAction = null,
  className = '',
}) => {
  const rawUid = useId();
  const uid = rawUid.replace(/[^a-zA-Z0-9_-]/g, '');
  const ids = createRigIds(uid);

  const [isBlinking, setIsBlinking] = useState(false);

  // 自然定時眨眼（非靜態預覽且未安眠時啟用）
  useEffect(() => {
    if (staticPreview || isSleeping) {
      setIsBlinking(false);
      return;
    }

    let blinkEndTimer: number | null = null;
    let nextBlinkTimer: number | null = null;
    let cancelled = false;

    const scheduleBlink = () => {
      if (cancelled) return;
      const waitMs = 2800 + Math.random() * 3200;
      nextBlinkTimer = window.setTimeout(() => {
        if (cancelled) return;
        setIsBlinking(true);
        blinkEndTimer = window.setTimeout(() => {
          if (cancelled) return;
          setIsBlinking(false);
          scheduleBlink();
        }, 160);
      }, waitMs);
    };

    scheduleBlink();

    return () => {
      cancelled = true;
      if (nextBlinkTimer) window.clearTimeout(nextBlinkTimer);
      if (blinkEndTimer) window.clearTimeout(blinkEndTimer);
    };
  }, [staticPreview, isSleeping]);

  const sharedProps = {
    ids,
    isNight,
    isSleeping,
    isBlinking,
    isExcited,
    isLowStat,
    staticPreview,
    lookOffset: isSleeping ? { x: 0, y: 0 } : lookOffset,
    signatureAction,
  };

  return (
    <svg
      viewBox="0 0 320 320"
      className={`w-full h-full pointer-events-none select-none overflow-visible ${
        isExcited ? 'is-excited' : ''
      } ${isSleeping ? 'is-sleeping' : ''} ${className}`}
      style={{
        filter: isNight
          ? 'drop-shadow(0 8px 16px rgba(31, 30, 28, 0.36))'
          : 'drop-shadow(0 6px 12px rgba(31, 30, 28, 0.08))',
        transition: 'opacity 0.6s ease',
      }}
      aria-hidden="true"
    >
      <InkRigDefs ids={ids} isNight={isNight} />
      {stage === 'adult' && adultForm ? (
        <AdultSpeciesRig form={adultForm} {...sharedProps} />
      ) : stage === 'drop' ? (
        <DropRig {...sharedProps} />
      ) : stage === 'young' ? (
        <YoungRig {...sharedProps} />
      ) : (
        <YouthRig {...sharedProps} />
      )}
    </svg>
  );
};
