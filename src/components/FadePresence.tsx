import React, { useEffect, useState } from 'react';

export type FadePresenceVariant = 'fade-up' | 'fade' | 'scale' | 'drawer-up' | 'toast';

interface FadePresenceProps {
  /** 是否處於顯示狀態（切換時套用 .is-active 播放 0.45s 淡入／退場） */
  open: boolean;
  /** 轉場形式 */
  variant?: FadePresenceVariant;
  /**
   * 預設為 false：全程保留 DOM 節點，僅以 CSS class 控制 opacity/transform/pointer-events。
   * 若需要釋放計時器或重置狀態（如小遊戲），設為 true 會延遲 450ms 待退場動畫播完才卸載。
   */
  unmountAfterExit?: boolean;
  /** 自訂外層 className */
  className?: string;
  /** 自訂外層 style */
  style?: React.CSSProperties;
  /** 點擊背景遮罩時的回呼（可選） */
  onClick?: React.MouseEventHandler<HTMLDivElement>;
  role?: React.AriaRole;
  'aria-modal'?: boolean;
  'aria-label'?: string;
  'aria-live'?: 'polite' | 'assertive' | 'off';
  children: React.ReactNode;
}

const EXIT_DURATION_MS = 450;

/**
 * 全域統一淡入淡出容器 `<FadePresence>`
 * - 禁止瞬間 `{show && <div/>}` 卸載導致動畫硬切。
 * - 透過 `.fade-presence`（預設隱藏）與 `.is-active`（顯示）驅動 0.45s ease 過渡。
 * - 若設定 `unmountAfterExit`，先等待下一個 animation frame 播完退場動畫（450ms）再卸載。
 */
export const FadePresence: React.FC<FadePresenceProps> = ({
  open,
  variant = 'fade-up',
  unmountAfterExit = false,
  className = '',
  style,
  onClick,
  role,
  'aria-modal': ariaModal,
  'aria-label': ariaLabel,
  'aria-live': ariaLive,
  children,
}) => {
  const [shouldRender, setShouldRender] = useState(unmountAfterExit ? open : true);
  const [active, setActive] = useState(open);

  useEffect(() => {
    let rafId = 0;
    let rafId2 = 0;
    let exitTimer: number | null = null;

    if (open) {
      if (unmountAfterExit && !shouldRender) {
        setShouldRender(true);
        // 雙層 requestAnimationFrame 確保 DOM 以 opacity: 0 初始狀態渲染後再套用 .is-active
        rafId = requestAnimationFrame(() => {
          rafId2 = requestAnimationFrame(() => {
            setActive(true);
          });
        });
      } else {
        rafId = requestAnimationFrame(() => {
          setActive(true);
        });
      }
    } else {
      setActive(false);
      if (unmountAfterExit) {
        exitTimer = window.setTimeout(() => {
          setShouldRender(false);
        }, EXIT_DURATION_MS);
      }
    }

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      if (rafId2) cancelAnimationFrame(rafId2);
      if (exitTimer !== null) window.clearTimeout(exitTimer);
    };
  }, [open, unmountAfterExit, shouldRender]);

  if (unmountAfterExit && !shouldRender) {
    return null;
  }

  return (
    <div
      className={`fade-presence fade-presence--${variant} ${active ? 'is-active' : ''} ${className}`}
      style={style}
      onClick={onClick}
      role={role}
      aria-modal={ariaModal}
      aria-label={ariaLabel}
      aria-live={ariaLive}
      aria-hidden={!active}
    >
      {children}
    </div>
  );
};
