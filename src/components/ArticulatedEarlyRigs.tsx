import React from 'react';
import { LiveRibbonGroup, RibbonDef } from './ribbonEngine';
import { SpeciesRigProps, SpiritEye } from './rigShared';

/* ============================================================================
 *  1. 初生墨點 (DropRig)
 *     - 雙條連續水墨雲絲直接由墨滴輪廓內無縫延伸而出，零邊界切線
 * ============================================================================ */

const DROP_RIBBONS: RibbonDef[] = [
  {
    id: 'drop-wl',
    root: [148, 196],
    durationSec: 4.4,
    phaseSec: -0.5,
    palette: 'dropTendrilL',
    edgeWidth: 0,
    opacity: 0.85,
    bones: [
      { len: 26, baseAngleDeg: -146, ampDeg: 2.4, delaySec: 0 },
      { len: 26, baseAngleDeg: -116, ampDeg: 3.1, delaySec: 0.16 },
      { len: 24, baseAngleDeg: -92, ampDeg: 3.8, delaySec: 0.32 },
      { len: 20, baseAngleDeg: -72, ampDeg: 4.2, delaySec: 0.48 },
    ],
    widths: [16, 13, 9, 5, 0],
    innerStrokes: [
      { offset: -0.22, uStart: 0.18, uEnd: 0.82, width: 0.75, opacity: 0.28, color: '#EDE3CC' },
    ],
  },
  {
    id: 'drop-wr',
    root: [172, 196],
    durationSec: 5.1,
    phaseSec: -1.8,
    palette: 'dropTendrilR',
    edgeWidth: 0,
    opacity: 0.84,
    bones: [
      { len: 26, baseAngleDeg: -34, ampDeg: -2.4, delaySec: 0 },
      { len: 26, baseAngleDeg: -64, ampDeg: -3.1, delaySec: 0.16 },
      { len: 24, baseAngleDeg: -88, ampDeg: -3.8, delaySec: 0.32 },
      { len: 20, baseAngleDeg: -108, ampDeg: -4.2, delaySec: 0.48 },
    ],
    widths: [16, 13, 9, 5, 0],
    innerStrokes: [
      { offset: 0.22, uStart: 0.18, uEnd: 0.82, width: 0.75, opacity: 0.26, color: '#EDE3CC' },
    ],
  },
];

