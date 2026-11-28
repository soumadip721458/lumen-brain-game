import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Check, X } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { MiniGameProps } from '../../types/game';
import { SeededRandom } from '../../utils/rng';
import { soundEngine } from '../../utils/sound';

type MatrixPhase = 'MEMORIZE' | 'RECALL' | 'RESULT';

interface BoardSpec {
  boardNumber: number;
  gridSize: number;
  targetCount: number;
  memorizeMs: number;
  targets: number[];
}

const RESULT_DURATION_MS = 460;
const MAX_MISTAKES_PER_BOARD = 2;

function getSpecForLevel(level: number): {
  gridSize: number;
  targetCount: number;
  memorizeMs: number;
} {
  let gridSize = 3;
  let targetCount = 3;

  if (level <= 1) {
    gridSize = 3;
    targetCount = 3;
  } else if (level === 2) {
    gridSize = 3;
    targetCount = 4;
  } else if (level === 3) {
    gridSize = 4;
    targetCount = 5;
  } else if (level === 4) {
    gridSize = 4;
    targetCount = 6;
  } else if (level === 5) {
    gridSize = 5;
    targetCount = 7;
  } else if (level === 6) {
    gridSize = 5;
    targetCount = 8;
  } else if (level === 7) {
    gridSize = 5;
    targetCount = 9;
  } else if (level <= 10) {
    gridSize = 6;
    targetCount = 10 + (level - 8);
  } else if (level <= 14) {
    gridSize = 7;
    targetCount = 13 + (level - 11);
  } else {
    gridSize = 8;
    targetCount = Math.min(30, 17 + (level - 15));
  }

  const memorizeMs =
    level <= 10
      ? 2000
      : Math.max(850, Math.round(2000 - (level - 10) * 65));

  return { gridSize, targetCount, memorizeMs };
}

function generateBoard(seed: string, boardNumber: number, level: number): BoardSpec {
  const rng = new SeededRandom(`${seed}:matrix:${boardNumber}`);
  const { gridSize, targetCount, memorizeMs } = getSpecForLevel(level);
  const total = gridSize * gridSize;
  const indices = Array.from({ length: total }, (_, i) => i);
  const shuffled = rng.shuffle(indices);

  return {
    boardNumber,
    gridSize,
    targetCount,
    memorizeMs,
    targets: shuffled.slice(0, targetCount),
  };
}

