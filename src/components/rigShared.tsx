import React from 'react';
import { AdultForm, PetStage } from '../types';

export type GradKey =
  | 'fur'
  | 'furWarm'
  | 'furShadow'
  | 'ink'
  | 'inkDeep'
  | 'inkSoft'
  | 'mist'
  | 'bamboo'
  | 'bambooDeep'
  | 'gold'
  | 'goldSoft'
  | 'vermilion'
  | 'vermilionSoft'
  | 'tailTip'
  | 'nightGlow'
  | 'washShadow';

export interface RigIds {
  uid: string;
  bloom: string;
  soft: string;
  softTight: string;
  edge: string;
  grads: Record<GradKey, string>;
}

export interface LookOffset {
  x: number; // -1 .. 1
  y: number; // -1 .. 1
}

export interface SpeciesRigProps {
  ids: RigIds;
  isNight: boolean;
  isSleeping: boolean;
  isBlinking: boolean;
  isExcited: boolean;
  isLowStat: boolean;
  staticPreview: boolean;
  lookOffset: LookOffset;
  signatureAction: AdultForm | null;
}

export interface ArticulatedInkRigProps {
  stage: PetStage;
  adultForm: AdultForm | null;
  isNight: boolean;
  isSleeping: boolean;
  isLowStat: boolean;
  isExcited: boolean;
  staticPreview?: boolean;
  lookOffset?: LookOffset;
  signatureAction?: AdultForm | null;
  className?: string;
}

export function createRigIds(uid: string): RigIds {
  return {
    uid,
    bloom: `${uid}-bloom`,
    soft: `${uid}-soft`,
    softTight: `${uid}-soft-tight`,
    edge: `${uid}-edge`,
    grads: {
      fur: `${uid}-fur`,
      furWarm: `${uid}-fur-warm`,
      furShadow: `${uid}-fur-sh`,
      ink: `${uid}-ink`,
      inkDeep: `${uid}-ink-deep`,
      inkSoft: `${uid}-ink-soft`,
      mist: `${uid}-mist`,
      bamboo: `${uid}-bamboo`,
      bambooDeep: `${uid}-bamboo-deep`,
      gold: `${uid}-gold`,
      goldSoft: `${uid}-gold-soft`,
      vermilion: `${uid}-vermilion`,
      vermilionSoft: `${uid}-vermilion-soft`,
      tailTip: `${uid}-tail-tip`,
      nightGlow: `${uid}-night-glow`,
      washShadow: `${uid}-wash-shadow`,
    },
  };
}

/**
 * 嚴格使用既有 9 色傳統國畫色票之水墨濃淡漸層與柔邊暈染濾鏡
 */
