import React, { useEffect, useRef, useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { Language, MiniGameProps } from '../../types/game';
import { SeededRandom } from '../../utils/rng';

type DiffMode = 'rotation' | 'missing-line' | 'shade' | 'notch';
type GlyphType = 'chevron' | 'reticle' | 'bracket' | 'hexagon';

interface OddBoard {
  id: number;
  gridSize: number;
  oddIndex: number;
  diffMode: DiffMode;
  glyph: GlyphType;
  baseRotation: number;
  oddRotation: number;
  baseColor: string;
  oddColor: string;
}

const PALETTE_HUES = [190, 158, 38, 345, 258];

function getCueLabel(diffMode: DiffMode, lang: Language): string {
  const isBn = lang === 'bn';
  switch (diffMode) {
    case 'rotation':
      return isBn ? 'সূক্ষ্ম ঘূর্ণনটি খুঁজুন' : 'Spot the subtle rotation';
    case 'missing-line':
      return isBn ? 'বাদ পড়া রেখাটি খুঁজুন' : 'Spot the missing segment';
    case 'shade':
      return isBn ? 'রঙের সূক্ষ্ম পার্থক্য খুঁজুন' : 'Spot the tone shift';
    case 'notch':
      return isBn ? 'ভেতরের অমিল খুঁজুন' : 'Spot the inner offset';
  }
}

function getGridSizeForLevel(level: number): number {
  if (level <= 2) return 3;
  if (level <= 5) return 4;
  if (level <= 9) return 5;
  if (level <= 14) return 6;
  return 7;
}

function generateOddBoard(seed: string, level: number, id: number): OddBoard {
  const rng = new SeededRandom(`${seed}:odd:${id}`);
  const gridSize = getGridSizeForLevel(level);
  const total = gridSize * gridSize;
  const oddIndex = rng.int(0, total - 1);

  const modes: DiffMode[] = ['rotation', 'missing-line', 'shade', 'notch'];
  const diffMode = rng.pick(modes);
  const glyph = rng.pick<GlyphType>(['chevron', 'reticle', 'bracket', 'hexagon']);

  const hue = rng.pick(PALETTE_HUES);
  const baseLightness = 58;
  const baseColor = `hsl(${hue}, 82%, ${baseLightness}%)`;

  const rotDelta = Math.max(15, Math.round(90 - Math.min(10, level - 1) * 7.5));
  const baseRotation = rng.pick([0, 45, 90, 135, 180, 225, 270]);
  const oddRotation =
    diffMode === 'rotation'
      ? (baseRotation + (rng.next() < 0.5 ? rotDelta : -rotDelta) + 360) % 360
      : baseRotation;

  const shadeDelta = Math.max(12, Math.round(28 - Math.min(12, level - 1) * 1.3));
  const oddLightness =
    diffMode === 'shade' ? Math.max(26, baseLightness - shadeDelta) : baseLightness;
  const oddColor = `hsl(${hue}, 82%, ${oddLightness}%)`;

  return {
    id,
    gridSize,
    oddIndex,
    diffMode,
    glyph,
    baseRotation,
    oddRotation,
    baseColor,
    oddColor,
  };
}

const OddTileGlyph: React.FC<{
  board: OddBoard;
  isOdd: boolean;
}> = ({ board, isOdd }) => {
  const color = isOdd ? board.oddColor : board.baseColor;
  const rot = isOdd ? board.oddRotation : board.baseRotation;
  const missingSeg = isOdd && board.diffMode === 'missing-line';
  const flippedNotch = isOdd && board.diffMode === 'notch';

  return (
    <svg
      viewBox="0 0 40 40"
      className="h-[72%] w-[72%]"
      style={{ transform: `rotate(${rot}deg)` }}
      aria-hidden="true"
    >
      {board.glyph === 'chevron' && (
        <>
          <path
            d="M11 25L20 13L29 25"
            fill="none"
            stroke={color}
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {!missingSeg && (
            <line
              x1="14"
              y1="29"
              x2="26"
              y2="29"
              stroke={color}
              strokeWidth="2.6"
              strokeLinecap="round"
            />
          )}
          <circle cx={flippedNotch ? '24' : '20'} cy="21" r="2.3" fill={color} />
        </>
      )}

      {board.glyph === 'reticle' && (
        <>
          <circle cx="20" cy="20" r="10.5" fill="none" stroke={color} strokeWidth="2.4" />
          <line x1="20" y1="5" x2="20" y2="11" stroke={color} strokeWidth="2.4" strokeLinecap="round" />
          <line x1="20" y1="29" x2="20" y2="35" stroke={color} strokeWidth="2.4" strokeLinecap="round" />
          <line x1="5" y1="20" x2="11" y2="20" stroke={color} strokeWidth="2.4" strokeLinecap="round" />
          {!missingSeg && (
            <line x1="29" y1="20" x2="35" y2="20" stroke={color} strokeWidth="2.4" strokeLinecap="round" />
          )}
          <circle cx={flippedNotch ? '16.5' : '20'} cy="20" r="2.4" fill={color} />
        </>
      )}

      {board.glyph === 'bracket' && (
        <>
          <path
            d="M12 12H28V28"
            fill="none"
            stroke={color}
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {!missingSeg && (
            <line
              x1="12"
              y1="28"
              x2="22"
              y2="18"
              stroke={color}
              strokeWidth="2.6"
              strokeLinecap="round"
            />
          )}
          <rect
            x={flippedNotch ? '22' : '11'}
            y={flippedNotch ? '22' : '18'}
            width="5"
            height="5"
            rx="1.2"
            fill={color}
          />
        </>
      )}

      {board.glyph === 'hexagon' && (
        <>
          <polygon
            points="20,7 31,13.5 31,26.5 20,33 9,26.5 9,13.5"
            fill="none"
            stroke={color}
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          {!missingSeg && (
            <line
              x1="20"
              y1="7"
              x2="20"
              y2="20"
              stroke={color}
              strokeWidth="2.4"
              strokeLinecap="round"
            />
          )}
          <circle cx={flippedNotch ? '25' : '20'} cy="23" r="2.8" fill={color} />
        </>
      )}
    </svg>
  );
};

export const OddOneOutGame: React.FC<MiniGameProps> = ({
  seed,
  paused,
  level,
  onRecordAction,
}) => {
  const { lang } = useLanguage();
  const isBn = lang === 'bn';

  const boardCounterRef = useRef(1);
  const [board, setBoard] = useState<OddBoard>(() => generateOddBoard(seed, level, 1));
  const [picked, setPicked] = useState<{ idx: number; ok: boolean } | null>(null);
  const [shakeBoard, setShakeBoard] = useState(false);

  const shownAtRef = useRef<number>(performance.now());
  const pausedDurationRef = useRef<number>(0);
  const pauseStartedAtRef = useRef<number | null>(null);
  const lockedRef = useRef(false);

  useEffect(() => {
    if (paused) {
      pauseStartedAtRef.current = performance.now();
    } else if (pauseStartedAtRef.current !== null) {
      pausedDurationRef.current += performance.now() - pauseStartedAtRef.current;
      pauseStartedAtRef.current = null;
    }
  }, [paused]);

  const handleTileTap = (idx: number) => {
    if (paused || lockedRef.current) return;

    const now = performance.now();
    const reactionMs = Math.max(
      110,
      Math.round(now - shownAtRef.current - pausedDurationRef.current)
    );

    const isCorrect = idx === board.oddIndex;
    if (isCorrect) {
      lockedRef.current = true;
      setPicked({ idx, ok: true });

      const nextLevel = level + 1;
      const speedBonus = Math.max(0, Math.round((3200 - reactionMs) / 28));
      onRecordAction({
        correct: true,
        basePoints: 95 + board.gridSize * 14 + speedBonus,
        reactionMs,
        levelDelta: 1,
        popupLabel: isBn ? `পাওয়া গেছে · লেভেল ${nextLevel}` : `Found · Lv ${nextLevel}`,
      });

      window.setTimeout(() => {
        boardCounterRef.current += 1;
        setBoard(generateOddBoard(seed, nextLevel, boardCounterRef.current));
        setPicked(null);
        shownAtRef.current = performance.now();
        pausedDurationRef.current = 0;
        lockedRef.current = false;
      }, 210);
    } else {
      setPicked({ idx, ok: false });
      setShakeBoard(true);
      window.setTimeout(() => {
        setShakeBoard(false);
        setPicked((cur) => (cur && !cur.ok && cur.idx === idx ? null : cur));
      }, 240);

      onRecordAction({
        correct: false,
        basePoints: 0,
        popupLabel: isBn ? 'ভালো করে দেখুন' : 'Look closer',
      });
    }
  };

  const total = board.gridSize * board.gridSize;
  const gapClass =
    board.gridSize >= 7
      ? 'gap-1 sm:gap-1.5'
      : board.gridSize >= 6
        ? 'gap-1.5 sm:gap-2'
        : 'gap-2 sm:gap-2.5';
  const radiusClass = board.gridSize >= 6 ? 'rounded-lg' : 'rounded-xl';

  return (
    <div className="flex w-full max-w-md flex-col items-center justify-center px-2">
      <div className="mb-4 flex w-full items-center justify-between gap-2 text-xs sm:text-sm">
        <span className="font-medium text-slate-200">{getCueLabel(board.diffMode, lang)}</span>
        <span className="font-mono-tabular shrink-0 text-rose-300/90">
          {board.gridSize}×{board.gridSize} {isBn ? 'ম্যাট্রিক্স' : 'matrix'}
        </span>
      </div>

      <div
        key={board.id}
        className={`animate-lumen-pop grid aspect-square w-full max-w-[360px] rounded-2xl border border-slate-800/90 bg-[#0D1422] p-2.5 sm:max-w-[430px] sm:p-4 ${gapClass} ${
          shakeBoard ? 'animate-lumen-shake border-rose-500/45' : ''
        }`}
        style={{
          gridTemplateColumns: `repeat(${board.gridSize}, minmax(0, 1fr))`,
        }}
      >
        {Array.from({ length: total }, (_, idx) => {
          const isOdd = idx === board.oddIndex;
          const isPicked = picked?.idx === idx;

          let tileClass =
            'border-slate-800/90 bg-[#141E30] hover:border-slate-600 hover:bg-[#19263D]';
          if (isPicked) {
            tileClass = picked.ok
              ? 'border-emerald-400 bg-emerald-400/20 scale-95'
              : 'border-rose-400 bg-rose-500/25 scale-95';
          }

          return (
            <button
              key={idx}
              type="button"
              disabled={paused}
              onClick={() => handleTileTap(idx)}
              aria-label={isBn ? `প্যাটার্ন ঘর ${idx + 1}` : `Pattern tile ${idx + 1}`}
              className={`flex aspect-square min-w-0 items-center justify-center border transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-rose-400 ${radiusClass} ${tileClass}`}
            >
              <OddTileGlyph board={board} isOdd={isOdd} />
            </button>
          );
        })}
      </div>
    </div>
  );
};
