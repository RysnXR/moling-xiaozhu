import React from 'react';
import { LiveRibbonGroup, RibbonDef } from './ribbonEngine';
import { SpeciesRigProps, SpiritEye } from './rigShared';

/* ============================================================================
 *  1. 煙嵐雲狐 (FoxRig)
 *     - 9 條連續樣條蒙皮尾（單一閉合 Bézier 輪廓＋即時 root→tip 漸層，零橢圓拼接縫）
 *     - 統一坐姿軀幹＋前肢＋後股水墨渲染（柔邊暈染陰影，無硬切分界線）
 *     - 雙條即時擺動朱紅流蘇絲帶，隨頭部輕轉
 * ============================================================================ */

const FOX_BACK_RIBBONS: RibbonDef[] = [
  // 中央高揚主尾
  {
    id: 'fox-tc',
    root: [160, 214],
    durationSec: 5.7,
    phaseSec: -1.1,
    palette: 'foxTailBack',
    edgeWidth: 0.72,
    edgeStartU: 0.22,
    edgeOpacity: 0.58,
    bones: [
      { len: 34, baseAngleDeg: -92, ampDeg: 1.6, delaySec: 0 },
      { len: 36, baseAngleDeg: -88, ampDeg: 2.0, delaySec: 0.16 },
      { len: 34, baseAngleDeg: -76, ampDeg: 2.4, delaySec: 0.34 },
      { len: 32, baseAngleDeg: -56, ampDeg: 3.0, delaySec: 0.52 },
      { len: 24, baseAngleDeg: -34, ampDeg: 3.4, delaySec: 0.7 },
    ],
    widths: [16, 25, 29, 25, 13, 0],
    innerStrokes: [
      { offset: -0.34, uStart: 0.16, uEnd: 0.78, width: 0.85, opacity: 0.28 },
      { offset: 0.26, uStart: 0.2, uEnd: 0.82, width: 0.85, opacity: 0.24 },
    ],
  },
  // 左後高尾
  {
    id: 'fox-tl4',
    root: [148, 220],
    durationSec: 5.1,
    phaseSec: -2.2,
    palette: 'foxTailBack',
    edgeWidth: 0.72,
    edgeStartU: 0.22,
    edgeOpacity: 0.62,
    bones: [
      { len: 32, baseAngleDeg: -120, ampDeg: 1.8, delaySec: 0 },
      { len: 34, baseAngleDeg: -112, ampDeg: 2.2, delaySec: 0.16 },
      { len: 32, baseAngleDeg: -98, ampDeg: 2.6, delaySec: 0.34 },
      { len: 28, baseAngleDeg: -78, ampDeg: 3.2, delaySec: 0.52 },
      { len: 22, baseAngleDeg: -56, ampDeg: 3.6, delaySec: 0.7 },
    ],
    widths: [15, 24, 27, 21, 10, 0],
    innerStrokes: [
      { offset: -0.32, uStart: 0.18, uEnd: 0.78, width: 0.8, opacity: 0.28 },
      { offset: 0.28, uStart: 0.22, uEnd: 0.82, width: 0.8, opacity: 0.22 },
    ],
  },
  // 右後高尾
  {
    id: 'fox-tr4',
    root: [172, 220],
    durationSec: 4.9,
    phaseSec: -0.8,
    palette: 'foxTailBack',
    edgeWidth: 0.72,
    edgeStartU: 0.22,
    edgeOpacity: 0.62,
    bones: [
      { len: 32, baseAngleDeg: -60, ampDeg: -1.8, delaySec: 0 },
      { len: 34, baseAngleDeg: -68, ampDeg: -2.2, delaySec: 0.16 },
      { len: 32, baseAngleDeg: -82, ampDeg: -2.6, delaySec: 0.34 },
      { len: 28, baseAngleDeg: -102, ampDeg: -3.2, delaySec: 0.52 },
      { len: 22, baseAngleDeg: -124, ampDeg: -3.6, delaySec: 0.7 },
    ],
    widths: [15, 24, 27, 21, 10, 0],
    innerStrokes: [
      { offset: 0.32, uStart: 0.18, uEnd: 0.78, width: 0.8, opacity: 0.28 },
      { offset: -0.28, uStart: 0.22, uEnd: 0.82, width: 0.8, opacity: 0.22 },
    ],
  },
  // 左中 billowing 尾
  {
    id: 'fox-tl3',
    root: [144, 232],
    durationSec: 4.4,
    phaseSec: -1.5,
    palette: 'foxTail',
    edgeWidth: 0.78,
    edgeStartU: 0.2,
    edgeOpacity: 0.68,
    bones: [
      { len: 32, baseAngleDeg: -148, ampDeg: 2.0, delaySec: 0 },
      { len: 34, baseAngleDeg: -136, ampDeg: 2.4, delaySec: 0.16 },
      { len: 32, baseAngleDeg: -116, ampDeg: 2.8, delaySec: 0.34 },
      { len: 28, baseAngleDeg: -86, ampDeg: 3.4, delaySec: 0.52 },
      { len: 22, baseAngleDeg: -56, ampDeg: 3.8, delaySec: 0.7 },
    ],
    widths: [16, 26, 29, 22, 11, 0],
    innerStrokes: [
      { offset: -0.35, uStart: 0.16, uEnd: 0.82, width: 0.85, opacity: 0.32 },
      { offset: 0.28, uStart: 0.24, uEnd: 0.8, width: 0.75, opacity: 0.24 },
    ],
  },
  // 右中 billowing 尾
  {
    id: 'fox-tr3',
    root: [176, 232],
    durationSec: 4.2,
    phaseSec: -2.7,
    palette: 'foxTail',
    edgeWidth: 0.78,
    edgeStartU: 0.2,
    edgeOpacity: 0.68,
    bones: [
      { len: 32, baseAngleDeg: -32, ampDeg: -2.0, delaySec: 0 },
      { len: 34, baseAngleDeg: -44, ampDeg: -2.4, delaySec: 0.16 },
      { len: 32, baseAngleDeg: -64, ampDeg: -2.8, delaySec: 0.34 },
      { len: 28, baseAngleDeg: -94, ampDeg: -3.4, delaySec: 0.52 },
      { len: 22, baseAngleDeg: -124, ampDeg: -3.8, delaySec: 0.7 },
    ],
    widths: [16, 26, 29, 22, 11, 0],
    innerStrokes: [
      { offset: 0.35, uStart: 0.16, uEnd: 0.82, width: 0.85, opacity: 0.32 },
      { offset: -0.28, uStart: 0.24, uEnd: 0.8, width: 0.75, opacity: 0.24 },
    ],
  },
  // 左下寬掃尾
  {
    id: 'fox-tl2',
    root: [142, 242],
    durationSec: 3.9,
    phaseSec: -0.4,
    palette: 'foxTail',
    edgeWidth: 0.8,
    edgeStartU: 0.18,
    edgeOpacity: 0.72,
    bones: [
      { len: 32, baseAngleDeg: -168, ampDeg: 2.1, delaySec: 0 },
      { len: 32, baseAngleDeg: -158, ampDeg: 2.6, delaySec: 0.16 },
      { len: 30, baseAngleDeg: -136, ampDeg: 3.1, delaySec: 0.34 },
      { len: 26, baseAngleDeg: -108, ampDeg: 3.6, delaySec: 0.52 },
      { len: 20, baseAngleDeg: -82, ampDeg: 3.8, delaySec: 0.7 },
    ],
    widths: [15, 24, 27, 20, 9, 0],
    innerStrokes: [
      { offset: -0.34, uStart: 0.18, uEnd: 0.82, width: 0.85, opacity: 0.34 },
      { offset: 0.24, uStart: 0.22, uEnd: 0.78, width: 0.75, opacity: 0.24 },
    ],
  },
  // 右下寬掃尾
  {
    id: 'fox-tr2',
    root: [178, 242],
    durationSec: 3.7,
    phaseSec: -1.9,
    palette: 'foxTail',
    edgeWidth: 0.8,
    edgeStartU: 0.18,
    edgeOpacity: 0.72,
    bones: [
      { len: 32, baseAngleDeg: -12, ampDeg: -2.1, delaySec: 0 },
      { len: 32, baseAngleDeg: -22, ampDeg: -2.6, delaySec: 0.16 },
      { len: 30, baseAngleDeg: -44, ampDeg: -3.1, delaySec: 0.34 },
      { len: 26, baseAngleDeg: -72, ampDeg: -3.6, delaySec: 0.52 },
      { len: 20, baseAngleDeg: -98, ampDeg: -3.8, delaySec: 0.7 },
    ],
    widths: [15, 24, 27, 20, 9, 0],
    innerStrokes: [
      { offset: 0.34, uStart: 0.18, uEnd: 0.82, width: 0.85, opacity: 0.34 },
      { offset: -0.24, uStart: 0.22, uEnd: 0.78, width: 0.75, opacity: 0.24 },
    ],
  },
  // 左前盤捲尾
  {
    id: 'fox-tl1',
    root: [142, 250],
    durationSec: 4.1,
    phaseSec: -0.9,
    palette: 'foxTailFront',
    edgeWidth: 0.82,
    edgeStartU: 0.2,
    edgeOpacity: 0.74,
    bones: [
      { len: 28, baseAngleDeg: 170, ampDeg: 1.9, delaySec: 0 },
      { len: 28, baseAngleDeg: 186, ampDeg: 2.3, delaySec: 0.16 },
      { len: 26, baseAngleDeg: -138, ampDeg: 2.8, delaySec: 0.34 },
      { len: 24, baseAngleDeg: -108, ampDeg: 3.3, delaySec: 0.52 },
      { len: 20, baseAngleDeg: -82, ampDeg: 3.5, delaySec: 0.7 },
    ],
    widths: [13, 21, 23, 17, 8, 0],
    innerStrokes: [
      { offset: -0.32, uStart: 0.22, uEnd: 0.84, width: 0.8, opacity: 0.32 },
    ],
  },
  // 右前盤捲尾
  {
    id: 'fox-tr1',
    root: [178, 250],
    durationSec: 3.9,
    phaseSec: -2.4,
    palette: 'foxTailFront',
    edgeWidth: 0.82,
    edgeStartU: 0.2,
    edgeOpacity: 0.74,
    bones: [
      { len: 28, baseAngleDeg: 10, ampDeg: -1.9, delaySec: 0 },
      { len: 28, baseAngleDeg: -6, ampDeg: -2.3, delaySec: 0.16 },
      { len: 26, baseAngleDeg: -42, ampDeg: -2.8, delaySec: 0.34 },
      { len: 24, baseAngleDeg: -72, ampDeg: -3.3, delaySec: 0.52 },
      { len: 20, baseAngleDeg: -98, ampDeg: -3.5, delaySec: 0.7 },
    ],
    widths: [13, 21, 23, 17, 8, 0],
    innerStrokes: [
      { offset: 0.32, uStart: 0.22, uEnd: 0.84, width: 0.8, opacity: 0.32 },
    ],
  },
];

