import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Bot,
  Check,
  Copy,
  Loader2,
  MessageCircle,
  Radar,
  Swords,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import {
  AIDifficulty,
  BattlePlayerProfile,
  buildRoomWhatsAppUrl,
} from '../utils/battleEngine';
import { soundEngine } from '../utils/sound';
import { LanguageToggle } from './LanguageToggle';
import { PlayerAvatar } from './PlayerAvatar';

export type LobbyTab = 'quick' | 'friend' | 'ai';

interface MindBattleLobbyProps {
  playerName: string;
  playerAvatarId: string;
  playerPhotoUrl: string | null;
  onSavePlayerName: (name: string) => void;
  muted: boolean;
  onToggleMute: () => void;
  initialTab: LobbyTab;
  initialJoinCode: string;
  // Quick Match state
  quickSearchState: 'idle' | 'searching' | 'matched';
  quickSecondsLeft: number;
  matchedOpponent: BattlePlayerProfile | null;
  onStartQuickSearch: (cleanName: string) => void;
  onCancelQuickSearch: () => void;
  // Friend Room Code (PeerJS) state
  hostedRoomCode: string | null;
  friendStatus: 'idle' | 'hosting' | 'joining' | 'connected' | 'error';
  friendError: string | null;
  onCreateFriendRoom: (cleanName: string) => void;
  onJoinFriendRoom: (roomCode: string, cleanName: string) => void;
  onCancelFriendRoom: () => void;
  // Direct AI Battle
  onStartAIBattle: (difficulty: AIDifficulty, cleanName: string) => void;
  onBack: () => void;
}

