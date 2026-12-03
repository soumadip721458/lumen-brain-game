import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Home,
  MessageCircle,
  RotateCcw,
  Send,
  Swords,
  Trophy,
  Users,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { BattlePlayerSnapshot, BattleSummaryData, GameMeta, Language } from '../types/game';
import { formatLevel, getLocalizedGame } from '../utils/i18n';
import {
  BattleResultReplyPayload,
  buildResultReplyUrl,
  buildResultReplyWhatsAppUrl,
} from '../utils/rng';
import { soundEngine } from '../utils/sound';
import { LanguageToggle } from './LanguageToggle';

interface BattleSummaryModalProps {
  game: GameMeta;
  battle: BattleSummaryData;
  onRematch: () => void;
  onDashboard: () => void;
}

const PlayerResultColumn: React.FC<{
  player: BattlePlayerSnapshot;
  roleLabel: string;
  status: 'WINNER' | 'LOSER' | 'TIE';
  isViewer: boolean;
  lang: Language;
}> = ({ player, roleLabel, status, isViewer, lang }) => {
  const isBn = lang === 'bn';
  const isWinner = status === 'WINNER';
  const isTie = status === 'TIE';

  const cardClass = isWinner
    ? 'border-emerald-400/70 bg-emerald-400/[0.07] shadow-[0_0_28px_rgba(52,211,153,0.16)]'
    : isTie
      ? 'border-amber-400/50 bg-amber-400/[0.05]'
      : 'border-slate-800/90 bg-[#0A101C]';

  return (
    <div className={`flex flex-col justify-between rounded-2xl border p-5 transition-all ${cardClass}`}>
      <div>
        {/* Top Role & Winner/Runner-Up Indicator */}
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-slate-400">
            {roleLabel}
            {isViewer ? (isBn ? ' (আপনি)' : ' (You)') : ''}
          </span>

          {isWinner && (
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold tracking-wide text-emerald-300 drop-shadow-[0_0_10px_rgba(52,211,153,0.45)]">
              <Trophy className="h-3.5 w-3.5 text-amber-300" />
              <span>{isBn ? 'বিজয়ী 🏆' : 'WINNER 🏆'}</span>
            </span>
          )}
          {status === 'LOSER' && (
            <span className="text-xs font-semibold tracking-wide text-rose-400/90">
              {isBn ? 'রানার-আপ · পরাজিত' : 'RUNNER-UP · LOST'}
            </span>
          )}
          {isTie && (
            <span className="text-xs font-semibold tracking-wide text-amber-300">
              {isBn ? 'ড্র' : 'TIED'}
            </span>
          )}
        </div>

        {/* Player Name & Big Score */}
        <h2 className="font-display mt-2 truncate text-lg font-bold text-slate-50">
          {player.name}
        </h2>
        <div className="font-mono-tabular mt-1.5 text-4xl font-bold tracking-tight text-slate-50">
          {player.score.toLocaleString()}
          <span className="ml-1.5 text-xs font-normal text-slate-500">
            {isBn ? 'পয়েন্ট' : 'pts'}
          </span>
        </div>
      </div>

      {/* Stat Comparison Breakdown */}
      <div className="mt-5 space-y-2 border-t border-slate-800/80 pt-3.5 text-xs">
        <div className="flex items-center justify-between">
          <span className="text-slate-400">{isBn ? 'নির্ভুলতা' : 'Accuracy'}</span>
          <span className="font-mono-tabular font-semibold text-slate-100">
            {player.accuracy !== undefined ? `${player.accuracy}%` : '—'}
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-slate-400">{isBn ? 'সর্বোচ্চ লেভেল' : 'Max level reached'}</span>
          <span className="font-mono-tabular font-semibold text-cyan-300">
            {player.maxLevel !== undefined && player.maxLevel > 0
              ? formatLevel(player.maxLevel, lang)
              : '—'}
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-slate-400">{isBn ? 'প্রতিক্রিয়া গতি' : 'Reaction speed'}</span>
          <span className="font-mono-tabular font-semibold text-slate-100">
            {player.reactionMs && player.reactionMs > 0 ? `${player.reactionMs} ms` : '—'}
          </span>
        </div>
      </div>
    </div>
  );
};