export const DropRig: React.FC<SpeciesRigProps> = ({
  ids,
  isNight,
  isSleeping,
  isBlinking,
  isExcited,
  staticPreview,
  lookOffset,
}) => {
  const headX = lookOffset.x * 5;
  const headY = lookOffset.y * 3.5;
  const headRot = lookOffset.x * 3.8;

  return (
    <g filter={`url(#${ids.bloom})`}>
      <ellipse
        cx="160"
        cy="188"
        rx="74"
        ry="78"
        fill={`url(#${ids.grads.nightGlow})`}
        filter={`url(#${ids.soft})`}
      />

      <LiveRibbonGroup
        ribbons={DROP_RIBBONS}
        uid={ids.uid}
        isNight={isNight}
        isExcited={isExcited}
        isSleeping={isSleeping}
        staticPreview={staticPreview}
      />

      <g className={staticPreview ? '' : 'rig-torso-breathe'} style={{ transformOrigin: '160px 236px' }}>
        <path
          d="M160 100 C192 126, 222 164, 216 202 C210 234, 186 250, 160 250 C134 250, 110 234, 104 202 C98 164, 128 126, 160 100 Z"
          fill={`url(#${ids.grads.inkSoft})`}
          opacity="0.28"
          filter={`url(#${ids.soft})`}
        />
        <path
          d="M160 108 C190 132, 216 168, 210 204 C205 232, 184 246, 160 246 C136 246, 115 232, 110 204 C104 168, 130 132, 160 108 Z"
          fill={`url(#${ids.grads.ink})`}
        />
        <path
          d="M148 126 C130 150, 120 176, 124 202 C128 216, 138 226, 150 228 C140 208, 138 178, 154 146 Z"
          fill="#F5EFE0"
          opacity={isNight ? 0.28 : 0.18}
        />
        <path
          d="M160 112 C164 120, 164 126, 160 132 C156 126, 156 120, 160 112 Z"
          fill={`url(#${ids.grads.goldSoft})`}
          opacity="0.72"
        />
        <ellipse cx="160" cy="216" rx="30" ry="18" fill="#75878A" opacity="0.22" filter={`url(#${ids.soft})`} />

        <g
          style={{
            transform: `translate(${headX}px, ${headY}px) rotate(${headRot}deg)`,
            transformOrigin: '160px 186px',
            transition: 'transform 0.28s cubic-bezier(0.16, 1, 0.3, 1)',
          }}
        >
          <ellipse cx="136" cy="198" rx="9" ry="5" fill={`url(#${ids.grads.vermilionSoft})`} />
          <ellipse cx="184" cy="198" rx="9" ry="5" fill={`url(#${ids.grads.vermilionSoft})`} />
          <SpiritEye
            cx={144}
            cy={186}
            rx={6.2}
            ry={6}
            isNight={isNight}
            isSleeping={isSleeping}
            isBlinking={isBlinking}
            lookOffset={lookOffset}
            irisColor="#C9A45C"
            pupilColor="#1F1E1C"
          />
          <SpiritEye
            cx={176}
            cy={186}
            rx={6.2}
            ry={6}
            isNight={isNight}
            isSleeping={isSleeping}
            isBlinking={isBlinking}
            lookOffset={lookOffset}
            irisColor="#C9A45C"
            pupilColor="#1F1E1C"
          />
          <path
            d="M155 202 Q160 206 165 202"
            fill="none"
            stroke="#EDE3CC"
            strokeWidth="1.2"
            strokeLinecap="round"
            opacity="0.76"
          />
        </g>
      </g>
    </g>
  );
};

/* ============================================================================
 *  2. 凝形幼靈 (YoungRig)
 *     - 雙條連續蓬鬆尾＋統一圓潤雲團身軀（無硬切爪縫與領毛斷線）
 * ============================================================================ */

const YOUNG_RIBBONS: RibbonDef[] = [
  {
    id: 'young-tl',
    root: [142, 224],
    durationSec: 4.1,
    phaseSec: -0.6,
    palette: 'youngTail',
    edgeWidth: 0.72,
    edgeStartU: 0.22,
    edgeOpacity: 0.62,
    bones: [
      { len: 28, baseAngleDeg: -146, ampDeg: 2.2, delaySec: 0 },
      { len: 28, baseAngleDeg: -124, ampDeg: 2.8, delaySec: 0.16 },
      { len: 26, baseAngleDeg: -96, ampDeg: 3.4, delaySec: 0.34 },
      { len: 22, baseAngleDeg: -70, ampDeg: 3.8, delaySec: 0.52 },
    ],
    widths: [14, 21, 22, 14, 0],
    innerStrokes: [
      { offset: -0.32, uStart: 0.18, uEnd: 0.8, width: 0.75, opacity: 0.28 },
    ],
  },
  {
    id: 'young-tr',
    root: [178, 224],
    durationSec: 4.7,
    phaseSec: -1.8,
    palette: 'youngTail',
    edgeWidth: 0.72,
    edgeStartU: 0.22,
    edgeOpacity: 0.62,
    bones: [
      { len: 28, baseAngleDeg: -34, ampDeg: -2.2, delaySec: 0 },
      { len: 28, baseAngleDeg: -56, ampDeg: -2.8, delaySec: 0.16 },
      { len: 26, baseAngleDeg: -84, ampDeg: -3.4, delaySec: 0.34 },
      { len: 22, baseAngleDeg: -110, ampDeg: -3.8, delaySec: 0.52 },
    ],
    widths: [14, 21, 22, 14, 0],
    innerStrokes: [
      { offset: 0.32, uStart: 0.18, uEnd: 0.8, width: 0.75, opacity: 0.28 },
    ],
  },
];