export const MindBattleLobby: React.FC<MindBattleLobbyProps> = ({
  playerName,
  playerAvatarId,
  playerPhotoUrl,
  onSavePlayerName,
  muted,
  onToggleMute,
  initialTab,
  initialJoinCode,
  quickSearchState,
  quickSecondsLeft,
  matchedOpponent,
  onStartQuickSearch,
  onCancelQuickSearch,
  hostedRoomCode,
  friendStatus,
  friendError,
  onCreateFriendRoom,
  onJoinFriendRoom,
  onCancelFriendRoom,
  onStartAIBattle,
  onBack,
}) => {
  const { lang } = useLanguage();
  const isBn = lang === 'bn';

  const [tab, setTab] = useState<LobbyTab>(initialTab);
  const [nameInput, setNameInput] = useState<string>(playerName || (isBn ? 'খেলোয়াড় ১' : 'Player 1'));
  const [joinCode, setJoinCode] = useState<string>(initialJoinCode);
  const [aiDifficulty, setAiDifficulty] = useState<AIDifficulty>('medium');
  const [copiedCode, setCopiedCode] = useState(false);

  useEffect(() => {
    if (initialJoinCode) {
      setTab('friend');
      setJoinCode(initialJoinCode);
    }
  }, [initialJoinCode]);

  const resolvedName = () => {
    const clean = nameInput.trim().slice(0, 20) || (isBn ? 'খেলোয়াড় ১' : 'Player 1');
    onSavePlayerName(clean);
    return clean;
  };

  const handleCopyRoomCode = async (code: string) => {
    soundEngine.playTap();
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  const switchTab = (next: LobbyTab) => {
    if (next === tab) return;
    soundEngine.playTap();
    if (quickSearchState === 'searching') onCancelQuickSearch();
    if (friendStatus === 'hosting' || friendStatus === 'joining') onCancelFriendRoom();
    setTab(next);
  };

  return (
    <div className="min-h-[100dvh] w-full overflow-x-hidden bg-[#080C14] pt-safe">
      <div className="mx-auto max-w-3xl px-4 pt-5 pb-nav-safe sm:px-8 sm:pt-7">
        {/* Top Utility Row */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              soundEngine.playTap();
              onBack();
            }}
            className="flex min-h-11 items-center gap-2 rounded-xl border border-slate-800 bg-[#0E1524] px-4 text-sm font-medium text-slate-200 transition-colors hover:border-slate-700 hover:text-white whitespace-nowrap"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>{isBn ? 'ড্যাশবোর্ড' : 'Dashboard'}</span>
          </button>

          <div className="flex items-center gap-2.5">
            <LanguageToggle />
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? 'Unmute' : 'Mute'}
              className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-800 bg-[#0E1524] text-slate-300 hover:text-white"
            >
              {muted ? <VolumeX className="h-4 w-4 text-slate-500" /> : <Volume2 className="h-4 w-4 text-cyan-300" />}
            </button>
          </div>
        </div>

        {/* Hero Title */}
        <div className="mt-7">
          <p className="text-xs font-semibold text-amber-300">
            {isBn ? 'লাইভ ৫-রাউন্ড হেড-টু-হেড' : 'Live 5-Round Head-to-Head Arena'}
          </p>
          <h1 className="font-display mt-1 text-3xl font-extrabold tracking-tight text-slate-50 sm:text-4xl">
            {isBn ? '১ বনাম ১ মাইন্ড ব্যাটেল' : '1v1 Mind Battle'}
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-400">
            {isBn
              ? 'কুইক ম্যাথ, স্ট্রুপ রিফ্লেক্স, প্যাটার্ন মেমোরি ও লজিকে ৫টি ১০-সেকেন্ডের দ্রুত রাউন্ড—উভয় খেলোয়াড় পাবেন হুবহু একই প্রশ্ন।'
              : 'Compete across 5 rapid 10-second rounds of Quick Math, Stroop Reflex, Pattern Memory, and Logic with identical seeded questions.'}
          </p>
        </div>

        {/* Display Name & Synced Avatar Field */}
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <PlayerAvatar
            avatarId={playerAvatarId}
            photoUrl={playerPhotoUrl}
            name={nameInput}
            size="md"
          />
          <div className="flex flex-1 flex-col gap-1 sm:flex-row sm:items-center sm:gap-3">
            <label htmlFor="battle-player-name" className="text-xs font-medium text-slate-400 whitespace-nowrap">
              {isBn ? 'আপনার নাম' : 'Your Arena Name'}
            </label>
            <input
              id="battle-player-name"
              type="text"
              maxLength={24}
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              onBlur={() => onSavePlayerName(nameInput.trim().slice(0, 24))}
              placeholder={isBn ? 'আপনার নাম লিখুন' : 'Enter your display name'}
              className="h-11 w-full rounded-xl border border-slate-800 bg-[#0E1524] px-3.5 text-sm font-semibold text-slate-100 placeholder:text-slate-600 focus:border-cyan-400/70 focus:outline-none sm:max-w-xs"
            />
          </div>
        </div>

        {/* 3 Mode Selector Tabs */}
        <div className="mt-6 grid grid-cols-3 gap-2 rounded-2xl border border-slate-800/90 bg-[#0B111E] p-1.5">
          <button
            type="button"
            onClick={() => switchTab('quick')}
            className={`flex min-h-12 flex-col items-center justify-center gap-1 rounded-xl px-2 py-2 text-xs font-semibold transition-colors sm:flex-row sm:gap-2 sm:text-sm ${
              tab === 'quick'
                ? 'bg-[#17233A] text-cyan-300 shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Radar className="h-4 w-4 shrink-0" />
            <span className="truncate">{isBn ? 'কুইক অনলাইন' : 'Quick Online'}</span>
          </button>

          <button
            type="button"
            onClick={() => switchTab('friend')}
            className={`flex min-h-12 flex-col items-center justify-center gap-1 rounded-xl px-2 py-2 text-xs font-semibold transition-colors sm:flex-row sm:gap-2 sm:text-sm ${
              tab === 'friend'
                ? 'bg-[#17233A] text-emerald-300 shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Users className="h-4 w-4 shrink-0" />
            <span className="truncate">{isBn ? 'বন্ধু (রুম কোড)' : 'Friend Room'}</span>
          </button>

          <button
            type="button"
            onClick={() => switchTab('ai')}
            className={`flex min-h-12 flex-col items-center justify-center gap-1 rounded-xl px-2 py-2 text-xs font-semibold transition-colors sm:flex-row sm:gap-2 sm:text-sm ${
              tab === 'ai'
                ? 'bg-[#17233A] text-amber-300 shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Bot className="h-4 w-4 shrink-0" />
            <span className="truncate">{isBn ? 'কম্পিউটার (AI)' : 'vs AI Bot'}</span>
          </button>
        </div>

        {/* Active Mode Panel */}
        <section className="mt-5 rounded-2xl border border-slate-800/90 bg-[#0E1524] p-5 sm:p-7">
          {/* TAB A: QUICK ONLINE MATCH (5-SECOND RADAR + SMART AI FALLBACK) */}
          {tab === 'quick' && (
            <div className="flex flex-col items-center text-center">
              {quickSearchState === 'idle' && (
                <>
                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-cyan-400/40 bg-cyan-400/10 text-cyan-300">
                    <Swords className="h-8 w-8" />
                  </div>
                  <h2 className="font-display mt-4 text-xl font-bold text-slate-50">
                    {isBn ? 'কুইক অনলাইন ম্যাচ' : 'Quick Online Match'}
                  </h2>
                  <p className="mt-1.5 max-w-md text-sm text-slate-400">
                    {isBn
                      ? '৫ সেকেন্ডের মধ্যে অনলাইন প্রতিপক্ষ খুঁজবে। কেউ যুক্ত না হলে সাথে সাথেই একটি স্মার্ট AI বটের সাথে ম্যাচ শুরু হবে।'
                      : 'Scans for a live online opponent for 5 seconds. If no player connects in time, you are seamlessly matched with a Smart AI challenger immediately.'}
                  </p>

                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playTap();
                      onStartQuickSearch(resolvedName());
                    }}
                    className="mt-6 flex min-h-12 w-full max-w-xs items-center justify-center gap-2 rounded-xl bg-cyan-400 px-6 py-3 text-sm font-bold text-slate-950 transition-transform duration-150 hover:bg-cyan-300 active:scale-[0.98]"
                  >
                    <Radar className="h-4 w-4" />
                    <span>{isBn ? 'প্রতিপক্ষ খুঁজুন' : 'Find Opponent'}</span>
                  </button>
                </>
              )}

              {quickSearchState === 'searching' && (
                <div className="py-2">
                  {/* Animated Neon Matchmaking Radar */}
                  <div className="relative mx-auto flex h-40 w-40 items-center justify-center">
                    <span className="absolute inset-0 animate-ping rounded-full border border-cyan-400/30" />
                    <span className="absolute inset-4 rounded-full border border-cyan-400/25" />
                    <span className="absolute inset-9 rounded-full border border-cyan-400/35" />
                    {/* Rotating Radar Sweep */}
                    <div
                      className="absolute inset-1 animate-spin rounded-full"
                      style={{
                        animationDuration: '1.8s',
                        background:
                          'conic-gradient(from 0deg, rgba(34,211,238,0.45) 0deg, rgba(34,211,238,0.0) 75deg, transparent 360deg)',
                      }}
                    />
                    <div className="relative z-10 flex h-14 w-14 flex-col items-center justify-center rounded-full border border-cyan-300/70 bg-[#080C14] shadow-[0_0_24px_rgba(34,211,238,0.35)]">
                      <span className="font-mono-tabular text-xl font-extrabold text-cyan-300">
                        {quickSecondsLeft}s
                      </span>
                    </div>
                  </div>

                  <h2 className="font-display mt-5 text-lg font-bold text-slate-50">
                    {isBn ? 'অনলাইন প্রতিপক্ষ খোঁজা হচ্ছে...' : 'Scanning for online opponent...'}
                  </h2>
                  <p className="mt-1 text-xs text-slate-400">
                    {isBn
                      ? '৫-রাউন্ড সিডেড অ্যারেনা প্রস্তুত হচ্ছে'
                      : 'Preparing synced 5-round battle arena'}
                  </p>

                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playTap();
                      onCancelQuickSearch();
                    }}
                    className="mt-5 min-h-10 rounded-xl border border-slate-700 bg-slate-900 px-5 text-xs font-semibold text-slate-300 hover:text-white"
                  >
                    {isBn ? 'বাতিল করুন' : 'Cancel Search'}
                  </button>
                </div>
              )}

              {quickSearchState === 'matched' && matchedOpponent && (
                <div className="animate-lumen-enter py-3">
                  <p className="text-xs font-semibold text-emerald-300">
                    {isBn ? 'প্রতিপক্ষ পাওয়া গেছে! ম্যাচ শুরু হচ্ছে...' : 'Opponent Found! Launching Battle...'}
                  </p>
                  <div className="mt-4 flex items-center justify-center gap-5">
                    <div className="flex flex-col items-center">
                      <PlayerAvatar
                        avatarId={playerAvatarId}
                        photoUrl={playerPhotoUrl}
                        name={nameInput}
                        size="lg"
                      />
                      <span className="mt-2 text-sm font-bold text-slate-100">{nameInput || 'You'}</span>
                    </div>

                    <span className="font-display text-2xl font-extrabold text-amber-300">VS</span>

                    <div className="flex flex-col items-center">
                      <PlayerAvatar
                        avatarId={matchedOpponent.avatarId}
                        photoUrl={matchedOpponent.photoUrl}
                        name={matchedOpponent.name}
                        size="lg"
                      />
                      <span className="mt-2 text-sm font-bold text-slate-100">
                        {matchedOpponent.name}
                      </span>
                      <span className="text-[11px] text-slate-400">{matchedOpponent.rankLabel}</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB B: BATTLE A FRIEND (PEERJS 4-DIGIT ROOM CODE + WHATSAPP INVITE) */}
          {tab === 'friend' && (
            <div className="space-y-6">
              {friendStatus === 'hosting' && hostedRoomCode ? (
                <div className="flex flex-col items-center text-center">
                  <p className="text-xs font-semibold text-emerald-300">
                    {isBn ? 'রুম তৈরি হয়েছে · বন্ধুর জন্য অপেক্ষা করছে' : 'Live Room Ready · Waiting for Friend'}
                  </p>

                  <div className="mt-3 flex items-center gap-2 rounded-2xl border border-emerald-400/45 bg-[#09111E] px-6 py-4">
                    <span className="font-mono-tabular text-4xl font-extrabold tracking-[0.28em] text-slate-50">
                      {hostedRoomCode}
                    </span>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => handleCopyRoomCode(hostedRoomCode)}
                      className="flex min-h-11 items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-4 text-xs font-semibold text-slate-100 hover:border-cyan-400/60"
                    >
                      {copiedCode ? (
                        <>
                          <Check className="h-4 w-4 text-emerald-400" />
                          <span>{isBn ? 'কোড কপি হয়েছে' : 'Code Copied'}</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-4 w-4" />
                          <span>{isBn ? 'কোড কপি করুন' : 'Copy Code'}</span>
                        </>
                      )}
                    </button>

                    <a
                      href={buildRoomWhatsAppUrl(hostedRoomCode, resolvedName(), lang)}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => soundEngine.playTap()}
                      className="flex min-h-11 items-center gap-2 rounded-xl bg-emerald-400 px-4 text-xs font-bold text-slate-950 transition-transform hover:bg-emerald-300 active:scale-[0.98]"
                    >
                      <MessageCircle className="h-4 w-4" />
                      <span>{isBn ? 'WhatsApp-এ আমন্ত্রণ পাঠান' : 'Share WhatsApp Invite'}</span>
                    </a>
                  </div>

                  <div className="mt-5 flex items-center gap-2 text-xs text-slate-400">
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-cyan-300" />
                    <span>
                      {isBn
                        ? 'বন্ধু এই ৪-সংখ্যার কোড বা লিংকে যোগ দিলেই ম্যাচ শুরু হবে...'
                        : 'Battle starts automatically the moment your friend joins...'}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playTap();
                      onCancelFriendRoom();
                    }}
                    className="mt-5 text-xs font-medium text-slate-500 underline-offset-4 hover:text-slate-300 hover:underline"
                  >
                    {isBn ? 'রুম বন্ধ করুন' : 'Close Room'}
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                  {/* Host New Room */}
                  <div className="flex flex-col justify-between rounded-xl border border-slate-800/90 bg-[#0A101C] p-4">
                    <div>
                      <h2 className="font-display text-base font-bold text-slate-100">
                        {isBn ? 'নতুন রুম তৈরি করুন' : 'Create Battle Room'}
                      </h2>
                      <p className="mt-1 text-xs leading-relaxed text-slate-400">
                        {isBn
                          ? 'একটি ৪-সংখ্যার রুম কোড ও WhatsApp লিংক তৈরি করে বন্ধুকে লাইভ যুদ্ধে ডাকুন।'
                          : 'Generate a 4-digit room code and 1-click WhatsApp invite link to play simultaneously on two devices.'}
                      </p>
                    </div>

                    <button
                      type="button"
                      disabled={friendStatus === 'joining'}
                      onClick={() => {
                        soundEngine.playTap();
                        onCreateFriendRoom(resolvedName());
                      }}
                      className="mt-4 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-emerald-400 px-4 text-sm font-bold text-slate-950 transition-transform hover:bg-emerald-300 active:scale-[0.98] disabled:opacity-50"
                    >
                      <Users className="h-4 w-4" />
                      <span>{isBn ? 'রুম কোড তৈরি করুন' : 'Create 4-Digit Room'}</span>
                    </button>
                  </div>

                  {/* Join Friend Room */}
                  <div className="flex flex-col justify-between rounded-xl border border-slate-800/90 bg-[#0A101C] p-4">
                    <div>
                      <h2 className="font-display text-base font-bold text-slate-100">
                        {isBn ? 'বন্ধুর রুমে যোগ দিন' : 'Join with Room Code'}
                      </h2>
                      <p className="mt-1 text-xs leading-relaxed text-slate-400">
                        {isBn
                          ? 'বন্ধুর পাঠানো ৪-সংখ্যার কোডটি লিখুন এবং লাইভ ম্যাচে যুক্ত হোন।'
                          : 'Enter your friend’s 4-digit code to connect directly over WebRTC.'}
                      </p>

                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={4}
                        value={joinCode}
                        onChange={(e) => setJoinCode(e.target.value.replace(/\D/g, '').slice(0, 4))}
                        placeholder="0000"
                        aria-label={isBn ? '৪-সংখ্যার রুম কোড' : '4-digit room code'}
                        className="font-mono-tabular mt-3 h-12 w-full rounded-xl border border-slate-700 bg-[#070B13] text-center text-2xl font-extrabold tracking-[0.35em] text-cyan-200 placeholder:text-slate-700 focus:border-cyan-400 focus:outline-none"
                      />
                    </div>

                    <button
                      type="button"
                      disabled={joinCode.length !== 4 || friendStatus === 'joining'}
                      onClick={() => {
                        soundEngine.playTap();
                        onJoinFriendRoom(joinCode, resolvedName());
                      }}
                      className="mt-4 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-cyan-400 px-4 text-sm font-bold text-slate-950 transition-transform hover:bg-cyan-300 active:scale-[0.98] disabled:opacity-50"
                    >
                      {friendStatus === 'joining' ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          <span>{isBn ? 'সংযোগ হচ্ছে...' : 'Connecting...'}</span>
                        </>
                      ) : (
                        <>
                          <Swords className="h-4 w-4" />
                          <span>{isBn ? 'ব্যাটেলে যোগ দিন' : 'Join Battle'}</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}

              {friendError && (
                <div
                  role="alert"
                  className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs text-rose-300"
                >
                  {friendError}
                </div>
              )}
            </div>
          )}

          {/* TAB C: DIRECT VS COMPUTER (AI) */}
          {tab === 'ai' && (
            <div className="flex flex-col items-center text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-amber-400/45 bg-amber-400/10 text-amber-300">
                <Bot className="h-7 w-7" />
              </div>
              <h2 className="font-display mt-3 text-xl font-bold text-slate-50">
                {isBn ? 'কম্পিউটার (AI)-এর সাথে ব্যাটেল' : 'Battle vs Computer AI'}
              </h2>
              <p className="mt-1 text-sm text-slate-400">
                {isBn
                  ? 'কঠিনতার স্তর বেছে নিন এবং তাৎক্ষণিক ৫-রাউন্ডের অনুশীলন শুরু করুন।'
                  : 'Choose an AI difficulty tier and launch an instant 5-round mind duel.'}
              </p>

              <div className="mt-5 grid w-full max-w-md grid-cols-3 gap-2.5">
                {(
                  [
                    {
                      id: 'easy' as AIDifficulty,
                      en: 'Easy',
                      bn: 'সহজ',
                      subEn: '68% Acc',
                      subBn: '৬৮% নির্ভুল',
                      activeClass: 'border-emerald-400 bg-emerald-400/15 text-emerald-200',
                    },
                    {
                      id: 'medium' as AIDifficulty,
                      en: 'Medium',
                      bn: 'মাঝারি',
                      subEn: '82% Acc',
                      subBn: '৮২% নির্ভুল',
                      activeClass: 'border-amber-400 bg-amber-400/15 text-amber-200',
                    },
                    {
                      id: 'hard' as AIDifficulty,
                      en: 'Hard',
                      bn: 'কঠিন',
                      subEn: '92% Acc',
                      subBn: '৯২% নির্ভুল',
                      activeClass: 'border-rose-400 bg-rose-500/15 text-rose-200',
                    },
                  ] as const
                ).map((tier) => {
                  const selected = aiDifficulty === tier.id;
                  return (
                    <button
                      key={tier.id}
                      type="button"
                      onClick={() => {
                        soundEngine.playTap();
                        setAiDifficulty(tier.id);
                      }}
                      className={`flex flex-col items-center rounded-xl border px-3 py-3 transition-colors ${
                        selected
                          ? tier.activeClass
                          : 'border-slate-800 bg-[#0A101C] text-slate-400 hover:border-slate-700 hover:text-slate-200'
                      }`}
                    >
                      <span className="text-sm font-bold">{isBn ? tier.bn : tier.en}</span>
                      <span className="font-mono-tabular mt-0.5 text-[11px] opacity-80">
                        {isBn ? tier.subBn : tier.subEn}
                      </span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => {
                  soundEngine.playTap();
                  onStartAIBattle(aiDifficulty, resolvedName());
                }}
                className="mt-6 flex min-h-12 w-full max-w-xs items-center justify-center gap-2 rounded-xl bg-amber-400 px-6 py-3 text-sm font-bold text-slate-950 transition-transform duration-150 hover:bg-amber-300 active:scale-[0.98]"
              >
                <Swords className="h-4 w-4" />
                <span>{isBn ? 'AI ব্যাটেল শুরু করুন' : 'Start AI Battle'}</span>
              </button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