export const PatternMatrixGame: React.FC<MiniGameProps> = ({
  seed,
  paused,
  level,
  onRecordAction,
}) => {
  const { lang } = useLanguage();
  const isBn = lang === 'bn';

  const boardCounterRef = useRef(1);
  const [board, setBoard] = useState<BoardSpec>(() => generateBoard(seed, 1, level));
  const [phase, setPhase] = useState<MatrixPhase>('MEMORIZE');
  const [phaseProgress, setPhaseProgress] = useState<number>(1);
  const [foundTiles, setFoundTiles] = useState<number[]>([]);
  const [wrongTiles, setWrongTiles] = useState<number[]>([]);
  const [resultOutcome, setResultOutcome] = useState<'cleared' | 'missed' | null>(null);
  const [shakeBoard, setShakeBoard] = useState(false);

  const phaseElapsedRef = useRef<number>(0);
  const recallStartRef = useRef<number>(0);
  const pausedDurationRef = useRef<number>(0);
  const pauseStartedAtRef = useRef<number | null>(null);
  const nextBoardLevelRef = useRef<number>(level);

  useEffect(() => {
    if (paused) {
      pauseStartedAtRef.current = performance.now();
    } else if (pauseStartedAtRef.current !== null) {
      pausedDurationRef.current += performance.now() - pauseStartedAtRef.current;
      pauseStartedAtRef.current = null;
    }
  }, [paused]);

  const startNewBoard = useCallback(
    (targetLevel: number) => {
      boardCounterRef.current += 1;
      setBoard(generateBoard(seed, boardCounterRef.current, targetLevel));
      setFoundTiles([]);
      setWrongTiles([]);
      setResultOutcome(null);
      setPhase('MEMORIZE');
      setPhaseProgress(1);
      phaseElapsedRef.current = 0;
    },
    [seed]
  );

  useEffect(() => {
    if (paused || phase === 'RECALL') return;

    const targetDuration = phase === 'MEMORIZE' ? board.memorizeMs : RESULT_DURATION_MS;
    let rafId = 0;
    let lastTime = performance.now();

    const step = (now: number) => {
      const dtMs = Math.min(now - lastTime, 50);
      lastTime = now;
      phaseElapsedRef.current += dtMs;

      if (phase === 'MEMORIZE') {
        const remaining = Math.max(0, 1 - phaseElapsedRef.current / targetDuration);
        setPhaseProgress(remaining);
        if (phaseElapsedRef.current >= targetDuration) {
          setPhase('RECALL');
          recallStartRef.current = performance.now();
          pausedDurationRef.current = 0;
          return;
        }
      } else if (phase === 'RESULT') {
        if (phaseElapsedRef.current >= targetDuration) {
          startNewBoard(nextBoardLevelRef.current);
          return;
        }
      }

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [paused, phase, board.memorizeMs, startNewBoard]);

  const handleTileTap = (index: number) => {
    if (paused || phase !== 'RECALL') return;
    if (foundTiles.includes(index) || wrongTiles.includes(index)) return;

    const now = performance.now();
    const elapsedMs = Math.max(
      80,
      Math.round(now - recallStartRef.current - pausedDurationRef.current)
    );
    recallStartRef.current = now;
    pausedDurationRef.current = 0;

    const isTarget = board.targets.includes(index);

    if (isTarget) {
      const nextFound = [...foundTiles, index];
      setFoundTiles(nextFound);

      const boardCleared = nextFound.length === board.targetCount;
      if (boardCleared) {
        const nextLevel = level + 1;
        nextBoardLevelRef.current = nextLevel;
        setResultOutcome('cleared');
        setPhase('RESULT');
        phaseElapsedRef.current = 0;

        onRecordAction({
          correct: true,
          basePoints: 90 + board.targetCount * 16 + level * 8,
          reactionMs: elapsedMs,
          levelDelta: 1,
          popupLabel: isBn
            ? `প্যাটার্ন সম্পন্ন · লেভেল ${nextLevel}`
            : `Pattern cleared · Lv ${nextLevel}`,
        });
      } else {
        onRecordAction({
          correct: true,
          basePoints: 45 + level * 2,
          reactionMs: elapsedMs,
        });
      }
    } else {
      const nextWrong = [...wrongTiles, index];
      setWrongTiles(nextWrong);
      setShakeBoard(true);
      window.setTimeout(() => setShakeBoard(false), 230);

      const outOfTries = nextWrong.length >= MAX_MISTAKES_PER_BOARD;
      if (outOfTries) {
        const nextLevel = Math.max(1, level - 1);
        nextBoardLevelRef.current = nextLevel;
        setResultOutcome('missed');
        setPhase('RESULT');
        phaseElapsedRef.current = 0;
        soundEngine.playWrong();
        onRecordAction({
          correct: false,
          basePoints: 0,
          levelDelta: nextLevel < level ? -1 : 0,
          popupLabel: isBn ? 'প্যাটার্ন মিস হয়েছে' : 'Pattern missed',
          suppressSound: true,
        });
      } else {
        onRecordAction({
          correct: false,
          basePoints: 0,
          popupLabel: isBn ? 'ভুল ঘর' : 'Miss',
        });
      }
    }
  };

  const remainingToFind = board.targetCount - foundTiles.length;
  const totalCells = board.gridSize * board.gridSize;
  const gridGapClass =
    board.gridSize >= 7
      ? 'gap-1 sm:gap-1.5'
      : board.gridSize >= 6
        ? 'gap-1.5 sm:gap-2'
        : 'gap-2 sm:gap-2.5';
  const tileRadiusClass = board.gridSize >= 7 ? 'rounded-lg' : 'rounded-xl';
  const iconSizeClass = board.gridSize >= 7 ? 'h-3.5 w-3.5' : 'h-5 w-5';

  return (
    <div className="flex w-full max-w-md flex-col items-center justify-center px-2">
      {/* Phase Instruction Line */}
      <div className="mb-4 flex w-full items-center justify-between gap-2 text-xs sm:text-sm">
        <span className="font-medium text-slate-200">
          {phase === 'MEMORIZE' &&
            (isBn
              ? `মনে রাখুন (${(board.memorizeMs / 1000).toFixed(1)} সে)`
              : `Memorize (${(board.memorizeMs / 1000).toFixed(1)}s)`)}
          {phase === 'RECALL' &&
            (isBn
              ? `বাকি ${remainingToFind}টি ঘরে ট্যাপ করুন`
              : `Tap ${remainingToFind} remaining ${remainingToFind === 1 ? 'tile' : 'tiles'}`)}
          {phase === 'RESULT' &&
            (resultOutcome === 'cleared'
              ? isBn
                ? 'প্যাটার্ন মিলে গেছে'
                : 'Pattern matched'
              : isBn
                ? 'মিস হওয়া ঘরগুলো দেখানো হয়েছে'
                : 'Missed tiles revealed')}
        </span>
        <span className="font-mono-tabular shrink-0 text-slate-400">
          {board.gridSize}×{board.gridSize} ·{' '}
          {isBn ? `${board.targetCount}টি ঘর` : `${board.targetCount} tiles`}
        </span>
      </div>

      {/* Interactive Matrix Grid */}
      <div
        className={`grid aspect-square w-full max-w-[360px] rounded-2xl border border-slate-800/90 bg-[#0D1422] p-2.5 sm:max-w-[430px] sm:p-4 ${gridGapClass} ${
          shakeBoard ? 'animate-lumen-shake' : ''
        }`}
        style={{
          gridTemplateColumns: `repeat(${board.gridSize}, minmax(0, 1fr))`,
        }}
      >
        {Array.from({ length: totalCells }, (_, idx) => {
          const isTarget = board.targets.includes(idx);
          const isFound = foundTiles.includes(idx);
          const isWrong = wrongTiles.includes(idx);
          const isRevealMissed =
            phase === 'RESULT' && resultOutcome === 'missed' && isTarget && !isFound;
          const isShowingPattern = phase === 'MEMORIZE' && isTarget;

          let tileClasses =
            'border-slate-800/90 bg-[#152033] hover:border-slate-700 hover:bg-[#1A273E]';

          if (isShowingPattern) {
            tileClasses =
              'border-cyan-300/80 bg-cyan-400/90 text-slate-950 shadow-[0_0_20px_rgba(34,211,238,0.28)] scale-[0.98]';
          } else if (isFound) {
            tileClasses =
              resultOutcome === 'cleared'
                ? 'border-emerald-300/90 bg-emerald-400/90 text-slate-950 animate-lumen-pop'
                : 'border-cyan-300/80 bg-cyan-400/85 text-slate-950 animate-lumen-pop';
          } else if (isWrong) {
            tileClasses = 'border-rose-400/80 bg-rose-500/25 text-rose-300';
          } else if (isRevealMissed) {
            tileClasses = 'border-amber-400/80 bg-amber-400/30 text-amber-200';
          }

          return (
            <button
              key={idx}
              type="button"
              disabled={phase !== 'RECALL' || paused}
              onClick={() => handleTileTap(idx)}
              aria-label={isBn ? `ঘর ${idx + 1}` : `Grid tile ${idx + 1}`}
              className={`relative flex aspect-square min-w-0 items-center justify-center border transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-cyan-400 disabled:cursor-default ${tileRadiusClass} ${tileClasses}`}
            >
              {isShowingPattern && (
                <span
                  className="h-2 w-2 rotate-45 rounded-[2px] bg-slate-950/75"
                  aria-hidden="true"
                />
              )}
              {isFound && <Check className={`${iconSizeClass} stroke-[2.5]`} aria-hidden="true" />}
              {isWrong && <X className={`${iconSizeClass} stroke-[2.5]`} aria-hidden="true" />}
              {isRevealMissed && (
                <span
                  className="h-2 w-2 rotate-45 rounded-[2px] bg-amber-300"
                  aria-hidden="true"
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Memorize Countdown / Recall Progress Strip */}
      <div className="mt-4 h-1.5 w-full max-w-[360px] overflow-hidden rounded-full bg-slate-900 sm:max-w-[430px]">
        <div
          className={`h-full origin-left rounded-full transition-colors duration-150 ${
            phase === 'MEMORIZE'
              ? 'bg-cyan-400'
              : resultOutcome === 'cleared'
                ? 'bg-emerald-400'
                : resultOutcome === 'missed'
                  ? 'bg-amber-400'
                  : 'bg-slate-700'
          }`}
          style={{
            transform: `scaleX(${
              phase === 'MEMORIZE'
                ? phaseProgress
                : phase === 'RECALL'
                  ? foundTiles.length / board.targetCount
                  : 1
            })`,
          }}
        />
      </div>
    </div>
  );
};
