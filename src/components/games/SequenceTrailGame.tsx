import React, { useEffect, useRef, useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { Language, MiniGameProps } from '../../types/game';
import { SeededRandom } from '../../utils/rng';

interface TrailNode {
  orderIndex: number;
  label: string;
  xPct: number;
  yPct: number;
}

type TrailModeKind = 'asc-num' | 'letters' | 'alt' | 'skip' | 'rev-num' | 'rev-letters';

interface TrailBoard {
  id: number;
  modeKind: TrailModeKind;
  stepSize?: number;
  nodes: TrailNode[];
}

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

function buildLabelsForLevel(
  rng: SeededRandom,
  level: number
): { labels: string[]; modeKind: TrailModeKind; stepSize?: number } {
  if (level <= 1) {
    return { labels: ['1', '2', '3', '4', '5', '6'], modeKind: 'asc-num' };
  }
  if (level === 2) {
    return {
      labels: Array.from({ length: 8 }, (_, i) => String(i + 1)),
      modeKind: 'asc-num',
    };
  }
  if (level === 3) {
    return { labels: LETTERS.slice(0, 8), modeKind: 'letters' };
  }
  if (level === 4) {
    return {
      labels: Array.from({ length: 10 }, (_, i) => String(i + 1)),
      modeKind: 'asc-num',
    };
  }
  if (level === 5) {
    const labels: string[] = [];
    for (let i = 0; i < 4; i++) labels.push(String(i + 1), LETTERS[i]);
    return { labels, modeKind: 'alt' };
  }
  if (level === 6) {
    return {
      labels: Array.from({ length: 12 }, (_, i) => String(i + 1)),
      modeKind: 'asc-num',
    };
  }
  if (level === 7) {
    return { labels: LETTERS.slice(0, 12), modeKind: 'letters' };
  }

  const nodeCount = Math.min(16, 12 + Math.floor((level - 8) / 2));
  const variant = (level - 8) % 4;

  if (variant === 0) {
    const pairs = Math.floor(nodeCount / 2);
    const offset = rng.int(1, 2 + Math.min(18, level - 7));
    const letterStart = rng.int(0, Math.min(12, Math.max(0, 26 - pairs - 1)));
    const labels: string[] = [];
    for (let i = 0; i < pairs; i++) {
      labels.push(String(offset + i), LETTERS[letterStart + i]);
    }
    return { labels, modeKind: 'alt' };
  }

  if (variant === 1) {
    const step = rng.int(2, Math.min(9, 2 + Math.floor((level - 6) / 2)));
    const start = rng.int(step, step * 4);
    const labels = Array.from({ length: nodeCount }, (_, i) => String(start + i * step));
    return { labels, modeKind: 'skip', stepSize: step };
  }

  if (variant === 2) {
    const top = rng.int(nodeCount + 4, nodeCount + 12 + Math.min(50, level * 2));
    const labels = Array.from({ length: nodeCount }, (_, i) => String(top - i));
    return { labels, modeKind: 'rev-num' };
  }

  const letterEnd = rng.int(nodeCount, 25);
  const labels = Array.from({ length: nodeCount }, (_, i) => LETTERS[letterEnd - i]);
  return { labels, modeKind: 'rev-letters' };
}

function formatModeLabel(board: TrailBoard, lang: Language): string {
  const isBn = lang === 'bn';
  const labels = board.nodes.map((n) => n.label);
  const first = labels[0] ?? '';
  const second = labels[1] ?? '';
  const third = labels[2] ?? '';
  const last = labels[labels.length - 1] ?? '';

  switch (board.modeKind) {
    case 'asc-num':
      return isBn ? `সংখ্যা · ${first} → ${last}` : `Ascending · ${first} → ${last}`;
    case 'letters':
      return isBn ? `বর্ণ · ${first} → ${last}` : `Letters · ${first} → ${last}`;
    case 'alt':
      return isBn
        ? `পর্যায়ক্রমে · ${first} → ${second} → ${third}…`
        : `Alternating · ${first} → ${second} → ${third}…`;
    case 'skip':
      return isBn
        ? `ধাপ +${board.stepSize ?? 2} · ${first} → ${second} → …`
        : `Skip +${board.stepSize ?? 2} · ${first} → ${second} → …`;
    case 'rev-num':
      return isBn
        ? `উল্টো ক্রম · ${first} → ${second} → ${last}`
        : `Reverse · ${first} → ${second} → ${last}`;
    case 'rev-letters':
      return isBn
        ? `উল্টো বর্ণ · ${first} → ${second} → ${last}`
        : `Reverse Letters · ${first} → ${second} → ${last}`;
  }
}

function generateTrailBoard(seed: string, level: number, id: number): TrailBoard {
  const rng = new SeededRandom(`${seed}:trail:${id}`);
  const { labels, modeKind, stepSize } = buildLabelsForLevel(rng, level);
  const count = labels.length;

  const cols = count <= 6 ? 3 : 4;
  const rows = Math.ceil(count / cols);

  const slots: Array<{ xPct: number; yPct: number }> = [];
  const xPad = 11;
  const yPad = 12;
  const cellW = (100 - xPad * 2) / cols;
  const cellH = (100 - yPad * 2) / rows;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const jitterX = (rng.next() - 0.5) * cellW * 0.36;
      const jitterY = (rng.next() - 0.5) * cellH * 0.36;
      const xPct = Math.max(9, Math.min(91, xPad + (c + 0.5) * cellW + jitterX));
      const yPct = Math.max(10, Math.min(90, yPad + (r + 0.5) * cellH + jitterY));
      slots.push({ xPct, yPct });
    }
  }

  const shuffledSlots = rng.shuffle(slots);

  const nodes: TrailNode[] = labels.map((label, orderIndex) => ({
    orderIndex,
    label,
    xPct: shuffledSlots[orderIndex].xPct,
    yPct: shuffledSlots[orderIndex].yPct,
  }));

  return { id, modeKind, stepSize, nodes };
}