export const InkRigDefs: React.FC<{ ids: RigIds; isNight: boolean }> = ({ ids, isNight }) => (
  <defs>
    {/* 微暈墨韻濾鏡：保留筆鋒與宣紙微暈 */}
    <filter id={ids.bloom} x="-18%" y="-18%" width="136%" height="136%">
      <feGaussianBlur stdDeviation="0.95" result="blur" />
      <feColorMatrix
        in="blur"
        type="matrix"
        values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 0.2 0"
        result="softBlur"
      />
      <feMerge>
        <feMergeNode in="softBlur" />
        <feMergeNode in="SourceGraphic" />
      </feMerge>
    </filter>

    <filter id={ids.soft} x="-36%" y="-36%" width="172%" height="172%">
      <feGaussianBlur stdDeviation="5.2" />
    </filter>

    {/* 用於身體內部明暗過渡的微柔羽化，徹底消除配件交界線 */}
    <filter id={ids.softTight} x="-28%" y="-28%" width="156%" height="156%">
      <feGaussianBlur stdDeviation="2.6" />
    </filter>

    <filter id={ids.edge} x="-12%" y="-12%" width="124%" height="124%">
      <feGaussianBlur stdDeviation="0.4" result="b" />
      <feMerge>
        <feMergeNode in="b" />
        <feMergeNode in="SourceGraphic" />
      </feMerge>
    </filter>

    {/* 宣紙白絨毛：整體一致且溫潤的明暗過渡 */}
    <linearGradient id={ids.grads.fur} x1="22%" y1="0%" x2="78%" y2="100%">
      <stop offset="0%" stopColor="#F5EFE0" stopOpacity="1" />
      <stop offset="56%" stopColor="#F5EFE0" stopOpacity="0.98" />
      <stop offset="86%" stopColor="#EDE3CC" stopOpacity="0.97" />
      <stop
        offset="100%"
        stopColor={isNight ? '#75878A' : '#424C50'}
        stopOpacity={isNight ? 0.34 : 0.14}
      />
    </linearGradient>

    <linearGradient id={ids.grads.furWarm} x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stopColor="#F5EFE0" stopOpacity="0.96" />
      <stop offset="55%" stopColor="#EDE3CC" stopOpacity="0.92" />
      <stop offset="100%" stopColor="#C9A45C" stopOpacity={isNight ? 0.28 : 0.18} />
    </linearGradient>

    <linearGradient id={ids.grads.furShadow} x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stopColor="#75878A" stopOpacity={isNight ? 0.42 : 0.24} />
      <stop offset="55%" stopColor="#424C50" stopOpacity={isNight ? 0.36 : 0.18} />
      <stop offset="100%" stopColor="#EDE3CC" stopOpacity="0.06" />
    </linearGradient>

    <radialGradient id={ids.grads.washShadow} cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor={isNight ? '#2A2F3A' : '#424C50'} stopOpacity={isNight ? 0.44 : 0.26} />
      <stop offset="62%" stopColor="#75878A" stopOpacity={isNight ? 0.2 : 0.12} />
      <stop offset="100%" stopColor="#F5EFE0" stopOpacity="0" />
    </radialGradient>

    {/* 濃淡墨色 */}
    <linearGradient id={ids.grads.ink} x1="14%" y1="0%" x2="86%" y2="100%">
      <stop offset="0%" stopColor={isNight ? '#75878A' : '#424C50'} stopOpacity="0.96" />
      <stop offset="48%" stopColor={isNight ? '#424C50' : '#1F1E1C'} stopOpacity="0.98" />
      <stop offset="100%" stopColor={isNight ? '#2A2F3A' : '#1F1E1C'} stopOpacity="0.95" />
    </linearGradient>

    <linearGradient id={ids.grads.inkDeep} x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stopColor="#424C50" stopOpacity="0.98" />
      <stop offset="52%" stopColor="#1F1E1C" stopOpacity="0.98" />
      <stop offset="100%" stopColor="#2A2F3A" stopOpacity="0.95" />
    </linearGradient>

    <linearGradient id={ids.grads.inkSoft} x1="0%" y1="100%" x2="100%" y2="0%">
      <stop offset="0%" stopColor={isNight ? '#EDE3CC' : '#75878A'} stopOpacity={isNight ? 0.44 : 0.34} />
      <stop offset="52%" stopColor="#424C50" stopOpacity="0.72" />
      <stop offset="100%" stopColor={isNight ? '#2A2F3A' : '#1F1E1C'} stopOpacity="0.9" />
    </linearGradient>

    <linearGradient id={ids.grads.tailTip} x1="0%" y1="100%" x2="100%" y2="0%">
      <stop offset="0%" stopColor="#F5EFE0" stopOpacity={isNight ? 0.92 : 0.98} />
      <stop offset="44%" stopColor="#EDE3CC" stopOpacity={isNight ? 0.82 : 0.94} />
      <stop offset="74%" stopColor="#75878A" stopOpacity="0.72" />
      <stop offset="100%" stopColor={isNight ? '#424C50' : '#1F1E1C'} stopOpacity="0.9" />
    </linearGradient>

    <linearGradient id={ids.grads.mist} x1="10%" y1="100%" x2="90%" y2="0%">
      <stop offset="0%" stopColor="#F5EFE0" stopOpacity={isNight ? 0.48 : 0.72} />
      <stop offset="54%" stopColor="#75878A" stopOpacity={isNight ? 0.38 : 0.36} />
      <stop offset="100%" stopColor={isNight ? '#EDE3CC' : '#424C50'} stopOpacity={isNight ? 0.14 : 0.24} />
    </linearGradient>

    <linearGradient id={ids.grads.bamboo} x1="0%" y1="100%" x2="100%" y2="0%">
      <stop offset="0%" stopColor="#EDE3CC" stopOpacity={isNight ? 0.68 : 0.84} />
      <stop offset="42%" stopColor="#789262" stopOpacity="0.92" />
      <stop offset="100%" stopColor="#424C50" stopOpacity="0.92" />
    </linearGradient>

    <linearGradient id={ids.grads.bambooDeep} x1="15%" y1="0%" x2="85%" y2="100%">
      <stop offset="0%" stopColor="#789262" stopOpacity="0.94" />
      <stop offset="55%" stopColor="#424C50" stopOpacity="0.94" />
      <stop offset="100%" stopColor="#1F1E1C" stopOpacity="0.92" />
    </linearGradient>

    <linearGradient id={ids.grads.gold} x1="0%" y1="100%" x2="100%" y2="0%">
      <stop offset="0%" stopColor="#F5EFE0" stopOpacity="0.9" />
      <stop offset="46%" stopColor="#C9A45C" stopOpacity="0.96" />
      <stop offset="100%" stopColor={isNight ? '#C9A45C' : '#424C50'} stopOpacity={isNight ? 0.82 : 0.68} />
    </linearGradient>

    <linearGradient id={ids.grads.goldSoft} x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stopColor="#F5EFE0" stopOpacity="0.88" />
      <stop offset="65%" stopColor="#C9A45C" stopOpacity="0.68" />
      <stop offset="100%" stopColor="#EDE3CC" stopOpacity="0.22" />
    </linearGradient>

    <linearGradient id={ids.grads.vermilion} x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stopColor="#9D2933" stopOpacity="0.94" />
      <stop offset="68%" stopColor="#9D2933" stopOpacity="0.78" />
      <stop offset="100%" stopColor="#1F1E1C" stopOpacity="0.54" />
    </linearGradient>

    <radialGradient id={ids.grads.vermilionSoft} cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#9D2933" stopOpacity="0.26" />
      <stop offset="100%" stopColor="#9D2933" stopOpacity="0" />
    </radialGradient>

    <radialGradient id={ids.grads.nightGlow} cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor={isNight ? '#EDE3CC' : '#C9A45C'} stopOpacity={isNight ? 0.22 : 0.12} />
      <stop offset="65%" stopColor="#75878A" stopOpacity="0.05" />
      <stop offset="100%" stopColor={isNight ? '#2A2F3A' : '#F5EFE0'} stopOpacity="0" />
    </radialGradient>
  </defs>
);

