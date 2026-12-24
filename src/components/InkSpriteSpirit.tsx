/**
 * InkSpriteSpirit.tsx — 墨靈七形態的逐格水墨動畫（v2）
 * 每隻 = 靜態底圖 + 只含會動區塊的逐格圖（尾巴、耳朵、尾翎、鬃毛、捲尖……）。
 * 逐格是事先用「平滑變形」算好的，身體和臉不會被帶動，也不會有接縫。
 * 素材：public/spirits/*.webp。請原樣使用，不要改座標、格數或動畫數值。
 */
import React, { useEffect } from 'react';
import { AdultForm, PetStage } from '../types';

interface Part { id: string; x: number; y: number; w: number; h: number; cols: number; img: string }
interface SpriteSpec { w: number; h: number; n: number; dur: number; base: string; sleep: string; closed: string | null; parts: Part[]; body: string | null }
export type SpriteKey = AdultForm | 'drop' | 'young' | 'youth';

export const INK_SPRITE_SPEC: Record<SpriteKey, SpriteSpec> = {"fox":{"w":256,"h":280,"n":40,"dur":4.0,"base":"fox_base.webp","sleep":"fox_sleep.webp","closed":"fox_closed.webp","parts":[{"id":"tail_earR","x":95,"y":14,"w":155,"h":237,"cols":26,"img":"fox_tail_earR.webp"},{"id":"earL","x":16,"y":15,"w":63,"h":88,"cols":40,"img":"fox_earL.webp"}],"body":null},"luan":{"w":288,"h":280,"n":40,"dur":4.0,"base":"luan_base.webp","sleep":"luan_sleep.webp","closed":"luan_closed.webp","parts":[{"id":"tail_wing_crest","x":50,"y":8,"w":221,"h":261,"cols":18,"img":"luan_tail_wing_crest.webp"}],"body":null},"tortoise":{"w":295,"h":280,"n":40,"dur":4.0,"base":"tortoise_base.webp","sleep":"tortoise_sleep.webp","closed":null,"parts":[{"id":"pine","x":141,"y":16,"w":95,"h":105,"cols":40,"img":"tortoise_pine.webp"},{"id":"head","x":16,"y":75,"w":113,"h":110,"cols":36,"img":"tortoise_head.webp"}],"body":null},"qilin":{"w":285,"h":280,"n":40,"dur":4.0,"base":"qilin_base.webp","sleep":"qilin_sleep.webp","closed":"qilin_closed.webp","parts":[{"id":"tail","x":196,"y":146,"w":72,"h":79,"cols":40,"img":"qilin_tail.webp"},{"id":"mane","x":133,"y":21,"w":51,"h":128,"cols":40,"img":"qilin_mane.webp"}],"body":null},"drop":{"w":249,"h":280,"n":40,"dur":4.0,"base":"drop_base.webp","sleep":"drop_sleep.webp","closed":"drop_closed.webp","parts":[{"id":"curl","x":97,"y":23,"w":92,"h":67,"cols":40,"img":"drop_curl.webp"}],"body":"bounce"},"young":{"w":218,"h":280,"n":40,"dur":4.0,"base":"young_base.webp","sleep":"young_sleep.webp","closed":"young_closed.webp","parts":[{"id":"curl","x":87,"y":20,"w":78,"h":57,"cols":40,"img":"young_curl.webp"}],"body":null},"youth":{"w":258,"h":280,"n":40,"dur":4.0,"base":"youth_base.webp","sleep":"youth_sleep.webp","closed":"youth_closed.webp","parts":[{"id":"curl","x":70,"y":18,"w":70,"h":53,"cols":40,"img":"youth_curl.webp"},{"id":"tail","x":188,"y":109,"w":51,"h":57,"cols":40,"img":"youth_tail.webp"}],"body":null}} as Record<SpriteKey, SpriteSpec>;

/** 階段＋成靈 → 動畫鍵名 */
export function spriteKeyFor(stage: PetStage, adultForm: AdultForm | null): SpriteKey {
  if (stage === 'adult' && adultForm) return adultForm;
  if (stage === 'drop') return 'drop';
  if (stage === 'young') return 'young';
  return 'youth';
}