const FOX_TASSEL_RIBBONS: RibbonDef[] = [
  {
    id: 'fox-tassel-l',
    root: [125, 118],
    durationSec: 4.1,
    phaseSec: -0.3,
    palette: 'tassel',
    edgeWidth: 0,
    bones: [
      { len: 13, baseAngleDeg: 98, ampDeg: 2.2, delaySec: 0 },
      { len: 13, baseAngleDeg: 95, ampDeg: 3.1, delaySec: 0.16 },
      { len: 13, baseAngleDeg: 92, ampDeg: 3.8, delaySec: 0.32 },
      { len: 12, baseAngleDeg: 90, ampDeg: 4.2, delaySec: 0.48 },
    ],
    widths: [1.2, 1.2, 1.6, 4.1, 4.7],
    tipRound: 0.4,
    innerStrokes: [
      { offset: -0.38, uStart: 0.58, uEnd: 0.98, width: 0.72, opacity: 0.5, color: '#1F1E1C' },
      { offset: 0.38, uStart: 0.58, uEnd: 0.98, width: 0.72, opacity: 0.5, color: '#1F1E1C' },
    ],
  },
  {
    id: 'fox-tassel-r',
    root: [195, 118],
    durationSec: 4.6,
    phaseSec: -1.7,
    palette: 'tassel',
    edgeWidth: 0,
    bones: [
      { len: 13, baseAngleDeg: 82, ampDeg: -2.2, delaySec: 0 },
      { len: 13, baseAngleDeg: 85, ampDeg: -3.1, delaySec: 0.16 },
      { len: 13, baseAngleDeg: 88, ampDeg: -3.8, delaySec: 0.32 },
      { len: 12, baseAngleDeg: 90, ampDeg: -4.2, delaySec: 0.48 },
    ],
    widths: [1.2, 1.2, 1.6, 4.1, 4.7],
    tipRound: 0.4,
    innerStrokes: [
      { offset: -0.38, uStart: 0.58, uEnd: 0.98, width: 0.72, opacity: 0.5, color: '#1F1E1C' },
      { offset: 0.38, uStart: 0.58, uEnd: 0.98, width: 0.72, opacity: 0.5, color: '#1F1E1C' },
    ],
  },
];

