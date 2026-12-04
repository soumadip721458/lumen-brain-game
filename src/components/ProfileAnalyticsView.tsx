import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  Database,
  Download,
  Edit3,
  FileText,
  Mail,
  Play,
  RotateCcw,
  ShieldCheck,
  TrendingUp,
  Vibrate,
  VibrateOff,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useOfflineReady } from '../hooks/usePWAInstall';
import { GAME_LIST, GameId, Language, RoundMetrics, StorageState } from '../types/game';
import {
  CognitiveDomainId,
  CognitiveRank,
  DomainProgress,
  computeCognitiveAnalytics,
} from '../utils/analytics';
import {
  formatLevel,
  getLocalizedDomain,
  getLocalizedGame,
  getLocalizedRankTitle,
} from '../utils/i18n';
import { SaveBackupSummary, exportSaveCode, importSaveCode } from '../utils/storage';
import { GameGlyph } from './BrandMark';
import { LanguageToggle } from './LanguageToggle';
import { LegalPage } from './LegalModal';
import { PlayerAvatar } from './PlayerAvatar';

interface ProfileAnalyticsViewProps {
  storage: StorageState;
  muted: boolean;
  vibrationEnabled: boolean;
  onToggleMute: () => void;
  onToggleVibration: () => void;
  onSavePlayerName: (name: string) => void;
  onOpenProfileModal: () => void;
  onRestoreProgress: (restoredState: StorageState) => void;
  onStartGame: (gameId: GameId) => void;
  onOpenLegal: (page: LegalPage) => void;
  onBack: () => void;
}

const DOMAIN_GAME_IDS: Record<CognitiveDomainId, GameId[]> = {
  memory: ['pattern-matrix', 'dual-n-back', 'chimp-grid'],
  focus: ['stroop-reflex'],
  speed: ['sequence-trail', 'quick-math'],
  logic: ['logic-deductor', 'odd-one-out', 'laser-bounce'],
};

const RankCrest: React.FC<{ rank: CognitiveRank }> = ({ rank }) => (
  <svg viewBox="0 0 56 56" fill="none" className="h-14 w-14 shrink-0" aria-hidden="true">
    <polygon
      points="28,4 50,16 50,40 28,52 6,40 6,16"
      fill="#0B1220"
      stroke={rank.accentHex}
      strokeOpacity="0.65"
      strokeWidth="1.75"
    />
    <polygon
      points="28,12 43,20 43,36 28,44 13,36 13,20"
      fill={rank.accentHex}
      fillOpacity="0.14"
      stroke={rank.accentHex}
      strokeWidth="1.5"
    />
    <polygon points="28,19 36,28 28,37 20,28" fill={rank.accentHex} />
  </svg>
);

const CognitiveRadarChart: React.FC<{ domains: DomainProgress[]; lang: Language }> = ({
  domains,
  lang,
}) => {
  // 4 axes: Top (Memory), Right (Focus), Bottom (Speed), Left (Logic)
  const cx = 165;
  const cy = 122;
  const maxR = 74;

  const angles = [-Math.PI / 2, 0, Math.PI / 2, Math.PI];
  const rings = [0.25, 0.5, 0.75, 1.0];

  const pointAt = (angle: number, frac: number) => ({
    x: cx + Math.cos(angle) * maxR * frac,
    y: cy + Math.sin(angle) * maxR * frac,
  });

  const dataPoints = domains.map((d, i) => {
    const frac = Math.max(0.08, Math.min(1, d.radarScore / 100));
    return { ...pointAt(angles[i], frac), domain: d };
  });

  const polygonPoints = dataPoints.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');

  const d0 = getLocalizedDomain('memory', lang);
  const d1 = getLocalizedDomain('focus', lang);
  const d2 = getLocalizedDomain('speed', lang);
  const d3 = getLocalizedDomain('logic', lang);

  return (
    <div className="flex flex-col items-center justify-center">
      <svg
        viewBox="0 0 330 246"
        className="h-[230px] w-full max-w-[320px]"
        role="img"
        aria-label={
          lang === 'bn'
            ? 'চারটি দক্ষতা ক্ষেত্রের রাডার চার্ট'
            : 'Four-domain cognitive radar chart'
        }
      >
        <defs>
          <linearGradient id="radarFill" x1="80" y1="40" x2="250" y2="200" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#22D3EE" stopOpacity="0.32" />
            <stop offset="50%" stopColor="#34D399" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#A78BFA" stopOpacity="0.3" />
          </linearGradient>
        </defs>

        {rings.map((r) => {
          const pts = angles
            .map((a) => {
              const p = pointAt(a, r);
              return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
            })
            .join(' ');
          return (
            <polygon
              key={r}
              points={pts}
              fill="none"
              stroke="#1E293B"
              strokeWidth={r === 1 ? '1.3' : '1'}
            />
          );
        })}

        {angles.map((a, idx) => {
          const outer = pointAt(a, 1);
          return (
            <line
              key={idx}
              x1={cx}
              y1={cy}
              x2={outer.x}
              y2={outer.y}
              stroke="#1E293B"
              strokeWidth="1"
            />
          );
        })}

        <polygon
          points={polygonPoints}
          fill="url(#radarFill)"
          stroke="#22D3EE"
          strokeWidth="2"
          strokeLinejoin="round"
        />

        {dataPoints.map((pt) => (
          <circle
            key={pt.domain.id}
            cx={pt.x}
            cy={pt.y}
            r="4"
            fill={pt.domain.accentHex}
            stroke="#080C14"
            strokeWidth="1.5"
          />
        ))}

        {/* Axis Labels */}
        <text
          x={cx}
          y={22}
          textAnchor="middle"
          fill="#E2E8F0"
          fontSize="11"
          fontWeight="600"
          fontFamily="Plus Jakarta Sans, Noto Sans Bengali, sans-serif"
        >
          {d0.shortLabel} · {domains[0]?.radarScore ?? 0}
        </text>
        <text
          x={cx + maxR + 10}
          y={cy + 4}
          textAnchor="start"
          fill="#E2E8F0"
          fontSize="11"
          fontWeight="600"
          fontFamily="Plus Jakarta Sans, Noto Sans Bengali, sans-serif"
        >
          {d1.shortLabel} · {domains[1]?.radarScore ?? 0}
        </text>
        <text
          x={cx}
          y={cy + maxR + 24}
          textAnchor="middle"
          fill="#E2E8F0"
          fontSize="11"
          fontWeight="600"
          fontFamily="Plus Jakarta Sans, Noto Sans Bengali, sans-serif"
        >
          {d2.shortLabel} · {domains[2]?.radarScore ?? 0}
        </text>
        <text
          x={cx - maxR - 10}
          y={cy + 4}
          textAnchor="end"
          fill="#E2E8F0"
          fontSize="11"
          fontWeight="600"
          fontFamily="Plus Jakarta Sans, Noto Sans Bengali, sans-serif"
        >
          {d3.shortLabel} · {domains[3]?.radarScore ?? 0}
        </text>
      </svg>
    </div>
  );
};

