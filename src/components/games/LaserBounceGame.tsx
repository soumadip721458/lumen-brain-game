import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Crosshair, RotateCw, Zap } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { MiniGameProps } from '../../types/game';
import { SeededRandom } from '../../utils/rng';
import { soundEngine } from '../../utils/sound';

type Direction = 'UP' | 'RIGHT' | 'DOWN' | 'LEFT';
type MirrorKind = '/' | '\\';

type CellType = 'EMPTY' | 'EMITTER' | 'TARGET' | 'WALL' | 'MIRROR';

interface GridCell {
  type: CellType;
  /** Present on MIRROR cells */
  mirror?: MirrorKind;
  /** Cumulative clockwise degrees so CSS rotation always spins smoothly forward by +90° */
  rotationDeg?: number;
  /** Present on EMITTER cell */
  emitterDir?: Direction;
}

interface LaserPuzzle {
  boardNumber: number;
  size: number;
  emitter: { r: number; c: number; dir: Direction };
  target: { r: number; c: number };
  cells: GridCell[][];
  parMoves: number;
  requiredBounces: number;
}

interface RayPoint {
  x: number;
  y: number;
}

interface RaySpark {
  x: number;
  y: number;
  kind: 'bounce' | 'impact' | 'target';
}

interface RayTraceResult {
  points: RayPoint[];
  sparks: RaySpark[];
  hitTarget: boolean;
  illuminatedMirrors: Set<string>;
  bounceCount: number;
}

const CHARGE_BURST_MS = 620;

const DIR_DELTA: Record<Direction, { dr: number; dc: number }> = {
  UP: { dr: -1, dc: 0 },
  RIGHT: { dr: 0, dc: 1 },
  DOWN: { dr: 1, dc: 0 },
  LEFT: { dr: 0, dc: -1 },
};

function reflectDirection(inDir: Direction, mirror: MirrorKind): Direction {
  if (mirror === '/') {
    switch (inDir) {
      case 'RIGHT':
        return 'UP';
      case 'UP':
        return 'RIGHT';
      case 'LEFT':
        return 'DOWN';
      case 'DOWN':
        return 'LEFT';
    }
  } else {
    switch (inDir) {
      case 'RIGHT':
        return 'DOWN';
      case 'DOWN':
        return 'RIGHT';
      case 'LEFT':
        return 'UP';
      case 'UP':
        return 'LEFT';
    }
  }
}

function getMirrorForTurn(inDir: Direction, outDir: Direction): MirrorKind {
  return reflectDirection(inDir, '/') === outDir ? '/' : '\\';
}

function getPerpendicularDirs(dir: Direction): [Direction, Direction] {
  if (dir === 'UP' || dir === 'DOWN') return ['LEFT', 'RIGHT'];
  return ['UP', 'DOWN'];
}

function flipMirror(kind: MirrorKind): MirrorKind {
  return kind === '/' ? '\\' : '/';
}

function cellKey(r: number, c: number): string {
  return `${r},${c}`;
}