function buildCSS(): string {
  let css = `
.isp{position:relative;width:100%;height:100%;display:flex;align-items:flex-end;justify-content:center}
.isp-body{position:relative;transform-origin:50% 100%;animation:isp-breathe 3.6s ease-in-out infinite}
.isp-body>img,.isp-body>.isp-part{position:absolute;pointer-events:none;user-select:none}
.isp-body>img{inset:0;width:100%;height:100%}
.isp-part{background-repeat:no-repeat}
.isp-body>img.isp-closed{opacity:0;animation:isp-blink 4.6s linear infinite}
.isp-body>img.isp-sleep{display:none}
.isp.excited .isp-part{animation-duration:2s!important}
.isp.excited .isp-body{animation-duration:1.6s}
.isp.sleeping .isp-body{animation:isp-breathe 6s ease-in-out infinite}
.isp.sleeping .isp-body>*{display:none}
.isp.sleeping .isp-body>img.isp-sleep{display:block}
.isp.static *{animation:none!important}
.isp.night .isp-body{filter:drop-shadow(0 0 1px rgba(255,214,160,.22))}
.isp.low .isp-body{filter:saturate(.6) brightness(.96)}
.isp-body.bounce{animation:isp-bounce 2.2s ease-in-out infinite}
.isp.excited .isp-body.bounce{animation-duration:.9s}
@keyframes isp-breathe{0%,100%{transform:scale(1,1)}50%{transform:scale(1.012,1.022)}}
@keyframes isp-bounce{0%,100%{transform:translateY(0) scale(1.04,.96)}12%{transform:translateY(0) scale(1,1)}45%{transform:translateY(-7%) scale(.97,1.03)}75%{transform:translateY(0) scale(1.05,.95)}88%{transform:translateY(0) scale(.99,1.01)}}
@keyframes isp-blink{0%,93.5%,98.5%,100%{opacity:0}94.5%,97.5%{opacity:1}}
@media (prefers-reduced-motion:reduce){.isp *{animation:none!important}}`;
  for (const k of Object.keys(INK_SPRITE_SPEC) as SpriteKey[]) {
    const S = INK_SPRITE_SPEC[k];
    for (const p of S.parts) {
      const rows = Math.ceil(S.n / p.cols);
      let kf = '';
      for (let f = 0; f < S.n; f++) {
        const c = f % p.cols, r = Math.floor(f / p.cols);
        const x = p.cols > 1 ? (c / (p.cols - 1)) * 100 : 0;
        const y = rows > 1 ? (r / (rows - 1)) * 100 : 0;
        kf += `${((f / S.n) * 100).toFixed(3)}%{background-position:${x.toFixed(4)}% ${y.toFixed(4)}%}`;
      }
      css += `@keyframes isp-${k}-${p.id}{${kf}}`;
    }
  }
  return css;
}

function useInkSpriteCSS() {
  useEffect(() => {
    if (document.getElementById('ink-sprite-css')) return;
    const s = document.createElement('style');
    s.id = 'ink-sprite-css';
    s.textContent = buildCSS();
    document.head.appendChild(s);
  }, []);
}

const pct = (v: number, t: number) => `${((v / t) * 100).toFixed(3)}%`;

interface Props {
  spriteKey: SpriteKey;
  isNight?: boolean;
  isSleeping?: boolean;
  isExcited?: boolean;
  isLowStat?: boolean;
  staticPreview?: boolean;
  /** 素材資料夾，預設 /spirits/ */
  assetBase?: string;
}

export const InkSpriteSpirit: React.FC<Props> = ({
  spriteKey, isNight = false, isSleeping = false, isExcited = false, isLowStat = false, staticPreview = false,
  assetBase = `${import.meta.env.BASE_URL}spirits/`,
}) => {
  useInkSpriteCSS();
  const S = INK_SPRITE_SPEC[spriteKey];
  if (!S) return null;
  const cls = ['isp', isExcited && 'excited', isSleeping && 'sleeping', staticPreview && 'static', isNight && 'night', isLowStat && 'low']
    .filter(Boolean).join(' ');
  return (
    <div className={cls}>
      <div className={`isp-body${S.body ? ' ' + S.body : ''}`} style={{ aspectRatio: `${S.w} / ${S.h}`, height: '100%', maxWidth: '100%' }}>
        <img src={assetBase + S.base} alt="" draggable={false} />
        {S.parts.map(p => {
          const rows = Math.ceil(S.n / p.cols);
          return (
            <div
              key={p.id}
              className="isp-part"
              style={{
                left: pct(p.x, S.w), top: pct(p.y, S.h), width: pct(p.w, S.w), height: pct(p.h, S.h),
                backgroundImage: `url(${assetBase}${p.img})`,
                backgroundSize: `${p.cols * 100}% ${rows * 100}%`,
                backgroundPosition: '0 0',
                animation: `isp-${spriteKey}-${p.id} ${S.dur}s steps(1,end) infinite`,
              }}
            />
          );
        })}
        {S.closed && <img className="isp-closed" src={assetBase + S.closed} alt="" draggable={false} />}
        <img className="isp-sleep" src={assetBase + S.sleep} alt="" draggable={false} />
      </div>
    </div>
  );
};
