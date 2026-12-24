import React from 'react';

interface CornerFiligreeProps {
  isNight: boolean;
}

/**
 * 傳統燙金雙線工筆框的雲紋四角裝飾
 */
export const CloudCorners: React.FC<CornerFiligreeProps> = ({ isNight }) => {
  const stroke = isNight ? 'rgba(201, 164, 92, 0.62)' : 'rgba(201, 164, 92, 0.85)';
  const pos = [
    'top-1.5 left-1.5',
    'top-1.5 right-1.5 -scale-x-100',
    'bottom-1.5 left-1.5 -scale-y-100',
    'bottom-1.5 right-1.5 -scale-x-100 -scale-y-100',
  ];

  return (
    <>
      {pos.map((cls, i) => (
        <svg
          key={i}
          viewBox="0 0 28 28"
          className={`absolute w-5 h-5 sm:w-6 sm:h-6 pointer-events-none ${cls}`}
          fill="none"
          aria-hidden="true"
        >
          <path d="M2 26 V6 Q2 2 6 2 H26" stroke={stroke} strokeWidth="1.4" />
          <path d="M6 22 V10 Q6 6 10 6 H22" stroke={stroke} strokeWidth="0.9" opacity="0.72" />
          <path
            d="M6 12 Q12 12 12 6"
            stroke={stroke}
            strokeWidth="1"
            strokeLinecap="round"
            opacity="0.88"
          />
          <circle cx="10.5" cy="10.5" r="1.4" fill={stroke} opacity="0.8" />
        </svg>
      ))}
    </>
  );
};

interface ScrollFrameProps {
  isNight: boolean;
  highlight?: boolean;
  className?: string;
  children: React.ReactNode;
}

/**
 * 古風燙金雙線工筆捲軸外框卡片容器
 */
export const ScrollFrame: React.FC<ScrollFrameProps> = ({
  isNight,
  highlight = false,
  className = '',
  children,
}) => {
  const outerBorder = highlight
    ? '#C9A45C'
    : isNight
    ? 'rgba(201, 164, 92, 0.36)'
    : 'rgba(201, 164, 92, 0.58)';
  const innerBorder = highlight
    ? 'rgba(201, 164, 92, 0.5)'
    : isNight
    ? 'rgba(117, 135, 138, 0.2)'
    : 'rgba(66, 76, 80, 0.16)';

  return (
    <div
      className={`relative rounded-sm p-1 lighting-transition ${className}`}
      style={{
        backgroundColor: isNight ? 'rgba(245, 239, 224, 0.04)' : '#EDE3CC',
        border: `1px solid ${outerBorder}`,
        boxShadow: isNight
          ? 'inset 0 0 24px rgba(31, 30, 28, 0.35)'
          : 'inset 0 0 18px rgba(201, 164, 92, 0.09)',
      }}
    >
      <CloudCorners isNight={isNight} />
      <div
        className="relative h-full w-full rounded-[2px] p-3.5 sm:p-4 lighting-transition"
        style={{ border: `1px solid ${innerBorder}` }}
      >
        {children}
      </div>
    </div>
  );
};