const RecentTrendChart: React.FC<{ rounds: RoundMetrics[]; lang: Language }> = ({
  rounds,
  lang,
}) => {
  const isBn = lang === 'bn';
  const [metricMode, setMetricMode] = useState<'score' | 'level'>('score');
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);

  const slice = useMemo(() => rounds.slice(-15), [rounds]);

  const width = 560;
  const height = 170;
  const padX = 28;
  const padTop = 18;
  const padBottom = 26;
  const plotW = width - padX * 2;
  const plotH = height - padTop - padBottom;

  const values = slice.map((r) => (metricMode === 'score' ? r.score : r.maxLevel));
  const maxVal = Math.max(metricMode === 'score' ? 500 : 5, ...values);

  const coords = slice.map((round, i) => {
    const x =
      slice.length === 1 ? padX + plotW / 2 : padX + (i / (slice.length - 1)) * plotW;
    const val = metricMode === 'score' ? round.score : round.maxLevel;
    const y = padTop + plotH - (val / maxVal) * plotH;
    return { x, y, val, round, idx: i };
  });

  const polyline = coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ');
  const areaPath =
    coords.length >= 2
      ? `M ${coords[0].x.toFixed(1)},${(padTop + plotH).toFixed(1)} L ${coords
          .map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`)
          .join(' L ')} L ${coords[coords.length - 1].x.toFixed(1)},${(padTop + plotH).toFixed(1)} Z`
      : '';

  const inspected =
    selectedIdx !== null && slice[selectedIdx]
      ? slice[selectedIdx]
      : slice.length > 0
        ? slice[slice.length - 1]
        : null;

  const inspectedGameTitle = inspected ? getLocalizedGame(inspected.gameId, lang).title : '';

  return (
    <section className="rounded-2xl border border-slate-800/90 bg-[#0E1524] p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-bold tracking-tight text-slate-50">
            {isBn ? 'সাম্প্রতিক পারফরম্যান্স ট্রেন্ড' : 'Recent Performance Trend'}
          </h2>
          <p className="mt-0.5 text-xs text-slate-400">
            {isBn
              ? `সর্বশেষ ${slice.length}টি রেকর্ডকৃত রাউন্ড`
              : `Last ${slice.length} ${slice.length === 1 ? 'round' : 'rounds'} recorded`}
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-xl bg-slate-900/90 p-1">
          <button
            type="button"
            onClick={() => setMetricMode('score')}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              metricMode === 'score'
                ? 'bg-[#19243A] text-cyan-300'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {isBn ? 'স্কোর ট্রেন্ড' : 'Score Trend'}
          </button>
          <button
            type="button"
            onClick={() => setMetricMode('level')}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              metricMode === 'level'
                ? 'bg-[#19243A] text-amber-300'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {isBn ? 'লেভেল ট্রেন্ড' : 'Level Trend'}
          </button>
        </div>
      </div>

      {slice.length === 0 ? (
        <div className="mt-6 flex h-36 items-center justify-center rounded-xl border border-dashed border-slate-800 bg-[#0A101C] px-4 text-center text-sm text-slate-400">
          {isBn
            ? 'আপনার স্কোর ও লেভেল অগ্রগতি দেখতে প্রথম ৬০-সেকেন্ডের অনুশীলনটি সম্পন্ন করুন।'
            : 'Complete your first 60-second drill to chart your score and level progression.'}
        </div>
      ) : (
        <>
          <div className="mt-4 overflow-hidden">
            <svg
              viewBox={`0 0 ${width} ${height}`}
              className="h-44 w-full"
              role="img"
              aria-label={isBn ? 'সাম্প্রতিক পারফরম্যান্স চার্ট' : `Recent ${metricMode} trend chart`}
            >
              <defs>
                <linearGradient id="trendGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop
                    offset="0%"
                    stopColor={metricMode === 'score' ? '#22D3EE' : '#FBBF24'}
                    stopOpacity="0.28"
                  />
                  <stop
                    offset="100%"
                    stopColor={metricMode === 'score' ? '#22D3EE' : '#FBBF24'}
                    stopOpacity="0"
                  />
                </linearGradient>
              </defs>

              {[0, 0.5, 1].map((frac) => {
                const y = padTop + plotH * (1 - frac);
                return (
                  <line
                    key={frac}
                    x1={padX}
                    y1={y}
                    x2={width - padX}
                    y2={y}
                    stroke="#1E293B"
                    strokeDasharray="4 4"
                    strokeWidth="1"
                  />
                );
              })}

              {areaPath && <path d={areaPath} fill="url(#trendGrad)" />}

              {coords.length >= 2 && (
                <polyline
                  fill="none"
                  stroke={metricMode === 'score' ? '#22D3EE' : '#FBBF24'}
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points={polyline}
                />
              )}

              {coords.map((c) => {
                const isSelected = inspected === c.round;
                return (
                  <g
                    key={c.idx}
                    className="cursor-pointer"
                    onMouseEnter={() => setSelectedIdx(c.idx)}
                    onClick={() => setSelectedIdx(c.idx)}
                  >
                    <circle cx={c.x} cy={c.y} r="12" fill="transparent" />
                    <circle
                      cx={c.x}
                      cy={c.y}
                      r={isSelected ? '5.5' : '3.8'}
                      fill={metricMode === 'score' ? '#22D3EE' : '#FBBF24'}
                      stroke="#080C14"
                      strokeWidth="1.75"
                    />
                  </g>
                );
              })}
            </svg>
          </div>

          {inspected && (
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 pt-3 text-xs text-slate-400">
              <div className="flex items-center gap-2">
                <TrendingUp className="h-3.5 w-3.5 text-cyan-300" />
                <span className="font-semibold text-slate-200">{inspectedGameTitle}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-tabular text-slate-300">
                  {inspected.score.toLocaleString()} {isBn ? 'পয়েন্ট' : 'pts'}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-tabular text-amber-300">
                  {formatLevel(inspected.maxLevel, lang)}
                </span>
              </div>
              <div className="font-mono-tabular">
                {isBn ? `${inspected.accuracy}% নির্ভুলতা` : `${inspected.accuracy}% accuracy`}
                {inspected.avgReactionMs > 0 ? ` · ${inspected.avgReactionMs} ms` : ''}
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
};

export const ProfileAnalyticsView: React.FC<ProfileAnalyticsViewProps> = ({
  storage,
  muted,
  vibrationEnabled,
  onToggleMute,
  onToggleVibration,
  onSavePlayerName,
  onOpenProfileModal,
  onRestoreProgress,
  onStartGame,
  onOpenLegal,
  onBack,
}) => {
  const { lang } = useLanguage();
  const isBn = lang === 'bn';
  const { isOfflineReady, isOfflineNow } = useOfflineReady();
  const defaultDisplayName = isBn ? 'খেলোয়াড়' : 'Cognitive Athlete';

  const analytics = useMemo(() => computeCognitiveAnalytics(storage), [storage]);
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(storage.playerName || defaultDisplayName);

  // Backup & Restore state
  const [copiedBackup, setCopiedBackup] = useState(false);
  const [showCodePreview, setShowCodePreview] = useState(false);
  const [restoreInput, setRestoreInput] = useState('');
  const [restoreError, setRestoreError] = useState<string | null>(null);
  const [restoreSuccess, setRestoreSuccess] = useState<string | null>(null);
  const [pendingRestore, setPendingRestore] = useState<{
    state: StorageState;
    summary: SaveBackupSummary;
  } | null>(null);

  const generatedSaveCode = useMemo(() => exportSaveCode(storage), [storage]);

  const handleCopySaveCode = async () => {
    setRestoreError(null);
    try {
      await navigator.clipboard.writeText(generatedSaveCode);
      setCopiedBackup(true);
      window.setTimeout(() => setCopiedBackup(false), 2500);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = generatedSaveCode;
      textarea.setAttribute('readonly', 'true');
      textarea.className = 'fixed -left-[9999px] opacity-0';
      document.body.appendChild(textarea);
      textarea.select();
      try {
        document.execCommand('copy');
        setCopiedBackup(true);
        window.setTimeout(() => setCopiedBackup(false), 2500);
      } catch {
        setShowCodePreview(true);
      } finally {
        document.body.removeChild(textarea);
      }
    }
  };

  const applyRestoredBackup = (restoredState: StorageState, summary: SaveBackupSummary) => {
    onRestoreProgress(restoredState);
    setNameDraft(restoredState.playerName || defaultDisplayName);
    setPendingRestore(null);
    setRestoreInput('');
    setRestoreError(null);
    setRestoreSuccess(
      isBn
        ? `অগ্রগতি সফলভাবে রিস্টোর হয়েছে (${summary.totalRounds} রাউন্ড · সর্বোচ্চ ${formatLevel(
            summary.highestLevel,
            'bn'
          )})।`
        : `Progress restored successfully (${summary.totalRounds} ${
            summary.totalRounds === 1 ? 'round' : 'rounds'
          } · Peak ${formatLevel(summary.highestLevel, 'en')}).`
    );
  };

  const handleRestoreClick = () => {
    setRestoreError(null);
    setRestoreSuccess(null);

    const parsed = importSaveCode(restoreInput);
    if (!parsed.ok) {
      const errorMessages: Record<typeof parsed.errorCode, string> = {
        empty: isBn
          ? 'রিস্টোর করতে অনুগ্রহ করে আগে আপনার সেভ কোডটি পেস্ট করুন।'
          : 'Please paste your Save Code before restoring.',
        too_large: isBn
          ? 'সেভ কোডটি অতিরিক্ত বড়। অনুগ্রহ করে সঠিক লুমেন সেভ কোড পেস্ট করুন।'
          : 'Save Code is too large. Please paste a valid Lumen Save Code.',
        invalid_format: isBn
          ? 'এটি সঠিক লুমেন সেভ কোড নয়। অনুগ্রহ করে সম্পূর্ণ কোডটি কপি করে আবার চেষ্টা করুন।'
          : 'This does not look like a valid Lumen Save Code. Please paste the complete code.',
        corrupted: isBn
          ? 'সেভ কোডটি অসম্পূর্ণ বা ক্ষতিগ্রস্ত। অনুগ্রহ করে কোডটি আবার কপি করে পেস্ট করুন।'
          : 'Save Code appears incomplete or corrupted. Please copy the full code and try again.',
      };
      setRestoreError(errorMessages[parsed.errorCode]);
      setPendingRestore(null);
      return;
    }

    // If the user already has local rounds on this device, ask for a quick 1-tap confirmation
    if (analytics.totalRounds > 0) {
      setPendingRestore({ state: parsed.state, summary: parsed.summary });
      return;
    }

    applyRestoredBackup(parsed.state, parsed.summary);
  };

  const commitName = () => {
    const clean = nameDraft.trim() || defaultDisplayName;
    onSavePlayerName(clean);
    setNameDraft(clean);
    setEditingName(false);
  };

  const { rank } = analytics;
  const localizedRank = getLocalizedRankTitle(rank.title, lang);
  const localizedNextRank = rank.nextRankTitle
    ? getLocalizedRankTitle(rank.nextRankTitle, lang)
    : null;
  const ptsToNext =
    rank.nextRankThreshold !== null ? Math.max(0, rank.nextRankThreshold - analytics.brainIndex) : 0;

  return (
    <div className="min-h-[100dvh] w-full overflow-x-clip bg-[#080C14] pt-safe">
      <div className="mx-auto max-w-5xl px-4 pt-5 pb-nav-safe sm:px-8 sm:pt-7">
        {/* Top Navigation Row */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBack}
            className="flex min-h-11 items-center gap-2 rounded-xl border border-slate-800 bg-[#0E1524] px-4 text-sm font-medium text-slate-200 transition-colors hover:border-slate-700 hover:text-white whitespace-nowrap"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>{isBn ? 'ড্যাশবোর্ড' : 'Dashboard'}</span>
          </button>

          <div className="flex flex-wrap items-center gap-2">
            {(isOfflineReady || isOfflineNow) && (
              <span className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-emerald-400/35 bg-emerald-400/10 px-3 text-xs font-semibold text-emerald-300 whitespace-nowrap">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                <span>
                  {isOfflineNow
                    ? isBn
                      ? 'অফলাইন মোড'
                      : 'Offline Mode'
                    : isBn
                      ? 'অফলাইন প্রস্তুত'
                      : 'Offline Ready'}
                </span>
              </span>
            )}
            <LanguageToggle />
            <div className="flex h-11 items-center rounded-xl border border-slate-800 bg-[#0E1524] p-0.5">
              <button
                type="button"
                onClick={onToggleMute}
                aria-label={
                  muted
                    ? isBn
                      ? 'শব্দ চালু করুন'
                      : 'Unmute audio'
                    : isBn
                      ? 'শব্দ বন্ধ করুন'
                      : 'Mute audio'
                }
                className="flex h-full items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-slate-300 transition-colors hover:bg-slate-800/70 hover:text-white whitespace-nowrap"
              >
                {muted ? (
                  <>
                    <VolumeX className="h-4 w-4 text-slate-500" />
                    <span className="hidden sm:inline">{isBn ? 'শব্দ বন্ধ' : 'Sound Off'}</span>
                  </>
                ) : (
                  <>
                    <Volume2 className="h-4 w-4 text-cyan-300" />
                    <span className="hidden sm:inline">{isBn ? 'শব্দ চালু' : 'Sound On'}</span>
                  </>
                )}
              </button>
              <span className="h-5 w-px bg-slate-800" aria-hidden="true" />
              <button
                type="button"
                onClick={onToggleVibration}
                aria-label={
                  vibrationEnabled
                    ? isBn
                      ? 'ভাইব্রেশন বন্ধ করুন'
                      : 'Disable vibration'
                    : isBn
                      ? 'ভাইব্রেশন চালু করুন'
                      : 'Enable vibration'
                }
                className="flex h-full items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-slate-300 transition-colors hover:bg-slate-800/70 hover:text-white whitespace-nowrap"
              >
                {vibrationEnabled ? (
                  <Vibrate className="h-4 w-4 text-emerald-300" />
                ) : (
                  <VibrateOff className="h-4 w-4 text-slate-500" />
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Profile Identity Row */}
        <div className="mt-7 flex flex-wrap items-end justify-between gap-4">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={onOpenProfileModal}
              aria-label={isBn ? 'অ্যাভাটার ও প্রোফাইল কাস্টমাইজ করুন' : 'Customize Avatar & Profile'}
              className="rounded-2xl transition-transform hover:scale-[1.03] active:scale-[0.98]"
            >
              <PlayerAvatar
                avatarId={storage.profile.avatarId}
                photoUrl={storage.profile.photoUrl}
                frameId={storage.profile.equippedFrameId}
                name={storage.playerName || defaultDisplayName}
                provider={storage.profile.provider}
                size="lg"
                showProviderBadge
              />
            </button>

            <div>
              <p className="text-xs font-medium text-cyan-300">
                {isBn ? 'প্রোফাইল ও বিশ্লেষণ' : 'User Profile & Brain Analytics'}
              </p>
              {editingName ? (
                <div className="mt-1.5 flex items-center gap-2">
                  <input
                    type="text"
                    maxLength={24}
                    value={nameDraft}
                    onChange={(e) => setNameDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') commitName();
                      if (e.key === 'Escape') setEditingName(false);
                    }}
                    autoFocus
                    className="rounded-xl border border-cyan-400/60 bg-[#0E1524] px-3.5 py-2 text-lg font-bold text-slate-50 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={commitName}
                    aria-label={isBn ? 'নাম সংরক্ষণ করুন' : 'Save name'}
                    className="flex h-11 w-11 items-center justify-center rounded-xl bg-cyan-400 text-slate-950 hover:bg-cyan-300"
                  >
                    <Check className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  <h1 className="font-display text-2xl font-bold tracking-tight text-slate-50 sm:text-3xl">
                    {storage.playerName || defaultDisplayName}
                  </h1>
                  <button
                    type="button"
                    onClick={() => {
                      setNameDraft(storage.playerName || defaultDisplayName);
                      setEditingName(true);
                    }}
                    aria-label={isBn ? 'নাম পরিবর্তন করুন' : 'Edit display name'}
                    className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-800 bg-[#0E1524] text-slate-400 transition-colors hover:border-slate-700 hover:text-slate-100"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={onOpenProfileModal}
                    className="flex h-9 items-center rounded-lg border border-cyan-400/40 bg-cyan-400/10 px-3 text-xs font-semibold text-cyan-200 transition-colors hover:bg-cyan-400/20 whitespace-nowrap"
                  >
                    {isBn ? 'অ্যাভাটার ও লগইন' : 'Avatar & Social'}
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400">
            <span>
              <strong className="font-mono-tabular text-slate-200">{analytics.totalRounds}</strong>{' '}
              {isBn ? 'রাউন্ড' : 'rounds'}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              <strong className="font-mono-tabular text-slate-200">{analytics.activeDays}</strong>{' '}
              {isBn ? 'সক্রিয় দিন' : `active ${analytics.activeDays === 1 ? 'day' : 'days'}`}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {isBn ? 'গড় নির্ভুলতা' : 'Avg accuracy'}{' '}
              <strong className="font-mono-tabular text-slate-200">
                {analytics.overallAccuracy > 0 ? `${analytics.overallAccuracy}%` : '—'}
              </strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {isBn ? 'সর্বোচ্চ' : 'Peak'}{' '}
              <strong className="font-mono-tabular text-slate-200">
                {analytics.highestLevelOverall > 0
                  ? formatLevel(analytics.highestLevelOverall, lang)
                  : '—'}
              </strong>
            </span>
          </div>
        </div>

        {/* Hero Card: Weighted Brain Index + Cognitive Rank + 4-Domain Radar Chart */}
        <section className="mt-6 grid grid-cols-1 items-center gap-6 rounded-2xl border border-slate-800/90 bg-[#0E1524] p-6 lg:grid-cols-12 sm:p-7">
          <div className="lg:col-span-6">
            <div className="flex items-center gap-4">
              <RankCrest rank={rank} />
              <div>
                <div className="text-xs text-slate-400">
                  {isBn ? 'মানসিক র‍্যাঙ্ক' : 'Cognitive Rank'}
                </div>
                <div
                  className={`font-display text-2xl font-extrabold tracking-tight ${rank.accentTextClass}`}
                >
                  {localizedRank}
                </div>
              </div>
            </div>

            <div className="mt-6">
              <div className="text-xs text-slate-400">
                {isBn
                  ? 'ব্রেইন ইনডেক্স (০ – ১০০০+ স্কেল)'
                  : 'Weighted Brain Index (0 – 1000+ Scale)'}
              </div>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="font-mono-tabular text-5xl font-bold tracking-tight text-slate-50">
                  {analytics.brainIndex.toLocaleString()}
                </span>
                <span className="text-xs text-slate-500">
                  {analytics.brainIndex >= 1000
                    ? isBn
                      ? 'অসীম ধাপ'
                      : 'Infinite tier'
                    : isBn
                      ? 'ব্রেইন ইনডেক্স'
                      : 'index pts'}
                </span>
              </div>
            </div>

            {/* Rank Progress Bar */}
            <div className="mt-5">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>
                  {localizedNextRank
                    ? isBn
                      ? `${localizedNextRank} র‍্যাঙ্কে পৌঁছাতে আরও ${ptsToNext.toLocaleString()} পয়েন্ট`
                      : `${ptsToNext.toLocaleString()} pts to ${localizedNextRank}`
                    : isBn
                      ? 'সর্বোচ্চ র‍্যাঙ্ক অর্জিত · অসীম অগ্রগতি চালু'
                      : 'Top Rank Unlocked · Infinite Progression Active'}
                </span>
                <span className="font-mono-tabular text-slate-300">{rank.progressPct}%</span>
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-900">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${rank.progressPct}%`,
                    backgroundColor: rank.accentHex,
                  }}
                />
              </div>
            </div>

            <p className="mt-4 text-xs leading-relaxed text-slate-400">
              {isBn
                ? 'নির্ভুলতা (২৫%), প্রতিক্রিয়া গতি (২৫%), অসীম লেভেল ও স্কোর দক্ষতা (৩০%) এবং নিয়মিত অনুশীলন (২০%) থেকে গণনা করা হয়েছে।'
                : 'Computed from accuracy (25%), reaction speed (25%), infinite level progression & score efficiency (30%), and consistency (20%).'}
            </p>
          </div>

          <div className="border-t border-slate-800/80 pt-5 lg:col-span-6 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-6">
            <CognitiveRadarChart domains={analytics.domains} lang={lang} />
          </div>
        </section>

        {/* 4 Core Mental Domains Progress Bars */}
        <section className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
          {analytics.domains.map((domain) => {
            const domainCopy = getLocalizedDomain(domain.id, lang);
            const localizedGames = DOMAIN_GAME_IDS[domain.id]
              .map((gid) => getLocalizedGame(gid, lang).title)
              .join(' · ');

            return (
              <div
                key={domain.id}
                className="rounded-2xl border border-slate-800/90 bg-[#0E1524] p-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="font-display text-base font-bold text-slate-100">
                      {domainCopy.label}
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-400">{localizedGames}</p>
                  </div>
                  <div className="text-right">
                    <span className={`font-mono-tabular text-2xl font-bold ${domain.accentTextClass}`}>
                      {domain.radarScore}
                    </span>
                    <span className="font-mono-tabular text-xs text-slate-500"> / 100</span>
                  </div>
                </div>

                <div className="mt-3.5 h-2 w-full overflow-hidden rounded-full bg-slate-900">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${domain.accentBarClass}`}
                    style={{ width: `${domain.radarScore}%` }}
                  />
                </div>

                <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                  <span>
                    {isBn ? 'নির্ভুলতা' : 'Accuracy'}{' '}
                    <strong className="font-mono-tabular text-slate-200">
                      {domain.roundsPlayed > 0 ? `${domain.avgAccuracy}%` : '—'}
                    </strong>
                  </span>
                  <span>
                    {isBn ? 'সেরা গতি' : 'Best speed'}{' '}
                    <strong className="font-mono-tabular text-slate-200">
                      {domain.bestReactionMs ? `${domain.bestReactionMs} ms` : '—'}
                    </strong>
                  </span>
                  <span>
                    {isBn ? 'সর্বোচ্চ' : 'Peak'}{' '}
                    <strong className="font-mono-tabular text-slate-200">
                      {domain.highestLevel > 0 ? formatLevel(domain.highestLevel, lang) : '—'}
                    </strong>
                  </span>
                </div>
              </div>
            );
          })}
        </section>

        {/* Recent Score / Level Trend Graph */}
        <div className="mt-6">
          <RecentTrendChart rounds={storage.recentRounds} lang={lang} />
        </div>

        {/* Highest Infinite Level Unlocked Per Game */}
        <section className="mt-6 rounded-2xl border border-slate-800/90 bg-[#0E1524] p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-bold tracking-tight text-slate-50">
                {isBn
                  ? 'প্রতিটি অনুশীলনের সর্বোচ্চ আনলককৃত লেভেল'
                  : 'Highest Level Unlocked by Drill'}
              </h2>
              <p className="mt-0.5 text-xs text-slate-400">
                {isBn
                  ? 'প্রতিটি গেমে অসীম লেভেল অগ্রগতি সংরক্ষিত—যেকোনো সময় অনুশীলন শুরু করুন।'
                  : 'Infinite progression locked per drill — jump back into any discipline anytime.'}
              </p>
            </div>
          </div>

          <div className="mt-4 divide-y divide-slate-800/80">
            {GAME_LIST.map((game) => {
              const s = storage.stats[game.id];
              const gCopy = getLocalizedGame(game.id, lang);
              return (
                <div
                  key={game.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3.5 first:pt-1 last:pb-0"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <GameGlyph gameId={game.id} className="h-9 w-9 shrink-0" />
                    <div className="min-w-0">
                      <div className="font-display truncate text-sm font-semibold text-slate-100">
                        {gCopy.title}
                      </div>
                      <div className="text-xs text-slate-400">
                        {gCopy.domain} ·{' '}
                        {isBn
                          ? `${s.gamesPlayed} রাউন্ড`
                          : `${s.gamesPlayed} ${s.gamesPlayed === 1 ? 'round' : 'rounds'}`}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-5 sm:gap-6">
                    <div className="text-right">
                      <div className="text-[11px] text-slate-500">
                        {isBn ? 'সর্বোচ্চ লেভেল' : 'Highest Level'}
                      </div>
                      <div className="font-mono-tabular text-sm font-bold text-cyan-300">
                        {formatLevel(s.gamesPlayed > 0 ? s.maxLevel : 1, lang)}
                      </div>
                    </div>

                    <div className="hidden text-right sm:block">
                      <div className="text-[11px] text-slate-500">
                        {isBn ? 'সেরা স্কোর' : 'High Score'}
                      </div>
                      <div className="font-mono-tabular text-sm font-semibold text-slate-200">
                        {s.highScore > 0 ? s.highScore.toLocaleString() : '—'}
                      </div>
                    </div>

                    <div className="hidden text-right md:block">
                      <div className="text-[11px] text-slate-500">
                        {isBn ? 'সেরা গতি' : 'Best Speed'}
                      </div>
                      <div className="font-mono-tabular text-sm font-semibold text-slate-200">
                        {s.bestReactionMs ? `${s.bestReactionMs} ms` : '—'}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onStartGame(game.id)}
                      className="flex min-h-10 items-center gap-1.5 rounded-xl border border-slate-700/90 bg-slate-900 px-3.5 text-xs font-semibold text-slate-100 transition-colors hover:border-cyan-400/60 hover:text-cyan-200 whitespace-nowrap"
                    >
                      <Play className="h-3.5 w-3.5 fill-current" />
                      <span>{isBn ? 'অনুশীলন' : 'Train'}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Backup & Restore Progress (Portable Save Code) */}
        <section className="mt-6 rounded-2xl border border-slate-800/90 bg-[#0E1524] p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-800 bg-[#0A101C] text-cyan-300">
                <Database className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-display text-lg font-bold tracking-tight text-slate-50">
                  {isBn ? 'ডেটা ব্যাকআপ ও রিস্টোর' : 'Backup & Restore Data'}
                </h2>
                <p className="mt-0.5 max-w-2xl text-xs leading-relaxed text-slate-400">
                  {isBn
                    ? 'আপনার সকল স্কোর, আনলককৃত লেভেল, ব্রেইন ইনডেক্স, দৈনিক ধারাবাহিকতা ও ভাষা নিরাপদে সংরক্ষিত আছে। অন্য ব্রাউজারে নিতে বা ক্যাশে মুছলে ফিরে পেতে নিচের সেভ কোড ব্যবহার করুন।'
                    : 'Your scores, unlocked levels, Brain Index, daily streaks, and language settings are preserved automatically across updates. Export a Save Code to transfer progress to another browser or recover after clearing cache.'}
                </p>
              </div>
            </div>

            <span className="font-mono-tabular text-[11px] text-slate-500">
              {isBn ? `স্কিমা v${storage.schemaVersion}` : `Schema v${storage.schemaVersion}`}
            </span>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-2">
            {/* Export / Copy Save Code */}
            <div className="flex flex-col justify-between rounded-xl border border-slate-800/80 bg-[#0A101C] p-4">
              <div>
                <div className="text-sm font-semibold text-slate-100">
                  {isBn ? 'ব্যাকআপ সেভ কোড কপি করুন' : 'Export Save Code'}
                </div>
                <p className="mt-1 text-xs leading-relaxed text-slate-400">
                  {isBn
                    ? 'আপনার সম্পূর্ণ খেলার অগ্রগতির একটি এনকোডেড ব্যাকআপ কোড ক্লিপবোর্ডে কপি করে নোট বা মেসেজে সংরক্ষণ করুন।'
                    : 'Copies a portable encoded backup of your complete progress to your clipboard so you can save it safely anywhere.'}
                </p>
              </div>

              <div className="mt-4 space-y-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopySaveCode}
                    className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-cyan-400 px-4 py-2.5 text-sm font-semibold text-slate-950 transition-transform duration-150 hover:bg-cyan-300 active:scale-[0.98] whitespace-nowrap"
                  >
                    {copiedBackup ? (
                      <>
                        <Check className="h-4 w-4" />
                        <span>{isBn ? 'সেভ কোড কপি হয়েছে!' : 'Save Code Copied!'}</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-4 w-4" />
                        <span>{isBn ? 'সেভ কোড কপি করুন' : 'Copy Save Code'}</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowCodePreview((prev) => !prev)}
                    className="flex min-h-11 items-center justify-center rounded-xl border border-slate-700/90 bg-slate-900 px-3.5 text-xs font-medium text-slate-300 transition-colors hover:border-slate-600 hover:text-white whitespace-nowrap"
                  >
                    {showCodePreview
                      ? isBn
                        ? 'কোড লুকান'
                        : 'Hide Code'
                      : isBn
                        ? 'কোড দেখুন'
                        : 'View Code'}
                  </button>
                </div>

                {showCodePreview && (
                  <textarea
                    readOnly
                    value={generatedSaveCode}
                    onFocus={(e) => e.currentTarget.select()}
                    rows={3}
                    aria-label={isBn ? 'আপনার ব্যাকআপ সেভ কোড' : 'Your backup Save Code'}
                    className="font-mono-tabular w-full resize-none rounded-xl border border-slate-800 bg-[#070B13] p-2.5 text-[11px] leading-relaxed text-slate-300 focus:border-cyan-400/60 focus:outline-none"
                  />
                )}
              </div>
            </div>

            {/* Import / Restore Progress */}
            <div className="flex flex-col justify-between rounded-xl border border-slate-800/80 bg-[#0A101C] p-4">
              <div>
                <div className="text-sm font-semibold text-slate-100">
                  {isBn ? 'সেভ কোড থেকে রিস্টোর করুন' : 'Restore Progress'}
                </div>
                <p className="mt-1 text-xs leading-relaxed text-slate-400">
                  {isBn
                    ? 'আপনার আগে কপি করা LUMEN1:... সেভ কোডটি নিচে পেস্ট করে সঠিক স্কোর, লেভেল এবং স্ট্রিক ফিরিয়ে আনুন।'
                    : 'Paste your previously saved LUMEN1:... backup code below to restore your exact scores, levels, and streaks.'}
                </p>

                <textarea
                  value={restoreInput}
                  onChange={(e) => {
                    setRestoreInput(e.target.value);
                    setRestoreError(null);
                    setRestoreSuccess(null);
                    setPendingRestore(null);
                  }}
                  rows={3}
                  spellCheck={false}
                  placeholder={
                    isBn
                      ? 'এখানে আপনার সেভ কোড (LUMEN1:...) পেস্ট করুন...'
                      : 'Paste your Save Code (LUMEN1:...) here...'
                  }
                  aria-label={isBn ? 'রিস্টোর সেভ কোড ইনপুট' : 'Restore Save Code input'}
                  className="font-mono-tabular mt-3 w-full resize-none rounded-xl border border-slate-800 bg-[#070B13] p-2.5 text-xs text-slate-200 placeholder:text-slate-600 focus:border-cyan-400/60 focus:outline-none"
                />
              </div>

              <div className="mt-3 space-y-2.5">
                {restoreError && (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-xl border border-rose-500/35 bg-rose-500/10 px-3 py-2 text-xs text-rose-300"
                  >
                    <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    <span>{restoreError}</span>
                  </div>
                )}

                {restoreSuccess && (
                  <div
                    role="status"
                    className="flex items-start gap-2 rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300"
                  >
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    <span>{restoreSuccess}</span>
                  </div>
                )}

                {pendingRestore ? (
                  <div className="rounded-xl border border-amber-400/35 bg-amber-400/10 p-3 text-xs text-amber-100">
                    <p className="font-medium">
                      {isBn
                        ? `ব্যাকআপ পাওয়া গেছে: ${
                            pendingRestore.summary.playerName || defaultDisplayName
                          } · ${pendingRestore.summary.totalRounds} রাউন্ড · সর্বোচ্চ ${formatLevel(
                            pendingRestore.summary.highestLevel,
                            'bn'
                          )}`
                        : `Backup verified: ${
                            pendingRestore.summary.playerName || defaultDisplayName
                          } · ${pendingRestore.summary.totalRounds} ${
                            pendingRestore.summary.totalRounds === 1 ? 'round' : 'rounds'
                          } · Peak ${formatLevel(pendingRestore.summary.highestLevel, 'en')}`}
                    </p>
                    <p className="mt-1 text-[11px] text-amber-200/80">
                      {isBn
                        ? 'এটি বর্তমান ডিভাইসের অগ্রগতিকে ব্যাকআপের ডেটা দিয়ে প্রতিস্থাপন করবে।'
                        : 'This will replace your current device progress with the backup data.'}
                    </p>
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          applyRestoredBackup(pendingRestore.state, pendingRestore.summary)
                        }
                        className="flex min-h-9 items-center gap-1.5 rounded-lg bg-amber-400 px-3.5 text-xs font-semibold text-slate-950 hover:bg-amber-300"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        <span>{isBn ? 'নিশ্চিত করুন ও রিস্টোর' : 'Confirm Restore'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setPendingRestore(null)}
                        className="flex min-h-9 items-center rounded-lg border border-slate-700 bg-slate-900 px-3 text-xs font-medium text-slate-300 hover:text-white"
                      >
                        {isBn ? 'বাতিল' : 'Cancel'}
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={handleRestoreClick}
                    className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-slate-700/90 bg-slate-900 px-4 py-2.5 text-sm font-semibold text-slate-100 transition-colors hover:border-cyan-400/60 hover:text-cyan-200 whitespace-nowrap"
                  >
                    <RotateCcw className="h-4 w-4" />
                    <span>{isBn ? 'অগ্রগতি রিস্টোর করুন' : 'Restore Progress'}</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Privacy Policy, Legal & App Info Footer (100% Offline Accessible) */}
        <section className="mt-6 rounded-2xl border border-slate-800/90 bg-[#0E1524] p-5 sm:p-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3.5">
              <img
                src="./icon-512.png"
                alt="Lumen Brain Game Icon"
                referrerPolicy="no-referrer"
                className="h-12 w-12 shrink-0 rounded-xl border border-cyan-400/35 bg-[#080C14] object-cover"
              />
              <div>
                <h2 className="font-display text-base font-bold text-slate-100">
                  {isBn ? 'গোপনীয়তা নীতি ও অ্যাপ তথ্য' : 'Privacy Policy & App Information'}
                </h2>
                <p className="mt-0.5 text-xs text-slate-400">
                  {isBn
                    ? 'Lumen Brain Game (com.lumen.braingame) · ইন্টারনেট ছাড়াই সম্পূর্ণ গোপনীয়তা নীতি পড়ুন।'
                    : 'Lumen Brain Game (com.lumen.braingame) · Read the complete Privacy Policy anytime, even offline.'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onOpenLegal('privacy')}
              className="flex min-h-11 items-center justify-center gap-2 rounded-xl bg-emerald-400/15 px-4 text-xs font-bold text-emerald-200 ring-1 ring-emerald-400/45 transition-colors hover:bg-emerald-400/25 whitespace-nowrap sm:text-sm"
            >
              <ShieldCheck className="h-4 w-4 text-emerald-300" />
              <span>{isBn ? 'গোপনীয়তা নীতি পড়ুন' : 'Privacy Policy'}</span>
            </button>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2.5 border-t border-slate-800/80 pt-4 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onOpenLegal('terms')}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-slate-800 bg-[#090F1A] px-3 font-medium text-slate-300 transition-colors hover:border-slate-700 hover:text-white"
              >
                <FileText className="h-3.5 w-3.5 text-slate-400" />
                <span>{isBn ? 'ব্যবহারের শর্তাবলী' : 'Terms of Use'}</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenLegal('contact')}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-slate-800 bg-[#090F1A] px-3 font-medium text-slate-300 transition-colors hover:border-slate-700 hover:text-white"
              >
                <Mail className="h-3.5 w-3.5 text-slate-400" />
                <span>{isBn ? 'যোগাযোগ ও সাপোর্ট' : 'Contact & Support'}</span>
              </button>
              <a
                href="./icon-512.png"
                download="lumen-brain-game-icon-512.png"
                className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-cyan-400/30 bg-cyan-400/8 px-3 font-medium text-cyan-200 transition-colors hover:bg-cyan-400/15"
              >
                <Download className="h-3.5 w-3.5" />
                <span>{isBn ? '৫১২×৫১২ অ্যাপ আইকন' : '512×512 App Icon (PNG)'}</span>
              </a>
            </div>
            <span className="font-mono-tabular text-[11px] text-slate-500">
              soumdip41@gmail.com
            </span>
          </div>
        </section>
      </div>
    </div>
  );
};