const FoxRig: React.FC<SpeciesRigProps> = ({
  ids,
  isNight,
  isSleeping,
  isBlinking,
  isExcited,
  staticPreview,
  lookOffset,
}) => {
  const headX = lookOffset.x * 4.2;
  const headY = lookOffset.y * 2.2;
  // 狐狸聆聽時招牌微歪頭神態
  const headRot = lookOffset.x * 6.2;
  const inkLine = isNight ? 'rgba(245,239,224,0.34)' : 'rgba(66,76,80,0.46)';

  return (
    <g filter={`url(#${ids.bloom})`}>
      <ellipse
        cx="160"
        cy="184"
        rx="116"
        ry="96"
        fill={`url(#${ids.grads.nightGlow})`}
        filter={`url(#${ids.soft})`}
      />

      {/* 層 1：九條連續樣條蒙皮尾（根部深藏於後股後方，零接縫） */}
      <LiveRibbonGroup
        ribbons={FOX_BACK_RIBBONS}
        uid={ids.uid}
        isNight={isNight}
        isExcited={isExcited}
        isSleeping={isSleeping}
        staticPreview={staticPreview}
      />

      {/* 層 2：修長纖細的寫實狐身（窄胸深腹＋細直趾行前肢＋緊收後股） */}
      <g className={staticPreview ? '' : 'rig-torso-breathe'} style={{ transformOrigin: '160px 268px' }}>
        <path
          d="M146 134 C142 152, 136 168, 134 186 C122 208, 114 238, 120 262 C123 269, 132 271, 139 268 C141 273, 148 275, 154 270 L160 267 L166 270 C172 275, 179 273, 181 268 C188 271, 197 269, 200 262 C206 238, 198 208, 186 186 C184 168, 178 152, 174 134 Z"
          fill={`url(#${ids.grads.fur})`}
        />

        {/* 柔和體積暗影＋極淡赤狐「玄色前足襪」水墨過渡 */}
        <g filter={`url(#${ids.softTight})`}>
          <ellipse cx="128" cy="236" rx="11" ry="26" fill={`url(#${ids.grads.washShadow})`} opacity="0.62" />
          <ellipse cx="192" cy="236" rx="11" ry="26" fill={`url(#${ids.grads.washShadow})`} opacity="0.62" />
          {/* 雙前腿間深凹溝，襯托纖直前肢 */}
          <ellipse cx="160" cy="238" rx="6.5" ry="30" fill={`url(#${ids.grads.washShadow})`} opacity="0.72" />
          {/* 下頜下方陰影 */}
          <ellipse cx="160" cy="170" rx="14" ry="7" fill={`url(#${ids.grads.washShadow})`} opacity="0.48" />
          {/* 極淡墨色前足梢暈染（低調古畫質感） */}
          <ellipse cx="147" cy="264" rx="7" ry="12" fill={`url(#${ids.grads.inkSoft})`} opacity={isNight ? 0.34 : 0.24} />
          <ellipse cx="173" cy="264" rx="7" ry="12" fill={`url(#${ids.grads.inkSoft})`} opacity={isNight ? 0.34 : 0.24} />
          <ellipse cx="128" cy="261" rx="7" ry="8" fill={`url(#${ids.grads.inkSoft})`} opacity={isNight ? 0.28 : 0.18} />
          <ellipse cx="192" cy="261" rx="7" ry="8" fill={`url(#${ids.grads.inkSoft})`} opacity={isNight ? 0.28 : 0.18} />
        </g>

        {/* 倒尖錐形胸前領毛（真狐是尖順垂落，非圓領圍巾） */}
        <path
          d="M134 156 C136 176, 146 198, 160 218 C174 198, 184 176, 186 156 C176 168, 144 168, 134 156 Z"
          fill={`url(#${ids.grads.fur})`}
          opacity="0.94"
        />

        {/* 極淡外側輪廓與細直前肢線條（零橫切線） */}
        <path
          d="M128 202 C118 222, 115 246, 120 262 C123 269, 131 270, 138 267"
          fill="none"
          stroke={inkLine}
          strokeWidth="0.95"
          strokeLinecap="round"
        />
        <path
          d="M192 202 C202 222, 205 246, 200 262 C197 269, 189 270, 182 267"
          fill="none"
          stroke={inkLine}
          strokeWidth="0.95"
          strokeLinecap="round"
        />
        <path d="M140 214 C139 234, 138 252, 140 266" fill="none" stroke={inkLine} strokeWidth="0.72" strokeOpacity="0.6" strokeLinecap="round" />
        <path d="M180 214 C181 234, 182 252, 180 266" fill="none" stroke={inkLine} strokeWidth="0.72" strokeOpacity="0.6" strokeLinecap="round" />
        <path d="M155 224 C156 240, 156 255, 154 267" fill="none" stroke={inkLine} strokeWidth="0.68" strokeOpacity="0.54" strokeLinecap="round" />
        <path d="M165 224 C164 240, 164 255, 166 267" fill="none" stroke={inkLine} strokeWidth="0.68" strokeOpacity="0.54" strokeLinecap="round" />
        {/* 細巧爪趾 */}
        <path d="M143 268 L143 272 M147.5 269 L147.5 273 M151.5 267 L151.5 271" stroke={inkLine} strokeWidth="0.82" strokeLinecap="round" />
        <path d="M168.5 267 L168.5 271 M172.5 269 L172.5 273 M177 268 L177 272" stroke={inkLine} strokeWidth="0.82" strokeLinecap="round" />
        <path d="M145 186 Q152 200 156 208 M175 186 Q168 200 164 208" fill="none" stroke={inkLine} strokeWidth="0.62" strokeOpacity="0.44" strokeLinecap="round" />
      </g>

      {/* 層 3：寫實狐首（扁平低額＋外張寬三角雙耳＋3D 細長尖吻＋直立狹瞳） */}
      <g
        style={{
          transform: `translate(${headX}px, ${headY}px) rotate(${headRot}deg)`,
          transformOrigin: '160px 146px',
          transition: 'transform 0.28s cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      >
        <g className={staticPreview ? '' : 'rig-head-idle'} style={{ transformOrigin: '160px 146px' }}>
          {/* 纖細金鹿角（後襯，微向外展配合狐耳寬角） */}
          <path
            d="M150 108 C142 90, 134 74, 122 60 C130 66, 137 74, 143 84 C143 72, 145 62, 148 52 C150 66, 152 78, 153 90 C156 82, 158 76, 160 70 C158 84, 154 98, 152 110 Z"
            fill={`url(#${ids.grads.gold})`}
          />
          <path
            d="M170 108 C178 90, 186 74, 198 60 C190 66, 183 74, 177 84 C177 72, 175 62, 172 52 C170 66, 168 78, 167 90 C164 82, 162 76, 160 70 C162 84, 166 98, 168 110 Z"
            fill={`url(#${ids.grads.gold})`}
          />

          {/* 寬底等腰三角狐耳：間距拉開、向外微傾 25°、左右非同步獨立偵測轉動 */}
          <g
            className={staticPreview ? '' : 'rig-ear-twitch'}
            style={{ transformOrigin: '136px 115px', ['--ear-dur' as string]: '5.9s', ['--ear-delay' as string]: '-0.4s', ['--ear-amp' as string]: '-4.8deg' } as React.CSSProperties}
          >
            <path d="M149 112 C136 90, 120 74, 104 68 C108 86, 115 104, 124 122 Z" fill={`url(#${ids.grads.fur})`} />
            <path d="M123 80 C114 73, 108 70, 104 68 C106 78, 109 86, 113 94 Z" fill={`url(#${ids.grads.inkSoft})`} opacity="0.62" filter={`url(#${ids.softTight})`} />
            <path d="M140 112 C130 96, 121 84, 113 79 C117 92, 122 104, 129 116 Z" fill={`url(#${ids.grads.vermilionSoft})`} opacity="0.86" />
            <path d="M146 108 C134 89, 119 74, 104 68 C108 84, 114 100, 121 114" fill="none" stroke={inkLine} strokeWidth="0.92" strokeLinecap="round" />
            {/* 內耳白毛簇 */}
            <path d="M128 112 Q132 104 139 102" fill="none" stroke="#F5EFE0" strokeWidth="1.6" opacity="0.9" strokeLinecap="round" />
          </g>
          <g
            className={staticPreview ? '' : 'rig-ear-twitch'}
            style={{ transformOrigin: '184px 115px', ['--ear-dur' as string]: '8.4s', ['--ear-delay' as string]: '-3.1s', ['--ear-amp' as string]: '5.2deg' } as React.CSSProperties}
          >
            <path d="M171 112 C184 90, 200 74, 216 68 C212 86, 205 104, 196 122 Z" fill={`url(#${ids.grads.fur})`} />
            <path d="M197 80 C206 73, 212 70, 216 68 C214 78, 211 86, 207 94 Z" fill={`url(#${ids.grads.inkSoft})`} opacity="0.62" filter={`url(#${ids.softTight})`} />
            <path d="M180 112 C190 96, 199 84, 207 79 C203 92, 198 104, 191 116 Z" fill={`url(#${ids.grads.vermilionSoft})`} opacity="0.86" />
            <path d="M174 108 C186 89, 201 74, 216 68 C212 84, 206 100, 199 114" fill="none" stroke={inkLine} strokeWidth="0.92" strokeLinecap="round" />
            <path d="M192 112 Q188 104 181 102" fill="none" stroke="#F5EFE0" strokeWidth="1.6" opacity="0.9" strokeLinecap="round" />
          </g>

          {/* 寬楔形倒三角狐首：低平額頂 → 外張尖頰毛簇 → 急收細長前突口吻 */}
          <path
            d="M160 105 C177 105, 190 110, 196 121 C202 126, 206 131, 200 135 C191 140, 181 146, 173 153 C168 159, 165 166, 160 167 C155 166, 152 159, 147 153 C139 146, 129 140, 120 135 C114 131, 118 126, 124 121 C130 110, 143 105, 160 105 Z"
            fill={`url(#${ids.grads.fur})`}
          />

          {/* 鼻樑兩側立體柔影＋中央高亮，營造向前延伸的長吻骨感 */}
          <g filter={`url(#${ids.softTight})`}>
            <path
              d="M144 128 C148 140, 151 150, 154 157 L157 155 C154 146, 152 137, 150 128 Z"
              fill={`url(#${ids.grads.washShadow})`}
              opacity="0.72"
            />
            <path
              d="M176 128 C172 140, 169 150, 166 157 L163 155 C166 146, 168 137, 170 128 Z"
              fill={`url(#${ids.grads.washShadow})`}
              opacity="0.72"
            />
            <path
              d="M156.5 118 L163.5 118 L162 154 L158 154 Z"
              fill="#F5EFE0"
              opacity="0.76"
            />
          </g>

          {/* 僅輕勾雙頰外側鋒芒，下頷留白自然銜接胸前尖領毛 */}
          <path
            d="M122 128 C116 132, 118 135, 127 139 M198 128 C204 132, 202 135, 193 139"
            fill="none"
            stroke={inkLine}
            strokeWidth="0.82"
            strokeOpacity="0.62"
            strokeLinecap="round"
          />
          <path
            d="M148 153 C152 159, 155 164, 158 166 M172 153 C168 159, 165 164, 162 166"
            fill="none"
            stroke={inkLine}
            strokeWidth="0.68"
            strokeOpacity="0.48"
            strokeLinecap="round"
          />

          {/* 額印淡朱與金芒（置於扁平眉骨之間，不擠壓鼻樑） */}
          <path d="M160 109 C156.5 114, 156.5 120, 160 124 C163.5 120, 163.5 114, 160 109 Z" fill={`url(#${ids.grads.gold})`} />
          <path d="M150 116 Q156 118.5 160 122 Q164 118.5 170 116" fill="none" stroke="#9D2933" strokeWidth="0.85" opacity="0.68" strokeLinecap="round" />

          {/* 淡胭脂腮紅貼合尖頰下方 */}
          <ellipse cx="134" cy="141" rx="7" ry="3.2" fill={`url(#${ids.grads.vermilionSoft})`} />
          <ellipse cx="186" cy="141" rx="7" ry="3.2" fill={`url(#${ids.grads.vermilionSoft})`} />

          {/* 額冠金箍與懸垂外側的連續絲帶流蘇 */}
          <path d="M136 113 Q160 101 184 113 Q160 116 136 113 Z" fill={`url(#${ids.grads.gold})`} />
          <circle cx="160" cy="107" r="2.4" fill="#F5EFE0" stroke="#C9A45C" strokeWidth="0.88" />
          <circle cx="125" cy="117" r="1.9" fill="#F5EFE0" stroke="#C9A45C" strokeWidth="0.82" />
          <circle cx="195" cy="117" r="1.9" fill="#F5EFE0" stroke="#C9A45C" strokeWidth="0.82" />
          <LiveRibbonGroup
            ribbons={FOX_TASSEL_RIBBONS}
            uid={ids.uid}
            isNight={isNight}
            isExcited={isExcited}
            isSleeping={isSleeping}
            staticPreview={staticPreview}
          />

          {/* 捕食者杏仁斜眼＋直立狹長貓眼式瞳孔 */}
          <SpiritEye
            cx={144.5}
            cy={127.5}
            rx={6.2}
            ry={3.1}
            isNight={isNight}
            isSleeping={isSleeping}
            isBlinking={isBlinking}
            lookOffset={lookOffset}
            irisColor="#C9A45C"
            pupilColor="#1F1E1C"
            slantDeg={16}
            cinnabarTail="left"
            slitPupil
          />
          <SpiritEye
            cx={175.5}
            cy={127.5}
            rx={6.2}
            ry={3.1}
            isNight={isNight}
            isSleeping={isSleeping}
            isBlinking={isBlinking}
            lookOffset={lookOffset}
            irisColor="#C9A45C"
            pupilColor="#1F1E1C"
            slantDeg={-16}
            cinnabarTail="right"
            slitPupil
          />

          {/* 前突玄色鼻頭與微揚狐吻 */}
          <path
            d="M154.5 156.5 Q160 154.8 165.5 156.5 C164.2 159.8, 161.6 161.8, 160 161.8 C158.4 161.8, 155.8 159.8, 154.5 156.5 Z"
            fill="#1F1E1C"
          />
          <ellipse cx="158.4" cy="157" rx="1.6" ry="0.7" fill="#F5EFE0" opacity="0.52" />
          <path d="M160 161.8 L160 163.8 M151.5 162.8 Q156 166.2 160 163.8 Q164 166.2 168.5 162.8" fill="none" stroke="#1F1E1C" strokeWidth="0.95" strokeOpacity="0.82" strokeLinecap="round" />

          {/* 纖細狐鬚 */}
          <path d="M148 155 Q138 154 128 157 M148 158 Q138 160 130 164" fill="none" stroke={inkLine} strokeWidth="0.52" strokeOpacity="0.48" strokeLinecap="round" />
          <path d="M172 155 Q182 154 192 157 M172 158 Q182 160 190 164" fill="none" stroke={inkLine} strokeWidth="0.52" strokeOpacity="0.48" strokeLinecap="round" />
        </g>
      </g>
    </g>
  );
};

/* ============================================================================
 *  2. 天音青鸞 (LuanRig)
 *     - 3 條連續樣條長尾羽（內建金羽軸與即時跟隨尾尖的鳳眼斑）
 *     - 遠／近雙翼改為單一連續羽翼曲面（無剛體片交叉）
 *     - 頭部＋彎頸＋軀幹整合為單一 S 形古畫鳥影
 * ============================================================================ */

const LUAN_BACK_RIBBONS: RibbonDef[] = [
  // 遠翼
  {
    id: 'luan-wf',
    root: [148, 154],
    durationSec: 4.5,
    phaseSec: -0.3,
    palette: 'luanWingFar',
    edgeWidth: 0.72,
    edgeStartU: 0.24,
    edgeOpacity: 0.55,
    bones: [
      { len: 36, baseAngleDeg: -42, ampDeg: -2.2, delaySec: 0 },
      { len: 36, baseAngleDeg: -48, ampDeg: -2.8, delaySec: 0.16 },
      { len: 32, baseAngleDeg: -52, ampDeg: -3.4, delaySec: 0.32 },
      { len: 26, baseAngleDeg: -46, ampDeg: -3.8, delaySec: 0.48 },
    ],
    widths: [16, 20, 16, 9, 0],
    leftScale: 0.55,
    rightScale: 1.35,
    innerStrokes: [
      { offset: -0.25, uStart: 0.15, uEnd: 0.85, width: 0.85, opacity: 0.48, color: '#C9A45C' },
      { offset: -0.58, uStart: 0.24, uEnd: 0.78, width: 0.7, opacity: 0.36, color: '#EDE3CC' },
    ],
  },
  // 長尾羽 A（右下弧）
  {
    id: 'luan-ta',
    root: [176, 186],
    durationSec: 4.2,
    phaseSec: -0.2,
    palette: 'luanPlumeA',
    edgeWidth: 0.7,
    edgeStartU: 0.22,
    edgeOpacity: 0.55,
    bones: [
      { len: 28, baseAngleDeg: 34, ampDeg: 1.6, delaySec: 0 },
      { len: 28, baseAngleDeg: 46, ampDeg: 2.0, delaySec: 0.16 },
      { len: 26, baseAngleDeg: 54, ampDeg: 2.4, delaySec: 0.34 },
      { len: 24, baseAngleDeg: 60, ampDeg: 2.8, delaySec: 0.52 },
      { len: 18, baseAngleDeg: 64, ampDeg: 3.0, delaySec: 0.7 },
    ],
    widths: [8, 9, 10, 12, 10, 0],
    innerStrokes: [
      { offset: 0, uStart: 0.08, uEnd: 0.86, width: 0.95, opacity: 0.62, color: '#C9A45C' },
    ],
    eyeSpot: { u: 0.84, rx: 6.8, ry: 4.8, color: '#C9A45C', midColor: '#789262', coreColor: '#2A2F3A' },
  },
  // 長尾羽 B（中垂）
  {
    id: 'luan-tb',
    root: [174, 188],
    durationSec: 4.8,
    phaseSec: -1.4,
    palette: 'luanPlumeB',
    edgeWidth: 0.7,
    edgeStartU: 0.22,
    edgeOpacity: 0.58,
    bones: [
      { len: 26, baseAngleDeg: 64, ampDeg: 1.5, delaySec: 0 },
      { len: 26, baseAngleDeg: 78, ampDeg: 1.9, delaySec: 0.16 },
      { len: 24, baseAngleDeg: 86, ampDeg: 2.3, delaySec: 0.34 },
      { len: 22, baseAngleDeg: 94, ampDeg: 2.6, delaySec: 0.52 },
      { len: 18, baseAngleDeg: 100, ampDeg: 2.8, delaySec: 0.7 },
    ],
    widths: [9, 10, 11, 13, 10, 0],
    innerStrokes: [
      { offset: 0, uStart: 0.08, uEnd: 0.86, width: 0.95, opacity: 0.64, color: '#C9A45C' },
    ],
    eyeSpot: { u: 0.84, rx: 7.2, ry: 5.2, color: '#9D2933', midColor: '#C9A45C', coreColor: '#2A2F3A' },
  },
  // 長尾羽 C（左下弧）
  {
    id: 'luan-tc',
    root: [170, 188],
    durationSec: 5.3,
    phaseSec: -2.2,
    palette: 'luanPlumeC',
    edgeWidth: 0.7,
    edgeStartU: 0.22,
    edgeOpacity: 0.55,
    bones: [
      { len: 26, baseAngleDeg: 92, ampDeg: 1.7, delaySec: 0 },
      { len: 26, baseAngleDeg: 104, ampDeg: 2.1, delaySec: 0.16 },
      { len: 24, baseAngleDeg: 118, ampDeg: 2.4, delaySec: 0.34 },
      { len: 22, baseAngleDeg: 132, ampDeg: 2.8, delaySec: 0.52 },
      { len: 16, baseAngleDeg: 140, ampDeg: 3.0, delaySec: 0.7 },
    ],
    widths: [8, 9, 10, 12, 9, 0],
    innerStrokes: [
      { offset: 0, uStart: 0.08, uEnd: 0.86, width: 0.9, opacity: 0.58, color: '#C9A45C' },
    ],
    eyeSpot: { u: 0.84, rx: 6.4, ry: 4.6, color: '#789262', midColor: '#C9A45C', coreColor: '#1F1E1C' },
  },
];

const LUAN_NEAR_WING_RIBBONS: RibbonDef[] = [
  {
    id: 'luan-wn',
    root: [142, 152],
    durationSec: 4.2,
    phaseSec: -0.1,
    palette: 'luanWingNear',
    edgeWidth: 0.82,
    edgeStartU: 0.22,
    edgeOpacity: 0.65,
    bones: [
      { len: 38, baseAngleDeg: -146, ampDeg: -2.4, delaySec: 0 },
      { len: 38, baseAngleDeg: -136, ampDeg: -3.0, delaySec: 0.16 },
      { len: 34, baseAngleDeg: -124, ampDeg: -3.6, delaySec: 0.32 },
      { len: 28, baseAngleDeg: -116, ampDeg: -4.0, delaySec: 0.48 },
    ],
    widths: [18, 24, 19, 10, 0],
    leftScale: 1.45,
    rightScale: 0.52,
    innerStrokes: [
      { offset: 0.28, uStart: 0.14, uEnd: 0.86, width: 0.95, opacity: 0.62, color: '#C9A45C' },
      { offset: 0.56, uStart: 0.22, uEnd: 0.8, width: 0.8, opacity: 0.44, color: '#EDE3CC' },
      { offset: -0.18, uStart: 0.16, uEnd: 0.72, width: 0.75, opacity: 0.38, color: '#1F1E1C' },
    ],
  },
];

const LUAN_CREST_RIBBON: RibbonDef[] = [
  {
    id: 'luan-crest',
    root: [120, 88],
    durationSec: 4.1,
    phaseSec: -0.6,
    palette: 'luanCrest',
    edgeWidth: 0,
    bones: [
      { len: 22, baseAngleDeg: -30, ampDeg: 2.4, delaySec: 0 },
      { len: 22, baseAngleDeg: -38, ampDeg: 3.2, delaySec: 0.16 },
      { len: 20, baseAngleDeg: -28, ampDeg: 4.0, delaySec: 0.32 },
    ],
    widths: [3.2, 3.8, 5.2, 0],
    eyeSpot: { u: 0.86, rx: 3.4, ry: 2.6, color: '#C9A45C', coreColor: '#F5EFE0' },
  },
];

const LuanRig: React.FC<SpeciesRigProps> = ({
  ids,
  isNight,
  isSleeping,
  isBlinking,
  isExcited,
  staticPreview,
  lookOffset,
  signatureAction,
}) => {
  const headX = lookOffset.x * 4;
  const headY = lookOffset.y * 2.5;
  const headRot = lookOffset.x * 4.5;
  const perkClass = signatureAction === 'luan' ? 'anim-luan-crest-perk' : '';
  const inkLine = isNight ? 'rgba(245,239,224,0.34)' : 'rgba(66,76,80,0.44)';

  return (
    <g filter={`url(#${ids.bloom})`}>
      <ellipse
        cx="160"
        cy="176"
        rx="116"
        ry="96"
        fill={`url(#${ids.grads.nightGlow})`}
        filter={`url(#${ids.soft})`}
      />

      {/* 層 1 & 2：遠翼＋三條連續尾羽 */}
      <LiveRibbonGroup
        ribbons={LUAN_BACK_RIBBONS}
        uid={ids.uid}
        isNight={isNight}
        isExcited={isExcited}
        isSleeping={isSleeping}
        staticPreview={staticPreview}
      />

      {/* 層 3：優雅細足踏雲 */}
      <g opacity="0.9">
        <path
          d="M150 202 L154 238 M154 238 L144 246 M154 238 L154 248 M154 238 L164 244"
          stroke="#C9A45C"
          strokeWidth="2.1"
          strokeLinecap="round"
          fill="none"
        />
        <path
          d="M138 202 L132 238 M132 238 L122 246 M132 238 L132 248 M132 238 L142 244"
          stroke="#C9A45C"
          strokeWidth="2.1"
          strokeLinecap="round"
          fill="none"
        />
        <ellipse
          cx="142"
          cy="249"
          rx="36"
          ry="8"
          fill={`url(#${ids.grads.mist})`}
          opacity="0.58"
          filter={`url(#${ids.soft})`}
        />
      </g>

      {/* 層 4：一體化 S 形軀幹＋彎頸＋柔羽胸腹（無頸腹切線） */}
      <g className={staticPreview ? '' : 'rig-torso-breathe'} style={{ transformOrigin: '154px 206px' }}>
        <path
          d="M110 98 C102 122, 108 150, 122 172 C136 194, 164 206, 198 198 C202 186, 188 168, 170 154 C150 138, 134 124, 126 100 Z"
          fill={`url(#${ids.grads.bamboo})`}
        />
        {/* 羽化胸腹象牙白光暈 */}
        <g filter={`url(#${ids.softTight})`}>
          <path
            d="M114 116 C106 140, 114 166, 132 184 C146 195, 164 196, 174 190 C148 182, 132 158, 124 120 Z"
            fill={`url(#${ids.grads.fur})`}
            opacity="0.88"
          />
        </g>
        <path
          d="M110 102 C102 128, 110 156, 128 178 C142 194, 168 202, 192 196"
          fill="none"
          stroke={inkLine}
          strokeWidth="0.92"
          strokeLinecap="round"
        />
        <path
          d="M168 176 Q182 184 196 194 M160 182 Q174 190 186 196"
          fill="none"
          stroke="#C9A45C"
          strokeWidth="0.95"
          opacity="0.68"
          strokeLinecap="round"
        />
      </g>

      {/* 層 5：頭部＋金朱彎喙＋即時擺動羽冠 */}
      <g
        style={{
          transform: `translate(${headX}px, ${headY}px) rotate(${headRot}deg)`,
          transformOrigin: '118px 102px',
          transition: 'transform 0.26s cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      >
        <g className={staticPreview ? '' : 'rig-head-idle'} style={{ transformOrigin: '118px 102px' }}>
          <g className={perkClass} style={{ transformOrigin: '120px 88px' }}>
            <LiveRibbonGroup
              ribbons={LUAN_CREST_RIBBON}
              uid={ids.uid}
              isNight={isNight}
              isExcited={isExcited}
              isSleeping={isSleeping}
              staticPreview={staticPreview}
            />
          </g>
          <path
            d="M99 95 L79 105 Q90 107 101 105 Z"
            fill={`url(#${ids.grads.gold})`}
            stroke="#9D2933"
            strokeOpacity="0.58"
            strokeWidth="0.7"
          />
          {/* 鳥首自然向下融入彎頸（底部不描硬切線） */}
          <path
            d="M118 81 C132 83, 138 96, 131 110 C123 118, 108 114, 98 104 C94 94, 104 81, 118 81 Z"
            fill={`url(#${ids.grads.fur})`}
          />
          <path
            d="M100 94 C106 83, 120 81, 130 88"
            fill="none"
            stroke={inkLine}
            strokeWidth="0.88"
            strokeLinecap="round"
          />
          <SpiritEye
            cx={112}
            cy={95}
            rx={5}
            ry={3.8}
            isNight={isNight}
            isSleeping={isSleeping}
            isBlinking={isBlinking}
            lookOffset={lookOffset}
            irisColor="#789262"
            pupilColor="#1F1E1C"
            slantDeg={8}
            cinnabarTail="right"
          />
        </g>
      </g>

      {/* 層 6：近側連續羽翼（自然覆於肩側，不露轉軸） */}
      <LiveRibbonGroup
        ribbons={LUAN_NEAR_WING_RIBBONS}
        uid={ids.uid}
        isNight={isNight}
        isExcited={isExcited}
        isSleeping={isSleeping}
        staticPreview={staticPreview}
      />
    </g>
  );
};

/* ============================================================================
 *  3. 玄冥靈龜 (TortoiseRig)
 *     - 連續山嵐雲氣絲帶、連續短尾、連續可彎曲長頸
 *     - 背甲底部柔邊暗影，令四足與頭頸如同由殼影自然探出
 * ============================================================================ */

const TORTOISE_BACK_RIBBONS: RibbonDef[] = [
  {
    id: 'tortoise-mist',
    root: [142, 134],
    durationSec: 5.5,
    phaseSec: -0.7,
    palette: 'tortoiseMist',
    edgeWidth: 0,
    softBlur: true,
    bones: [
      { len: 30, baseAngleDeg: -146, ampDeg: 1.8, delaySec: 0 },
      { len: 30, baseAngleDeg: -130, ampDeg: 2.3, delaySec: 0.18 },
      { len: 28, baseAngleDeg: -102, ampDeg: 2.8, delaySec: 0.36 },
      { len: 24, baseAngleDeg: -82, ampDeg: 3.2, delaySec: 0.54 },
    ],
    widths: [14, 18, 15, 9, 0],
  },
  {
    id: 'tortoise-tail',
    root: [98, 226],
    durationSec: 4.5,
    phaseSec: -1.1,
    palette: 'tortoiseTail',
    edgeWidth: 0.65,
    edgeStartU: 0.25,
    edgeOpacity: 0.45,
    bones: [
      { len: 22, baseAngleDeg: 156, ampDeg: 2.6, delaySec: 0 },
      { len: 22, baseAngleDeg: 168, ampDeg: 3.4, delaySec: 0.18 },
      { len: 18, baseAngleDeg: 182, ampDeg: 4.0, delaySec: 0.36 },
    ],
    widths: [8.5, 6.2, 3.6, 0],
  },
];

const TORTOISE_NECK_RIBBON: RibbonDef[] = [
  {
    id: 'tortoise-neck',
    root: [198, 220],
    durationSec: 5.8,
    phaseSec: -0.3,
    palette: 'tortoiseNeck',
    edgeWidth: 0.65,
    edgeStartU: 0.26,
    edgeOpacity: 0.42,
    bones: [
      { len: 24, baseAngleDeg: -18, ampDeg: 1.2, delaySec: 0 },
      { len: 24, baseAngleDeg: -26, ampDeg: 1.4, delaySec: 0.2 },
      { len: 16, baseAngleDeg: -30, ampDeg: 1.5, delaySec: 0.4 },
    ],
    widths: [14, 13, 11.5, 10],
    tipRound: 0.6,
  },
];

const TortoiseRig: React.FC<SpeciesRigProps> = ({
  ids,
  isNight,
  isSleeping,
  isBlinking,
  isExcited,
  staticPreview,
  lookOffset,
  signatureAction,
}) => {
  const headX = lookOffset.x * 4;
  const headY = lookOffset.y * 2.5;
  const headRot = lookOffset.x * 3.8;
  const isTucking = signatureAction === 'tortoise';
  const inkLine = isNight ? 'rgba(245,239,224,0.3)' : 'rgba(31,30,28,0.42)';

  return (
    <g filter={`url(#${ids.bloom})`}>
      <ellipse
        cx="160"
        cy="196"
        rx="112"
        ry="86"
        fill={`url(#${ids.grads.nightGlow})`}
        filter={`url(#${ids.soft})`}
      />

      <LiveRibbonGroup
        ribbons={TORTOISE_BACK_RIBBONS}
        uid={ids.uid}
        isNight={isNight}
        isExcited={isExcited}
        isSleeping={isSleeping}
        staticPreview={staticPreview}
        softFilterId={ids.soft}
      />

      {/* 層 1：遠側雙足（收於殼影底下） */}
      <g
        className={staticPreview ? '' : 'rig-paw-shift'}
        style={{ transformOrigin: '204px 232px', ['--paw-dur' as string]: '6.4s', ['--paw-delay' as string]: '-1.8s', ['--paw-amp' as string]: '-2deg' } as React.CSSProperties}
      >
        <path d="M196 220 C192 238, 192 256, 200 268 C210 272, 224 270, 226 258 C226 244, 218 228, 210 218 Z" fill={`url(#${ids.grads.inkSoft})`} />
      </g>
      <g
        className={staticPreview ? '' : 'rig-paw-shift'}
        style={{ transformOrigin: '104px 232px', ['--paw-dur' as string]: '6.8s', ['--paw-amp' as string]: '2deg' } as React.CSSProperties}
      >
        <path d="M96 220 C88 238, 86 256, 94 268 C104 272, 118 270, 120 258 C122 244, 114 228, 108 218 Z" fill={`url(#${ids.grads.inkSoft})`} />
      </g>

      {/* 層 2：一體化連續伸縮頸與龜首 */}
      <g className={isTucking ? 'anim-tortoise-neck-tuck' : ''} style={{ transformOrigin: '214px 214px' }}>
        <g
          style={{
            transform: `translate(${headX}px, ${headY}px) rotate(${headRot}deg)`,
            transformOrigin: '214px 214px',
            transition: 'transform 0.28s cubic-bezier(0.16, 1, 0.3, 1)',
          }}
        >
          <g className={staticPreview ? '' : 'rig-head-idle'} style={{ transformOrigin: '214px 214px' }}>
            <LiveRibbonGroup
              ribbons={TORTOISE_NECK_RIBBON}
              uid={ids.uid}
              isNight={isNight}
              isExcited={isExcited}
              isSleeping={isSleeping}
              staticPreview={staticPreview}
            />
            {/* 龜首順滑接於頸端，不描底部切割線 */}
            <path
              d="M242 172 C258 164, 278 168, 287 184 C290 194, 280 206, 264 208 C248 210, 236 200, 238 186 Z"
              fill={`url(#${ids.grads.bamboo})`}
            />
            <path d="M244 176 C260 166, 278 170, 286 184" fill="none" stroke={inkLine} strokeWidth="0.92" strokeLinecap="round" />
            <path d="M244 196 C256 205, 274 205, 282 195 C272 207, 252 208, 244 196 Z" fill="#EDE3CC" opacity="0.72" />
            <SpiritEye cx={264} cy={183} rx={5.2} ry={4.2} isNight={isNight} isSleeping={isSleeping} isBlinking={isBlinking} lookOffset={lookOffset} irisColor="#C9A45C" pupilColor="#1F1E1C" />
            <path d="M276 196 Q282 196 286 192" fill="none" stroke="#1F1E1C" strokeWidth="1.15" strokeLinecap="round" />
          </g>
        </g>
      </g>

      {/* 層 3：腹甲、玄甲背殼＋迎客古松 */}
      <g className={staticPreview ? '' : 'rig-torso-breathe'} style={{ transformOrigin: '154px 248px' }}>
        <path
          d="M88 228 C114 246, 194 246, 220 228 C210 248, 186 252, 154 252 C122 252, 98 248, 88 228 Z"
          fill={`url(#${ids.grads.furShadow})`}
        />
        <path
          d="M80 226 C80 178, 110 150, 154 150 C198 150, 228 178, 228 226 C206 240, 102 240, 80 226 Z"
          fill={`url(#${ids.grads.ink})`}
        />
        <ellipse cx="154" cy="174" rx="48" ry="18" fill={`url(#${ids.grads.bamboo})`} opacity="0.34" filter={`url(#${ids.soft})`} />
        <path d="M112 224 C122 194, 138 180, 154 180 C170 180, 186 194, 196 224" fill="none" stroke="#C9A45C" strokeWidth="1.3" opacity="0.62" strokeLinecap="round" />
        <path d="M154 152 L154 180 M116 172 L132 194 M192 172 L176 194" fill="none" stroke="#C9A45C" strokeWidth="1.1" opacity="0.54" strokeLinecap="round" />
        {/* 柔邊殼緣高光與下方陰影 */}
        <path d="M84 224 C108 238, 200 238, 224 224" fill="none" stroke="#EDE3CC" strokeWidth="2.4" opacity="0.36" strokeLinecap="round" filter={`url(#${ids.softTight})`} />

        {/* 盤根古松（苔座自然銜接背頂） */}
        <g
          className={staticPreview ? '' : 'joint-seg'}
          style={{
            transformOrigin: '154px 160px',
            ['--joint-dur' as string]: '6.2s',
            ['--joint-amp' as string]: '2.2deg',
            ['--joint-delay' as string]: '0s',
          } as React.CSSProperties}
        >
          <path d="M122 162 Q154 146 186 162 Q154 168 122 162 Z" fill={`url(#${ids.grads.bambooDeep})`} filter={`url(#${ids.softTight})`} />
          <path d="M148 158 C144 140, 132 124, 126 110 C132 106, 144 114, 150 130 C156 114, 168 100, 182 88 C186 96, 174 118, 162 140 L162 158 Z" fill={`url(#${ids.grads.ink})`} />
          <path d="M84 112 Q100 94 120 90 Q138 86 152 106 Q134 116 112 118 Q92 118 84 112 Z" fill={`url(#${ids.grads.bambooDeep})`} />
          <path d="M148 94 Q164 70 188 66 Q210 64 220 90 Q198 104 172 104 Q152 104 148 94 Z" fill={`url(#${ids.grads.bamboo})`} />
          <path d="M116 72 Q134 46 158 44 Q178 44 184 68 Q162 80 138 80 Q120 78 116 72 Z" fill={`url(#${ids.grads.bambooDeep})`} />
        </g>
      </g>

      {/* 層 4：近側雙足（頂端羽化融於殼下陰影） */}
      <g
        className={staticPreview ? '' : 'rig-paw-shift'}
        style={{ transformOrigin: '132px 234px', ['--paw-dur' as string]: '5.8s', ['--paw-delay' as string]: '-0.8s', ['--paw-amp' as string]: '2.2deg' } as React.CSSProperties}
      >
        <path d="M122 228 C112 242, 112 260, 118 274 C128 280, 146 280, 152 268 C154 252, 148 236, 138 228 Z" fill={`url(#${ids.grads.bambooDeep})`} />
        <ellipse cx="132" cy="233" rx="14" ry="5.5" fill={`url(#${ids.grads.washShadow})`} filter={`url(#${ids.softTight})`} />
        <path d="M122 272 Q124 276 126 272 M130 274 Q132 278 134 274 M138 272 Q140 276 142 272" fill="none" stroke="#EDE3CC" strokeWidth="1.2" opacity="0.68" strokeLinecap="round" />
      </g>
      <g
        className={staticPreview ? '' : 'rig-paw-shift'}
        style={{ transformOrigin: '188px 234px', ['--paw-dur' as string]: '6.2s', ['--paw-delay' as string]: '-1.6s', ['--paw-amp' as string]: '-2.2deg' } as React.CSSProperties}
      >
        <path d="M178 228 C170 242, 170 260, 178 272 C188 278, 206 278, 212 266 C214 252, 206 236, 196 228 Z" fill={`url(#${ids.grads.bambooDeep})`} />
        <ellipse cx="192" cy="233" rx="14" ry="5.5" fill={`url(#${ids.grads.washShadow})`} filter={`url(#${ids.softTight})`} />
        <path d="M184 272 Q186 276 188 272 M192 273 Q194 277 196 273" fill="none" stroke="#EDE3CC" strokeWidth="1.2" opacity="0.68" strokeLinecap="round" />
      </g>
    </g>
  );
};

/* ============================================================================
 *  4. 墨曜麒麟 (QilinRig)
 *     - 6 骨連續筆鋒焰尾＋連續流動鬃毛＋雙龍鬚絲帶
 *     - 單一龍馬流線軀幹與弧形高揚頸背（零方塊切口、零橢圓大腿貼片）
 * ============================================================================ */

const QILIN_TAIL_RIBBON: RibbonDef[] = [
  {
    id: 'qilin-tail',
    root: [204, 188],
    durationSec: 3.9,
    phaseSec: -0.4,
    palette: 'qilinTail',
    edgeWidth: 0.65,
    edgeStartU: 0.25,
    edgeOpacity: 0.48,
    bones: [
      { len: 28, baseAngleDeg: -22, ampDeg: 1.8, delaySec: 0 },
      { len: 28, baseAngleDeg: -52, ampDeg: 2.2, delaySec: 0.14 },
      { len: 28, baseAngleDeg: -82, ampDeg: 2.6, delaySec: 0.28 },
      { len: 26, baseAngleDeg: -96, ampDeg: 3.1, delaySec: 0.42 },
      { len: 24, baseAngleDeg: -72, ampDeg: 3.6, delaySec: 0.56 },
      { len: 20, baseAngleDeg: -46, ampDeg: 4.0, delaySec: 0.7 },
    ],
    widths: [9, 10, 12, 13.5, 11, 6.5, 0],
    innerStrokes: [
      { offset: -0.25, uStart: 0.25, uEnd: 0.88, width: 0.85, opacity: 0.5, color: '#EDE3CC' },
    ],
  },
];

const QILIN_HEAD_RIBBONS: RibbonDef[] = [
  {
    id: 'qilin-mane',
    root: [130, 126],
    durationSec: 4.5,
    phaseSec: -1.3,
    palette: 'qilinMane',
    edgeWidth: 0,
    bones: [
      { len: 22, baseAngleDeg: -136, ampDeg: 2.4, delaySec: 0 },
      { len: 22, baseAngleDeg: -116, ampDeg: 3.2, delaySec: 0.16 },
      { len: 20, baseAngleDeg: -88, ampDeg: 4.0, delaySec: 0.32 },
    ],
    widths: [10, 11, 7, 0],
  },
  {
    id: 'qilin-wl',
    root: [92, 134],
    durationSec: 4.1,
    phaseSec: -0.5,
    palette: 'whisker',
    edgeWidth: 0,
    bones: [
      { len: 20, baseAngleDeg: 148, ampDeg: 2.6, delaySec: 0 },
      { len: 20, baseAngleDeg: 132, ampDeg: 3.5, delaySec: 0.16 },
      { len: 18, baseAngleDeg: 118, ampDeg: 4.2, delaySec: 0.32 },
    ],
    widths: [2.6, 2.0, 1.3, 0],
  },
  {
    id: 'qilin-wr',
    root: [96, 138],
    durationSec: 4.6,
    phaseSec: -1.8,
    palette: 'whisker',
    edgeWidth: 0,
    bones: [
      { len: 18, baseAngleDeg: 162, ampDeg: -2.2, delaySec: 0 },
      { len: 18, baseAngleDeg: 142, ampDeg: -3.2, delaySec: 0.16 },
      { len: 16, baseAngleDeg: 122, ampDeg: -3.8, delaySec: 0.32 },
    ],
    widths: [2.0, 1.6, 1.0, 0],
  },
];

const QilinRig: React.FC<SpeciesRigProps> = ({
  ids,
  isNight,
  isSleeping,
  isBlinking,
  isExcited,
  staticPreview,
  lookOffset,
  signatureAction,
}) => {
  const headX = lookOffset.x * 4.5;
  const headY = lookOffset.y * 2.5;
  const headRot = lookOffset.x * 4.5;
  const headLiftClass = signatureAction === 'qilin' ? 'anim-qilin-head-lift' : '';
  const inkLine = isNight ? 'rgba(245,239,224,0.3)' : 'rgba(66,76,80,0.44)';

  return (
    <g filter={`url(#${ids.bloom})`}>
      <ellipse
        cx="160"
        cy="182"
        rx="112"
        ry="96"
        fill={`url(#${ids.grads.nightGlow})`}
        filter={`url(#${ids.soft})`}
      />

      {/* 層 1：連續 6 骨焰尾 */}
      <LiveRibbonGroup
        ribbons={QILIN_TAIL_RIBBON}
        uid={ids.uid}
        isNight={isNight}
        isExcited={isExcited}
        isSleeping={isSleeping}
        staticPreview={staticPreview}
      />

      {/* 層 2：遠側雙腿（略壓暗） */}
      <g
        className={staticPreview ? '' : 'rig-paw-shift'}
        style={{ transformOrigin: '202px 206px', ['--paw-dur' as string]: '4.9s', ['--paw-delay' as string]: '-1.2s', ['--paw-amp' as string]: '-2.8deg' } as React.CSSProperties}
      >
        <path d="M192 198 C202 216, 212 232, 206 248 L206 266 L216 266 C220 246, 220 226, 210 198 Z" fill={`url(#${ids.grads.inkSoft})`} />
        <ellipse cx="211" cy="268" rx="8" ry="4" fill="#C9A45C" opacity="0.88" />
      </g>
      <g
        className={staticPreview ? '' : 'rig-paw-shift'}
        style={{ transformOrigin: '140px 206px', ['--paw-dur' as string]: '5.4s', ['--paw-delay' as string]: '-0.5s', ['--paw-amp' as string]: '2.8deg' } as React.CSSProperties}
      >
        <path d="M132 198 C126 220, 126 244, 128 266 L138 266 C140 244, 144 222, 148 198 Z" fill={`url(#${ids.grads.inkSoft})`} />
        <ellipse cx="133" cy="268" rx="8" ry="4" fill="#C9A45C" opacity="0.88" />
      </g>

      {/* 層 3：一體化龍馬軀幹＋彎頸＋近側前後腿（統一漸層，柔邊肌理無硬切線） */}
      <g className={staticPreview ? '' : 'rig-torso-breathe'} style={{ transformOrigin: '164px 212px' }}>
        <path
          d="M118 124 C112 148, 108 172, 112 196 C108 218, 102 244, 104 268 L116 268 C120 248, 126 228, 134 218 C148 224, 166 226, 180 224 C184 240, 184 256, 184 268 L196 268 C202 246, 206 226, 204 214 C220 202, 224 190, 218 180 C208 164, 184 166, 162 168 C148 168, 140 150, 142 126 Z"
          fill={`url(#${ids.grads.ink})`}
        />
        {/* 柔邊金暈與肩臀體積光影 */}
        <g filter={`url(#${ids.softTight})`}>
          <ellipse cx="130" cy="182" rx="14" ry="18" fill="#75878A" opacity="0.22" />
          <ellipse cx="192" cy="188" rx="16" ry="14" fill="#75878A" opacity="0.2" />
        </g>
        <path d="M132 214 C154 222, 178 222, 198 212" fill="none" stroke="#C9A45C" strokeWidth="1.3" opacity="0.68" strokeLinecap="round" />
        <path d="M142 184 Q152 192 162 182 M164 186 Q174 194 182 184 M184 190 Q194 198 202 190" fill="none" stroke="#75878A" strokeWidth="0.9" opacity="0.54" strokeLinecap="round" />
        <path d="M142 128 C140 150, 148 168, 164 168 C184 166, 208 166, 218 182" fill="none" stroke={inkLine} strokeWidth="0.9" strokeLinecap="round" />
        {/* 雙金蹄與雲氣 */}
        <path d="M108 246 C96 242, 92 232, 96 224 C100 232, 104 238, 110 242 Z" fill={`url(#${ids.grads.goldSoft})`} opacity="0.82" />
        <path d="M196 244 C208 238, 212 228, 208 220 C204 228, 200 236, 194 242 Z" fill={`url(#${ids.grads.goldSoft})`} opacity="0.78" />
        <ellipse cx="110" cy="270" rx="8.5" ry="4.5" fill="#C9A45C" />
        <ellipse cx="190" cy="270" rx="8.5" ry="4.5" fill="#C9A45C" />
      </g>

      {/* 層 4：龍首＋連續鬃毛＋雙龍鬚＋金角 */}
      <g className={headLiftClass} style={{ transformOrigin: '126px 138px' }}>
        <g
          style={{
            transform: `translate(${headX}px, ${headY}px) rotate(${headRot}deg)`,
            transformOrigin: '126px 138px',
            transition: 'transform 0.26s cubic-bezier(0.16, 1, 0.3, 1)',
          }}
        >
          <g className={staticPreview ? '' : 'rig-head-idle'} style={{ transformOrigin: '126px 138px' }}>
            <path d="M132 108 C134 90, 140 76, 150 64 C144 82, 140 96, 138 110 Z" fill={`url(#${ids.grads.gold})`} />
            <LiveRibbonGroup
              ribbons={QILIN_HEAD_RIBBONS}
              uid={ids.uid}
              isNight={isNight}
              isExcited={isExcited}
              isSleeping={isSleeping}
              staticPreview={staticPreview}
            />
            <path d="M118 106 C112 86, 108 68, 98 56 C108 62, 116 76, 122 92 C126 78, 130 68, 138 60 C134 74, 128 92, 124 108 Z" fill={`url(#${ids.grads.gold})`} />
            <path
              d="M128 102 C144 108, 150 124, 140 138 C126 148, 104 148, 86 140 C78 134, 82 120, 94 114 C108 104, 118 100, 128 102 Z"
              fill={`url(#${ids.grads.ink})`}
            />
            <path d="M88 138 Q106 144 128 140" fill="none" stroke="#C9A45C" strokeWidth="1.3" opacity="0.76" strokeLinecap="round" />
            <SpiritEye
              cx={114}
              cy={124}
              rx={5.8}
              ry={4}
              isNight={isNight}
              isSleeping={isSleeping}
              isBlinking={isBlinking}
              lookOffset={lookOffset}
              irisColor="#C9A45C"
              pupilColor="#9D2933"
              slantDeg={-10}
              cinnabarTail="right"
            />
            <ellipse cx="92" cy="126" rx="2.4" ry="1.8" fill="#EDE3CC" opacity="0.86" />
          </g>
        </g>
      </g>

      <g opacity="0.54" filter={`url(#${ids.soft})`}>
        <ellipse cx="160" cy="276" rx="84" ry="12" fill={`url(#${ids.grads.mist})`} />
      </g>
    </g>
  );
};

export const AdultSpeciesRig: React.FC<SpeciesRigProps & { form: 'fox' | 'luan' | 'tortoise' | 'qilin' }> = ({
  form,
  ...rest
}) => {
  switch (form) {
    case 'fox':
      return <FoxRig {...rest} />;
    case 'luan':
      return <LuanRig {...rest} />;
    case 'tortoise':
      return <TortoiseRig {...rest} />;
    case 'qilin':
      return <QilinRig {...rest} />;
  }
};