function traceLaserBeam(
  cells: GridCell[][],
  size: number,
  emitter: { r: number; c: number; dir: Direction }
): RayTraceResult {
  const startCx = emitter.c * 100 + 50;
  const startCy = emitter.r * 100 + 50;
  const { dr: sdr, dc: sdc } = DIR_DELTA[emitter.dir];

  // Emerge right from the emitter aperture edge
  const points: RayPoint[] = [{ x: startCx + sdc * 26, y: startCy + sdr * 26 }];
  const sparks: RaySpark[] = [];
  const illuminatedMirrors = new Set<string>();

  let r = emitter.r;
  let c = emitter.c;
  let dir: Direction = emitter.dir;
  let hitTarget = false;
  let bounceCount = 0;

  const visitedStates = new Set<string>();
  const maxSteps = size * size * 4;

  for (let step = 0; step < maxSteps; step++) {
    const { dr, dc } = DIR_DELTA[dir];
    const nr = r + dr;
    const nc = c + dc;

    // Hit outer chamber boundary
    if (nr < 0 || nr >= size || nc < 0 || nc >= size) {
      const edgeX =
        dc === 1 ? size * 100 - 4 : dc === -1 ? 4 : c * 100 + 50;
      const edgeY =
        dr === 1 ? size * 100 - 4 : dr === -1 ? 4 : r * 100 + 50;
      points.push({ x: edgeX, y: edgeY });
      sparks.push({ x: edgeX, y: edgeY, kind: 'impact' });
      break;
    }

    const stateSig = `${nr},${nc},${dir}`;
    if (visitedStates.has(stateSig)) {
      break;
    }
    visitedStates.add(stateSig);

    const cell = cells[nr][nc];
    const cx = nc * 100 + 50;
    const cy = nr * 100 + 50;

    if (cell.type === 'WALL' || cell.type === 'EMITTER') {
      // Stop right on the front face of the blocker wall or emitter chassis
      const hitX = cx - dc * 38;
      const hitY = cy - dr * 38;
      points.push({ x: hitX, y: hitY });
      sparks.push({ x: hitX, y: hitY, kind: 'impact' });
      break;
    }

    if (cell.type === 'TARGET') {
      points.push({ x: cx, y: cy });
      sparks.push({ x: cx, y: cy, kind: 'target' });
      hitTarget = true;
      break;
    }

    if (cell.type === 'MIRROR' && cell.mirror) {
      points.push({ x: cx, y: cy });
      sparks.push({ x: cx, y: cy, kind: 'bounce' });
      illuminatedMirrors.add(cellKey(nr, nc));
      bounceCount += 1;
      dir = reflectDirection(dir, cell.mirror);
      r = nr;
      c = nc;
      continue;
    }

    // Empty cell: advance straight through
    r = nr;
    c = nc;
  }

  return { points, sparks, hitTarget, illuminatedMirrors, bounceCount };
}

function getLevelConfig(level: number): {
  size: number;
  bounces: number;
  decoys: number;
  walls: number;
} {
  const lv = Math.max(1, Math.floor(level));
  if (lv === 1) return { size: 5, bounces: 2, decoys: 1, walls: 2 };
  if (lv === 2) return { size: 5, bounces: 3, decoys: 1, walls: 3 };
  if (lv === 3) return { size: 5, bounces: 3, decoys: 2, walls: 3 };
  if (lv === 4) return { size: 6, bounces: 3, decoys: 2, walls: 4 };
  if (lv === 5) return { size: 6, bounces: 4, decoys: 2, walls: 5 };
  if (lv === 6) return { size: 6, bounces: 4, decoys: 3, walls: 5 };
  if (lv === 7) return { size: 6, bounces: 4, decoys: 3, walls: 6 };
  if (lv <= 10) return { size: 7, bounces: 5, decoys: 3, walls: 7 };
  return {
    size: 7,
    bounces: Math.min(7, 5 + Math.floor((lv - 10) / 3)),
    decoys: Math.min(5, 3 + Math.floor((lv - 9) / 3)),
    walls: Math.min(10, 7 + Math.floor((lv - 9) / 2)),
  };
}

function createEmptyGrid(size: number): GridCell[][] {
  return Array.from({ length: size }, () =>
    Array.from({ length: size }, () => ({ type: 'EMPTY' as CellType }))
  );
}

function buildFallbackPuzzle(boardNumber: number, size: number): LaserPuzzle {
  const cells = createEmptyGrid(size);
  const emitter = { r: size - 1, c: 0, dir: 'RIGHT' as Direction };
  const target = { r: 0, c: size - 1 };

  cells[emitter.r][emitter.c] = { type: 'EMITTER', emitterDir: emitter.dir };
  cells[target.r][target.c] = { type: 'TARGET' };

  // Guaranteed 2-mirror Z-path: (size-1, 0) -> (size-1, size-2) [/] -> (0, size-2) [/] -> (0, size-1)
  // Wait: RIGHT into '/' goes UP; UP into '/' goes RIGHT!
  const m1c = size - 2;
  cells[size - 1][m1c] = { type: 'MIRROR', mirror: '\\', rotationDeg: 90 }; // needs '/'
  cells[0][m1c] = { type: 'MIRROR', mirror: '\\', rotationDeg: 90 }; // needs '/'
  cells[Math.floor(size / 2)][Math.floor(size / 2) - 1] = { type: 'WALL' };
  cells[1][1] = { type: 'WALL' };

  return {
    boardNumber,
    size,
    emitter,
    target,
    cells,
    parMoves: 2,
    requiredBounces: 2,
  };
}

