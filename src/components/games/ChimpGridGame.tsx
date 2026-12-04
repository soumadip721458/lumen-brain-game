import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Heart, Zap } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { MiniGameProps } from '../../types/game';
import { SeededRandom } from '../../utils/rng';

type ChimpPhase = 'PEEK' | 'RECALL' | 'RESULT';

interface ChimpBoardSpec {
  boardNumber: number;
  cols: number;
  rows: number;
  count: number;
  peekMs: number;
  /** Maps grid cell index -> 1-based number (1..N) */
  cellToNumber: Record<number, number>;
  /** Maps 1-based number -> grid cell index */
  numberToCell: Record<number, number>;
}

const PEEK_DURATION_MS = 3000;
const RESULT_CLEAR_MS = 520;
const RESULT_MISS_MS = 880;
const MAX_LIVES = 3;

function getSpecForLevel(level: number): {
  cols: number;
  rows: number;
  count: number;
  peekMs: number;
} {
  const safeLevel = Math.max(1, Math.floor(level));
  // Starts at N = 4 on Level 1 and scales infinitely up to 12+ and beyond
  const count = Math.min(24, 3 + safeLevel);

  let cols = 4;
  let rows = 3;

  if (count <= 5) {
    cols = 4;
    rows = 3; // 12 cells
  } else if (count <= 8) {
    cols = 4;
    rows = 4; // 16 cells
  } else if (count <= 11) {
    cols = 5;
    rows = 4; // 20 cells
  } else if (count <= 18) {
    cols = 5;
    rows = 5; // 25 cells
  } else {
    cols = 6;
    rows = 5; // 30 cells
  }

  return {
    cols,
    rows,
    count,
    peekMs: PEEK_DURATION_MS,
  };
}

function generateChimpBoard(seed: string, boardNumber: number, level: number): ChimpBoardSpec {
  const rng = new SeededRandom(`${seed}:chimp:${boardNumber}`);
  const { cols, rows, count, peekMs } = getSpecForLevel(level);
  const totalCells = cols * rows;
  const indices = Array.from({ length: totalCells }, (_, i) => i);
  const chosenCells = rng.shuffle(indices).slice(0, count);

  const cellToNumber: Record<number, number> = {};
  const numberToCell: Record<number, number> = {};

  chosenCells.forEach((cellIdx, i) => {
    const num = i + 1;
    cellToNumber[cellIdx] = num;
    numberToCell[num] = cellIdx;
  });

  return {
    boardNumber,
    cols,
    rows,
    count,
    peekMs,
    cellToNumber,
    numberToCell,
  };
}