export const BattleSummaryModal: React.FC<BattleSummaryModalProps> = ({
  game,
  battle,
  onRematch,
  onDashboard,
}) => {
  const { lang } = useLanguage();
  const isBn = lang === 'bn';
  const copy = getLocalizedGame(game.id, lang);

  const [copiedReply, setCopiedReply] = useState(false);

  const { player1, player2, mode, viewerSide } = battle;
  const isPassPlay = mode === 'PASS_PLAY';
  const isPlayer2Online = mode === 'VS_LINK';
  const isPlayer1ReplyView = mode === 'RESULT_REPLY';

  const p1Status: 'WINNER' | 'LOSER' | 'TIE' =
    player1.score > player2.score
      ? 'WINNER'
      : player1.score < player2.score
        ? 'LOSER'
        : 'TIE';
  const p2Status: 'WINNER' | 'LOSER' | 'TIE' =
    player2.score > player1.score
      ? 'WINNER'
      : player2.score < player1.score
        ? 'LOSER'
        : 'TIE';

  const scoreDiff = Math.abs(player1.score - player2.score);
  const winnerName =
    p1Status === 'WINNER' ? player1.name : p2Status === 'WINNER' ? player2.name : null;

  const viewerOutcome: 'WON' | 'LOST' | 'TIE' | 'DUAL' = (() => {
    if (p1Status === 'TIE') return 'TIE';
    if (viewerSide === 'BOTH') return 'DUAL';
    if (viewerSide === 1) return p1Status === 'WINNER' ? 'WON' : 'LOST';
    return p2Status === 'WINNER' ? 'WON' : 'LOST';
  })();

  useEffect(() => {
    if (viewerOutcome === 'WON' || viewerOutcome === 'DUAL') {
      soundEngine.playVictory();
    }
  }, [viewerOutcome]);

  const bannerHeadline = (() => {
    if (viewerOutcome === 'TIE') return isBn ? 'সমান স্কোর' : 'EXACT TIE';
    if (viewerOutcome === 'DUAL') {
      return isBn ? `${winnerName} বিজয়ী! 🏆` : `${winnerName} WINS! 🏆`;
    }
    return viewerOutcome === 'WON'
      ? isBn
        ? 'আপনি জিতেছেন! 🏆'
        : 'YOU WON! 🏆'
      : isBn
        ? 'আপনি হেরেছেন'
        : 'YOU LOST';
  })();

  const bannerSubline = (() => {
    if (viewerOutcome === 'TIE') {
      return isBn
        ? `দুই খেলোয়াড়ই সমান ${player1.score.toLocaleString()} পয়েন্ট পেয়েছেন`
        : `Both players finished dead even at ${player1.score.toLocaleString()} pts`;
    }
    if (viewerOutcome === 'DUAL') {
      return isBn
        ? `${winnerName} +${scoreDiff.toLocaleString()} পয়েন্ট ব্যবধানে ১v১ ম্যাচ জিতেছেন`
        : `${winnerName} took the local 1v1 victory by +${scoreDiff.toLocaleString()} pts`;
    }
    if (viewerOutcome === 'WON') {
      const oppName = viewerSide === 1 ? player2.name : player1.name;
      return isBn
        ? `সিড #${battle.seed}-এ আপনি ${oppName}-এর চেয়ে +${scoreDiff.toLocaleString()} পয়েন্ট বেশি করেছেন`
        : `You outperformed ${oppName} by +${scoreDiff.toLocaleString()} pts on Seed #${battle.seed}`;
    }
    const oppName = viewerSide === 1 ? player2.name : player1.name;
    return isBn
      ? `সিড #${battle.seed}-এ ${oppName} +${scoreDiff.toLocaleString()} পয়েন্ট এগিয়ে ছিলেন`
      : `${oppName} edged ahead by +${scoreDiff.toLocaleString()} pts on Seed #${battle.seed}`;
  })();

  const bannerToneClass =
    viewerOutcome === 'WON' || viewerOutcome === 'DUAL'
      ? 'text-emerald-400'
      : viewerOutcome === 'LOST'
        ? 'text-rose-400'
        : 'text-amber-300';

  const replyPayload: BattleResultReplyPayload = useMemo(
    () => ({
      gameId: battle.gameId,
      seed: battle.seed,
      player1Name: player1.name,
      player1Score: player1.score,
      player1Accuracy: player1.accuracy,
      player1ReactionMs: player1.reactionMs,
      player1Level: player1.maxLevel,
      player2Name: player2.name,
      player2Score: player2.score,
      player2Accuracy: player2.accuracy,
      player2ReactionMs: player2.reactionMs,
      player2Level: player2.maxLevel,
    }),
    [battle.gameId, battle.seed, player1, player2]
  );

  const replyUrl = useMemo(() => buildResultReplyUrl(replyPayload), [replyPayload]);
  const replyWaUrl = useMemo(
    () => buildResultReplyWhatsAppUrl(replyPayload, copy.title, lang),
    [replyPayload, copy.title, lang]
  );

  const handleCopyReply = async () => {
    try {
      await navigator.clipboard.writeText(replyUrl);
      setCopiedReply(true);
      window.setTimeout(() => setCopiedReply(false), 2400);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = replyUrl;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopiedReply(true);
      window.setTimeout(() => setCopiedReply(false), 2400);
    }
  };

  return (
    <div className="flex min-h-[100dvh] w-full overflow-x-hidden items-center justify-center px-4 pt-safe pb-nav-safe sm:px-6">
      <div className="animate-lumen-enter mt-6 w-full max-w-2xl rounded-2xl border border-slate-800/90 bg-[#0E1524] p-6 sm:mt-10 sm:p-8">
        {/* Top Outcome Banner */}
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-800/80 pb-6">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
              {isPassPlay ? (
                <Users className="h-3.5 w-3.5 text-amber-300" />
              ) : (
                <Swords className="h-3.5 w-3.5 text-cyan-300" />
              )}
              <span>
                {isPassPlay
                  ? isBn
                    ? 'পাস অ্যান্ড প্লে · ১v১ ফলাফল'
                    : 'Pass & Play · Local 1v1 Result'
                  : isPlayer1ReplyView
                    ? isBn
                      ? 'ম্যাচের ফিরতি ফলাফল'
                      : 'Battle Result Reply'
                    : isBn
                      ? 'বনাম চ্যালেঞ্জ ফলাফল'
                      : 'VS Battle Mode Result'}
              </span>
              <span aria-hidden="true">·</span>
              <span>{copy.title}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-tabular">
                {isBn ? 'সিড' : 'Seed'} #{battle.seed}
              </span>
            </div>

            <h1
              className={`font-display mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl ${bannerToneClass}`}
            >
              {bannerHeadline}
            </h1>
            <p className="mt-1.5 text-sm text-slate-300">{bannerSubline}</p>
          </div>

          <div className="flex items-center gap-3">
            <LanguageToggle compact />
            {(viewerOutcome === 'WON' || viewerOutcome === 'DUAL') && (
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-emerald-400/50 bg-emerald-400/10 text-emerald-300 shadow-[0_0_20px_rgba(52,211,153,0.2)]">
                <Trophy className="h-5 w-5" />
              </div>
            )}
          </div>
        </div>

        {/* Dual-Player Split Head-to-Head Comparison */}
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <PlayerResultColumn
            player={player1}
            roleLabel={
              isPassPlay
                ? isBn
                  ? 'খেলোয়াড় ১'
                  : 'Player 1'
                : isBn
                  ? 'চ্যালেঞ্জার'
                  : 'Challenger'
            }
            status={p1Status}
            isViewer={viewerSide === 1}
            lang={lang}
          />

          <PlayerResultColumn
            player={player2}
            roleLabel={
              isPassPlay
                ? isBn
                  ? 'খেলোয়াড় ২'
                  : 'Player 2'
                : isBn
                  ? 'প্রতিদ্বন্দ্বী'
                  : 'Contender'
            }
            status={p2Status}
            isViewer={viewerSide === 2}
            lang={lang}
          />
        </div>

        {/* Daily Brain Score note (when applicable) */}
        {battle.dailyComparison && (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 pt-4 text-xs text-slate-400">
            <span>
              {isBn ? 'আপনার দৈনিক ব্রেইন স্কোর:' : 'Your Daily Brain Score:'}{' '}
              <strong className="font-mono-tabular text-cyan-300">
                {battle.dailyComparison.dailyBrainScore} / 1000
              </strong>
            </span>
            {battle.dailyComparison.isNewHighScore && (
              <span className="font-medium text-emerald-400">
                {isBn ? 'নতুন ব্যক্তিগত সেরা স্কোর সংরক্ষিত' : 'New personal high score saved'}
              </span>
            )}
          </div>
        )}

        {/* One-tap "Send Result Back to [Player 1 Name]" for Player 2 in Online Challenge Links */}
        {isPlayer2Online && (
          <div className="mt-5 rounded-xl border border-cyan-400/35 bg-cyan-400/[0.06] p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-cyan-300">
              <Send className="h-3.5 w-3.5" />
              <span>
                {isBn ? `${player1.name}-কে ফলাফল পাঠান` : `Send Result Back to ${player1.name}`}
              </span>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">
              {isBn
                ? `এই ফলাফল লিংকটি পাঠান যাতে ${player1.name} নিজের স্ক্রিনে সরাসরি বিজয়ী ও পরাজিতের ফলাফল কার্ড দেখতে পান।`
                : `Share this Result Reply link so ${player1.name} immediately sees this head-to-head Winner & Loser card on their screen.`}
            </p>
            <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <button
                type="button"
                onClick={handleCopyReply}
                className="flex min-h-11 items-center justify-center gap-2 rounded-xl bg-cyan-400 px-4 py-2.5 text-sm font-semibold text-slate-950 transition-transform duration-150 hover:bg-cyan-300 active:scale-[0.98] whitespace-nowrap"
              >
                {copiedReply ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                <span>
                  {copiedReply
                    ? isBn
                      ? 'ফলাফল লিংক কপি হয়েছে'
                      : 'Result Link Copied'
                    : isBn
                      ? 'ফলাফল লিংক কপি করুন'
                      : `Copy Result for ${player1.name}`}
                </span>
              </button>

              <a
                href={replyWaUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-emerald-400/45 bg-emerald-400/15 px-4 py-2.5 text-sm font-semibold text-emerald-200 transition-colors hover:bg-emerald-400/25 whitespace-nowrap"
              >
                <MessageCircle className="h-4 w-4" />
                <span>{isBn ? 'হোয়াটসঅ্যাপে পাঠান' : 'Send via WhatsApp'}</span>
              </a>
            </div>
          </div>
        )}

        {/* Bottom Navigation & Fresh Seeded Rematch */}
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <button
            type="button"
            onClick={onDashboard}
            className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-800 px-4 py-2.5 text-sm font-medium text-slate-300 transition-colors hover:border-slate-700 hover:text-white whitespace-nowrap"
          >
            <Home className="h-4 w-4" />
            <span>{isBn ? 'ড্যাশবোর্ড' : 'Dashboard'}</span>
          </button>

          <button
            type="button"
            onClick={onRematch}
            className="flex min-h-11 items-center justify-center gap-2 rounded-xl bg-amber-400 px-5 py-2.5 text-sm font-semibold text-slate-950 transition-transform duration-150 hover:bg-amber-300 active:scale-[0.98] whitespace-nowrap"
          >
            <RotateCcw className="h-4 w-4" />
            <span>{isBn ? 'আবার খেলুন (নতুন সিড)' : 'Rematch (New Seed)'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