interface SpiritEyeProps {
  cx: number;
  cy: number;
  rx?: number;
  ry?: number;
  isNight: boolean;
  isSleeping: boolean;
  isBlinking: boolean;
  lookOffset: LookOffset;
  irisColor?: string;
  pupilColor?: string;
  slantDeg?: number;
  cinnabarTail?: 'left' | 'right' | 'none';
  slitPupil?: boolean;
}

/**
 * 工筆靈眸：自然定時眨眼、安眠彎月閉眼、瞳孔跟隨指標、外眼角可搭胭脂微挑
 * 狐類可啟用 slitPupil 呈現真實直立狹長貓眼式瞳孔
 */
export const SpiritEye: React.FC<SpiritEyeProps> = ({
  cx,
  cy,
  rx = 5.6,
  ry = 4.1,
  isNight,
  isSleeping,
  isBlinking,
  lookOffset,
  irisColor = '#C9A45C',
  pupilColor = '#1F1E1C',
  slantDeg = 0,
  cinnabarTail = 'none',
  slitPupil = false,
}) => {
  const closed = isSleeping || isBlinking;
  const px = lookOffset.x * Math.min(2.2, rx * 0.38);
  const py = lookOffset.y * Math.min(1.5, ry * 0.34);

  return (
    <g transform={slantDeg ? `rotate(${slantDeg} ${cx} ${cy})` : undefined}>
      {cinnabarTail !== 'none' && (
        <path
          d={
            cinnabarTail === 'left'
              ? `M${cx - rx + 0.5} ${cy} Q${cx - rx - 4.5} ${cy - 1.5} ${cx - rx - 7.5} ${cy - 3.6} Q${cx - rx - 4} ${cy + 1} ${cx - rx + 1} ${cy + 1.6} Z`
              : `M${cx + rx - 0.5} ${cy} Q${cx + rx + 4.5} ${cy - 1.5} ${cx + rx + 7.5} ${cy - 3.6} Q${cx + rx + 4} ${cy + 1} ${cx + rx - 1} ${cy + 1.6} Z`
          }
          fill="#9D2933"
          opacity="0.68"
        />
      )}

      <g
        style={{
          transformBox: 'view-box',
          transformOrigin: `${cx}px ${cy}px`,
          transform: closed ? 'scaleY(0.08)' : 'scaleY(1)',
          opacity: closed ? 0 : 1,
          transition: 'transform 0.14s ease-in-out, opacity 0.14s ease-in-out',
        }}
      >
        <ellipse
          cx={cx}
          cy={cy}
          rx={rx}
          ry={ry}
          fill={isNight ? '#F5EFE0' : '#EDE3CC'}
          stroke="#1F1E1C"
          strokeWidth="0.95"
          strokeOpacity="0.82"
        />
        <g
          style={{
            transform: `translate(${px}px, ${py}px)`,
            transition: 'transform 0.18s cubic-bezier(0.16, 1, 0.3, 1)',
          }}
        >
          <ellipse cx={cx} cy={cy} rx={rx * (slitPupil ? 0.56 : 0.62)} ry={ry * (slitPupil ? 0.9 : 0.8)} fill={irisColor} />
          <ellipse
            cx={cx}
            cy={cy}
            rx={rx * (slitPupil ? 0.18 : 0.32)}
            ry={ry * (slitPupil ? 0.84 : 0.58)}
            fill={pupilColor}
          />
          <circle
            cx={cx - rx * 0.2}
            cy={cy - ry * 0.24}
            r={Math.max(0.85, ry * 0.24)}
            fill="#F5EFE0"
            opacity="0.95"
          />
          <circle
            cx={cx + rx * 0.15}
            cy={cy + ry * 0.26}
            r={Math.max(0.5, ry * 0.11)}
            fill="#F5EFE0"
            opacity="0.65"
          />
        </g>
        <path
          d={
            cinnabarTail === 'left'
              ? `M${cx - rx - 3.6} ${cy - 1.2} Q${cx} ${cy - ry - 2.1} ${cx + rx + 1.2} ${cy + 0.2}`
              : cinnabarTail === 'right'
              ? `M${cx - rx - 1.2} ${cy + 0.2} Q${cx} ${cy - ry - 2.1} ${cx + rx + 3.6} ${cy - 1.2}`
              : `M${cx - rx - 1.6} ${cy + 0.2} Q${cx} ${cy - ry - 1.8} ${cx + rx + 1.6} ${cy + 0.2}`
          }
          fill="none"
          stroke="#1F1E1C"
          strokeWidth="1.35"
          strokeLinecap="round"
        />
      </g>

      <path
        d={`M${cx - rx - 0.8} ${cy + 0.4} Q${cx} ${cy + ry * 0.88} ${cx + rx + 0.8} ${cy + 0.4}`}
        fill="none"
        stroke={isNight ? '#EDE3CC' : '#1F1E1C'}
        strokeWidth="1.4"
        strokeLinecap="round"
        style={{
          opacity: closed ? 1 : 0,
          transition: 'opacity 0.14s ease-in-out',
        }}
      />
    </g>
  );
};