export const ChimpGridGame: React.FC<MiniGameProps> = ({
  seed,
  paused,
  level,
  onRecordAction,
  onEndRoundEarly,
}) => {
  const { lang } = useLanguage();
  const isBn = lang === 'bn';

  const boardCounterRef = useRef(1);
  const [board, setBoard] = useState<ChimpBoardSpec>(() => generateChimpBoard(seed, 1, level));
  const [phase, setPhase] = useState<ChimpPhase>('PEEK');
  const [peekProgress, setPeekProgress] = useState<number>(1);
  const [nextExpected, setNextExpected] = useState<number>(1);
  const [clearedNumbers, setClearedNumbers] = useState<number[]>([]);
  const [lives, setLives] = useState<number>(MAX_LIVES);
  const [wrongCell, setWrongCell] = useState<number | null>(null);
  const [missedExpectedNum, setMissedExpectedNum] = useState<number | null>(null);
  const [resultOutcome, setResultOutcome] = useState<'cleared' | 'missed' | null>(null);
  const [shakeBoard, setShakeBoard] = useState(false);

  const phaseElapsedRef = useRef<number>(0);
  const lastActionRef = useRef<number>(performance.now());
  const pausedDurationRef = useRef<number>(0);
  const pauseStartedAtRef = useRef<number | null>(null);
  const nextBoardLevelRef = useRef<number>(level);
  const outOfLivesRef = useRef<boolean>(false);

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
      setBoard(generateChimpBoard(seed, boardCounterRef.current, targetLevel));
      setPhase('PEEK');
      setPeekProgress(1);
      setNextExpected(1);
      setClearedNumbers([]);
      setWrongCell(null);
      setMissedExpectedNum(null);
      setResultOutcome(null);
      phaseElapsedRef.current = 0;
      lastActionRef.current = performance.now();
      pausedDurationRef.current = 0;
    },
    [seed]
  );

  // Handles 3-second PEEK countdown bar and RESULT reveal transition
  useEffect(() => {
    if (paused || phase === 'RECALL') return;

    const targetDuration =
      phase === 'PEEK'
        ? board.peekMs
        : resultOutcome === 'cleared'
          ? RESULT_CLEAR_MS
          : RESULT_MISS_MS;

    let rafId = 0;
    let lastTime = performance.now();

    const step = (now: number) => {
      const dtMs = Math.min(now - lastTime, 50);
      lastTime = now;
      phaseElapsedRef.current += dtMs;

      if (phase === 'PEEK') {
        const remaining = Math.max(0, 1 - phaseElapsedRef.current / targetDuration);
        setPeekProgress(remaining);
        if (phaseElapsedRef.current >= targetDuration) {
          setPhase('RECALL');
          lastActionRef.current = performance.now();
          pausedDurationRef.current = 0;
          return;
        }
      } else if (phase === 'RESULT') {
        if (phaseElapsedRef.current >= targetDuration) {
          if (outOfLivesRef.current) {
            onEndRoundEarly?.();
            return;
          }
          startNewBoard(nextBoardLevelRef.current);
          return;
        }
      }

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [paused, phase, board.peekMs, resultOutcome, startNewBoard, onEndRoundEarly]);

  const handleCellTap = (cellIdx: number) => {
    if (paused || phase === 'RESULT') return;

    const tileNumber = board.cellToNumber[cellIdx];
    // Ignore taps on empty background slots or already-cleared tiles
    if (tileNumber === undefined || clearedNumbers.includes(tileNumber)) return;

    const now = performance.now();
    const reactionMs = Math.max(
      90,
      Math.round(now - lastActionRef.current - pausedDurationRef.current)
    );
    lastActionRef.current = now;
    pausedDurationRef.current = 0;

    if (tileNumber === nextExpected) {
      const updatedCleared = [...clearedNumbers, tileNumber];
      setClearedNumbers(updatedCleared);

      // Tapping "1" during PEEK immediately hides 2..N behind solid glowing cards & awards speed bonus
      if (tileNumber === 1 && phase === 'PEEK') {
        const remainingRatio = Math.max(0, 1 - phaseElapsedRef.current / board.peekMs);
        const speedBonus = Math.round(remainingRatio * 55);
        setPhase('RECALL');
        setPeekProgress(0);
        setNextExpected(2);

        onRecordAction({
          correct: true,
          basePoints: 45 + speedBonus + level * 3,
          reactionMs,
          popupLabel:
            speedBonus >= 24
              ? isBn
                ? 'দ্রুত শুরু বোনাস'
                : 'Speed Bonus'
              : undefined,
        });
        return;
      }

      // Check if the full sequence 1..N is cleared
      if (tileNumber === board.count) {
        const nextLevel = level + 1;
        nextBoardLevelRef.current = nextLevel;
        setResultOutcome('cleared');
        setPhase('RESULT');
        phaseElapsedRef.current = 0;

        onRecordAction({
          correct: true,
          basePoints: 100 + board.count * 18 + level * 10,
          reactionMs,
          levelDelta: 1,
          popupLabel: isBn
            ? `গ্রিড সম্পন্ন · লেভেল ${nextLevel}`
            : `Grid cleared · Lv ${nextLevel}`,
        });
      } else {
        setNextExpected(tileNumber + 1);
        onRecordAction({
          correct: true,
          basePoints: 45 + level * 3,
          reactionMs,
        });
      }
    } else {
      // Wrong tile tapped: reveal missed expected number, shake board, deduct a life
      const remainingLives = Math.max(0, lives - 1);
      setLives(remainingLives);
      setWrongCell(cellIdx);
      setMissedExpectedNum(nextExpected);
      setResultOutcome('missed');
      setPhase('RESULT');
      phaseElapsedRef.current = 0;

      setShakeBoard(true);
      window.setTimeout(() => setShakeBoard(false), 260);

      const nextLevel = Math.max(1, level - 1);
      nextBoardLevelRef.current = nextLevel;

      if (remainingLives <= 0) {
        outOfLivesRef.current = true;
      }

      onRecordAction({
        correct: false,
        basePoints: 0,
        levelDelta: remainingLives > 0 && nextLevel < level ? -1 : 0,
        popupLabel:
          remainingLives <= 0
            ? isBn
              ? 'সব লাইফ শেষ!'
              : 'Out of lives'
            : isBn
              ? `ভুল! সঠিক ছিল ${nextExpected}`
              : `Missed #${nextExpected}`,
      });
    }
  };

  const totalCells = board.cols * board.rows;
  const isCompactGrid = board.cols >= 5;
  const gridGapClass = board.cols >= 6 ? 'gap-1.5' : isCompactGrid ? 'gap-2' : 'gap-2.5';
  const tileTextClass =
    board.cols >= 6
      ? 'text-base sm:text-lg'
      : isCompactGrid
        ? 'text-lg sm:text-xl'
        : 'text-xl sm:text-2xl';
  const tileRadiusClass = board.cols >= 6 ? 'rounded-lg' : 'rounded-xl';

  const peekSecondsLeft = Math.max(0, (peekProgress * board.peekMs) / 1000).toFixed(1);

  return (
    <div className="flex w-full max-w-md flex-col items-center justify-center px-2">
      {/* Status & Lives Strip */}
      <div className="mb-3.5 flex w-full max-w-[360px] items-center justify-between gap-2 text-xs sm:max-w-[430px] sm:text-sm">
        <div className="flex min-w-0 items-center gap-2">
          <span className="truncate font-medium text-slate-200">
            {phase === 'PEEK' &&
              (isBn
                ? `১ ট্যাপ করুন (দ্রুত বোনাস · ${peekSecondsLeft} সে)`
                : `Tap 1 to hide & race (${peekSecondsLeft}s)`)}
            {phase === 'RECALL' &&
              (isBn
                ? `পরবর্তী সংখ্যা: ${nextExpected} / ${board.count}`
                : `Tap #${nextExpected} of ${board.count} from memory`)}
            {phase === 'RESULT' &&
              (resultOutcome === 'cleared'
                ? isBn
                  ? 'নিখুঁত ফটোগ্রাফিক স্মৃতি!'
                  : 'Flawless photographic recall!'
                : isBn
                  ? `সঠিক ঘর ছিল #${missedExpectedNum}`
                  : `Missed tile #${missedExpectedNum} revealed`)}
          </span>
        </div>

        {/* 3-Life Hearts Indicator + Tile Count */}
        <div className="flex shrink-0 items-center gap-2.5">
          <span className="font-mono-tabular hidden text-xs text-slate-400 sm:inline">
            1–{board.count}
          </span>
          <div
            className="flex items-center gap-1"
            aria-label={isBn ? `বাকি লাইফ: ${lives}` : `Lives remaining: ${lives}`}
          >
            {Array.from({ length: MAX_LIVES }, (_, i) => {
              const active = i < lives;
              return (
                <Heart
                  key={i}
                  className={`h-4 w-4 transition-all duration-200 ${
                    active
                      ? 'fill-rose-400 text-rose-400 drop-shadow-[0_0_6px_rgba(251,113,133,0.45)]'
                      : 'text-slate-700'
                  }`}
                />
              );
            })}
          </div>
        </div>
      </div>

      {/* Interactive Chimp Grid */}
      <div
        className={`grid w-full max-w-[360px] rounded-2xl border border-slate-800/90 bg-[#0D1422] p-2.5 sm:max-w-[430px] sm:p-4 ${
          !paused ? 'touch-none' : ''
        } ${gridGapClass} ${
          shakeBoard ? 'animate-lumen-shake' : ''
        }`}
        style={{
          gridTemplateColumns: `repeat(${board.cols}, minmax(0, 1fr))`,
        }}
      >
        {Array.from({ length: totalCells }, (_, cellIdx) => {
          const tileNumber = board.cellToNumber[cellIdx];
          const hasNumber = tileNumber !== undefined;

          if (!hasNumber) {
            return (
              <div
                key={cellIdx}
                aria-hidden="true"
                className={`aspect-square min-w-0 border border-slate-800/40 bg-[#0A101C]/70 ${tileRadiusClass}`}
              />
            );
          }

          const isCleared = clearedNumbers.includes(tileNumber);
          const isWrongTap = wrongCell === cellIdx;
          const isMissedTarget =
            phase === 'RESULT' &&
            resultOutcome === 'missed' &&
            tileNumber === missedExpectedNum;
          const isHiddenCard = phase === 'RECALL' && !isCleared;
          const isPeekFirst = phase === 'PEEK' && tileNumber === 1;
          const isRevealOther =
            phase === 'RESULT' &&
            resultOutcome === 'missed' &&
            !isCleared &&
            !isWrongTap &&
            !isMissedTarget;

          let cardClass =
            'border-slate-700/80 bg-[#142034] text-slate-100 hover:border-cyan-400/60';

          if (isCleared) {
            cardClass =
              resultOutcome === 'cleared'
                ? 'border-emerald-300/80 bg-emerald-400/20 text-emerald-200 animate-lumen-pop'
                : 'border-emerald-500/35 bg-emerald-500/10 text-emerald-400/70';
          } else if (isWrongTap) {
            cardClass =
              'border-rose-400 bg-rose-500/25 text-rose-200 shadow-[0_0_18px_rgba(251,113,133,0.35)]';
          } else if (isMissedTarget) {
            cardClass =
              'border-amber-300 bg-amber-400/25 text-amber-100 shadow-[0_0_20px_rgba(251,191,36,0.4)] animate-lumen-pop';
          } else if (isRevealOther) {
            cardClass = 'border-slate-700/70 bg-[#162236] text-slate-400';
          } else if (isHiddenCard) {
            // Solid glowing neon card hiding the number during recall
            cardClass =
              'border-emerald-300/85 bg-gradient-to-br from-emerald-400 to-cyan-400 text-slate-950 shadow-[0_0_20px_rgba(52,211,153,0.32)] hover:brightness-110 active:scale-[0.94]';
          } else if (isPeekFirst) {
            // Highlight "1" during PEEK to invite an instant speed-bonus tap
            cardClass =
              'border-cyan-300 bg-cyan-400/20 text-cyan-100 shadow-[0_0_22px_rgba(34,211,238,0.38)] hover:bg-cyan-400/30 active:scale-[0.95]';
          } else {
            // Visible 2..N during PEEK
            cardClass =
              'border-slate-700/90 bg-[#152238] text-slate-50 shadow-[0_0_12px_rgba(34,211,238,0.12)] hover:border-slate-600';
          }

          return (
            <button
              key={cellIdx}
              type="button"
              disabled={paused || phase === 'RESULT' || isCleared}
              onClick={() => handleCellTap(cellIdx)}
              aria-label={
                isHiddenCard
                  ? isBn
                    ? `লুকানো কার্ড`
                    : `Hidden memory card`
                  : isBn
                    ? `সংখ্যা ${tileNumber}`
                    : `Number ${tileNumber}`
              }
              className={`font-mono-tabular relative flex aspect-square min-w-0 items-center justify-center border font-bold transition-all duration-150 touch-manipulation select-none focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-cyan-400 disabled:cursor-default ${tileRadiusClass} ${tileTextClass} ${cardClass}`}
            >
              {isHiddenCard ? (
                <span
                  className="h-2.5 w-2.5 rotate-45 rounded-[2px] bg-slate-950/45"
                  aria-hidden="true"
                />
              ) : (
                <span>{tileNumber}</span>
              )}

              {isPeekFirst && (
                <Zap
                  className="pointer-events-none absolute top-1 right-1 h-3 w-3 text-cyan-300"
                  aria-hidden="true"
                />
              )}
            </button>
          );
        })}
      </div>

      {/* 3-Second Peek Timer Bar / Recall Progress Bar */}
      <div className="mt-4 w-full max-w-[360px] sm:max-w-[430px]">
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-900">
          <div
            className={`h-full origin-left rounded-full transition-colors duration-150 ${
              phase === 'PEEK'
                ? 'bg-cyan-400'
                : resultOutcome === 'cleared'
                  ? 'bg-emerald-400'
                  : resultOutcome === 'missed'
                    ? 'bg-rose-400'
                    : 'bg-emerald-400'
            }`}
            style={{
              transform: `scaleX(${
                phase === 'PEEK'
                  ? peekProgress
                  : phase === 'RECALL'
                    ? clearedNumbers.length / board.count
                    : 1
              })`,
            }}
          />
        </div>
        <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-500">
          <span>
            {phase === 'PEEK'
              ? isBn
                ? 'দ্রুত ১ ট্যাপ করলে স্পিড বোনাস পাবেন'
                : 'Tap 1 early for a speed bonus'
              : phase === 'RECALL'
                ? isBn
                  ? `সম্পন্ন: ${clearedNumbers.length}/${board.count}`
                  : `Cleared: ${clearedNumbers.length}/${board.count}`
                : resultOutcome === 'cleared'
                  ? isBn
                    ? 'পরবর্তী লেভেল লোড হচ্ছে...'
                    : 'Advancing to next level...'
                  : lives > 0
                    ? isBn
                      ? 'পরবর্তী বোর্ড প্রস্তুত হচ্ছে...'
                      : 'Loading next grid...'
                    : isBn
                      ? 'রাউন্ড শেষ হচ্ছে...'
                      : 'Finishing round...'}
          </span>
          <span className="font-mono-tabular">
            {board.cols}×{board.rows} · {board.count}{' '}
            {isBn ? 'কার্ড' : 'cards'}
          </span>
        </div>
      </div>
    </div>
  );
};