function generateLaserPuzzle(seed: string, boardNumber: number, level: number): LaserPuzzle {
  const rng = new SeededRandom(`${seed}:laser:${boardNumber}`);
  const { size, bounces, decoys, walls } = getLevelConfig(level);

  const edgeSpawns: Array<{ r: number; c: number; dir: Direction }> = [];
  for (let i = 0; i < size; i++) {
    edgeSpawns.push({ r: i, c: 0, dir: 'RIGHT' });
    edgeSpawns.push({ r: i, c: size - 1, dir: 'LEFT' });
    edgeSpawns.push({ r: 0, c: i, dir: 'DOWN' });
    edgeSpawns.push({ r: size - 1, c: i, dir: 'UP' });
  }

  for (let attempt = 0; attempt < 90; attempt++) {
    const emitter = rng.pick(edgeSpawns);
    const pathCells = new Set<string>([cellKey(emitter.r, emitter.c)]);
    const solutionMirrors: Array<{ r: number; c: number; correctKind: MirrorKind }> = [];

    let curR = emitter.r;
    let curC = emitter.c;
    let curDir = emitter.dir;
    let walkFailed = false;

    for (let turnIdx = 0; turnIdx < bounces; turnIdx++) {
      const { dr, dc } = DIR_DELTA[curDir];
      const candidates: Array<{
        r: number;
        c: number;
        outDir: Direction;
        traversed: Array<{ r: number; c: number }>;
      }> = [];

      const traversedSoFar: Array<{ r: number; c: number }> = [];
      let sr = curR + dr;
      let sc = curC + dc;

      while (sr >= 0 && sr < size && sc >= 0 && sc < size) {
        if (pathCells.has(cellKey(sr, sc))) break;
        traversedSoFar.push({ r: sr, c: sc });

        const perpDirs = getPerpendicularDirs(curDir);
        for (const outDir of perpDirs) {
          const { dr: odr, dc: odc } = DIR_DELTA[outDir];
          const nextR = sr + odr;
          const nextC = sc + odc;
          if (
            nextR >= 0 &&
            nextR < size &&
            nextC >= 0 &&
            nextC < size &&
            !pathCells.has(cellKey(nextR, nextC))
          ) {
            candidates.push({
              r: sr,
              c: sc,
              outDir,
              traversed: [...traversedSoFar],
            });
          }
        }

        sr += dr;
        sc += dc;
      }

      if (candidates.length === 0) {
        walkFailed = true;
        break;
      }

      // Prefer non-adjacent steps when available so beams look sleek and dramatic
      const spaced = candidates.filter((cand) => cand.traversed.length >= 2);
      const chosen = rng.pick(spaced.length > 0 && rng.next() < 0.72 ? spaced : candidates);

      for (const stepCell of chosen.traversed) {
        pathCells.add(cellKey(stepCell.r, stepCell.c));
      }

      const correctKind = getMirrorForTurn(curDir, chosen.outDir);
      solutionMirrors.push({ r: chosen.r, c: chosen.c, correctKind });

      curR = chosen.r;
      curC = chosen.c;
      curDir = chosen.outDir;
    }

    if (walkFailed) continue;

    // Final leg from last mirror into Target Core
    const { dr: fdr, dc: fdc } = DIR_DELTA[curDir];
    const targetCandidates: Array<{
      r: number;
      c: number;
      traversed: Array<{ r: number; c: number }>;
    }> = [];

    const finalTraversed: Array<{ r: number; c: number }> = [];
    let tr = curR + fdr;
    let tc = curC + fdc;

    while (tr >= 0 && tr < size && tc >= 0 && tc < size) {
      if (pathCells.has(cellKey(tr, tc))) break;
      finalTraversed.push({ r: tr, c: tc });
      targetCandidates.push({
        r: tr,
        c: tc,
        traversed: [...finalTraversed],
      });
      tr += fdr;
      tc += fdc;
    }

    if (targetCandidates.length === 0) continue;

    const farTargets = targetCandidates.filter((cand) => cand.traversed.length >= 2);
    const chosenTarget = rng.pick(farTargets.length > 0 ? farTargets : targetCandidates);
    for (const stepCell of chosenTarget.traversed) {
      pathCells.add(cellKey(stepCell.r, stepCell.c));
    }

    const cells = createEmptyGrid(size);
    cells[emitter.r][emitter.c] = { type: 'EMITTER', emitterDir: emitter.dir };
    cells[chosenTarget.r][chosenTarget.c] = { type: 'TARGET' };

    // Scramble solution mirrors so player must rotate at least 2 (or all if 2 bounces)
    const mirrorIndices = Array.from({ length: solutionMirrors.length }, (_, i) => i);
    const shuffledIdx = rng.shuffle(mirrorIndices);
    const minToFlip = Math.min(
      solutionMirrors.length,
      Math.max(2, Math.ceil(solutionMirrors.length * 0.65))
    );
    const flipCount = rng.int(minToFlip, solutionMirrors.length);
    const flipSet = new Set(shuffledIdx.slice(0, flipCount));

    solutionMirrors.forEach((m, idx) => {
      const initialKind = flipSet.has(idx) ? flipMirror(m.correctKind) : m.correctKind;
      cells[m.r][m.c] = {
        type: 'MIRROR',
        mirror: initialKind,
        rotationDeg: initialKind === '/' ? 0 : 90,
      };
    });

    // Collect strictly non-path cells for dark blocker walls & decoy mirrors
    const freeCells: Array<{ r: number; c: number }> = [];
    for (let rr = 0; rr < size; rr++) {
      for (let cc = 0; cc < size; cc++) {
        if (!pathCells.has(cellKey(rr, cc))) {
          freeCells.push({ r: rr, c: cc });
        }
      }
    }

    const shuffledFree = rng.shuffle(freeCells);
    let cursor = 0;

    // Place dark blocker walls
    for (let w = 0; w < walls && cursor < shuffledFree.length; w++, cursor++) {
      const spot = shuffledFree[cursor];
      cells[spot.r][spot.c] = { type: 'WALL' };
    }

    // Place decoy mirrors
    const decoySpots: Array<{ r: number; c: number }> = [];
    for (let d = 0; d < decoys && cursor < shuffledFree.length; d++, cursor++) {
      const spot = shuffledFree[cursor];
      const kind: MirrorKind = rng.next() < 0.5 ? '/' : '\\';
      cells[spot.r][spot.c] = {
        type: 'MIRROR',
        mirror: kind,
        rotationDeg: kind === '/' ? 0 : 90,
      };
      decoySpots.push(spot);
    }

    // Verify puzzle is NOT already solved on spawn
    let initialTrace = traceLaserBeam(cells, size, emitter);
    if (initialTrace.hitTarget) {
      // Remove decoys if they accidentally created a shortcut
      for (const spot of decoySpots) {
        cells[spot.r][spot.c] = { type: 'EMPTY' };
      }
      initialTrace = traceLaserBeam(cells, size, emitter);
      if (initialTrace.hitTarget) continue;
    }

    return {
      boardNumber,
      size,
      emitter,
      target: { r: chosenTarget.r, c: chosenTarget.c },
      cells,
      parMoves: flipSet.size,
      requiredBounces: solutionMirrors.length,
    };
  }

  return buildFallbackPuzzle(boardNumber, size);
}

