/**
 * 象棋規則引擎（殘局解謎用）
 * 棋盤 9 路 × 10 行；row 0 在上方（黑方底線），row 9 在下方（紅方底線）。
 * 紅方大寫 K A B N R C P，黑方小寫 k a b n r c p。
 */

export type Side = 'r' | 'b';
export type Piece = string; // 單一字元
export type Board = (Piece | null)[]; // 長度 90，index = row * 9 + col

export interface Move {
  from: number;
  to: number;
}

export const idx = (col: number, row: number) => row * 9 + col;
export const colOf = (i: number) => i % 9;
export const rowOf = (i: number) => Math.floor(i / 9);

export const sideOf = (p: Piece): Side => (p === p.toUpperCase() ? 'r' : 'b');

/** 從 FEN 的盤面部分建立棋盤（例：'3k5/9/...'） */
export function parseBoard(fen: string): Board {
  const board: Board = new Array(90).fill(null);
  const rows = fen.split(' ')[0].split('/');
  if (rows.length !== 10) throw new Error('FEN 必須有 10 行');
  rows.forEach((line, row) => {
    let col = 0;
    for (const ch of line) {
      if (/\d/.test(ch)) col += Number(ch);
      else {
        board[idx(col, row)] = ch;
        col++;
      }
    }
  });
  return board;
}

const inPalace = (side: Side, col: number, row: number) =>
  col >= 3 && col <= 5 && (side === 'r' ? row >= 7 && row <= 9 : row >= 0 && row <= 2);

const onOwnSide = (side: Side, row: number) => (side === 'r' ? row >= 5 : row <= 4);

/** 不考慮自家將帥是否被將軍的走法 */
function pseudoMoves(board: Board, from: number): number[] {
  const p = board[from];
  if (!p) return [];
  const side = sideOf(p);
  const col = colOf(from);
  const row = rowOf(from);
  const out: number[] = [];
  const canLand = (c: number, r: number) => {
    if (c < 0 || c > 8 || r < 0 || r > 9) return false;
    const q = board[idx(c, r)];
    return !q || sideOf(q) !== side;
  };
  const push = (c: number, r: number) => {
    if (canLand(c, r)) out.push(idx(c, r));
  };
  const kind = p.toLowerCase();

  switch (kind) {
    case 'k':
      for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        if (inPalace(side, col + dc, row + dr)) push(col + dc, row + dr);
      }
      break;
    case 'a':
      for (const [dc, dr] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
        if (inPalace(side, col + dc, row + dr)) push(col + dc, row + dr);
      }
      break;
    case 'b':
      for (const [dc, dr] of [[2, 2], [2, -2], [-2, 2], [-2, -2]]) {
        const c = col + dc;
        const r = row + dr;
        if (c < 0 || c > 8 || r < 0 || r > 9) continue;
        if (!onOwnSide(side, r)) continue; // 象不過河
        if (board[idx(col + dc / 2, row + dr / 2)]) continue; // 塞象眼
        push(c, r);
      }
      break;
    case 'n':
      for (const [dc, dr, lc, lr] of [
        [1, 2, 0, 1], [-1, 2, 0, 1], [1, -2, 0, -1], [-1, -2, 0, -1],
        [2, 1, 1, 0], [2, -1, 1, 0], [-2, 1, -1, 0], [-2, -1, -1, 0],
      ]) {
        const lcI = col + lc;
        const lrI = row + lr;
        if (lcI < 0 || lcI > 8 || lrI < 0 || lrI > 9) continue;
        if (board[idx(lcI, lrI)]) continue; // 蹩馬腿
        push(col + dc, row + dr);
      }
      break;
    case 'r':
      for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        let c = col + dc;
        let r = row + dr;
        while (c >= 0 && c <= 8 && r >= 0 && r <= 9) {
          const q = board[idx(c, r)];
          if (!q) out.push(idx(c, r));
          else {
            if (sideOf(q) !== side) out.push(idx(c, r));
            break;
          }
          c += dc;
          r += dr;
        }
      }
      break;
    case 'c':
      for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        let c = col + dc;
        let r = row + dr;
        let jumped = false;
        while (c >= 0 && c <= 8 && r >= 0 && r <= 9) {
          const q = board[idx(c, r)];
          if (!jumped) {
            if (!q) out.push(idx(c, r));
            else jumped = true; // 炮架
          } else if (q) {
            if (sideOf(q) !== side) out.push(idx(c, r));
            break;
          }
          c += dc;
          r += dr;
        }
      }
      break;
    case 'p': {
      const fwd = side === 'r' ? -1 : 1;
      push(col, row + fwd);
      if (!onOwnSide(side, row)) {
        push(col - 1, row);
        push(col + 1, row);
      }
      break;
    }
  }
  return out;
}

export function findKing(board: Board, side: Side): number {
  const k = side === 'r' ? 'K' : 'k';
  return board.indexOf(k);
}

/** side 的將帥是否正被將軍（含將帥對面） */
export function inCheck(board: Board, side: Side): boolean {
  const king = findKing(board, side);
  if (king < 0) return true;
  // 將帥照面
  const other = findKing(board, side === 'r' ? 'b' : 'r');
  if (other >= 0 && colOf(other) === colOf(king)) {
    const c = colOf(king);
    const [lo, hi] = [Math.min(rowOf(king), rowOf(other)), Math.max(rowOf(king), rowOf(other))];
    let blocked = false;
    for (let r = lo + 1; r < hi; r++) if (board[idx(c, r)]) blocked = true;
    if (!blocked) return true;
  }
  for (let i = 0; i < 90; i++) {
    const p = board[i];
    if (!p || sideOf(p) === side) continue;
    if (pseudoMoves(board, i).includes(king)) return true;
  }
  return false;
}

