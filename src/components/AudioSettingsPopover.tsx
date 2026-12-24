import React from 'react';
import { Volume2, VolumeX, X } from 'lucide-react';
import { AudioSettings } from '../types';
import { FadePresence } from './FadePresence';

interface AudioSettingsPopoverProps {
  open: boolean;
  isNight: boolean;
  isMusicPlaying: boolean;
  settings: AudioSettings;
  onUpdate: (patch: Partial<AudioSettings>) => void;
  onClose: () => void;
}

export const AudioSettingsPopover: React.FC<AudioSettingsPopoverProps> = ({
  open,
  isNight,
  isMusicPlaying,
  settings,
  onUpdate,
  onClose,
}) => {
  const borderCol = isNight ? 'rgba(117, 135, 138, 0.28)' : '#75878A';
  const mutedText = isNight ? '#75878A' : '#424C50';

  return (
    <FadePresence
      open={open}
      variant="fade"
      className="fixed inset-0 z-50 flex items-start justify-end p-4 pt-16"
      style={{ backgroundColor: 'rgba(42, 47, 58, 0.28)' }}
      onClick={onClose}
    >
      <div
        className={`w-full max-w-xs rounded-2xl p-5 space-y-4 fade-presence fade-presence--fade-up lighting-transition ${
          open ? 'is-active' : ''
        }`}
        style={{
          backgroundColor: isNight ? '#2A2F3A' : '#F5EFE0',
          border: `1px solid ${borderCol}`,
          color: isNight ? '#F5EFE0' : '#1F1E1C',
        }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label="聲音設定"
      >
        <div className="flex items-center justify-between">
          <h3 className="text-base font-display font-semibold">聲音設定</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="關閉聲音設定"
            className="w-9 h-9 flex items-center justify-center rounded-lg cursor-pointer"
            style={{ color: mutedText }}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Master Mute */}
        <div
          className="flex items-center justify-between py-2 border-b"
          style={{ borderColor: isNight ? 'rgba(117, 135, 138, 0.16)' : 'rgba(117, 135, 138, 0.5)' }}
        >
          <span className="text-sm font-medium">總靜音</span>
          <button
            type="button"
            onClick={() => onUpdate({ masterMuted: !settings.masterMuted })}
            className="inline-flex items-center gap-1.5 px-3 min-h-[36px] rounded-lg text-xs cursor-pointer"
            style={{
              backgroundColor: settings.masterMuted ? '#9D2933' : isNight ? 'rgba(245, 239, 224, 0.08)' : '#EDE3CC',
              color: settings.masterMuted ? '#F5EFE0' : isNight ? '#F5EFE0' : '#1F1E1C',
            }}
          >
            {settings.masterMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
            {settings.masterMuted ? '已靜音' : '開啟中'}
          </button>
        </div>

        {/* Ambient sound */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm font-medium">書齋環境音</div>
              <div className="text-[11px]" style={{ color: mutedText }}>
                {isMusicPlaying ? '音樂播放中，已暫停淡出' : isNight ? '夜蟲輕鳴與燭火微響' : '竹林風聲與遠處鳥鳴'}
              </div>
            </div>
            <button
              type="button"
              onClick={() => onUpdate({ ambientEnabled: !settings.ambientEnabled })}
              className="px-3 min-h-[34px] rounded-lg text-xs cursor-pointer"
              style={{
                backgroundColor: settings.ambientEnabled ? '#789262' : isNight ? 'rgba(245, 239, 224, 0.08)' : '#EDE3CC',
                color: settings.ambientEnabled ? '#F5EFE0' : mutedText,
              }}
            >
              {settings.ambientEnabled ? '開' : '關'}
            </button>
          </div>
          <div className="flex items-center gap-3">
            <input
              type="range"
              min={0}
              max={1}
              step={0.02}
              value={settings.ambientVolume}
              aria-label="環境音音量"
              onChange={(e) => onUpdate({ ambientVolume: Number(e.target.value) })}
              className="ink-slider flex-1 cursor-pointer"
            />
            <span className="text-xs tabular-nums w-9 text-right" style={{ color: mutedText }}>
              {Math.round(settings.ambientVolume * 100)}%
            </span>
          </div>
        </div>

        {/* Interaction SFX */}
        <div className="space-y-2 pt-1">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm font-medium">互動音效</div>
              <div className="text-[11px]" style={{ color: mutedText }}>
                毛筆沙沙、餵食輕響、古琴泛音
              </div>
            </div>
            <button
              type="button"
              onClick={() => onUpdate({ sfxEnabled: !settings.sfxEnabled })}
              className="px-3 min-h-[34px] rounded-lg text-xs cursor-pointer"
              style={{
                backgroundColor: settings.sfxEnabled ? '#789262' : isNight ? 'rgba(245, 239, 224, 0.08)' : '#EDE3CC',
                color: settings.sfxEnabled ? '#F5EFE0' : mutedText,
              }}
            >
              {settings.sfxEnabled ? '開' : '關'}
            </button>
          </div>
          <div className="flex items-center gap-3">
            <input
              type="range"
              min={0}
              max={1}
              step={0.02}
              value={settings.sfxVolume}
              aria-label="互動音效音量"
              onChange={(e) => onUpdate({ sfxVolume: Number(e.target.value) })}
              className="ink-slider flex-1 cursor-pointer"
            />
            <span className="text-xs tabular-nums w-9 text-right" style={{ color: mutedText }}>
              {Math.round(settings.sfxVolume * 100)}%
            </span>
          </div>
        </div>
      </div>
    </FadePresence>
  );
};
