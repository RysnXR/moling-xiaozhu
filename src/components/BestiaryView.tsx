import React, { useEffect, useRef, useState } from 'react';
import { FORM_INFO, formatDateZh } from '../constants';
import { SPIRIT_ASSETS } from '../spiritAssets';
import { AdultForm, PetState } from '../types';
import { soundEngine } from '../utils/soundEngine';
import { FadePresence } from './FadePresence';
import { InkSpirit } from './InkSpirit';
import { LayeredSpiritStage } from './LayeredSpiritStage';
import { ScrollFrame } from './ScrollFrame';

interface BestiaryViewProps {
  pet: PetState;
  isNight: boolean;
  onArchiveCurrent: () => void;
  onBackToStudy: () => void;
}

const FORM_KEYS: AdultForm[] = ['luan', 'tortoise', 'qilin', 'fox'];

const FORM_ACTION_LABEL: Record<AdultForm, string> = {
  luan: '抖羽',
  tortoise: '縮頭探出',
  qilin: '躍動',
  fox: '搖尾',
};

export const BestiaryView: React.FC<BestiaryViewProps> = ({
  pet,
  isNight,
  onArchiveCurrent,
  onBackToStudy,
}) => {
  const [confirmArchive, setConfirmArchive] = useState(false);
  const [activeAction, setActiveAction] = useState<{ form: AdultForm; key: number } | null>(null);
  const [cardGaze, setCardGaze] = useState<Partial<Record<AdultForm, { x: number; y: number }>>>({});
  const actionTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (actionTimerRef.current) window.clearTimeout(actionTimerRef.current);
    };
  }, []);

  const unlockedSet = new Set<AdultForm>(pet.archive.map((e) => e.form));
  if (pet.stage === 'adult' && pet.adultForm) {
    unlockedSet.add(pet.adultForm);
  }

  const triggerFormAction = (form: AdultForm) => {
    if (!unlockedSet.has(form)) return;
    soundEngine.unlock();
    if (form === 'luan') soundEngine.playStudySound('qin');
    else if (form === 'tortoise') soundEngine.playStudySound('qi');
    else if (form === 'qilin') soundEngine.playStudySound('shu');
    else soundEngine.playBrushRustle();

    setActiveAction({ form, key: Date.now() });
    if (actionTimerRef.current) window.clearTimeout(actionTimerRef.current);
    actionTimerRef.current = window.setTimeout(() => {
      setActiveAction(null);
    }, 1500);
  };

  const primaryText = isNight ? '#F5EFE0' : '#1F1E1C';
  const mutedText = isNight ? '#75878A' : '#424C50';

  return (
    <div className="space-y-6 anim-fade-in">
      {/* Header scroll banner */}
      <ScrollFrame isNight={isNight} highlight>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-3">
              <span className="seal-stamp px-1.5 py-0.5 text-xs rounded-[1px]">譜</span>
              <h1 className="text-xl font-display font-semibold tracking-[0.16em]" style={{ color: primaryText }}>
                墨靈譜
              </h1>
              <span className="text-xs tabular-nums" style={{ color: mutedText }}>
                收錄 {unlockedSet.size} / 4 瑞象
              </span>
            </div>
            <p className="text-sm leading-relaxed" style={{ color: mutedText }}>
              每尊瑞象皆以多節點水墨骨架構成，會隨視線輕轉與呼吸搖曳；點擊已成靈獸可觸發專屬骨架動態。
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {pet.stage === 'adult' && pet.adultForm && (
              <button
                type="button"
                onClick={() => setConfirmArchive(true)}
                className="seal-btn-solid px-4 min-h-[44px] rounded-[2px] text-sm cursor-pointer whitespace-nowrap"
              >
                歸卷重養
              </button>
            )}
            <button
              type="button"
              onClick={onBackToStudy}
              className="seal-btn px-4 min-h-[44px] rounded-[2px] text-sm cursor-pointer whitespace-nowrap"
            >
              回書齋
            </button>
          </div>
        </div>
      </ScrollFrame>

      {/* Confirm archive modal (kept mounted via FadePresence) */}
      <FadePresence
        open={confirmArchive && Boolean(pet.adultForm)}
        variant="fade"
        className="fixed inset-0 z-50 flex items-center justify-center p-4"
        style={{ backgroundColor: 'rgba(42, 47, 58, 0.72)' }}
        role="dialog"
        aria-modal={confirmArchive}
        aria-label="確認歸卷"
        onClick={() => setConfirmArchive(false)}
      >
        <div
          className={`w-full max-w-sm fade-presence fade-presence--scale ${
            confirmArchive ? 'is-active' : ''
          }`}
          onClick={(e) => e.stopPropagation()}
        >
          <ScrollFrame isNight={isNight} highlight>
            <div className="space-y-4 p-2">
              <div className="flex items-center gap-2">
                <span className="seal-stamp px-1.5 py-0.5 text-xs rounded-[1px]">封</span>
                <h2 className="text-lg font-display font-semibold" style={{ color: primaryText }}>
                  將「{pet.name}」收入墨靈譜？
                </h2>
              </div>
              <p className="text-sm leading-relaxed" style={{ color: mutedText }}>
                「{pet.name}」將以
                <span style={{ color: '#C9A45C' }}>
                  {' '}
                  {pet.adultForm ? SPIRIT_ASSETS[pet.adultForm].fullTitle : ''}{' '}
                </span>
                之姿長留卷軸；硯台將再落一點新墨，啟始下一段修行。
              </p>
              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setConfirmArchive(false)}
                  className="px-4 min-h-[44px] rounded-[2px] text-sm cursor-pointer"
                  style={{
                    border: `1px solid ${isNight ? 'rgba(117, 135, 138, 0.35)' : 'rgba(66, 76, 80, 0.3)'}`,
                    color: mutedText,
                  }}
                >
                  暫緩
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmArchive(false);
                    onArchiveCurrent();
                  }}
                  className="seal-btn-solid px-5 min-h-[44px] rounded-[2px] text-sm cursor-pointer"
                >
                  確定歸卷
                </button>
              </div>
            </div>
          </ScrollFrame>
        </div>
      </FadePresence>

      {/* Four layered scroll cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {FORM_KEYS.map((formKey) => {
          const info = FORM_INFO[formKey];
          const asset = SPIRIT_ASSETS[formKey];
          const unlocked = unlockedSet.has(formKey);
          const count = pet.archive.filter((e) => e.form === formKey).length;
          const isActing = activeAction?.form === formKey;

          return (
            <div
              key={formKey}
              role={unlocked ? 'button' : undefined}
              tabIndex={unlocked ? 0 : undefined}
              aria-label={unlocked ? `互動：讓${asset.fullTitle}${FORM_ACTION_LABEL[formKey]}` : `${asset.fullTitle}尚未養成`}
              onClick={unlocked ? () => triggerFormAction(formKey) : undefined}
              onPointerMove={
                unlocked
                  ? (e) => {
                      const rect = e.currentTarget.getBoundingClientRect();
                      const nx = Math.max(-1, Math.min(1, ((e.clientX - rect.left) / rect.width - 0.5) * 2));
                      const ny = Math.max(-1, Math.min(1, ((e.clientY - rect.top) / rect.height - 0.45) * 2));
                      setCardGaze((prev) => ({ ...prev, [formKey]: { x: nx, y: ny } }));
                    }
                  : undefined
              }
              onPointerLeave={
                unlocked
                  ? () => setCardGaze((prev) => ({ ...prev, [formKey]: { x: 0, y: 0 } }))
                  : undefined
              }
              onKeyDown={
                unlocked
                  ? (e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        triggerFormAction(formKey);
                      }
                    }
                  : undefined
              }
              className={`group flex flex-col gap-2.5 transition-transform duration-300 ${
                unlocked ? 'cursor-pointer hover:-translate-y-1 active:scale-[0.98]' : ''
              }`}
            >
              {/* Layered 3-depth scroll showcase for each beast */}
              <LayeredSpiritStage
                isNight={isNight}
                density="card"
                splashKey={isActing ? activeAction.key : 0}
                className="w-full aspect-[4/5]"
                overlayUI={
                  <>
                    {/* Top-left plaque: e.g. 「煙嵐雲狐・成靈」 */}
                    <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
                      <span
                        className="text-[11px] font-display tracking-[0.14em] px-2 py-0.5 rounded-[1px]"
                        style={{
                          backgroundColor: isNight ? 'rgba(42, 47, 58, 0.78)' : 'rgba(245, 239, 224, 0.86)',
                          border: `1px solid ${unlocked ? 'rgba(201, 164, 92, 0.75)' : 'rgba(117, 135, 138, 0.4)'}`,
                          color: unlocked ? (isNight ? '#F5EFE0' : '#1F1E1C') : mutedText,
                        }}
                      >
                        {asset.fullTitle}・{unlocked ? '成靈' : '未成'}
                      </span>

                      <span
                        className="seal-stamp px-1.5 py-0.5 text-[11px] rounded-[1px] shrink-0 transition-opacity duration-[450ms]"
                        style={{ opacity: unlocked ? 1 : 0 }}
                        aria-hidden={!unlocked}
                      >
                        {info.seal}
                      </span>
                    </div>

                    {/* Uncollected single small question-mark seal */}
                    <span
                      className="seal-stamp absolute bottom-3 right-3 w-7 h-7 text-xs flex items-center justify-center rounded-[1px] transition-all duration-[450ms]"
                      style={{
                        backgroundColor: isNight ? 'rgba(42, 47, 58, 0.88)' : 'rgba(245, 239, 224, 0.94)',
                        opacity: unlocked ? 0 : 1,
                        transform: unlocked ? 'scale(0.8)' : 'scale(1)',
                      }}
                      aria-hidden="true"
                    >
                      ？
                    </span>
                  </>
                }
              >
                <div className="w-full h-full flex items-center justify-center pt-6 pb-2 transition-transform duration-300 group-hover:scale-[1.04]">
                  <InkSpirit
                    stage="adult"
                    adultForm={formKey}
                    isNight={isNight}
                    isSleeping={false}
                    isLowStat={false}
                    isMusicPlaying={false}
                    isExcited={isActing}
                    lookOffset={cardGaze[formKey] ?? { x: 0, y: 0 }}
                    silhouette={!unlocked}
                    signatureAction={isActing ? formKey : null}
                    signatureKey={isActing ? activeAction.key : 0}
                    size={212}
                  />
                </div>
              </LayeredSpiritStage>

              {/* Quiet caption beneath the scroll frame */}
              <div className="px-1 space-y-1 text-center">
                <div className="text-xs font-display tracking-[0.12em]" style={{ color: mutedText }}>
                  {info.artLabel}藝 · {info.title}
                </div>
                <p className="text-xs leading-relaxed" style={{ color: mutedText }}>
                  {unlocked ? info.desc : `空白宣紙僅留殘墨；多修習「${info.artLabel}」之道待成靈顯身。`}
                </p>
                {unlocked && (
                  <p className="text-[11px] font-display tracking-wider pt-0.5" style={{ color: '#C9A45C' }}>
                    {count > 0 ? `已歸卷 ${count} 次 · ` : ''}輕點{FORM_ACTION_LABEL[formKey]}
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Archive scroll history */}
      <ScrollFrame isNight={isNight}>
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="seal-stamp px-1.5 py-0.5 text-[11px] rounded-[1px]">錄</span>
              <h2 className="text-base font-display font-semibold tracking-[0.14em]" style={{ color: primaryText }}>
                歸卷錄
              </h2>
            </div>
            <span className="text-xs tabular-nums" style={{ color: mutedText }}>
              共 {pet.archive.length} 卷
            </span>
          </div>

          {pet.archive.length === 0 ? (
            <p className="text-sm py-4 text-center" style={{ color: mutedText }}>
              尚未有歸卷的靈獸。悉心照料並修習琴棋書畫，待其成靈後即可留墨入譜。
            </p>
          ) : (
            <div className="divide-y" style={{ borderColor: isNight ? 'rgba(117, 135, 138, 0.16)' : 'rgba(66, 76, 80, 0.16)' }}>
              {pet.archive.map((entry) => {
                const info = FORM_INFO[entry.form];
                return (
                  <div
                    key={entry.id}
                    className="py-3 flex flex-wrap items-center justify-between gap-2 text-sm"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="seal-stamp px-1.5 py-0.5 text-xs rounded-[1px] shrink-0">
                        {info.seal}
                      </span>
                      <div className="min-w-0">
                        <div className="font-display font-medium truncate" style={{ color: primaryText }}>
                          {entry.name} · {SPIRIT_ASSETS[entry.form].fullTitle}
                        </div>
                        <div className="text-xs tabular-nums" style={{ color: mutedText }}>
                          琴 {entry.studyCounts.qin} · 棋 {entry.studyCounts.qi} · 書 {entry.studyCounts.shu} · 畫 {entry.studyCounts.hua}
                        </div>
                      </div>
                    </div>
                    <div className="text-xs tabular-nums" style={{ color: mutedText }}>
                      {formatDateZh(entry.archivedAt)}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </ScrollFrame>
    </div>
  );
};