function getEmitterArrowRotation(dir: Direction): number {
  switch (dir) {
    case 'RIGHT':
      return 0;
    case 'DOWN':
      return 90;
    case 'LEFT':
      return 180;
    case 'UP':
      return 270;
  }
}

export const LaserBounceGame: React.FC<MiniGameProps> = ({
  seed,
  paused,
  level,
  onRecordAction,
}) => {
  const { lang } = useLanguage();
  const isBn = lang === 'bn';

  const boardCounterRef = useRef(1);
  const [puzzle, setPuzzle] = useState<LaserPuzzle>(() => generateLaserPuzzle(seed, 1, level));
  const [cells, setCells] = useState<GridCell[][]>(() => puzzle.cells);
  const [moves, setMoves] = useState<number>(0);
  const [solved, setSolved] = useState<boolean>(false);

  const boardStartRef = useRef<number>(performance.now());
  const pausedDurationRef = useRef<number>(0);
  const pauseStartedAtRef = useRef<number | null>(null);
  const solveTimerElapsedRef = useRef<number>(0);
  const nextLevelRef = useRef<number>(level);

  useEffect(() => {
    if (paused) {
      pauseStartedAtRef.current = performance.now();
    } else if (pauseStartedAtRef.current !== null) {
      pausedDurationRef.current += performance.now() - pauseStartedAtRef.current;
      pauseStartedAtRef.current = null;
    }
  }, [paused]);

  const loadNextBoard = useCallback(
    (targetLevel: number) => {
      boardCounterRef.current += 1;
      const nextPuzzle = generateLaserPuzzle(seed, boardCounterRef.current, targetLevel);
      setPuzzle(nextPuzzle);
      setCells(nextPuzzle.cells);
      setMoves(0);
      setSolved(false);
      solveTimerElapsedRef.current = 0;
      boardStartRef.current = performance.now();
      pausedDurationRef.current = 0;
    },
    [seed]
  );

  // Smooth charge-up burst celebration delay before loading the next procedural board
  useEffect(() => {
    if (paused || !solved) return;

    let rafId = 0;
    let lastTime = performance.now();

    const step = (now: number) => {
      const dt = Math.min(now - lastTime, 50);
      lastTime = now;
      solveTimerElapsedRef.current += dt;

      if (solveTimerElapsedRef.current >= CHARGE_BURST_MS) {
        loadNextBoard(nextLevelRef.current);
        return;
      }
      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [paused, solved, loadNextBoard]);

  const trace = useMemo(
    () => traceLaserBeam(cells, puzzle.size, puzzle.emitter),
    [cells, puzzle.size, puzzle.emitter]
  );

  const handleCellTap = (r: number, c: number) => {
    if (paused || solved) return;
    const cell = cells[r][c];
    if (cell.type !== 'MIRROR' || !cell.mirror) return;

    const nextMirror = flipMirror(cell.mirror);
    const nextRot = (cell.rotationDeg ?? (cell.mirror === '/' ? 0 : 90)) + 90;

    const nextCells = cells.map((row, ri) =>
      ri === r
        ? row.map((item, ci) =>
            ci === c ? { ...item, mirror: nextMirror, rotationDeg: nextRot } : item
          )
        : row
    );

    const nextMoves = moves + 1;
    setCells(nextCells);
    setMoves(nextMoves);

    const nextTrace = traceLaserBeam(nextCells, puzzle.size, puzzle.emitter);

    if (nextTrace.hitTarget) {
      const now = performance.now();
      const solveMs = Math.max(
        180,
        Math.round(now - boardStartRef.current - pausedDurationRef.current)
      );
      const nextLevel = level + 1;
      nextLevelRef.current = nextLevel;
      setSolved(true);
      solveTimerElapsedRef.current = 0;

      soundEngine.playLaserBurst();

      // Calculate move efficiency & speed bonuses
      const isPar = nextMoves <= puzzle.parMoves;
      const moveBonus = isPar ? 55 : nextMoves <= puzzle.parMoves + 2 ? 25 : 0;
      const speedBonus = solveMs < 4000 ? 45 : solveMs < 7000 ? 20 : 0;
      const basePoints = 115 + level * 16 + puzzle.requiredBounces * 12 + moveBonus + speedBonus;

      onRecordAction({
        correct: true,
        basePoints,
        reactionMs: Math.round(solveMs / Math.max(1, nextMoves)),
        levelDelta: 1,
        suppressSound: true,
        popupLabel: isPar
          ? isBn
            ? `নিখুঁত সার্কিট · লেভেল ${nextLevel}`
            : `Perfect Circuit · Lv ${nextLevel}`
          : isBn
            ? `কোর চার্জ সম্পন্ন · লেভেল ${nextLevel}`
            : `Core Charged · Lv ${nextLevel}`,
      });
    } else {
      soundEngine.playLaserClick();
    }
  };

  const viewBoxSize = puzzle.size * 100;
  const polylinePoints = trace.points.map((p) => `${p.x},${p.y}`).join(' ');
  const emitterRot = getEmitterArrowRotation(puzzle.emitter.dir);

  const cellRadiusClass = puzzle.size >= 7 ? 'rounded-md' : 'rounded-lg';
  const gridGapClass = puzzle.size >= 7 ? 'gap-1' : 'gap-1.5';

  return (
    <div className="flex w-full max-w-md flex-col items-center justify-center px-2">
      {/* Unboxed Status & Move Telemetry Row */}
      <div className="mb-3.5 flex w-full max-w-[360px] items-center justify-between gap-2 text-xs sm:max-w-[430px] sm:text-sm">
        <span className="truncate font-medium text-slate-200">
          {solved
            ? isBn
              ? 'কোর চার্জড! পরবর্তী গ্রিড আসছে...'
              : 'Target Core charged! Advancing...'
            : isBn
              ? 'আয়না ঘুরিয়ে লেজারটি কোরে পৌঁছান'
              : 'Tap mirrors to route beam into core'}
        </span>

        <div className="font-mono-tabular flex shrink-0 items-center gap-2 text-xs text-slate-400">
          <span>
            {isBn ? `চাল ${moves}` : `Moves ${moves}`}
          </span>
          <span aria-hidden="true">·</span>
          <span className="text-cyan-300">
            {puzzle.size}×{puzzle.size}
          </span>
        </div>
      </div>

      {/* Neon Optical Grid Chamber */}
      <div
        className={`relative aspect-square w-full max-w-[360px] rounded-2xl border border-slate-800/90 bg-[#0B1220] p-2 shadow-[0_0_40px_rgba(34,211,238,0.08)] sm:max-w-[430px] sm:p-3 ${
          !paused ? 'touch-none' : ''
        }`}
      >
        {/* Inner Coordinate Wrapper (aligned 1:1 with SVG Laser Layer) */}
        <div className="relative h-full w-full">
          {/* Interactive Tile Layer */}
          <div
            className={`grid h-full w-full ${gridGapClass}`}
            style={{
              gridTemplateColumns: `repeat(${puzzle.size}, minmax(0, 1fr))`,
              gridTemplateRows: `repeat(${puzzle.size}, minmax(0, 1fr))`,
            }}
          >
            {cells.map((row, r) =>
              row.map((cell, c) => {
                const key = cellKey(r, c);
                const isLitMirror = trace.illuminatedMirrors.has(key);

                if (cell.type === 'WALL') {
                  return (
                    <div
                      key={key}
                      aria-hidden="true"
                      className={`relative flex items-center justify-center border border-slate-700/70 bg-[#050810] shadow-inner ${cellRadiusClass}`}
                    >
                      <div className="h-3/5 w-3/5 rounded-[3px] border border-slate-800/90 bg-gradient-to-br from-slate-800/50 to-slate-950/90" />
                    </div>
                  );
                }

                if (cell.type === 'EMITTER') {
                  return (
                    <div
                      key={key}
                      aria-label={isBn ? 'লেজার এমিটার' : 'Laser emitter'}
                      className={`relative flex items-center justify-center border border-cyan-400/70 bg-cyan-500/15 shadow-[0_0_18px_rgba(34,211,238,0.28)] ${cellRadiusClass}`}
                    >
                      <div
                        className="flex h-full w-full items-center justify-center"
                        style={{ transform: `rotate(${emitterRot}deg)` }}
                      >
                        <Zap className="h-4 w-4 fill-cyan-300 text-cyan-200 sm:h-5 sm:w-5" />
                        <span
                          className="absolute right-0.5 h-2 w-1.5 rounded-r-full bg-cyan-300 shadow-[0_0_8px_#22D3EE]"
                          aria-hidden="true"
                        />
                      </div>
                    </div>
                  );
                }

                if (cell.type === 'TARGET') {
                  return (
                    <div
                      key={key}
                      aria-label={isBn ? 'টার্গেট কোর' : 'Target core'}
                      className={`relative flex items-center justify-center border transition-all duration-200 ${cellRadiusClass} ${
                        solved
                          ? 'scale-105 border-emerald-300 bg-emerald-400/35 shadow-[0_0_28px_rgba(52,211,153,0.75)]'
                          : 'border-amber-400/75 bg-amber-400/12 shadow-[0_0_18px_rgba(251,191,36,0.22)]'
                      }`}
                    >
                      {solved && (
                        <span
                          className="pointer-events-none absolute inset-0 animate-ping rounded-lg border border-emerald-300/70"
                          aria-hidden="true"
                        />
                      )}
                      <Crosshair
                        className={`h-5 w-5 transition-transform duration-200 sm:h-6 sm:w-6 ${
                          solved
                            ? 'scale-110 text-emerald-200'
                            : 'text-amber-300'
                        }`}
                      />
                    </div>
                  );
                }

                if (cell.type === 'MIRROR') {
                  const rot = cell.rotationDeg ?? (cell.mirror === '/' ? 0 : 90);
                  return (
                    <button
                      key={key}
                      type="button"
                      disabled={paused || solved}
                      onClick={() => handleCellTap(r, c)}
                      aria-label={
                        isBn
                          ? `আয়না ঘোরান (${r + 1}, ${c + 1})`
                          : `Rotate mirror at row ${r + 1} column ${c + 1}`
                      }
                      className={`group relative flex items-center justify-center border transition-colors duration-150 touch-manipulation select-none focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-cyan-400 active:scale-[0.94] disabled:cursor-default ${cellRadiusClass} ${
                        solved && isLitMirror
                          ? 'border-emerald-300/90 bg-emerald-400/20 shadow-[0_0_16px_rgba(52,211,153,0.38)]'
                          : isLitMirror
                            ? 'border-cyan-300/80 bg-cyan-400/15 shadow-[0_0_14px_rgba(34,211,238,0.28)]'
                            : 'border-slate-700/90 bg-[#142034] hover:border-cyan-400/60 hover:bg-[#192842]'
                      }`}
                    >
                      {/* Rotatable 45° Optical Mirror Blade (0deg = '/' from bottom-left to top-right, 90deg = '\') */}
                      <div
                        className="pointer-events-none flex h-full w-full items-center justify-center transition-transform duration-150 ease-out"
                        style={{ transform: `rotate(${rot}deg)` }}
                      >
                        <div
                          className={`h-[3.5px] w-[76%] -rotate-45 rounded-full transition-colors duration-150 sm:h-[4px] ${
                            solved && isLitMirror
                              ? 'bg-emerald-200 shadow-[0_0_10px_#34D399]'
                              : isLitMirror
                                ? 'bg-cyan-200 shadow-[0_0_10px_#22D3EE]'
                                : 'bg-slate-200 group-hover:bg-cyan-200'
                          }`}
                        />
                      </div>

                      {/* Subtle corner pivot cue */}
                      <RotateCw
                        className={`pointer-events-none absolute right-0.5 bottom-0.5 h-2.5 w-2.5 transition-opacity ${
                          isLitMirror ? 'text-cyan-300/75' : 'text-slate-500/65 group-hover:text-cyan-300/80'
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                  );
                }

                // Empty optical floor tile
                return (
                  <div
                    key={key}
                    aria-hidden="true"
                    className={`border border-slate-800/55 bg-[#0E1727]/85 ${cellRadiusClass}`}
                  />
                );
              })
            )}
          </div>

          {/* Real-Time SVG Raycasting Laser Beam + Reflection Sparks Overlay */}
          <svg
            viewBox={`0 0 ${viewBoxSize} ${viewBoxSize}`}
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 z-10 h-full w-full overflow-visible"
            aria-hidden="true"
          >
            <defs>
              <filter id="lumenLaserGlow" x="-30%" y="-30%" width="160%" height="160%">
                <feGaussianBlur stdDeviation="5.5" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {trace.points.length >= 2 && (
              <g filter="url(#lumenLaserGlow)">
                {/* Outer neon aura */}
                <polyline
                  fill="none"
                  stroke={solved ? '#34D399' : '#22D3EE'}
                  strokeOpacity={solved ? '0.52' : '0.35'}
                  strokeWidth={solved ? '16' : '12'}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points={polylinePoints}
                />
                {/* Mid saturated beam */}
                <polyline
                  fill="none"
                  stroke={solved ? '#6EE7B7' : '#38BDF8'}
                  strokeWidth={solved ? '7.5' : '5.5'}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points={polylinePoints}
                />
                {/* Razor-sharp white-hot core */}
                <polyline
                  fill="none"
                  stroke="#F8FAFC"
                  strokeWidth={solved ? '3.2' : '2.4'}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points={polylinePoints}
                />
              </g>
            )}

            {/* Glowing Reflection Sparks & Charge-Up Target Burst */}
            {trace.sparks.map((spark, idx) => {
              if (spark.kind === 'target') {
                return (
                  <g key={idx}>
                    <circle
                      cx={spark.x}
                      cy={spark.y}
                      r="34"
                      fill="#34D399"
                      fillOpacity="0.28"
                    />
                    <circle
                      cx={spark.x}
                      cy={spark.y}
                      r="18"
                      fill="#A7F3D0"
                      fillOpacity="0.85"
                    />
                    <circle cx={spark.x} cy={spark.y} r="8" fill="#FFFFFF" />
                  </g>
                );
              }

              if (spark.kind === 'bounce') {
                return (
                  <g key={idx}>
                    <circle
                      cx={spark.x}
                      cy={spark.y}
                      r="14"
                      fill={solved ? '#34D399' : '#22D3EE'}
                      fillOpacity="0.32"
                    />
                    <circle cx={spark.x} cy={spark.y} r="5.5" fill="#FFFFFF" />
                    <line
                      x1={spark.x - 12}
                      y1={spark.y}
                      x2={spark.x + 12}
                      y2={spark.y}
                      stroke="#E0F2FE"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeOpacity="0.85"
                    />
                    <line
                      x1={spark.x}
                      y1={spark.y - 12}
                      x2={spark.x}
                      y2={spark.y + 12}
                      stroke="#E0F2FE"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeOpacity="0.85"
                    />
                  </g>
                );
              }

              // Subtle wall/boundary impact glow
              return (
                <g key={idx}>
                  <circle cx={spark.x} cy={spark.y} r="9" fill="#22D3EE" fillOpacity="0.35" />
                  <circle cx={spark.x} cy={spark.y} r="3.5" fill="#E0F2FE" />
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      {/* Compact Unboxed Optical Telemetry Footer */}
      <div className="mt-3.5 flex w-full max-w-[360px] items-center justify-between text-[11px] text-slate-400 sm:max-w-[430px]">
        <span>
          {isBn
            ? `প্রতিফলন: ${trace.bounceCount} · লক্ষ্য চাল: ≤${puzzle.parMoves}`
            : `Bounces: ${trace.bounceCount} · Par: ≤${puzzle.parMoves} moves`}
        </span>
        <span className={solved ? 'font-semibold text-emerald-300' : 'text-slate-500'}>
          {solved
            ? isBn
              ? 'সার্কিট সংযুক্ত'
              : 'Circuit Locked'
            : isBn
              ? 'ট্যাপ করে ৯০° ঘোরান'
              : 'Tap mirror to rotate 90°'}
        </span>
      </div>
    </div>
  );
};
