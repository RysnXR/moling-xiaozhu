import React, { useEffect, useState } from 'react';
import { FadePresence } from './FadePresence';
import { InkSpirit } from './InkSpirit';

interface NameModalProps {
  open: boolean;
  isFirstTime: boolean;
  initialName: string;
  isNight: boolean;
  onSave: (name: string) => void;
  onClose?: () => void;
}

export const NameModal: React.FC<NameModalProps> = ({
  open,
  isFirstTime,
  initialName,
  isNight,
  onSave,
  onClose,
}) => {
  const [name, setName] = useState(initialName);

  useEffect(() => {
    if (open) setName(initialName);
  }, [open, initialName]);

  const trimmed = name.trim();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(trimmed || '小墨');
  };

  return (
    <FadePresence
      open={open}
      variant="fade"
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(42, 47, 58, 0.72)' }}
      role="dialog"
      aria-modal={open}
      aria-label={isFirstTime ? '替墨靈取名' : '修改墨靈名字'}
    >
      <form
        onSubmit={handleSubmit}
        className={`w-full max-w-sm rounded-2xl p-6 space-y-5 text-center fade-presence fade-presence--scale lighting-transition ${
          open ? 'is-active' : ''
        }`}
        style={{
          backgroundColor: isNight ? '#2A2F3A' : '#F5EFE0',
          border: isNight ? '1px solid rgba(117, 135, 138, 0.3)' : '1px solid #75878A',
          color: isNight ? '#F5EFE0' : '#1F1E1C',
        }}
      >
        <div className="flex flex-col items-center gap-2">
          <div className="seal-stamp px-2 py-0.5 text-xs rounded-sm">墨靈初生</div>
          <h2 className="text-xl font-display font-semibold tracking-wide">
            {isFirstTime ? '硯台滴下一點墨' : '修改名字'}
          </h2>
          <p className="text-xs leading-relaxed" style={{ color: isNight ? '#75878A' : '#424C50' }}>
            {isFirstTime ? '請替這隻新生的墨靈取個名字，日後隨時可以再改。' : '為你的墨靈換上新的稱呼。'}
          </p>
        </div>

        <div className="flex justify-center">
          <InkSpirit
            stage="drop"
            adultForm={null}
            isNight={isNight}
            isSleeping={false}
            isLowStat={false}
            isMusicPlaying={false}
            staticPreview
            size={104}
          />
        </div>

        <div className="space-y-2 text-left">
          <label htmlFor="pet-name-input" className="text-xs" style={{ color: isNight ? '#75878A' : '#424C50' }}>
            墨靈之名（最多 8 字）
          </label>
          <input
            id="pet-name-input"
            type="text"
            maxLength={8}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="例如：松煙、硯青、小墨"
            className="w-full min-h-[46px] px-3.5 rounded-lg text-base outline-none lighting-transition"
            style={{
              backgroundColor: isNight ? 'rgba(245, 239, 224, 0.08)' : '#EDE3CC',
              border: isNight ? '1px solid rgba(117, 135, 138, 0.3)' : '1px solid #75878A',
              color: isNight ? '#F5EFE0' : '#1F1E1C',
            }}
          />
        </div>

        <div className="flex items-center gap-2 pt-1">
          {!isFirstTime && onClose && (
            <button
              type="button"
              onClick={onClose}
              className="flex-1 min-h-[44px] rounded-lg text-sm cursor-pointer"
              style={{
                border: isNight ? '1px solid rgba(117, 135, 138, 0.25)' : '1px solid #75878A',
                color: isNight ? '#75878A' : '#424C50',
              }}
            >
              取消
            </button>
          )}
          <button
            type="submit"
            className="flex-1 min-h-[44px] rounded-lg text-sm font-medium cursor-pointer hover:opacity-90"
            style={{ backgroundColor: '#789262', color: '#F5EFE0' }}
          >
            {isFirstTime ? '落筆啟程' : '確認'}
          </button>
        </div>
      </form>
    </FadePresence>
  );
};