export function applyMove(board: Board, m: Move): Board {
  const next = board.slice();
  next[m.to] = next[m.from];
  next[m.from] = null;
  return next;
}

export function legalMovesFrom(board: Board, from: number): number[] {
  const p = board[from];
  if (!p) return [];
  const side = sideOf(p);
  return pseudoMoves(board, from).filter((to) => !inCheck(applyMove(board, { from, to }), side));
}

export function legalMoves(board: Board, side: Side): Move[] {
  const out: Move[] = [];
  for (let i = 0; i < 90; i++) {
    const p = board[i];
    if (!p || sideOf(p) !== side) continue;
    for (const to of legalMovesFrom(board, i)) out.push({ from: i, to });
  }
  return out;
}

/** 象棋裡沒有和局式的「困斃」：輪到的一方無棋可走就是輸 */
export function isLost(board: Board, side: Side): boolean {
  return legalMoves(board, side).length === 0;
}

/**
 * 紅先，能否在 redMoves 步之內（含）把黑方走到無棋可走。
 * 回傳最快殺棋的步數，做不到回傳 null。
 */
export function mateDistance(board: Board, redMoves: number): number | null {
  for (let n = 1; n <= redMoves; n++) {
    if (canMateIn(board, n)) return n;
  }
  return null;
}

/** 紅方走、n 步內必殺 */
export function canMateIn(board: Board, n: number): boolean {
  if (n <= 0) return false;
  const moves = orderAttacking(board, legalMoves(board, 'r'));
  for (const m of moves) {
    const after = applyMove(board, m);
    const replies = legalMoves(after, 'b');
    if (replies.length === 0) return true;
    if (n === 1) continue;
    let all = true;
    for (const rep of replies) {
      if (!canMateIn(applyMove(after, rep), n - 1)) {
        all = false;
        break;
      }
    }
    if (all) return true;
  }
  return false;
}

/** 將軍的著法先試，搜尋快很多 */
function orderAttacking(board: Board, moves: Move[]): Move[] {
  const scored = moves.map((m) => {
    const after = applyMove(board, m);
    let s = 0;
    if (inCheck(after, 'b')) s += 10;
    if (board[m.to]) s += 3;
    return { m, s };
  });
  scored.sort((a, b) => b.s - a.s);
  return scored.map((x) => x.m);
}

/** 紅方這一步之後（輪黑走），紅還剩 n 步能不能殺 */
export function redStillWins(boardAfterRed: Board, redMovesLeft: number): boolean {
  const replies = legalMoves(boardAfterRed, 'b');
  if (replies.length === 0) return true;
  if (redMovesLeft <= 0) return false;
  return replies.every((rep) => canMateIn(applyMove(boardAfterRed, rep), redMovesLeft));
}

/**
 * 黑方應著：挑讓紅方最慢殺到（或殺不到）的那一步。
 * 一樣慢時，挑讓紅方能殺的著法最少的那步（逼紅方找到正解，也就是殺法的主變），
 * 再一樣就隨機。
 */
export function bestBlackReply(board: Board, redMovesLeft: number): Move | null {
  const replies = legalMoves(board, 'b');
  if (replies.length === 0) return null;
  let best: Move[] = [];
  let bestScore = -Infinity;
  for (const rep of replies) {
    const after = applyMove(board, rep);
    const d = mateDistance(after, Math.max(0, redMovesLeft));
    let score = (d === null ? 100 : d) * 1000;
    if (d !== null) {
      const winning = legalMoves(after, 'r').filter((m) => redStillWins(applyMove(after, m), d - 1)).length;
      score -= winning;
    }
    if (board[rep.to]) score += 0.5;
    if (score > bestScore) {
      bestScore = score;
      best = [rep];
    } else if (score === bestScore) best.push(rep);
  }
  return best[Math.floor(Math.random() * best.length)];
}

const NAMES: Record<string, string> = {
  K: '帥', A: '仕', B: '相', N: '傌', R: '俥', C: '炮', P: '兵',
  k: '將', a: '士', b: '象', n: '馬', r: '車', c: '砲', p: '卒',
};
export const pieceName = (p: Piece) => NAMES[p] ?? '?';

const RED_FILES = ['九', '八', '七', '六', '五', '四', '三', '二', '一'];
const BLACK_FILES = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];

/** 中文記譜，例：「炮二平五」「馬2進3」 */
export function moveNotation(board: Board, m: Move): string {
  const p = board[m.from];
  if (!p) return '';
  const side = sideOf(p);
  const files = side === 'r' ? RED_FILES : BLACK_FILES;
  const fc = colOf(m.from);
  const tc = colOf(m.to);
  const fr = rowOf(m.from);
  const tr = rowOf(m.to);
  const name = pieceName(p);
  const forward = side === 'r' ? tr < fr : tr > fr;
  const num = (n: number) => (side === 'r' ? ['', '一', '二', '三', '四', '五', '六', '七', '八', '九'][n] : String(n));
  let action: string;
  let target: string;
  if (fr === tr) {
    action = '平';
    target = files[tc];
  } else {
    action = forward ? '進' : '退';
    const diagonal = 'nab'.includes(p.toLowerCase());
    target = diagonal ? files[tc] : num(Math.abs(tr - fr));
  }
  return `${name}${files[fc]}${action}${target}`;
}
