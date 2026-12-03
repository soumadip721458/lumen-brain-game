import React, { useEffect, useState } from 'react';
import {
  Award,
  Check,
  Home,
  RotateCcw,
  Share2,
  Shield,
  Swords,
  Trophy,
  Zap,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import {
  BattleFinalStats,
  BattleModeType,
  BattlePlayerProfile,
  buildBattleResultShareText,
  calculateBattleXpAndRank,
} from '../utils/battleEngine';
import { soundEngine } from '../utils/sound';
import { PlayerAvatar } from './PlayerAvatar';

interface MindBattleResultProps {
  mode: BattleModeType;
  roomCode?: string;
  player: BattlePlayerProfile;
  opponent: BattlePlayerProfile;
  playerStats: BattleFinalStats;
  opponentStats: BattleFinalStats;
  p2pConnected: boolean;
  rematchStatus: 'idle' | 'waiting' | 'incoming';
  onRematch: () => void;
  onAcceptRematch: () => void;
  onBackToLobby: () => void;
  onExitHome: () => void;
}

export const MindBattleResult: React.FC<MindBattleResultProps> = ({
  mode,
  roomCode,
  player,
  opponent,
  playerStats,
  opponentStats,
  p2pConnected,
  rematchStatus,
  onRematch,
  onAcceptRematch,
  onBackToLobby,
  onExitHome,
}) => {
  const { lang } = useLanguage();
  const isBn = lang === 'bn';
  const [sharedFeedback, setSharedFeedback] = useState(false);

  const playerTotal = playerStats.correctCount + playerStats.wrongCount;
  const playerAccuracy =
    playerTotal > 0 ? Math.round((playerStats.correctCount / playerTotal) * 100) : 0;

  const oppTotal = opponentStats.correctCount + opponentStats.wrongCount;
  const oppAccuracy =
    oppTotal > 0 ? Math.round((opponentStats.correctCount / oppTotal) * 100) : 0;

  const summary = calculateBattleXpAndRank(
    playerStats.score,
    opponentStats.score,
    playerStats.maxStreak,
    playerAccuracy
  );

  useEffect(() => {
    if (summary.outcome === 'win') {
      soundEngine.playVictory();
    } else {
      soundEngine.playRoundComplete();
    }
  }, [summary.outcome]);

  const scoreGap = Math.abs(playerStats.score - opponentStats.score);

  const handleShareChallenge = async () => {
    soundEngine.playTap();
    const shareText = buildBattleResultShareText(
      player.name,
      playerStats.score,
      opponent.name,
      opponentStats.score,
      lang
    );

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: isBn ? 'লুমেন ১ বনাম ১ মাইন্ড ব্যাটেল' : 'Lumen 1v1 Mind Battle',
          text: shareText,
        });
        setSharedFeedback(true);
        window.setTimeout(() => setSharedFeedback(false), 2500);
        return;
      } catch {
        // Fall through to WhatsApp/clipboard
      }
    }

    try {
      await navigator.clipboard.writeText(shareText);
      setSharedFeedback(true);
      window.setTimeout(() => setSharedFeedback(false), 2500);
    } catch {
      const a = document.createElement('a');
      a.href = `https://wa.me/?text=${encodeURIComponent(shareText)}`;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.click();
    }
  };

  return (
    <div className="flex min-h-[100dvh] w-full overflow-x-hidden flex-col items-center justify-center bg-[#080C14] px-4 pt-safe pb-nav-safe sm:px-6">
      <div className="animate-lumen-enter w-full max-w-xl rounded-2xl border border-slate-800/90 bg-[#0E1524] p-5 shadow-2xl sm:p-7">
        {/* Outcome Banner */}
        <div className="flex flex-col items-center text-center">
          <div
            className={`flex h-16 w-16 items-center justify-center rounded-2xl border ${
              summary.outcome === 'win'
                ? 'border-emerald-400/60 bg-emerald-400/15 text-emerald-300 shadow-[0_0_28px_rgba(52,211,153,0.28)]'
                : summary.outcome === 'draw'
                  ? 'border-cyan-400/60 bg-cyan-400/15 text-cyan-300 shadow-[0_0_24px_rgba(34,211,238,0.22)]'
                  : 'border-rose-400/50 bg-rose-500/15 text-rose-300'
            }`}
          >
            {summary.outcome === 'win' ? (
              <Trophy className="h-8 w-8" />
            ) : summary.outcome === 'draw' ? (
              <Swords className="h-8 w-8" />
            ) : (
              <Shield className="h-8 w-8" />
            )}
          </div>

          <p className="mt-4 text-xs font-medium text-slate-400">
            {isBn ? '১ বনাম ১ মাইন্ড ব্যাটেল ফলাফল' : '1v1 Mind Battle Result'}
            {mode === 'friend-p2p' && roomCode ? ` · #${roomCode}` : ''}
          </p>

          <h1
            className={`font-display mt-1 text-3xl font-extrabold tracking-tight sm:text-4xl ${
              summary.outcome === 'win'
                ? 'text-emerald-300'
                : summary.outcome === 'draw'
                  ? 'text-cyan-300'
                  : 'text-rose-300'
            }`}
          >
            {summary.outcome === 'win'
              ? isBn
                ? 'বিজয়!'
                : 'Victory!'
              : summary.outcome === 'draw'
                ? isBn
                  ? 'ড্র!'
                  : 'Draw Match!'
                : isBn
                  ? 'পরাজয়'
                  : 'Defeat'}
          </h1>

          <p className="mt-1.5 text-sm text-slate-400">
            {summary.outcome === 'win'
              ? isBn
                ? `আপনি ${scoreGap.toLocaleString()} পয়েন্টের ব্যবধানে জিতেছেন`
                : `You won by ${scoreGap.toLocaleString()} points`
              : summary.outcome === 'loss'
                ? isBn
                  ? `${opponent.name} ${scoreGap.toLocaleString()} পয়েন্টে এগিয়ে ছিলেন`
                  : `${opponent.name} edged ahead by ${scoreGap.toLocaleString()} points`
                : isBn
                  ? 'উভয় খেলোয়াড় সমান স্কোর করেছেন'
                  : 'Both players finished dead even'}
          </p>

          {/* XP & Rank Unboxed Telemetry Strip */}
          <div className="mt-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-amber-300">
              <Zap className="h-3.5 w-3.5" />
              <span className="font-mono-tabular">+{summary.xpEarned} XP</span>
            </span>
            <span className="text-slate-700" aria-hidden="true">
              ·
            </span>
            <span className={`inline-flex items-center gap-1.5 font-semibold ${summary.badgeAccent}`}>
              <Award className="h-3.5 w-3.5" />
              <span>{isBn ? summary.badgeBn : summary.badgeEn}</span>
            </span>
          </div>
        </div>

        {/* Head-to-Head Scorecard */}
        <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4">
          {/* Player 1 Card */}
          <div
            className={`rounded-xl border p-4 ${
              summary.outcome === 'win'
                ? 'border-emerald-400/50 bg-emerald-400/10'
                : 'border-slate-800 bg-[#0A101C]'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <PlayerAvatar
                avatarId={player.avatarId}
                photoUrl={player.photoUrl}
                name={player.name}
                size="sm"
              />
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-slate-100">{player.name}</p>
                <p className="truncate text-[11px] text-cyan-300">
                  {isBn ? 'আপনি' : 'You'}
                </p>
              </div>
            </div>

            <div className="font-mono-tabular mt-4 text-3xl font-extrabold text-slate-50">
              {playerStats.score.toLocaleString()}
            </div>

            <div className="mt-3 space-y-1 border-t border-slate-800/80 pt-2.5 text-xs text-slate-400">
              <div className="flex items-center justify-between">
                <span>{isBn ? 'নির্ভুলতা' : 'Accuracy'}</span>
                <span className="font-mono-tabular font-semibold text-slate-200">
                  {playerAccuracy}%
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span>{isBn ? 'সর্বোচ্চ স্ট্রিক' : 'Best streak'}</span>
                <span className="font-mono-tabular font-semibold text-slate-200">
                  {playerStats.maxStreak}
                </span>
              </div>
            </div>
          </div>

          {/* Opponent Card */}
          <div
            className={`rounded-xl border p-4 ${
              summary.outcome === 'loss'
                ? 'border-rose-400/45 bg-rose-500/10'
                : 'border-slate-800 bg-[#0A101C]'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <PlayerAvatar
                avatarId={opponent.avatarId}
                photoUrl={opponent.photoUrl}
                name={opponent.name}
                size="sm"
              />
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-slate-100">{opponent.name}</p>
                <p className="truncate text-[11px] text-slate-400">{opponent.rankLabel}</p>
              </div>
            </div>

            <div className="font-mono-tabular mt-4 text-3xl font-extrabold text-slate-50">
              {opponentStats.score.toLocaleString()}
            </div>

            <div className="mt-3 space-y-1 border-t border-slate-800/80 pt-2.5 text-xs text-slate-400">
              <div className="flex items-center justify-between">
                <span>{isBn ? 'নির্ভুলতা' : 'Accuracy'}</span>
                <span className="font-mono-tabular font-semibold text-slate-200">
                  {oppAccuracy}%
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span>{isBn ? 'সর্বোচ্চ স্ট্রিক' : 'Best streak'}</span>
                <span className="font-mono-tabular font-semibold text-slate-200">
                  {opponentStats.maxStreak}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Incoming P2P Rematch Prompt */}
        {mode === 'friend-p2p' && p2pConnected && rematchStatus === 'incoming' && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-cyan-400/50 bg-cyan-400/10 px-4 py-3">
            <span className="text-xs font-semibold text-cyan-200">
              {isBn
                ? `${opponent.name} রিম্যাচ খেলতে চান!`
                : `${opponent.name} wants a rematch!`}
            </span>
            <button
              type="button"
              onClick={onAcceptRematch}
              className="min-h-9 rounded-lg bg-cyan-400 px-3.5 text-xs font-bold text-slate-950 hover:bg-cyan-300 whitespace-nowrap"
            >
              {isBn ? 'রিম্যাচ শুরু করুন' : 'Accept Rematch'}
            </button>
          </div>
        )}

        {/* Primary Action Row */}
        <div className="mt-6 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <button
            type="button"
            disabled={mode === 'friend-p2p' && p2pConnected && rematchStatus === 'waiting'}
            onClick={rematchStatus === 'incoming' ? onAcceptRematch : onRematch}
            className="flex min-h-12 items-center justify-center gap-2 rounded-xl bg-cyan-400 px-5 py-3 text-sm font-semibold text-slate-950 transition-transform duration-150 hover:bg-cyan-300 active:scale-[0.98] disabled:opacity-60 whitespace-nowrap"
          >
            <RotateCcw className="h-4 w-4" />
            <span>
              {mode === 'friend-p2p' && p2pConnected && rematchStatus === 'waiting'
                ? isBn
                  ? 'বন্ধুর অপেক্ষায়...'
                  : 'Waiting for friend...'
                : isBn
                  ? 'রিম্যাচ খেলুন'
                  : 'Rematch'}
            </span>
          </button>

          <button
            type="button"
            onClick={handleShareChallenge}
            className="flex min-h-12 items-center justify-center gap-2 rounded-xl border border-amber-400/55 bg-amber-400/10 px-5 py-3 text-sm font-semibold text-amber-200 transition-colors hover:bg-amber-400/20 whitespace-nowrap"
          >
            {sharedFeedback ? (
              <>
                <Check className="h-4 w-4 text-emerald-300" />
                <span>{isBn ? 'শেয়ার কপি হয়েছে!' : 'Challenge Copied!'}</span>
              </>
            ) : (
              <>
                <Share2 className="h-4 w-4" />
                <span>{isBn ? 'আবার চ্যালেঞ্জ করুন' : 'Challenge Again'}</span>
              </>
            )}
          </button>
        </div>

        {/* Secondary Navigation */}
        <div className="mt-3 grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={onBackToLobby}
            className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-800 bg-[#0A101C] px-4 text-xs font-semibold text-slate-300 transition-colors hover:border-slate-700 hover:text-white whitespace-nowrap"
          >
            <Swords className="h-3.5 w-3.5 text-cyan-300" />
            <span>{isBn ? 'ব্যাটেল লবি' : 'Battle Lobby'}</span>
          </button>
          <button
            type="button"
            onClick={onExitHome}
            className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-800 bg-[#0A101C] px-4 text-xs font-semibold text-slate-300 transition-colors hover:border-slate-700 hover:text-white whitespace-nowrap"
          >
            <Home className="h-3.5 w-3.5 text-slate-400" />
            <span>{isBn ? 'হোম ড্যাশবোর্ড' : 'Dashboard'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
