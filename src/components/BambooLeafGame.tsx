import React, { useCallback, useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { AdultForm, PetStage } from '../types';
import { soundEngine } from '../utils/soundEngine';
import { FadePresence } from './FadePresence';
import { InkSpirit } from './InkSpirit';

interface BambooLeafGameProps {
  stage: PetStage;
  adultForm: AdultForm | null;
  petName: string;
  isNight: boolean;
  onFinish: (result: { score: number; caught: number; moodGain: number; spiritGain: number; expGain: number }) => void;
  onClose: () => void;
}

interface Leaf {
  id: number;
  x: number; // % 6-94
  y: number; // px
  speed: number;
  swayAmp: number;
  swayFreq: number;
  phase: number;
  rot: number;
  golden: boolean;
  caught: boolean;
}

const GAME_DURATION = 30;
const FIELD_HEIGHT = 380;

export const BambooLeafGame: React.FC<BambooLeafGameProps> = ({
  stage,
  adultForm,
  petName,
  isNight,
  onFinish,
  onClose,
}) => {
  const fieldRef = useRef<HTMLDivElement | null>(null);
  const [timeLeft, setTimeLeft] = useState(GAME_DURATION);
  const [score, setScore] = useState(0);
  const [caughtCount, setCaughtCount] = useState(0);
  const [playerX, setPlayerX] = useState(50);
  const [facingLeft, setFacingLeft] = useState(false);
  const [leaves, setLeaves] = useState<Leaf[]>([]);
  const [finished, setFinished] = useState(false);
  const [burstText, setBurstText] = useState<{ id: number; x: number; y: number; text: string } | null>(null);

  const playerXRef = useRef(50);
  const leavesRef = useRef<Leaf[]>([]);
  const scoreRef = useRef(0);
  const caughtRef = useRef(0);
  const nextLeafIdRef = useRef(1);
  const finishedRef = useRef(false);
  const keysRef = useRef<{ left: boolean; right: boolean }>({ left: false, right: false });
  const lastSpawnRef = useRef(0);
  const lastFrameRef = useRef<number | null>(null);
  const resultReportedRef = useRef(false);

  const movePlayerTo = useCallback((nextX: number) => {
    const clamped = Math.max(10, Math.min(90, nextX));
    if (Math.abs(clamped - playerXRef.current) > 0.2) {
      setFacingLeft(clamped < playerXRef.current);
    }
    playerXRef.current = clamped;
    setPlayerX(clamped);
  }, []);

  // Keyboard support
  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keysRef.current.left = true;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keysRef.current.right = true;
      if (e.key === 'Escape') onClose();
    };
    const onUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keysRef.current.left = false;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keysRef.current.right = false;
    };
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
    };
  }, [onClose]);

  // Countdown timer
  useEffect(() => {
    if (finished) return;
    const interval = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          finishedRef.current = true;
          setFinished(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [finished]);

  // Main game animation loop
  useEffect(() => {
    if (finished) return;
    let raf = 0;

    const tick = (now: number) => {
      if (finishedRef.current) return;
      if (lastFrameRef.current === null) lastFrameRef.current = now;
      const dt = Math.min(0.05, (now - lastFrameRef.current) / 1000);
      lastFrameRef.current = now;

      // Keyboard movement
      if (keysRef.current.left) movePlayerTo(playerXRef.current - dt * 78);
      if (keysRef.current.right) movePlayerTo(playerXRef.current + dt * 78);

      // Spawn bamboo leaves periodically
      if (now - lastSpawnRef.current > 680) {
        lastSpawnRef.current = now;
        const golden = Math.random() < 0.2;
        leavesRef.current.push({
          id: nextLeafIdRef.current++,
          x: 10 + Math.random() * 80,
          y: -26,
          speed: (golden ? 118 : 88) + Math.random() * 44,
          swayAmp: 3.5 + Math.random() * 4.5,
          swayFreq: 1.5 + Math.random() * 1.6,
          phase: Math.random() * Math.PI * 2,
          rot: (Math.random() - 0.5) * 40,
          golden,
          caught: false,
        });
      }

      // Move leaves & check catch collision
      const nextLeaves: Leaf[] = [];
      for (const leaf of leavesRef.current) {
        if (leaf.caught) continue;
        leaf.y += leaf.speed * dt;
        const visualX = leaf.x + Math.sin(now / 1000 * leaf.swayFreq + leaf.phase) * leaf.swayAmp;

        // Catch hitbox near bottom where InkSpirit floats
        if (leaf.y >= FIELD_HEIGHT - 115 && leaf.y <= FIELD_HEIGHT - 28 && Math.abs(visualX - playerXRef.current) < 12.5) {
          leaf.caught = true;
          const pts = leaf.golden ? 3 : 1;
          scoreRef.current += pts;
          caughtRef.current += 1;
          setScore(scoreRef.current);
          setCaughtCount(caughtRef.current);
          setBurstText({
            id: leaf.id,
            x: visualX,
            y: leaf.y,
            text: leaf.golden ? '+3 金葉' : '+1',
          });
          soundEngine.playLeafCatch();
          continue;
        }
        if (leaf.y < FIELD_HEIGHT + 30) {
          nextLeaves.push(leaf);
        }
      }
      leavesRef.current = nextLeaves;
      setLeaves([...nextLeaves]);

      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [finished, movePlayerTo]);

  // Report reward summary once finished
  const moodGain = Math.min(30, 8 + Math.round(score * 0.9));
  const spiritGain = Math.min(28, 6 + Math.round(score * 0.8));
  const expGain = Math.min(45, 10 + Math.round(score * 1.1));

  useEffect(() => {
    if (finished && !resultReportedRef.current) {
      resultReportedRef.current = true;
      soundEngine.playGuqinHarmonic();
      onFinish({
        score: scoreRef.current,
        caught: caughtRef.current,
        moodGain,
        spiritGain,
        expGain,
      });
    }
  }, [finished, moodGain, spiritGain, expGain, onFinish]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (finished) return;
    const rect = fieldRef.current?.getBoundingClientRect();
    if (!rect) return;
    const pct = ((e.clientX - rect.left) / rect.width) * 100;
    movePlayerTo(pct);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(42, 47, 58, 0.72)' }}
      role="dialog"
      aria-modal="true"
      aria-label="接竹葉小遊戲"
    >
      <div
        className="w-full max-w-lg rounded-2xl overflow-hidden anim-fade-in"
        style={{
          backgroundColor: isNight ? '#2A2F3A' : '#F5EFE0',
          border: isNight ? '1px solid rgba(117, 135, 138, 0.28)' : '1px solid #75878A',
          color: isNight ? '#F5EFE0' : '#1F1E1C',
        }}
      >
        {/* Top bar */}
        <div
          className="flex items-center justify-between px-4 py-3 border-b"
          style={{ borderColor: isNight ? 'rgba(117, 135, 138, 0.2)' : 'rgba(117, 135, 138, 0.55)' }}
        >
          <div className="flex items-center gap-3">
            <h2 className="text-base font-display font-semibold tracking-wide">接竹葉</h2>
            <span className="text-xs tabular-nums" style={{ color: isNight ? '#75878A' : '#424C50' }}>
              剩餘 {timeLeft} 秒 · 得分 {score}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="結束小遊戲"
            className="w-9 h-9 flex items-center justify-center rounded-lg cursor-pointer transition-colors"
            style={{ color: isNight ? '#EDE3CC' : '#424C50' }}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Game playfield */}
        <div
          ref={fieldRef}
          onPointerDown={handlePointerMove}
          onPointerMove={(e) => {
            if (e.buttons > 0 || e.pointerType === 'touch' || e.pointerType === 'mouse') {
              handlePointerMove(e);
            }
          }}
          className={`relative w-full overflow-hidden touch-none select-none cursor-crosshair ${isNight ? 'night-grain' : 'paper-grain'}`}
          style={{ height: FIELD_HEIGHT }}
        >
          {/* Hint strip */}
          {!finished && (
            <div
              className="absolute top-3 left-1/2 -translate-x-1/2 text-xs pointer-events-none whitespace-nowrap"
              style={{ color: isNight ? 'rgba(245, 239, 224, 0.55)' : '#424C50' }}
            >
              左右拖曳或按方向鍵移動{petName}接葉
            </div>
          )}

          {/* Falling bamboo leaves */}
          {leaves.map((leaf) => {
            const visualX =
              leaf.x + Math.sin((performance.now() / 1000) * leaf.swayFreq + leaf.phase) * leaf.swayAmp;
            return (
              <div
                key={leaf.id}
                className="absolute pointer-events-none"
                style={{
                  left: `${visualX}%`,
                  top: `${leaf.y}px`,
                  transform: `translate(-50%, -50%) rotate(${leaf.rot}deg)`,
                }}
              >
                <svg viewBox="0 0 36 16" className="w-8 h-4" aria-hidden="true">
                  <path
                    d="M2 8 Q16 0 34 8 Q16 16 2 8 Z"
                    fill={leaf.golden ? '#C9A45C' : isNight ? '#789262' : '#789262'}
                    opacity={leaf.golden ? 0.96 : 0.88}
                  />
                  <line
                    x1="5"
                    y1="8"
                    x2="31"
                    y2="8"
                    stroke={leaf.golden ? '#F5EFE0' : '#EDE3CC'}
                    strokeWidth="0.9"
                    opacity="0.6"
                  />
                </svg>
              </div>
            );
          })}

          {/* Catch burst */}
          {burstText && (
            <div
              key={burstText.id}
              className="absolute pointer-events-none text-xs font-medium anim-float-up whitespace-nowrap"
              style={{
                left: `${burstText.x}%`,
                top: `${burstText.y}px`,
                color: burstText.text.includes('金') ? '#C9A45C' : '#789262',
                transform: 'translate(-50%, -50%)',
              }}
            >
              {burstText.text}
            </div>
          )}

          {/* Player Ink Spirit */}
          <div
            className="absolute bottom-3 pointer-events-none"
            style={{
              left: `${playerX}%`,
              transform: 'translateX(-50%)',
            }}
          >
            <InkSpirit
              stage={stage}
              adultForm={adultForm}
              isNight={isNight}
              isSleeping={false}
              isLowStat={false}
              isMusicPlaying={false}
              facingLeft={facingLeft}
              size={108}
            />
          </div>

          {/* Summary overlay when finished (kept mounted via FadePresence) */}
          <FadePresence
            open={finished}
            variant="fade"
            className="absolute inset-0 flex items-center justify-center p-6"
            style={{ backgroundColor: isNight ? 'rgba(42, 47, 58, 0.86)' : 'rgba(245, 239, 224, 0.92)' }}
          >
            <div
              className={`w-full max-w-xs rounded-xl p-6 text-center space-y-4 fade-presence fade-presence--scale ${
                finished ? 'is-active' : ''
              }`}
              style={{
                backgroundColor: isNight ? 'rgba(245, 239, 224, 0.06)' : '#EDE3CC',
                border: isNight ? '1px solid rgba(201, 164, 92, 0.45)' : '1px solid rgba(201, 164, 92, 0.6)',
              }}
            >
              <div className="seal-stamp inline-block px-2 py-0.5 text-xs rounded-sm">結算</div>
              <p className="text-2xl font-display font-semibold tabular-nums">得分 {score}</p>
              <p className="text-xs" style={{ color: isNight ? '#75878A' : '#424C50' }}>
                共接住 {caughtCount} 片竹葉
              </p>
              <div className="flex items-center justify-center gap-3 text-xs tabular-nums">
                <span style={{ color: '#789262' }}>心情 +{moodGain}</span>
                <span>·</span>
                <span style={{ color: '#789262' }}>靈氣 +{spiritGain}</span>
                <span>·</span>
                <span style={{ color: '#C9A45C' }}>修為 +{expGain}</span>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="w-full min-h-[44px] rounded-lg text-sm font-medium cursor-pointer hover:opacity-90"
                style={{ backgroundColor: '#789262', color: '#F5EFE0' }}
              >
                回到書齋
              </button>
            </div>
          </FadePresence>
        </div>

        {/* Touch arrow buttons for thumb play (smooth fade-out when finished) */}
        <div
          className={`grid grid-cols-2 gap-3 p-3 border-t fade-presence fade-presence--fade ${
            !finished ? 'is-active' : ''
          }`}
          style={{ borderColor: isNight ? 'rgba(117, 135, 138, 0.2)' : 'rgba(117, 135, 138, 0.55)' }}
          aria-hidden={finished}
        >
          <button
            type="button"
            onPointerDown={() => { keysRef.current.left = true; }}
            onPointerUp={() => { keysRef.current.left = false; }}
            onPointerLeave={() => { keysRef.current.left = false; }}
            onPointerCancel={() => { keysRef.current.left = false; }}
            className="min-h-[44px] rounded-lg text-sm font-medium cursor-pointer select-none"
            style={{
              backgroundColor: isNight ? 'rgba(245, 239, 224, 0.08)' : '#EDE3CC',
              border: isNight ? '1px solid rgba(117, 135, 138, 0.2)' : '1px solid rgba(117, 135, 138, 0.5)',
            }}
          >
            向左移
          </button>
          <button
            type="button"
            onPointerDown={() => { keysRef.current.right = true; }}
            onPointerUp={() => { keysRef.current.right = false; }}
            onPointerLeave={() => { keysRef.current.right = false; }}
            onPointerCancel={() => { keysRef.current.right = false; }}
            className="min-h-[44px] rounded-lg text-sm font-medium cursor-pointer select-none"
            style={{
              backgroundColor: isNight ? 'rgba(245, 239, 224, 0.08)' : '#EDE3CC',
              border: isNight ? '1px solid rgba(117, 135, 138, 0.2)' : '1px solid rgba(117, 135, 138, 0.5)',
            }}
          >
            向右移
          </button>
        </div>
      </div>
    </div>
  );
};
