import React, { useEffect, useState } from 'react';
import { BG_ASSETS } from '../spiritAssets';
import { CloudCorners } from './ScrollFrame';

interface LayeredSpiritStageProps {
  isNight: boolean;
  isSleeping?: boolean;
  density?: 'stage' | 'card';
  /** 保留介面相容性 */
  splashKey?: number;
  timeOverlayStyle?: React.CSSProperties;
  /** 可選拆件微動插槽：尾巴圖層（支援 URL 字串或自訂節點；缺檔自動隱藏不佔位） */
  tailLayer?: string | React.ReactNode | null;
  tailOrigin?: string;
  /** 可選拆件微動插槽：流蘇／飄帶圖層（支援 URL 字串或自訂節點；缺檔自動隱藏不佔位） */
  ornamentLayer?: string | React.ReactNode | null;
  ornamentOrigin?: string;
  children: React.ReactNode;
  overlayUI?: React.ReactNode;
  className?: string;
}

/**
 * 純圖片背景分層舞台容器 (LayeredSpiritStage)
 * - Layer 1 背景層：雙層 <img> Crossfade（1.0s ease-in-out），讀取 shanshui_day/night.png。
 * - Layer 2 主體層：children（立繪本體＋書桌物件），另預留 tailLayer / ornamentLayer
 *   兩個可選微動疊加槽位，缺檔或為 null 時自動隱藏不佔位。
 * - Layer 3 覆層：燙金雙線框、雲紋角飾與狀態銘牌。
 */
export const LayeredSpiritStage: React.FC<LayeredSpiritStageProps> = ({
  isNight,
  timeOverlayStyle,
  tailLayer = null,
  tailOrigin = '48% 65%',
  ornamentLayer = null,
  ornamentOrigin = '50% 30%',
  children,
  overlayUI,
  className = '',
}) => {
  const [dayBgError, setDayBgError] = useState(false);
  const [nightBgError, setNightBgError] = useState(false);
  const [tailError, setTailError] = useState(false);
  const [ornamentError, setOrnamentError] = useState(false);

  useEffect(() => {
    setTailError(false);
  }, [tailLayer]);

  useEffect(() => {
    setOrnamentError(false);
  }, [ornamentLayer]);

  const outerGold = isNight ? 'rgba(201, 164, 92, 0.44)' : 'rgba(201, 164, 92, 0.72)';

  const renderOptionalSlot = (
    slot: string | React.ReactNode | null,
    hasError: boolean,
    onError: () => void,
    origin: string,
    motionClass: string,
    zClass: string
  ) => {
    if (!slot || hasError) return null;
    if (typeof slot === 'string') {
      return (
        <div
          className={`absolute inset-0 ${zClass} pointer-events-none flex items-center justify-center`}
          aria-hidden="true"
        >
          <img
            src={slot}
            alt=""
            referrerPolicy="no-referrer"
            onError={onError}
            className={`w-[58%] h-[58%] object-contain ${motionClass}`}
            style={{
              transformOrigin: origin,
              mixBlendMode: isNight ? 'normal' : 'multiply',
            }}
          />
        </div>
      );
    }
    return (
      <div
        className={`absolute inset-0 ${zClass} pointer-events-none flex items-center justify-center ${motionClass}`}
        style={{ transformOrigin: origin }}
        aria-hidden="true"
      >
        {slot}
      </div>
    );
  };

  return (
    <div
      className={`relative overflow-hidden rounded-sm lighting-transition select-none ${className}`}
      style={{
        backgroundColor: isNight ? '#2A2F3A' : '#F5EFE0',
        border: `1px solid ${outerGold}`,
        boxShadow: isNight
          ? 'inset 0 0 42px rgba(31, 30, 28, 0.55)'
          : 'inset 0 0 36px rgba(201, 164, 92, 0.12)',
      }}
    >
      {/* ------------------------------------------------------------------ */}
      {/* [Layer 1 · 純圖片背景層：雙層 <img> Crossfade (1.0s ease-in-out)]  */}
      {/* ------------------------------------------------------------------ */}
      <div className="absolute inset-0 z-0 pointer-events-none">
        {!dayBgError && (
          <img
            src={BG_ASSETS.day}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            onError={() => setDayBgError(true)}
            className="absolute inset-0 w-full h-full object-cover lighting-transition"
            style={{ opacity: isNight ? 0 : 1 }}
          />
        )}
        {!nightBgError && (
          <img
            src={BG_ASSETS.night}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            onError={() => setNightBgError(true)}
            className="absolute inset-0 w-full h-full object-cover lighting-transition"
            style={{ opacity: isNight ? 1 : 0 }}
          />
        )}
      </div>

      {/* Optional time-of-day atmospheric light veil */}
      {timeOverlayStyle && (
        <div
          className="absolute inset-0 z-0 pointer-events-none lighting-transition"
          style={timeOverlayStyle}
        />
      )}

      {/* [可選拆件微動插槽 · 後方尾層]（缺檔或 null 時不渲染、不佔位） */}
      {renderOptionalSlot(tailLayer, tailError, () => setTailError(true), tailOrigin, 'anim-tail-sway', 'z-[8]')}

      {/* ------------------------------------------------------------------ */}
      {/* [Layer 2 · 主體與書桌物件層]                                         */}
      {/* ------------------------------------------------------------------ */}
      <div className="relative z-10 w-full h-full">
        {children}
      </div>

      {/* [可選拆件微動插槽 · 前方飾墜／流蘇層]（缺檔或 null 時不渲染、不佔位） */}
      {renderOptionalSlot(ornamentLayer, ornamentError, () => setOrnamentError(true), ornamentOrigin, 'anim-ornament-sway', 'z-[15]')}

      {/* ------------------------------------------------------------------ */}
      {/* [Layer 3 · UI 裝飾覆層：燙金雙線框、雲紋角飾、狀態銘牌與印章]         */}
      {/* ------------------------------------------------------------------ */}
      <div
        className="absolute inset-1 z-30 pointer-events-none rounded-[1px]"
        style={{
          border: `1px solid ${isNight ? 'rgba(117, 135, 138, 0.24)' : 'rgba(66, 76, 80, 0.18)'}`,
        }}
        aria-hidden="true"
      />
      <div className="absolute inset-0 z-30 pointer-events-none">
        <CloudCorners isNight={isNight} />
      </div>
      {overlayUI && (
        <div className="absolute inset-0 z-30 pointer-events-none">
          {overlayUI}
        </div>
      )}
    </div>
  );
};
