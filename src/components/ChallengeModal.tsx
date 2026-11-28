import React, { useMemo, useState } from 'react';
import { Check, Copy, Link2, MessageCircle, Play, Users, X } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { GAME_LIST, GameId, RoundMetrics } from '../types/game';
import { getLocalizedGame } from '../utils/i18n';
import {
  BattleResultReplyPayload,
  ChallengePayload,
  buildChallengeUrl,
  buildWhatsAppShareUrl,
  parseChallengeFromQuery,
  parseResultReplyFromQuery,
} from '../utils/rng';

interface ChallengeModalProps {
  defaultPlayerName: string;
  initialGameId: GameId;
  completedRound?: RoundMetrics | null;
  onSavePlayerName: (name: string) => void;
  onStartSeededRound: (gameId: GameId, playerName: string) => void;
  onStartPassPlay: (gameId: GameId, player1Name: string, player2Name: string) => void;
  onAcceptLinkChallenge: (payload: ChallengePayload) => void;
  onOpenResultReply: (payload: BattleResultReplyPayload) => void;
  onClose: () => void;
}

type ModalTab = 'link' | 'pass-play';

export const ChallengeModal: React.FC<ChallengeModalProps> = ({
  defaultPlayerName,
  initialGameId,
  completedRound,
  onSavePlayerName,
  onStartSeededRound,
  onStartPassPlay,
  onAcceptLinkChallenge,
  onOpenResultReply,
  onClose,
}) => {
  const { lang } = useLanguage();
  const isBn = lang === 'bn';

  const fallbackP1 = isBn ? 'খেলোয়াড় ১' : 'Player 1';
  const fallbackP2 = isBn ? 'খেলোয়াড় ২' : 'Player 2';

  const [tab, setTab] = useState<ModalTab>('link');
  const [selectedGameId, setSelectedGameId] = useState<GameId>(
    completedRound?.gameId ?? initialGameId
  );
  const [playerName, setPlayerName] = useState(defaultPlayerName || fallbackP1);
  const [player2Name, setPlayer2Name] = useState(fallbackP2);
  const [copied, setCopied] = useState(false);
  const [pasteInput, setPasteInput] = useState('');
  const [pasteError, setPasteError] = useState<string | null>(null);

  const sharePayload: ChallengePayload | null = useMemo(() => {
    if (!completedRound) return null;
    return {
      gameId: completedRound.gameId,
      seed: completedRound.seed,
      targetScore: completedRound.score,
      challengerName: playerName.trim() || fallbackP1,
      challengerAccuracy: completedRound.accuracy,
      challengerReactionMs: completedRound.avgReactionMs || undefined,
      challengerLevel: completedRound.maxLevel,
    };
  }, [completedRound, playerName, fallbackP1]);

  const shareUrl = useMemo(
    () => (sharePayload ? buildChallengeUrl(sharePayload) : ''),
    [sharePayload]
  );

  const shareGameCopy = useMemo(
    () => getLocalizedGame(completedRound?.gameId ?? selectedGameId, lang),
    [completedRound, selectedGameId, lang]
  );

  const whatsappUrl = useMemo(
    () => (sharePayload ? buildWhatsAppShareUrl(sharePayload, shareGameCopy.title, lang) : ''),
    [sharePayload, shareGameCopy.title, lang]
  );

  const handleCopy = async () => {
    if (!shareUrl) return;
    onSavePlayerName(playerName.trim() || fallbackP1);
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = shareUrl;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    }
  };

  const handleLaunchSeeded = () => {
    const cleanName = playerName.trim() || fallbackP1;
    onSavePlayerName(cleanName);
    onStartSeededRound(selectedGameId, cleanName);
  };

  const handleLaunchPassPlay = () => {
    const p1 = playerName.trim() || fallbackP1;
    const p2 = player2Name.trim() || fallbackP2;
    onSavePlayerName(p1);
    onStartPassPlay(selectedGameId, p1, p2);
  };

  const handleAcceptPasted = () => {
    const replyParsed = parseResultReplyFromQuery(pasteInput);
    if (replyParsed) {
      setPasteError(null);
      onOpenResultReply(replyParsed);
      return;
    }
    const parsed = parseChallengeFromQuery(pasteInput);
    if (!parsed) {
      setPasteError(
        isBn
          ? 'একটি বৈধ Lumen চ্যালেঞ্জ বা ফলাফল লিংক দিন।'
          : 'Enter a valid Lumen challenge or battle result link.'
      );
      return;
    }
    setPasteError(null);
    onAcceptLinkChallenge(parsed);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#060911]/85 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="challenge-modal-title"
    >
      <div className="animate-lumen-enter my-auto w-full max-w-lg rounded-2xl border border-slate-800 bg-[#0F1625] p-5 shadow-2xl sm:p-6">
        {/* Header */}
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-cyan-300">
              {isBn ? '১ বনাম ১ মোড' : 'Head-to-Head Mode'}
            </p>
            <h2
              id="challenge-modal-title"
              className="font-display mt-0.5 text-xl font-bold tracking-tight text-slate-50 sm:text-2xl"
            >
              {isBn ? 'বন্ধুকে চ্যালেঞ্জ করুন' : 'Challenge a Friend'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isBn ? 'বন্ধ করুন' : 'Close challenge dialog'}
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-800 bg-slate-900 text-slate-400 transition-colors hover:border-slate-700 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Mode Switcher Tabs */}
        <div className="mt-4 grid grid-cols-2 gap-1 rounded-xl bg-slate-900/90 p-1">
          <button
            type="button"
            onClick={() => setTab('link')}
            className={`flex min-h-10 items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap sm:text-sm ${
              tab === 'link'
                ? 'bg-[#19243A] text-cyan-300'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Link2 className="h-4 w-4" />
            <span>{isBn ? 'সিডেড লিংক' : 'Seeded Link'}</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('pass-play')}
            className={`flex min-h-10 items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap sm:text-sm ${
              tab === 'pass-play'
                ? 'bg-[#19243A] text-amber-300'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Users className="h-4 w-4" />
            <span>{isBn ? 'পাস অ্যান্ড প্লে ১v১' : 'Pass & Play 1v1'}</span>
          </button>
        </div>

        {tab === 'link' ? (
          <div className="mt-5 space-y-5">
            {/* Name input */}
            <div>
              <label htmlFor="challenger-name" className="block text-xs font-medium text-slate-400">
                {isBn ? 'আপনার নাম' : 'Your display name'}
              </label>
              <input
                id="challenger-name"
                type="text"
                maxLength={24}
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value)}
                placeholder={fallbackP1}
                className="mt-1.5 w-full rounded-xl border border-slate-800 bg-[#0A101C] px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-cyan-400/70 focus:outline-none"
              />
            </div>

            {completedRound && sharePayload ? (
              <div className="space-y-4">
                <div className="rounded-xl border border-cyan-400/30 bg-cyan-400/5 p-4">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>
                      {shareGameCopy.title} · {isBn ? 'সিড' : 'Seed'} #{completedRound.seed}
                    </span>
                    <span>{isBn ? 'একই ধাঁধা' : 'Identical puzzles'}</span>
                  </div>
                  <div className="mt-1.5 flex items-baseline gap-2">
                    <span className="font-mono-tabular text-3xl font-bold text-slate-50">
                      {completedRound.score.toLocaleString()}
                    </span>
                    <span className="text-xs text-slate-400">
                      {isBn ? 'লক্ষ্য স্কোর' : 'target score to beat'}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs text-slate-400">
                    {isBn
                      ? 'আপনার বন্ধু ঠিক একই ধাঁধা, ধারা ও গণিতের প্রশ্ন পাবেন এবং লাইভ লক্ষ্য বার দেখতে পাবেন।'
                      : 'Your friend plays the exact same puzzles, sequences, and equations with a live target bar.'}
                  </p>
                </div>

                {/* One-tap Copy & WhatsApp Share */}
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="flex min-h-11 items-center justify-center gap-2 rounded-xl bg-cyan-400 px-4 py-2.5 text-sm font-semibold text-slate-950 transition-transform duration-150 hover:bg-cyan-300 active:scale-[0.98] whitespace-nowrap"
                  >
                    {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                    <span>
                      {copied
                        ? isBn
                          ? 'লিংক কপি হয়েছে'
                          : 'Link Copied'
                        : isBn
                          ? 'চ্যালেঞ্জ লিংক কপি করুন'
                          : 'Copy Challenge Link'}
                    </span>
                  </button>

                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => onSavePlayerName(playerName.trim() || fallbackP1)}
                    className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-emerald-400/40 bg-emerald-400/15 px-4 py-2.5 text-sm font-semibold text-emerald-200 transition-colors hover:bg-emerald-400/25 whitespace-nowrap"
                  >
                    <MessageCircle className="h-4 w-4" />
                    <span>{isBn ? 'হোয়াটসঅ্যাপে শেয়ার করুন' : 'Share on WhatsApp'}</span>
                  </a>
                </div>

                {/* Compact URL preview */}
                <div className="truncate rounded-lg border border-slate-800/80 bg-[#0A101C] px-3 py-2 font-mono text-[11px] text-slate-400">
                  {shareUrl}
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-400">
                    {isBn
                      ? 'সিডেড চ্যালেঞ্জের জন্য গেম নির্বাচন করুন'
                      : 'Choose drill for your seeded challenge'}
                  </label>
                  <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {GAME_LIST.map((g) => {
                      const active = g.id === selectedGameId;
                      const gCopy = getLocalizedGame(g.id, lang);
                      return (
                        <button
                          key={g.id}
                          type="button"
                          onClick={() => setSelectedGameId(g.id)}
                          className={`flex min-h-11 flex-col items-start justify-center rounded-xl border px-3.5 py-2 text-left transition-colors ${
                            active
                              ? 'border-cyan-400/70 bg-cyan-400/10 text-slate-50'
                              : 'border-slate-800/90 bg-[#0A101C] text-slate-300 hover:border-slate-700'
                          }`}
                        >
                          <span className="text-xs font-semibold">{gCopy.title}</span>
                          <span className="text-[11px] text-slate-400">{gCopy.domain}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleLaunchSeeded}
                  className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-cyan-400 px-5 py-3 text-sm font-semibold text-slate-950 transition-transform duration-150 hover:bg-cyan-300 active:scale-[0.98] whitespace-nowrap"
                >
                  <Play className="h-4 w-4 fill-current" />
                  <span>
                    {isBn ? 'সিডেড রাউন্ড খেলুন ও লিংক নিন' : 'Play Seeded Round & Get Link'}
                  </span>
                </button>

                {/* Paste an existing challenge or result reply link */}
                <div className="border-t border-slate-800/80 pt-4">
                  <label htmlFor="paste-challenge" className="block text-xs font-medium text-slate-400">
                    {isBn
                      ? 'অথবা একটি চ্যালেঞ্জ বা ফলাফল লিংক পেস্ট করুন'
                      : 'Or paste a challenge or result reply link'}
                  </label>
                  <div className="mt-1.5 flex gap-2">
                    <input
                      id="paste-challenge"
                      type="text"
                      value={pasteInput}
                      onChange={(e) => {
                        setPasteInput(e.target.value);
                        if (pasteError) setPasteError(null);
                      }}
                      placeholder={
                        isBn
                          ? 'চ্যালেঞ্জ বা ফলাফল লিংক এখানে পেস্ট করুন...'
                          : 'Paste challenge or result URL...'
                      }
                      className="min-w-0 flex-1 rounded-xl border border-slate-800 bg-[#0A101C] px-3.5 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:border-cyan-400/70 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleAcceptPasted}
                      className="min-h-10 shrink-0 rounded-xl border border-slate-700 bg-slate-900 px-4 text-xs font-semibold text-slate-100 transition-colors hover:border-cyan-400/60 hover:text-cyan-200 whitespace-nowrap"
                    >
                      {isBn ? 'লিংক খুলুন' : 'Open Link'}
                    </button>
                  </div>
                  {pasteError && <p className="mt-1.5 text-xs text-rose-400">{pasteError}</p>}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="mt-5 space-y-4">
            <p className="text-xs leading-relaxed text-slate-400">
              {isBn
                ? 'একই ডিভাইসে পরপর খেলুন। দুজনেই হুবহু একই ক্রমে একই সিডেড ধাঁধা পাবেন।'
                : 'Compete back-to-back on the same device. Both players get the exact same seeded puzzles in identical order.'}
            </p>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="p1-name" className="block text-xs font-medium text-slate-400">
                  {isBn ? 'খেলোয়াড় ১' : 'Player 1'}
                </label>
                <input
                  id="p1-name"
                  type="text"
                  maxLength={20}
                  value={playerName}
                  onChange={(e) => setPlayerName(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-800 bg-[#0A101C] px-3.5 py-2.5 text-sm text-slate-100 focus:border-amber-400/70 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="p2-name" className="block text-xs font-medium text-slate-400">
                  {isBn ? 'খেলোয়াড় ২' : 'Player 2'}
                </label>
                <input
                  id="p2-name"
                  type="text"
                  maxLength={20}
                  value={player2Name}
                  onChange={(e) => setPlayer2Name(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-800 bg-[#0A101C] px-3.5 py-2.5 text-sm text-slate-100 focus:border-amber-400/70 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-400">
                {isBn ? 'গেম নির্বাচন করুন' : 'Select drill'}
              </label>
              <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {GAME_LIST.map((g) => {
                  const active = g.id === selectedGameId;
                  const gCopy = getLocalizedGame(g.id, lang);
                  return (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => setSelectedGameId(g.id)}
                      className={`flex min-h-11 flex-col items-start justify-center rounded-xl border px-3.5 py-2 text-left transition-colors ${
                        active
                          ? 'border-amber-400/70 bg-amber-400/10 text-slate-50'
                          : 'border-slate-800/90 bg-[#0A101C] text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      <span className="text-xs font-semibold">{gCopy.title}</span>
                      <span className="text-[11px] text-slate-400">{gCopy.domain}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              onClick={handleLaunchPassPlay}
              className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-amber-400 px-5 py-3 text-sm font-semibold text-slate-950 transition-transform duration-150 hover:bg-amber-300 active:scale-[0.98] whitespace-nowrap"
            >
              <Users className="h-4 w-4" />
              <span>{isBn ? 'পাস অ্যান্ড প্লে শুরু করুন' : 'Start Pass & Play Match'}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