export const SequenceTrailGame: React.FC<MiniGameProps> = ({
  seed,
  paused,
  level,
  onRecordAction,
}) => {
  const { lang } = useLanguage();
  const isBn = lang === 'bn';

  const boardIdRef = useRef(1);
  const [board, setBoard] = useState<TrailBoard>(() => generateTrailBoard(seed, level, 1));
  const [nextIndex, setNextIndex] = useState(0);
  const [wrongNodeIdx, setWrongNodeIdx] = useState<number | null>(null);
  const [boardClearedFlash, setBoardClearedFlash] = useState(false);

  const lastTapAtRef = useRef<number>(performance.now());
  const pausedDurationRef = useRef<number>(0);
  const pauseStartedAtRef = useRef<number | null>(null);
  const transitioningRef = useRef(false);

  useEffect(() => {
    if (paused) {
      pauseStartedAtRef.current = performance.now();
    } else if (pauseStartedAtRef.current !== null) {
      pausedDurationRef.current += performance.now() - pauseStartedAtRef.current;
      pauseStartedAtRef.current = null;
    }
  }, [paused]);

  const handleNodeTap = (node: TrailNode) => {
    if (paused || transitioningRef.current) return;
    if (node.orderIndex < nextIndex) return;

    const now = performance.now();
    const reactionMs = Math.max(
      75,
      Math.round(now - lastTapAtRef.current - pausedDurationRef.current)
    );

    if (node.orderIndex === nextIndex) {
      lastTapAtRef.current = now;
      pausedDurationRef.current = 0;

      const updatedNext = nextIndex + 1;
      setNextIndex(updatedNext);
      setWrongNodeIdx(null);

      const completedBoard = updatedNext >= board.nodes.length;
      if (completedBoard) {
        transitioningRef.current = true;
        setBoardClearedFlash(true);
        const nextLevel = level + 1;

        onRecordAction({
          correct: true,
          basePoints: 100 + board.nodes.length * 15 + level * 10,
          reactionMs,
          levelDelta: 1,
          popupLabel: isBn
            ? `ধারা সম্পন্ন · লেভেল ${nextLevel}`
            : `Trail cleared · Lv ${nextLevel}`,
        });

        window.setTimeout(() => {
          boardIdRef.current += 1;
          setBoard(generateTrailBoard(seed, nextLevel, boardIdRef.current));
          setNextIndex(0);
          setBoardClearedFlash(false);
          lastTapAtRef.current = performance.now();
          pausedDurationRef.current = 0;
          transitioningRef.current = false;
        }, 300);
      } else {
        onRecordAction({
          correct: true,
          basePoints: 40 + level * 2,
          reactionMs,
        });
      }
    } else {
      setWrongNodeIdx(node.orderIndex);
      window.setTimeout(() => {
        setWrongNodeIdx((cur) => (cur === node.orderIndex ? null : cur));
      }, 260);
      const expected = board.nodes[nextIndex]?.label ?? '';
      onRecordAction({
        correct: false,
        basePoints: 0,
        popupLabel: isBn ? `সঠিক: ${expected}` : `Expected ${expected}`,
      });
    }
  };

  const completedNodes = board.nodes.slice(0, nextIndex);
  const targetLabel = board.nodes[nextIndex]?.label;
  const compactNodes = board.nodes.length >= 14;

  return (
    <div className="flex w-full max-w-2xl flex-col items-center justify-center px-2">
      {/* Rule & Target Header */}
      <div className="mb-3 flex w-full items-center justify-between gap-2 text-xs sm:text-sm">
        <span className="truncate font-medium text-slate-200">{formatModeLabel(board, lang)}</span>
        <span className="font-mono-tabular shrink-0 text-sky-300">
          {targetLabel
            ? isBn
              ? `পরবর্তী: ${targetLabel}`
              : `Next: ${targetLabel}`
            : isBn
              ? 'ধারা সম্পন্ন'
              : 'Trail complete'}
        </span>
      </div>

      {/* Interactive Scattered Arena */}
      <div
        className={`relative h-[370px] w-full overflow-hidden rounded-2xl border bg-[#0D1422] transition-colors duration-200 sm:h-[430px] ${
          !paused ? 'touch-none' : ''
        } ${
          boardClearedFlash ? 'border-emerald-400/70' : 'border-slate-800/90'
        }`}
      >
        <div
          className="pointer-events-none absolute inset-0 opacity-25"
          style={{
            backgroundImage: 'radial-gradient(rgba(148, 163, 184, 0.35) 1px, transparent 1px)',
            backgroundSize: '28px 28px',
          }}
          aria-hidden="true"
        />

        {/* Luminous Connecting Trail Path */}
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 h-full w-full"
          aria-hidden="true"
        >
          {completedNodes.length >= 2 && (
            <polyline
              fill="none"
              stroke={boardClearedFlash ? '#34D399' : '#38BDF8'}
              strokeOpacity="0.65"
              strokeWidth="0.65"
              strokeLinecap="round"
              strokeLinejoin="round"
              points={completedNodes.map((n) => `${n.xPct},${n.yPct}`).join(' ')}
            />
          )}
        </svg>

        {/* Scattered Interactive Nodes */}
        {board.nodes.map((node) => {
          const isCompleted = node.orderIndex < nextIndex;
          const isWrong = wrongNodeIdx === node.orderIndex;

          let nodeClasses =
            'border-slate-700/90 bg-[#152238] text-slate-100 hover:border-sky-400/75 hover:bg-[#1A2A45]';

          if (isCompleted) {
            nodeClasses = boardClearedFlash
              ? 'border-emerald-300 bg-emerald-400/90 text-slate-950 scale-95'
              : 'border-sky-400/80 bg-sky-400/20 text-sky-200 scale-95';
          } else if (isWrong) {
            nodeClasses = 'border-rose-400 bg-rose-500/25 text-rose-200 animate-lumen-shake';
          }

          return (
            <button
              key={`${board.id}-${node.orderIndex}`}
              type="button"
              disabled={paused || isCompleted}
              onClick={() => handleNodeTap(node)}
              style={{
                left: `${node.xPct}%`,
                top: `${node.yPct}%`,
              }}
              aria-label={isBn ? `নোড ${node.label}` : `Node ${node.label}`}
              className={`font-mono-tabular absolute flex -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-xl border font-bold transition-all duration-150 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 ${
                compactNodes
                  ? 'h-[46px] w-[46px] text-base sm:h-[52px] sm:w-[52px] sm:text-lg'
                  : 'h-[50px] w-[50px] text-lg sm:h-[56px] sm:w-[56px] sm:text-xl'
              } ${nodeClasses}`}
            >
              {node.label}
            </button>
          );
        })}
      </div>

      {/* Trail Progress Bar */}
      <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-slate-900">
        <div
          className={`h-full origin-left rounded-full transition-transform duration-150 ${
            boardClearedFlash ? 'bg-emerald-400' : 'bg-sky-400'
          }`}
          style={{
            transform: `scaleX(${board.nodes.length > 0 ? nextIndex / board.nodes.length : 0})`,
          }}
        />
      </div>
    </div>
  );
};