export const YoungRig: React.FC<SpeciesRigProps> = ({
  ids,
  isNight,
  isSleeping,
  isBlinking,
  isExcited,
  staticPreview,
  lookOffset,
}) => {
  const headX = lookOffset.x * 4.5;
  const headY = lookOffset.y * 3;
  const headRot = lookOffset.x * 4.5;
  const inkLine = isNight ? 'rgba(245,239,224,0.32)' : 'rgba(66,76,80,0.4)';

  return (
    <g filter={`url(#${ids.bloom})`}>
      <ellipse
        cx="160"
        cy="188"
        rx="88"
        ry="82"
        fill={`url(#${ids.grads.nightGlow})`}
        filter={`url(#${ids.soft})`}
      />

      <LiveRibbonGroup
        ribbons={YOUNG_RIBBONS}
        uid={ids.uid}
        isNight={isNight}
        isExcited={isExcited}
        isSleeping={isSleeping}
        staticPreview={staticPreview}
      />

      {/* 一體化圓潤身軀＋小圓爪（柔邊陰影過渡，無橫切邊框） */}
      <g className={staticPreview ? '' : 'rig-torso-breathe'} style={{ transformOrigin: '160px 252px' }}>
        <path
          d="M142 150 C134 166, 122 180, 114 202 C106 226, 114 248, 128 256 C136 260, 148 259, 152 254 L160 256 L168 254 C172 259, 184 260, 192 256 C206 248, 214 226, 206 202 C198 180, 186 166, 178 150 Z"
          fill={`url(#${ids.grads.fur})`}
        />
        <g filter={`url(#${ids.softTight})`}>
          <ellipse cx="160" cy="232" rx="14" ry="18" fill={`url(#${ids.grads.washShadow})`} opacity="0.52" />
          <ellipse cx="160" cy="182" rx="22" ry="11" fill={`url(#${ids.grads.washShadow})`} opacity="0.34" />
          <ellipse cx="132" cy="238" rx="10" ry="14" fill={`url(#${ids.grads.washShadow})`} opacity="0.38" />
          <ellipse cx="188" cy="238" rx="10" ry="14" fill={`url(#${ids.grads.washShadow})`} opacity="0.38" />
        </g>
        <path
          d="M118 206 C108 228, 115 248, 128 256 C135 259, 144 259, 149 255 M202 206 C212 228, 205 248, 192 256 C185 259, 176 259, 171 255"
          fill="none"
          stroke={inkLine}
          strokeWidth="0.9"
          strokeLinecap="round"
        />
        <path d="M138 253 L138 257 M143 254 L143 258 M177 254 L177 258 M182 253 L182 257" stroke={inkLine} strokeWidth="0.8" strokeLinecap="round" />
      </g>

      {/* 幼狐頭部（寬底外傾三角耳＋微尖幼吻，擺脫兔耳蛋形臉） */}
      <g
        style={{
          transform: `translate(${headX}px, ${headY}px) rotate(${headRot}deg)`,
          transformOrigin: '160px 156px',
          transition: 'transform 0.28s cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      >
        <g className={staticPreview ? '' : 'rig-head-idle'} style={{ transformOrigin: '160px 156px' }}>
          <g
            className={staticPreview ? '' : 'rig-ear-twitch'}
            style={{ transformOrigin: '134px 128px', ['--ear-dur' as string]: '5.8s', ['--ear-delay' as string]: '-0.5s', ['--ear-amp' as string]: '-6deg' } as React.CSSProperties}
          >
            <path d="M148 124 C135 104, 121 90, 107 86 C111 102, 117 118, 126 134 Z" fill={`url(#${ids.grads.fur})`} />
            <path d="M124 96 C116 90, 111 88, 107 86 C109 94, 112 102, 115 109 Z" fill={`url(#${ids.grads.inkSoft})`} opacity="0.5" filter={`url(#${ids.softTight})`} />
            <path d="M139 124 C130 110, 122 100, 115 95 C118 106, 123 116, 129 126 Z" fill={`url(#${ids.grads.vermilionSoft})`} opacity="0.88" />
            <path d="M145 121 C133 103, 120 90, 107 86 C111 100, 117 114, 124 127" fill="none" stroke={inkLine} strokeWidth="0.85" strokeLinecap="round" />
          </g>
          <g
            className={staticPreview ? '' : 'rig-ear-twitch'}
            style={{ transformOrigin: '186px 128px', ['--ear-dur' as string]: '8.1s', ['--ear-delay' as string]: '-2.8s', ['--ear-amp' as string]: '6deg' } as React.CSSProperties}
          >
            <path d="M172 124 C185 104, 199 90, 213 86 C209 102, 203 118, 194 134 Z" fill={`url(#${ids.grads.fur})`} />
            <path d="M196 96 C204 90, 209 88, 213 86 C211 94, 208 102, 205 109 Z" fill={`url(#${ids.grads.inkSoft})`} opacity="0.5" filter={`url(#${ids.softTight})`} />
            <path d="M181 124 C190 110, 198 100, 205 95 C202 106, 197 116, 191 126 Z" fill={`url(#${ids.grads.vermilionSoft})`} opacity="0.88" />
            <path d="M175 121 C187 103, 200 90, 213 86 C209 100, 203 114, 196 127" fill="none" stroke={inkLine} strokeWidth="0.85" strokeLinecap="round" />
          </g>

          <path
            d="M160 116 C180 116, 194 124, 198 136 C204 142, 202 150, 194 156 C184 164, 174 174, 160 177 C146 174, 136 164, 126 156 C118 150, 116 142, 122 136 C126 124, 140 116, 160 116 Z"
            fill={`url(#${ids.grads.fur})`}
          />
          <g filter={`url(#${ids.softTight})`}>
            <path d="M145 144 C149 156, 152 164, 156 168 L158 166 C154 158, 151 151, 149 144 Z" fill={`url(#${ids.grads.washShadow})`} opacity="0.46" />
            <path d="M175 144 C171 156, 168 164, 164 168 L162 166 C166 158, 169 151, 171 144 Z" fill={`url(#${ids.grads.washShadow})`} opacity="0.46" />
          </g>
          <path
            d="M120 142 C117 148, 120 153, 129 158 M200 142 C203 148, 200 153, 191 158"
            fill="none"
            stroke={inkLine}
            strokeWidth="0.8"
            strokeOpacity="0.56"
            strokeLinecap="round"
          />

          <ellipse cx="134" cy="155" rx="8.5" ry="4.2" fill={`url(#${ids.grads.vermilionSoft})`} />
          <ellipse cx="186" cy="155" rx="8.5" ry="4.2" fill={`url(#${ids.grads.vermilionSoft})`} />
          <path d="M160 121 C156 127, 156 133, 160 138 C164 133, 164 127, 160 121 Z" fill={`url(#${ids.grads.gold})`} />

          <SpiritEye cx={143} cy={144} rx={6.2} ry={4.1} isNight={isNight} isSleeping={isSleeping} isBlinking={isBlinking} lookOffset={lookOffset} slantDeg={10} slitPupil />
          <SpiritEye cx={177} cy={144} rx={6.2} ry={4.1} isNight={isNight} isSleeping={isSleeping} isBlinking={isBlinking} lookOffset={lookOffset} slantDeg={-10} slitPupil />

          <path d="M155.5 166 Q160 164.5 164.5 166 C163 169, 161 170.5 160 170.5 C159 170.5 157 169 155.5 166 Z" fill="#1F1E1C" />
          <path d="M153 171.5 Q157 174.5 160 172 Q163 174.5 167 171.5" fill="none" stroke="#424C50" strokeWidth="1" strokeLinecap="round" />
        </g>
      </g>
    </g>
  );
};

/* ============================================================================
 *  3. 化境少靈 (YouthRig)
 *     - 3 條連續樣條羽尾＋統一頸柱／軀幹／前肢水墨洗＋少狐寬耳尖吻比例
 * ============================================================================ */

const YOUTH_RIBBONS: RibbonDef[] = [
  {
    id: 'youth-tm',
    root: [160, 218],
    durationSec: 5.4,
    phaseSec: -2.2,
    palette: 'foxTailBack',
    edgeWidth: 0.68,
    edgeStartU: 0.24,
    edgeOpacity: 0.56,
    bones: [
      { len: 32, baseAngleDeg: -92, ampDeg: 1.6, delaySec: 0 },
      { len: 34, baseAngleDeg: -88, ampDeg: 2.0, delaySec: 0.16 },
      { len: 32, baseAngleDeg: -80, ampDeg: 2.5, delaySec: 0.34 },
      { len: 26, baseAngleDeg: -68, ampDeg: 3.0, delaySec: 0.52 },
    ],
    widths: [14, 21, 22, 13, 0],
    innerStrokes: [
      { offset: -0.28, uStart: 0.18, uEnd: 0.78, width: 0.75, opacity: 0.25 },
    ],
  },
  {
    id: 'youth-tl',
    root: [142, 232],
    durationSec: 4.0,
    phaseSec: -0.4,
    palette: 'youthTail',
    edgeWidth: 0.78,
    edgeStartU: 0.2,
    edgeOpacity: 0.66,
    bones: [
      { len: 30, baseAngleDeg: -152, ampDeg: 2.0, delaySec: 0 },
      { len: 32, baseAngleDeg: -134, ampDeg: 2.4, delaySec: 0.16 },
      { len: 30, baseAngleDeg: -108, ampDeg: 2.9, delaySec: 0.34 },
      { len: 26, baseAngleDeg: -78, ampDeg: 3.4, delaySec: 0.52 },
    ],
    widths: [15, 24, 26, 16, 0],
    innerStrokes: [
      { offset: -0.32, uStart: 0.16, uEnd: 0.82, width: 0.82, opacity: 0.32 },
    ],
  },
  {
    id: 'youth-tr',
    root: [178, 232],
    durationSec: 4.6,
    phaseSec: -1.6,
    palette: 'youthTail',
    edgeWidth: 0.78,
    edgeStartU: 0.2,
    edgeOpacity: 0.66,
    bones: [
      { len: 30, baseAngleDeg: -28, ampDeg: -2.0, delaySec: 0 },
      { len: 32, baseAngleDeg: -46, ampDeg: -2.4, delaySec: 0.16 },
      { len: 30, baseAngleDeg: -72, ampDeg: -2.9, delaySec: 0.34 },
      { len: 26, baseAngleDeg: -102, ampDeg: -3.4, delaySec: 0.52 },
    ],
    widths: [15, 24, 26, 16, 0],
    innerStrokes: [
      { offset: 0.32, uStart: 0.16, uEnd: 0.82, width: 0.82, opacity: 0.32 },
    ],
  },
];

export const YouthRig: React.FC<SpeciesRigProps> = ({
  ids,
  isNight,
  isSleeping,
  isBlinking,
  isExcited,
  staticPreview,
  lookOffset,
}) => {
  const headX = lookOffset.x * 4.8;
  const headY = lookOffset.y * 2.6;
  const headRot = lookOffset.x * 5.6;
  const inkLine = isNight ? 'rgba(245,239,224,0.32)' : 'rgba(66,76,80,0.44)';

  return (
    <g filter={`url(#${ids.bloom})`}>
      <ellipse
        cx="160"
        cy="184"
        rx="98"
        ry="88"
        fill={`url(#${ids.grads.nightGlow})`}
        filter={`url(#${ids.soft})`}
      />

      <LiveRibbonGroup
        ribbons={YOUTH_RIBBONS}
        uid={ids.uid}
        isNight={isNight}
        isExcited={isExcited}
        isSleeping={isSleeping}
        staticPreview={staticPreview}
      />

      {/* 一體化修長坐姿軀幹（頸柱＋後股＋雙前肢融合） */}
      <g className={staticPreview ? '' : 'rig-torso-breathe'} style={{ transformOrigin: '160px 264px' }}>
        <path
          d="M146 136 C140 156, 134 174, 132 192 C120 212, 114 240, 122 260 C125 267, 134 269, 140 266 C142 270, 150 271, 155 266 L160 264 L165 266 C170 271, 178 270, 180 266 C186 269, 195 267, 198 260 C206 240, 200 212, 188 192 C186 174, 180 156, 174 136 Z"
          fill={`url(#${ids.grads.fur})`}
        />
        <g filter={`url(#${ids.softTight})`}>
          <ellipse cx="128" cy="236" rx="11" ry="22" fill={`url(#${ids.grads.washShadow})`} opacity="0.56" />
          <ellipse cx="192" cy="236" rx="11" ry="22" fill={`url(#${ids.grads.washShadow})`} opacity="0.56" />
          <ellipse cx="160" cy="238" rx="7" ry="24" fill={`url(#${ids.grads.washShadow})`} opacity="0.6" />
          <ellipse cx="160" cy="174" rx="16" ry="8" fill={`url(#${ids.grads.washShadow})`} opacity="0.4" />
        </g>
        <path
          d="M128 206 C117 224, 116 246, 122 260 C125 266, 132 268, 138 265 M192 206 C203 224, 204 246, 198 260 C195 266, 188 268, 182 265"
          fill="none"
          stroke={inkLine}
          strokeWidth="0.9"
          strokeLinecap="round"
        />
        <path d="M140 226 C139 242, 139 255, 141 264 M180 226 C181 242, 181 255, 179 264" fill="none" stroke={inkLine} strokeWidth="0.68" strokeOpacity="0.56" strokeLinecap="round" />
        <path d="M145 264 L145 268 M150 265 L150 269 M170 265 L170 269 M175 264 L175 268" stroke={inkLine} strokeWidth="0.78" strokeLinecap="round" />
        <path d="M144 188 Q152 200 156 206 M176 188 Q168 200 164 206" fill="none" stroke={inkLine} strokeWidth="0.64" strokeOpacity="0.44" strokeLinecap="round" />
      </g>

      {/* 少狐靈首＋雛金角＋寬底外傾三角狐耳＋細尖吻 */}
      <g
        style={{
          transform: `translate(${headX}px, ${headY}px) rotate(${headRot}deg)`,
          transformOrigin: '160px 148px',
          transition: 'transform 0.28s cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      >
        <g className={staticPreview ? '' : 'rig-head-idle'} style={{ transformOrigin: '160px 148px' }}>
          <path d="M149 110 C142 94, 142 82, 134 72 C144 78, 150 92, 152 108 Z" fill={`url(#${ids.grads.gold})`} />
          <path d="M171 110 C178 94, 178 82, 186 72 C176 78, 170 92, 168 108 Z" fill={`url(#${ids.grads.gold})`} />

          <g
            className={staticPreview ? '' : 'rig-ear-twitch'}
            style={{ transformOrigin: '134px 118px', ['--ear-dur' as string]: '6.0s', ['--ear-delay' as string]: '-0.6s', ['--ear-amp' as string]: '-5.5deg' } as React.CSSProperties}
          >
            <path d="M149 116 C135 94, 120 78, 105 72 C109 89, 116 106, 125 124 Z" fill={`url(#${ids.grads.fur})`} />
            <path d="M123 84 C114 77, 109 74, 105 72 C107 81, 110 90, 114 97 Z" fill={`url(#${ids.grads.inkSoft})`} opacity="0.56" filter={`url(#${ids.softTight})`} />
            <path d="M140 116 C130 100, 121 88, 114 82 C117 94, 123 106, 129 118 Z" fill={`url(#${ids.grads.vermilionSoft})`} opacity="0.86" />
            <path d="M146 112 C133 93, 119 78, 105 72 C109 87, 115 102, 122 117" fill="none" stroke={inkLine} strokeWidth="0.88" strokeLinecap="round" />
          </g>
          <g
            className={staticPreview ? '' : 'rig-ear-twitch'}
            style={{ transformOrigin: '186px 118px', ['--ear-dur' as string]: '8.2s', ['--ear-delay' as string]: '-2.9s', ['--ear-amp' as string]: '5.5deg' } as React.CSSProperties}
          >
            <path d="M171 116 C185 94, 200 78, 215 72 C211 89, 204 106, 195 124 Z" fill={`url(#${ids.grads.fur})`} />
            <path d="M197 84 C206 77, 211 74, 215 72 C213 81, 210 90, 206 97 Z" fill={`url(#${ids.grads.inkSoft})`} opacity="0.56" filter={`url(#${ids.softTight})`} />
            <path d="M180 116 C190 100, 199 88, 206 82 C203 94, 197 106, 191 118 Z" fill={`url(#${ids.grads.vermilionSoft})`} opacity="0.86" />
            <path d="M174 112 C187 93, 201 78, 215 72 C211 87, 205 102, 198 117" fill="none" stroke={inkLine} strokeWidth="0.88" strokeLinecap="round" />
          </g>

          <path
            d="M160 108 C178 108, 192 115, 197 126 C203 132, 204 137, 197 141 C188 146, 179 152, 172 159 C167 164, 164 170, 160 171 C156 170, 153 164, 148 159 C141 152, 132 146, 123 141 C116 137, 117 132, 123 126 C128 115, 142 108, 160 108 Z"
            fill={`url(#${ids.grads.fur})`}
          />
          <g filter={`url(#${ids.softTight})`}>
            <path d="M144 134 C148 146, 151 155, 154 161 L157 159 C154 150, 152 142, 150 134 Z" fill={`url(#${ids.grads.washShadow})`} opacity="0.6" />
            <path d="M176 134 C172 146, 169 155, 166 161 L163 159 C166 150, 168 142, 170 134 Z" fill={`url(#${ids.grads.washShadow})`} opacity="0.6" />
          </g>
          <path
            d="M121 132 C116 136, 119 139, 128 144 M199 132 C204 136, 201 139, 192 144"
            fill="none"
            stroke={inkLine}
            strokeWidth="0.82"
            strokeOpacity="0.58"
            strokeLinecap="round"
          />

          <ellipse cx="134" cy="145" rx="7.2" ry="3.4" fill={`url(#${ids.grads.vermilionSoft})`} />
          <ellipse cx="186" cy="145" rx="7.2" ry="3.4" fill={`url(#${ids.grads.vermilionSoft})`} />
          <path d="M160 113 C156 119, 156 125, 160 130 C164 125, 164 119, 160 113 Z" fill={`url(#${ids.grads.gold})`} />

          <SpiritEye cx={144} cy={133} rx={6.2} ry={3.4} isNight={isNight} isSleeping={isSleeping} isBlinking={isBlinking} lookOffset={lookOffset} slantDeg={14} cinnabarTail="left" slitPupil />
          <SpiritEye cx={176} cy={133} rx={6.2} ry={3.4} isNight={isNight} isSleeping={isSleeping} isBlinking={isBlinking} lookOffset={lookOffset} slantDeg={-14} cinnabarTail="right" slitPupil />

          <path d="M155 160 Q160 158.5 165 160 C163.5 163.2, 161.2 165, 160 165 C158.8 165, 156.5 163.2, 155 160 Z" fill="#1F1E1C" />
          <path d="M152 166.5 Q156 169.5 160 167 Q164 169.5 168 166.5" fill="none" stroke="#1F1E1C" strokeWidth="0.95" strokeOpacity="0.8" strokeLinecap="round" />
        </g>
      </g>
    </g>
  );
};
