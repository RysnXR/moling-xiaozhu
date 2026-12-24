import React from 'react';
import { X } from 'lucide-react';
import { LightingOverride, StudyArt } from '../types';
import { FadePresence } from './FadePresence';

interface DevToolsDrawerProps {
  open: boolean;
  isNight: boolean;
  lightingOverride: LightingOverride;
  onClose: () => void;
  onFastForwardHours: (hours: number) => void;
  onAddExp: (amount: number) => void;
  onAddStudy: (art: StudyArt, count: number) => void;
  onSetStats: (val: number) => void;
  onSetLighting: (mode: LightingOverride) => void;
  onResetPet: () => void;
}

const LIGHTING_OPTIONS: Array<{ value: LightingOverride; label: string }> = [
  { value: 'auto', label: '自動' },
  { value: 'morning', label: '晨' },
  { value: 'noon', label: '午' },
  { value: 'dusk', label: '昏' },
  { value: 'night', label: '夜' },
];

export const DevToolsDrawer: React.FC<DevToolsDrawerProps> = ({
  open,
  isNight,
  lightingOverride,
  onClose,
  onFastForwardHours,
  onAddExp,
  onAddStudy,
  onSetStats,
  onSetLighting,
  onResetPet,
}) => {
  const borderCol = isNight ? 'rgba(117, 135, 138, 0.25)' : '#75878A';
  const btnStyle: React.CSSProperties = {
    backgroundColor: isNight ? 'rgba(245, 239, 224, 0.08)' : '#EDE3CC',
    border: `1px solid ${borderCol}`,
    color: isNight ? '#F5EFE0' : '#1F1E1C',
  };

  return (
    <FadePresence
      open={open}
      variant="fade"
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(42, 47, 58, 0.68)' }}
      role="dialog"
      aria-modal={open}
      aria-label="開發測試工具"
      onClick={onClose}
    >
      <div
        className={`w-full max-w-md rounded-2xl p-5 space-y-4 fade-presence fade-presence--scale lighting-transition ${
          open ? 'is-active' : ''
        }`}
        style={{
          backgroundColor: isNight ? '#2A2F3A' : '#F5EFE0',
          border: `1px solid ${isNight ? 'rgba(201, 164, 92, 0.45)' : '#C9A45C'}`,
          color: isNight ? '#F5EFE0' : '#1F1E1C',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="seal-stamp px-1.5 py-0.5 text-[11px] rounded-sm">測</span>
            <h2 className="text-base font-display font-semibold">開發測試面板</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="關閉開發測試"
            className="w-9 h-9 flex items-center justify-center rounded-lg cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Lighting override */}
        <div className="space-y-1.5">
          <div className="text-xs" style={{ color: isNight ? '#75878A' : '#424C50' }}>天色光線</div>
          <div className="grid grid-cols-5 gap-1.5">
            {LIGHTING_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => onSetLighting(opt.value)}
                className="min-h-[38px] rounded-lg text-xs cursor-pointer"
                style={{
                  backgroundColor:
                    lightingOverride === opt.value
                      ? '#C9A45C'
                      : isNight
                      ? 'rgba(245, 239, 224, 0.08)'
                      : '#EDE3CC',
                  color: lightingOverride === opt.value ? '#1F1E1C' : isNight ? '#F5EFE0' : '#1F1E1C',
                  border: `1px solid ${borderCol}`,
                }}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Time acceleration */}
        <div className="space-y-1.5">
          <div className="text-xs" style={{ color: isNight ? '#75878A' : '#424C50' }}>時間加速（模擬數值扣減）</div>
          <div className="grid grid-cols-3 gap-2">
            <button type="button" onClick={() => onFastForwardHours(2)} className="min-h-[40px] rounded-lg text-xs cursor-pointer" style={btnStyle}>
              +2 小時
            </button>
            <button type="button" onClick={() => onFastForwardHours(6)} className="min-h-[40px] rounded-lg text-xs cursor-pointer" style={btnStyle}>
              +6 小時
            </button>
            <button type="button" onClick={() => onFastForwardHours(24)} className="min-h-[40px] rounded-lg text-xs cursor-pointer" style={btnStyle}>
              +24 小時
            </button>
          </div>
        </div>

        {/* EXP grants */}
        <div className="space-y-1.5">
          <div className="text-xs" style={{ color: isNight ? '#75878A' : '#424C50' }}>增加修為經驗</div>
          <div className="grid grid-cols-3 gap-2">
            <button type="button" onClick={() => onAddExp(40)} className="min-h-[40px] rounded-lg text-xs cursor-pointer" style={btnStyle}>
              +40
            </button>
            <button type="button" onClick={() => onAddExp(120)} className="min-h-[40px] rounded-lg text-xs cursor-pointer" style={btnStyle}>
              +120
            </button>
            <button type="button" onClick={() => onAddExp(260)} className="min-h-[40px] rounded-lg text-xs cursor-pointer" style={btnStyle}>
              +260
            </button>
          </div>
        </div>

        {/* Quick study boost */}
        <div className="space-y-1.5">
          <div className="text-xs" style={{ color: isNight ? '#75878A' : '#424C50' }}>增加修習次數（測試進化分支）</div>
          <div className="grid grid-cols-4 gap-2">
            <button type="button" onClick={() => onAddStudy('qin', 5)} className="min-h-[38px] rounded-lg text-xs cursor-pointer" style={btnStyle}>琴 +5</button>
            <button type="button" onClick={() => onAddStudy('qi', 5)} className="min-h-[38px] rounded-lg text-xs cursor-pointer" style={btnStyle}>棋 +5</button>
            <button type="button" onClick={() => onAddStudy('shu', 5)} className="min-h-[38px] rounded-lg text-xs cursor-pointer" style={btnStyle}>書 +5</button>
            <button type="button" onClick={() => onAddStudy('hua', 5)} className="min-h-[38px] rounded-lg text-xs cursor-pointer" style={btnStyle}>畫 +5</button>
          </div>
        </div>

        {/* Stats presets */}
        <div className="grid grid-cols-3 gap-2 pt-1">
          <button type="button" onClick={() => onSetStats(100)} className="min-h-[40px] rounded-lg text-xs cursor-pointer" style={btnStyle}>
            數值補滿
          </button>
          <button type="button" onClick={() => onSetStats(28)} className="min-h-[40px] rounded-lg text-xs cursor-pointer" style={btnStyle}>
            低狀態預覽
          </button>
          <button
            type="button"
            onClick={onResetPet}
            className="min-h-[40px] rounded-lg text-xs cursor-pointer"
            style={{ backgroundColor: 'rgba(157, 41, 51, 0.14)', border: '1px solid #9D2933', color: '#9D2933' }}
          >
            重置墨靈
          </button>
        </div>
      </div>
    </FadePresence>
  );
};
