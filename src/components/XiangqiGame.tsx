import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { X, Undo2, RotateCcw, Lightbulb, ChevronLeft, Check } from 'lucide-react';
import { soundEngine } from '../utils/soundEngine';
import {
  Board,
  Move,
  applyMove,
  bestBlackReply,
  colOf,
  isLost,
  legalMoves,
  legalMovesFrom,
  moveNotation,
  parseBoard,
  pieceName,
  redStillWins,
  rowOf,
  sideOf,
  inCheck,
} from '../games/xiangqi';
import { XIANGQI_PUZZLES, XiangqiPuzzle } from '../games/xiangqiPuzzles';

const SOLVED_KEY = 'moling.xiangqi.solved.v1';

const loadSolved = (): string[] => {
  try {
    const v = JSON.parse(localStorage.getItem(SOLVED_KEY) || '[]');
    return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
};

export interface XiangqiSolveInfo {
  puzzle: XiangqiPuzzle;
  firstTime: boolean;
  usedHint: boolean;
}

interface XiangqiGameProps {
  isNight: boolean;
  petName: string;
  onSolve: (info: XiangqiSolveInfo) => void;
  onClose: () => void;
}

type Status = 'play' | 'thinking' | 'solved' | 'failed';

interface Snapshot {
  board: Board;
  movesLeft: number;
  log: string[];
  lastMove: Move | null;
}

export const XiangqiGame: React.FC<XiangqiGameProps> = ({ isNight, petName, onSolve, onClose }) => {
  const [solved, setSolved] = useState<string[]>(loadSolved);
  const [puzzleIdx, setPuzzleIdx] = useState<number | null>(null);
  const [board, setBoard] = useState<Board>(() => parseBoard(XIANGQI_PUZZLES[0].fen));
  const [movesLeft, setMovesLeft] = useState(1);
  const [selected, setSelected] = useState<number | null>(null);
  const [status, setStatus] = useState<Status>('play');
  const [message, setMessage] = useState('');
  const [log, setLog] = useState<string[]>([]);
  const [lastMove, setLastMove] = useState<Move | null>(null);
  const [hintFrom, setHintFrom] = useState<number | null>(null);
  const [usedHint, setUsedHint] = useState(false);
  const historyRef = useRef<Snapshot[]>([]);
  const timerRef = useRef<number | null>(null);

  const puzzle = puzzleIdx === null ? null : XIANGQI_PUZZLES[puzzleIdx];

  useEffect(() => () => {
    if (timerRef.current) window.clearTimeout(timerRef.current);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const startPuzzle = useCallback((i: number) => {
    if (timerRef.current) window.clearTimeout(timerRef.current);
    const p = XIANGQI_PUZZLES[i];
    soundEngine.unlock();
    setPuzzleIdx(i);
    setBoard(parseBoard(p.fen));
    setMovesLeft(p.moves);
    setSelected(null);
    setStatus('play');
    setMessage(p.prompt);
    setLog([]);
    setLastMove(null);
    setHintFrom(null);
    setUsedHint(false);
    historyRef.current = [];
  }, []);

  const targets = useMemo(
    () => (selected !== null && status === 'play' ? legalMovesFrom(board, selected) : []),
    [board, selected, status],
  );

  const markSolved = (p: XiangqiPuzzle, hint: boolean) => {
    const firstTime = !solved.includes(p.id);
    if (firstTime) {
      const next = [...solved, p.id];
      setSolved(next);
      try {
        localStorage.setItem(SOLVED_KEY, JSON.stringify(next));
      } catch {
        // 存不進去也沒關係
      }
    }
    soundEngine.playGuqinHarmonic();
    onSolve({ puzzle: p, firstTime, usedHint: hint });
  };

  const playRed = (m: Move) => {
    if (!puzzle) return;
    historyRef.current.push({ board, movesLeft, log, lastMove });
    const capture = !!board[m.to];
    const note = moveNotation(board, m);
    const after = applyMove(board, m);
    soundEngine.playChessPiece(capture);
    setBoard(after);
    setLastMove(m);
    setSelected(null);
    setHintFrom(null);
    const newLog = [...log, `紅 ${note}`];
    setLog(newLog);

    if (isLost(after, 'b')) {
      setStatus('solved');
      setMessage(`${inCheck(after, 'b') ? '絕殺' : '困斃（黑方無棋可走）'}！${puzzle.name}：${puzzle.lesson}`);
      markSolved(puzzle, usedHint);
      return;
    }
    const left = movesLeft - 1;
    const stillWins = redStillWins(after, left);
    setStatus('thinking');
    setMessage(inCheck(after, 'b') ? '將軍！黑方思考中…' : '黑方思考中…');
    timerRef.current = window.setTimeout(() => {
      const reply = bestBlackReply(after, left);
      if (!reply) return;
      const bNote = moveNotation(after, reply);
      const after2 = applyMove(after, reply);
      soundEngine.playChessPiece(!!after[reply.to]);
      setBoard(after2);
      setLastMove(reply);
      setLog([...newLog, `黑 ${bNote}`]);
      setMovesLeft(left);
      if (!stillWins || left <= 0) {
        setStatus('failed');
        setMessage(left <= 0 ? `步數用完了，黑方 ${bNote} 解圍。可以悔棋再想想。` : `黑方 ${bNote} 解圍了，這一步殺不下去。悔棋再試試？`);
      } else {
        setStatus('play');
        setMessage(`黑方 ${bNote}。還剩 ${left} 步要殺。`);
      }
    }, 650);
  };

  const onSquare = (i: number) => {
    if (status !== 'play') return;
    const p = board[i];
    if (selected !== null && targets.includes(i)) {
      playRed({ from: selected, to: i });
      return;
    }
    if (p && sideOf(p) === 'r') {
      setSelected(i === selected ? null : i);
      return;
    }
    setSelected(null);
  };

  const undo = () => {
    if (timerRef.current) window.clearTimeout(timerRef.current);
    const snap = historyRef.current.pop();
    if (!snap || !puzzle) return;
    setBoard(snap.board);
    setMovesLeft(snap.movesLeft);
    setLog(snap.log);
    setLastMove(snap.lastMove);
    setSelected(null);
    setStatus('play');
    setMessage(puzzle.prompt);
  };

  const hint = () => {
    if (status !== 'play') return;
    const win = legalMoves(board, 'r').find((m) => redStillWins(applyMove(board, m), movesLeft - 1));
    if (!win) return;
    setHintFrom(win.from);
    setSelected(win.from);
    setUsedHint(true);
    setMessage(`提示：動這個${pieceName(board[win.from] ?? '')}。用了提示，修為減半。`);
  };

  // ───────── 畫面 ─────────
  const paper = isNight ? '#2A2F3A' : '#F5EFE0';
  const text = isNight ? '#F5EFE0' : '#1F1E1C';
  const muted = isNight ? '#75878A' : '#424C50';
  const line = isNight ? 'rgba(245,239,224,0.55)' : '#6B5A3E';
  const boardBg = isNight ? '#3A3426' : '#E9D3A6';

  const renderBoard = () => {
    // viewBox：每格 10，四周留 6
    const cell = 10;
    const pad = 6;
    const W = cell * 8 + pad * 2;
    const H = cell * 9 + pad * 2;
    const X = (c: number) => pad + c * cell;
    const Y = (r: number) => pad + r * cell;
    const lines: React.ReactNode[] = [];
    for (let r = 0; r < 10; r++) lines.push(<line key={`h${r}`} x1={X(0)} y1={Y(r)} x2={X(8)} y2={Y(r)} />);
    for (let c = 0; c < 9; c++) {
      if (c === 0 || c === 8) lines.push(<line key={`v${c}`} x1={X(c)} y1={Y(0)} x2={X(c)} y2={Y(9)} />);
      else {
        lines.push(<line key={`vt${c}`} x1={X(c)} y1={Y(0)} x2={X(c)} y2={Y(4)} />);
        lines.push(<line key={`vb${c}`} x1={X(c)} y1={Y(5)} x2={X(c)} y2={Y(9)} />);
      }
    }
    // 九宮斜線
    lines.push(<line key="p1" x1={X(3)} y1={Y(0)} x2={X(5)} y2={Y(2)} />);
    lines.push(<line key="p2" x1={X(5)} y1={Y(0)} x2={X(3)} y2={Y(2)} />);
    lines.push(<line key="p3" x1={X(3)} y1={Y(7)} x2={X(5)} y2={Y(9)} />);
    lines.push(<line key="p4" x1={X(5)} y1={Y(7)} x2={X(3)} y2={Y(9)} />);

    return (
      <div className="relative w-full" style={{ aspectRatio: `${W} / ${H}` }}>
        <svg viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 w-full h-full" aria-hidden="true">
          <rect x="0" y="0" width={W} height={H} rx="2" fill={boardBg} />
          <g stroke={line} strokeWidth="0.35">{lines}</g>
          <rect x={X(0) - 1.2} y={Y(0) - 1.2} width={cell * 8 + 2.4} height={cell * 9 + 2.4} fill="none" stroke={line} strokeWidth="0.6" />
          <text x={X(2)} y={Y(4.5) + 1.6} fontSize="4.2" fill={line} textAnchor="middle" fontFamily='"Noto Serif TC", serif'>楚　河</text>
          <text x={X(6)} y={Y(4.5) + 1.6} fontSize="4.2" fill={line} textAnchor="middle" fontFamily='"Noto Serif TC", serif'>漢　界</text>
          {lastMove && (
            <g fill="none" stroke="#9D2933" strokeWidth="0.45" strokeDasharray="1 0.8">
              <circle cx={X(colOf(lastMove.from))} cy={Y(rowOf(lastMove.from))} r="3.6" />
            </g>
          )}
        </svg>
        {/* 可點的格子與棋子 */}
        {Array.from({ length: 90 }, (_, i) => {
          const c = colOf(i);
          const r = rowOf(i);
          const p = board[i];
          const left = (X(c) / W) * 100;
          const top = (Y(r) / H) * 100;
          const isTarget = targets.includes(i);
          const isSel = selected === i;
          const isHint = hintFrom === i;
          const isLast = lastMove?.to === i;
          return (
            <button
              key={i}
              type="button"
              onClick={() => onSquare(i)}
              aria-label={p ? `${sideOf(p) === 'r' ? '紅' : '黑'}${pieceName(p)}` : isTarget ? '可以走到這裡' : '空格'}
              className="absolute flex items-center justify-center rounded-full select-none"
              style={{
                left: `${left}%`,
                top: `${top}%`,
                width: '10.6%',
                aspectRatio: '1',
                transform: 'translate(-50%, -50%)',
                cursor: p && sideOf(p) === 'r' || isTarget ? 'pointer' : 'default',
              }}
            >
              {p && (
                <span
                  className="w-full h-full rounded-full flex items-center justify-center font-display font-bold transition-transform duration-150"
                  style={{
                    fontSize: 'clamp(14px, 4.6vmin, 24px)',
                    backgroundColor: '#F3E3BE',
                    color: sideOf(p) === 'r' ? '#9D2933' : '#1F1E1C',
                    border: `2px solid ${sideOf(p) === 'r' ? '#9D2933' : '#1F1E1C'}`,
                    boxShadow: isSel
                      ? '0 0 0 3px #C9A45C, 0 3px 6px rgba(0,0,0,0.35)'
                      : isLast
                        ? '0 0 0 2px rgba(157,41,51,0.55), 0 2px 4px rgba(0,0,0,0.3)'
                        : '0 2px 4px rgba(0,0,0,0.3)',
                    transform: isSel ? 'scale(1.08)' : 'scale(1)',
                    outline: isHint ? '2px dashed #C9A45C' : 'none',
                    outlineOffset: 3,
                  }}
                >
                  {pieceName(p)}
                </span>
              )}
              {isTarget && (
                <span
                  className="absolute rounded-full"
                  style={{
                    width: p ? '100%' : '36%',
                    height: p ? '100%' : '36%',
                    backgroundColor: p ? 'transparent' : 'rgba(120,146,98,0.85)',
                    border: p ? '3px solid rgba(157,41,51,0.8)' : 'none',
                  }}
                />
              )}
            </button>
          );
        })}
      </div>
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3"
      style={{ backgroundColor: 'rgba(42, 47, 58, 0.72)' }}
      role="dialog"
      aria-modal="true"
      aria-label="對弈：象棋殘局"
    >
      <div
        className="relative w-[min(980px,96vw)] max-h-[96vh] overflow-y-auto rounded-2xl p-4 sm:p-5 anim-fade-in"
        style={{ backgroundColor: paper, color: text, border: isNight ? '1px solid rgba(117,135,138,0.28)' : '1px solid #75878A' }}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="結束對弈"
          className="absolute top-3 right-3 w-9 h-9 flex items-center justify-center rounded-lg cursor-pointer z-10"
          style={{ color: muted }}
        >
          <X className="w-5 h-5" />
        </button>

        {puzzle === null ? (
          <div className="space-y-4">
            <div className="space-y-1 pr-10">
              <div className="seal-stamp inline-block px-2 py-0.5 text-xs rounded-sm">對弈</div>
              <h2 className="text-xl font-display font-semibold tracking-wide">象棋殘局 · 經典殺法</h2>
              <p className="text-xs leading-relaxed" style={{ color: muted }}>
                你執紅先走，在指定步數內把黑將殺死；黑方會挑最頑強的應法。解開才算修習，陪{petName}靜心動腦。
              </p>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {XIANGQI_PUZZLES.map((p, i) => {
                const done = solved.includes(p.id);
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => startPuzzle(i)}
                    className="min-h-[72px] rounded-lg p-3 text-left cursor-pointer transition-transform active:scale-[0.98]"
                    style={{
                      backgroundColor: isNight ? 'rgba(245,239,224,0.06)' : '#EDE3CC',
                      border: `1px solid ${done ? '#789262' : 'rgba(201,164,92,0.5)'}`,
                    }}
                  >
                    <span className="flex items-center justify-between">
                      <span className="text-base font-display font-semibold">{p.name}</span>
                      {done && <Check className="w-4 h-4" style={{ color: '#789262' }} />}
                    </span>
                    <span className="block text-[11px] mt-1" style={{ color: muted }}>
                      第 {i + 1} 局 · 紅先 {p.moves} 步殺
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="flex flex-col md:flex-row gap-4 md:items-start">
            <div className="w-full md:w-auto md:flex-1 mx-auto mt-9 md:mt-0" style={{ maxWidth: 'min(520px, calc((96vh - 40px) * 0.9))' }}>
              {renderBoard()}
            </div>
            <div className="md:w-64 space-y-3 shrink-0">
              <div className="flex items-center gap-2 pr-10">
                <button
                  type="button"
                  onClick={() => setPuzzleIdx(null)}
                  aria-label="回到選題"
                  className="w-8 h-8 flex items-center justify-center rounded-lg cursor-pointer"
                  style={{ color: muted }}
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <div>
                  <h2 className="text-lg font-display font-semibold">{puzzle.name}</h2>
                  <p className="text-[11px]" style={{ color: muted }}>紅先 {puzzle.moves} 步殺 · 還剩 {Math.max(0, movesLeft)} 步</p>
                </div>
              </div>
              <p
                className="text-sm leading-relaxed rounded-lg p-3 min-h-[64px]"
                style={{
                  backgroundColor: isNight ? 'rgba(245,239,224,0.06)' : '#EDE3CC',
                  color: status === 'failed' ? '#9D2933' : status === 'solved' ? '#4E6B45' : text,
                }}
                role="status"
                aria-live="polite"
              >
                {message}
              </p>
              {log.length > 0 && (
                <p className="text-xs leading-relaxed tabular-nums" style={{ color: muted }}>
                  {log.join('　')}
                </p>
              )}
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={undo}
                  disabled={historyRef.current.length === 0 || status === 'thinking'}
                  className="min-h-[44px] rounded-lg text-xs font-medium cursor-pointer flex flex-col items-center justify-center gap-0.5 disabled:opacity-40"
                  style={{ border: '1px solid rgba(117,135,138,0.5)' }}
                >
                  <Undo2 className="w-4 h-4" />悔棋
                </button>
                <button
                  type="button"
                  onClick={hint}
                  disabled={status !== 'play'}
                  className="min-h-[44px] rounded-lg text-xs font-medium cursor-pointer flex flex-col items-center justify-center gap-0.5 disabled:opacity-40"
                  style={{ border: '1px solid rgba(201,164,92,0.7)' }}
                >
                  <Lightbulb className="w-4 h-4" />提示
                </button>
                <button
                  type="button"
                  onClick={() => startPuzzle(puzzleIdx!)}
                  className="min-h-[44px] rounded-lg text-xs font-medium cursor-pointer flex flex-col items-center justify-center gap-0.5"
                  style={{ border: '1px solid rgba(117,135,138,0.5)' }}
                >
                  <RotateCcw className="w-4 h-4" />重來
                </button>
              </div>
              {status === 'solved' && puzzleIdx! < XIANGQI_PUZZLES.length - 1 && (
                <button
                  type="button"
                  onClick={() => startPuzzle(puzzleIdx! + 1)}
                  className="w-full min-h-[44px] rounded-lg text-sm font-medium cursor-pointer hover:opacity-90"
                  style={{ backgroundColor: '#789262', color: '#F5EFE0' }}
                >
                  下一局：{XIANGQI_PUZZLES[puzzleIdx! + 1].name}
                </button>
              )}
              {status === 'solved' && puzzleIdx === XIANGQI_PUZZLES.length - 1 && (
                <button
                  type="button"
                  onClick={onClose}
                  className="w-full min-h-[44px] rounded-lg text-sm font-medium cursor-pointer hover:opacity-90"
                  style={{ backgroundColor: '#789262', color: '#F5EFE0' }}
                >
                  回到書齋
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

