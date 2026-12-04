import React, { useMemo, useState } from 'react';
import {
  Award,
  BarChart3,
  Check,
  CheckCircle2,
  Crown,
  Dices,
  Edit3,
  Flame,
  Gift,
  Link2,
  Lock,
  LogOut,
  Palette,
  Share2,
  ShieldCheck,
  Sparkles,
  Swords,
  Trophy,
  UserCheck,
  Vibrate,
  VibrateOff,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useOfflineReady } from '../hooks/usePWAInstall';
import {
  GAME_LIST,
  PlayerProfileState,
  SocialAuthProvider,
  StorageState,
} from '../types/game';
import { sanitizeDisplayText, sanitizeHttpsUrl } from '../utils/security';
import { computeCognitiveAnalytics } from '../utils/analytics';
import { formatLevel, getLocalizedGame } from '../utils/i18n';
import {
  GAMING_AVATARS,
  PLAYER_TITLES,
  REWARD_MILESTONES,
  UnlockableRewardItem,
  buildProfileShareText,
  computePlayerLevelInfo,
  computeProfileOverviewStats,
  generateGuestTag,
  getEffectivePlayerXp,
  getNextUnlockMilestone,
  getResolvedDisplayName,
  getResolvedPlayerTitle,
} from '../utils/profile';
import { soundEngine } from '../utils/sound';
import { GameGlyph } from './BrandMark';
import { LegalPage } from './LegalModal';
import { PlayerAvatar } from './PlayerAvatar';

export type ProfileModalTab = 'overview' | 'rewards' | 'edit' | 'social';

interface PlayerProfileModalProps {
  storage: StorageState;
  initialTab?: ProfileModalTab;
  muted: boolean;
  vibrationEnabled: boolean;
  onToggleMute: () => void;
  onToggleVibration: () => void;
  onUpdateProfile: (nextName: string, nextProfile: PlayerProfileState) => void;
  onOpenFullAnalytics: () => void;
  onOpenLegal: (page: LegalPage) => void;
  onClose: () => void;
}

// Optional runtime Firebase Auth hook (plug-in ready if Firebase Auth is added later)
interface OptionalFirebaseAuthBridge {
  signInWithProvider?: (
    provider: 'google' | 'facebook'
  ) => Promise<{ displayName?: string | null; email?: string | null; photoURL?: string | null }>;
}

const RANK_LADDER = [
  { key: 'Novice', en: 'Novice', bn: 'নবিশ', minLv: 1 },
  { key: 'Thinker', en: 'Thinker', bn: 'চিন্তাবিদ', minLv: 3 },
  { key: 'Tactician', en: 'Tactician', bn: 'কৌশলী', minLv: 6 },
  { key: 'Mastermind', en: 'Mastermind', bn: 'মাস্টারমাইন্ড', minLv: 10 },
  { key: 'Grandmaster', en: 'Grandmaster', bn: 'গ্র্যান্ডমাস্টার', minLv: 15 },
] as const;

const GoogleIcon: React.FC = () => (
  <svg viewBox="0 0 24 24" className="h-4.5 w-4.5 shrink-0" aria-hidden="true">
    <path
      fill="#4285F4"
      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
    />
    <path
      fill="#34A853"
      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
    />
    <path
      fill="#FBBC05"
      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
    />
    <path
      fill="#EA4335"
      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
    />
  </svg>
);

const FacebookIcon: React.FC = () => (
  <svg viewBox="0 0 24 24" className="h-4.5 w-4.5 shrink-0" aria-hidden="true">
    <path
      fill="currentColor"
      d="M22 12.07C22 6.51 17.52 2 12 2S2 6.51 2 12.07c0 5.02 3.66 9.18 8.44 9.93v-7.03H7.9v-2.9h2.54V9.85c0-2.52 1.49-3.91 3.78-3.91 1.09 0 2.24.2 2.24.2v2.47h-1.26c-1.24 0-1.63.78-1.63 1.57v1.89h2.78l-.44 2.9h-2.34V22c4.78-.75 8.43-4.91 8.43-9.93z"
    />
  </svg>
);

export const PlayerProfileModal: React.FC<PlayerProfileModalProps> = ({
  storage,
  initialTab = 'overview',
  muted,
  vibrationEnabled,
  onToggleMute,
  onToggleVibration,
  onUpdateProfile,
  onOpenFullAnalytics,
  onOpenLegal,
  onClose,
}) => {
  const { lang } = useLanguage();
  const isBn = lang === 'bn';
  const { isOfflineReady, isOfflineNow } = useOfflineReady();

  const displayName = getResolvedDisplayName(storage);
  const effectiveXp = getEffectivePlayerXp(storage);
  const levelInfo = useMemo(() => computePlayerLevelInfo(effectiveXp), [effectiveXp]);
  const nextUnlock = useMemo(
    () => getNextUnlockMilestone(levelInfo.level),
    [levelInfo.level]
  );
  const overview = useMemo(() => computeProfileOverviewStats(storage), [storage]);
  const analytics = useMemo(() => computeCognitiveAnalytics(storage), [storage]);
  const resolvedTitle = getResolvedPlayerTitle(
    storage.profile.selectedTitleId,
    levelInfo,
    lang
  );

  const [tab, setTab] = useState<ProfileModalTab>(initialTab);

  // Edit Guest Profile drafts
  const [nameDraft, setNameDraft] = useState<string>(displayName);
  const [avatarDraft, setAvatarDraft] = useState<string>(storage.profile.avatarId);
  const [titleDraft, setTitleDraft] = useState<string>(storage.profile.selectedTitleId);
  const [savedNotice, setSavedNotice] = useState<boolean>(false);

  // Social Profile Linker state
  const [linkingProvider, setLinkingProvider] = useState<'google' | 'facebook' | null>(null);
  const [socialNameDraft, setSocialNameDraft] = useState<string>(
    storage.profile.provider !== 'guest' ? displayName : ''
  );
  const [socialEmailDraft, setSocialEmailDraft] = useState<string>(
    storage.profile.socialEmail ?? ''
  );
  const [socialPhotoDraft, setSocialPhotoDraft] = useState<string>(
    storage.profile.photoUrl ?? ''
  );
  const [socialBusy, setSocialBusy] = useState<boolean>(false);
  const [socialMessage, setSocialMessage] = useState<string | null>(null);

  // Share Profile Card feedback
  const [sharedCard, setSharedCard] = useState<boolean>(false);

  const handleSaveGuestProfile = () => {
    soundEngine.playLevelUp();
    const cleanName = nameDraft.trim().slice(0, 24) || storage.profile.guestId;
    setNameDraft(cleanName);
    onUpdateProfile(cleanName, {
      ...storage.profile,
      avatarId: avatarDraft,
      selectedTitleId: titleDraft,
    });
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 1800);
  };

  const handleRandomGuestTag = () => {
    soundEngine.playTap();
    setNameDraft(generateGuestTag());
  };

  const handleEquipReward = (item: UnlockableRewardItem) => {
    if (levelInfo.level < item.unlockLevel) return;
    soundEngine.playLevelUp();

    const nextProfile: PlayerProfileState = { ...storage.profile };

    if (item.kind === 'theme' && item.themeId) {
      nextProfile.equippedThemeId = item.themeId;
    } else if (item.kind === 'frame' && item.frameId) {
      nextProfile.equippedFrameId = item.frameId;
      if (item.titleId) {
        nextProfile.selectedTitleId = item.titleId;
        setTitleDraft(item.titleId);
      }
    } else if (item.kind === 'title' && item.titleId) {
      nextProfile.selectedTitleId = item.titleId;
      setTitleDraft(item.titleId);
    } else if (item.kind === 'avatars' && item.avatarIds?.length) {
      // Cycle between the 2 unlocked bonus avatars with 1 tap!
      const nextAv =
        nextProfile.avatarId === item.avatarIds[0] && item.avatarIds[1]
          ? item.avatarIds[1]
          : item.avatarIds[0];
      nextProfile.avatarId = nextAv;
      setAvatarDraft(nextAv);
    } else if (item.kind === 'toggle') {
      nextProfile.hardcoreSuddenDeath = !nextProfile.hardcoreSuddenDeath;
    }

    onUpdateProfile(displayName, nextProfile);
  };

  const isRewardEquipped = (item: UnlockableRewardItem): boolean => {
    if (item.kind === 'theme' && item.themeId) {
      return storage.profile.equippedThemeId === item.themeId;
    }
    if (item.kind === 'frame' && item.frameId) {
      return storage.profile.equippedFrameId === item.frameId;
    }
    if (item.kind === 'title' && item.titleId) {
      return storage.profile.selectedTitleId === item.titleId;
    }
    if (item.kind === 'avatars' && item.avatarIds?.length) {
      return item.avatarIds.includes(storage.profile.avatarId);
    }
    if (item.kind === 'toggle') {
      return Boolean(storage.profile.hardcoreSuddenDeath);
    }
    return false;
  };

  const handleStartSocialProvider = async (provider: 'google' | 'facebook') => {
    soundEngine.playTap();
    setSocialMessage(null);

    const bridge = (
      window as unknown as { __LUMEN_FIREBASE_AUTH__?: OptionalFirebaseAuthBridge }
    ).__LUMEN_FIREBASE_AUTH__;

    if (bridge && typeof bridge.signInWithProvider === 'function') {
      try {
        setSocialBusy(true);
        const user = await bridge.signInWithProvider(provider);
        const syncedName =
          sanitizeDisplayText(user.displayName, '', 24) ||
          displayName ||
          storage.profile.guestId;
        onUpdateProfile(syncedName, {
          ...storage.profile,
          provider,
          photoUrl: sanitizeHttpsUrl(user.photoURL, 500),
          socialEmail: sanitizeDisplayText(user.email, '', 80) || undefined,
          linkedAt: new Date().toISOString(),
        });
        setNameDraft(syncedName);
        setSocialMessage(
          isBn
            ? `${provider === 'google' ? 'Google' : 'Facebook'} প্রোফাইল সফলভাবে সংযুক্ত হয়েছে!`
            : `Synced with ${provider === 'google' ? 'Google' : 'Facebook'} successfully!`
        );
        setLinkingProvider(null);
        soundEngine.playLevelUp();
        return;
      } catch {
        // Fall through cleanly to instant Social Profile Linker without blocking or erroring
      } finally {
        setSocialBusy(false);
      }
    }

    setLinkingProvider(provider);
    if (!socialNameDraft && !displayName.startsWith('Guest_')) {
      setSocialNameDraft(displayName);
    }
  };

  const handleConfirmSocialSync = (e: React.FormEvent) => {
    e.preventDefault();
    if (!linkingProvider) return;
    const cleanName =
      sanitizeDisplayText(socialNameDraft, '', 24) ||
      (displayName.startsWith('Guest_')
        ? linkingProvider === 'google'
          ? 'Google Player'
          : 'FB Challenger'
        : displayName);
    const cleanEmail = sanitizeDisplayText(socialEmailDraft, '', 80) || undefined;
    // Enforce HTTPS-only avatar URLs (blocks cleartext http:// in Capacitor WebView)
    const cleanPhoto = sanitizeHttpsUrl(socialPhotoDraft, 500);

    soundEngine.playLevelUp();
    onUpdateProfile(cleanName, {
      ...storage.profile,
      provider: linkingProvider,
      socialEmail: cleanEmail,
      photoUrl: cleanPhoto,
      avatarId: avatarDraft,
      linkedAt: new Date().toISOString(),
    });
    setNameDraft(cleanName);
    setLinkingProvider(null);
    setSocialMessage(
      isBn
        ? `${linkingProvider === 'google' ? 'Google' : 'Facebook'} প্রোফাইল সিঙ্ক হয়েছে! আপনার সকল স্কোর সংরক্ষিত আছে।`
        : `${linkingProvider === 'google' ? 'Google' : 'Facebook'} profile synced! All stats remain saved locally.`
    );
  };

  const handleDisconnectSocial = () => {
    soundEngine.playTap();
    const nextProvider: SocialAuthProvider = 'guest';
    onUpdateProfile(displayName, {
      ...storage.profile,
      provider: nextProvider,
      photoUrl: null,
      socialEmail: undefined,
      linkedAt: undefined,
    });
    setSocialPhotoDraft('');
    setSocialEmailDraft('');
    setSocialMessage(
      isBn
        ? 'গেস্ট মোডে ফিরে আসা হয়েছে। আপনার কোনো স্কোর মুছে যায়নি।'
        : 'Switched back to Guest mode. All stats and XP are preserved.'
    );
  };

  const handleShareProfileCard = async () => {
    soundEngine.playTap();
    const shareText = buildProfileShareText(storage, analytics.brainIndex, lang);

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: isBn ? 'লুমেন প্লেয়ার প্রোফাইল' : 'Lumen Player Profile',
          text: shareText,
        });
        setSharedCard(true);
        window.setTimeout(() => setSharedCard(false), 2500);
        return;
      } catch {
        // Fall back to clipboard / WhatsApp
      }
    }

    try {
      await navigator.clipboard.writeText(shareText);
      setSharedCard(true);
      window.setTimeout(() => setSharedCard(false), 2500);
    } catch {
      const a = document.createElement('a');
      a.href = `https://wa.me/?text=${encodeURIComponent(shareText)}`;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.click();
    }
  };

  const providerLabel =
    storage.profile.provider === 'google'
      ? isBn
        ? 'Google সংযুক্ত'
        : 'Google Linked'
      : storage.profile.provider === 'facebook'
        ? isBn
          ? 'Facebook সংযুক্ত'
          : 'Facebook Linked'
        : isBn
          ? 'গেস্ট প্লেয়ার'
          : 'Guest Player';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#04070D]/80 p-3 backdrop-blur-sm sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label={isBn ? 'প্লেয়ার প্রোফাইল' : 'Player Profile'}
      onClick={onClose}
    >
      <div
        className="animate-lumen-enter flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-800 bg-[#0B111E] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header + Gaming Identity Banner */}
        <div
          className="relative border-b border-slate-800/90 px-5 pt-5 pb-4 sm:px-6"
          style={{
            background:
              'radial-gradient(circle at 12% 10%, var(--lumen-theme-glow), transparent 55%), linear-gradient(90deg, #0F1B30 0%, #0E1524 55%, #151226 100%)',
          }}
        >
          <button
            type="button"
            onClick={() => {
              soundEngine.playTap();
              onClose();
            }}
            aria-label={isBn ? 'বন্ধ করুন' : 'Close'}
            className="absolute top-4 right-4 flex h-10 w-10 items-center justify-center rounded-xl border border-slate-800 bg-[#0A101C]/90 text-slate-400 transition-colors hover:border-slate-700 hover:text-white"
          >
            <X className="h-4.5 w-4.5" />
          </button>

          <div className="flex flex-col gap-4 pr-10 sm:flex-row sm:items-center">
            <PlayerAvatar
              avatarId={tab === 'edit' ? avatarDraft : storage.profile.avatarId}
              photoUrl={storage.profile.photoUrl}
              frameId={storage.profile.equippedFrameId}
              name={displayName}
              provider={storage.profile.provider}
              size="xl"
              showProviderBadge
            />

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs">
                <span className={`font-semibold ${resolvedTitle.accentClass}`}>
                  {resolvedTitle.label}
                </span>
                <span className="text-slate-600" aria-hidden="true">
                  ·
                </span>
                <span className="text-slate-400">{providerLabel}</span>
              </div>

              <h2 className="font-display mt-0.5 truncate text-2xl font-extrabold tracking-tight text-slate-50">
                {displayName}
              </h2>

              {/* Player Level & XP Progress Bar + Next Unlock Indicator */}
              <div className="mt-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-amber-300">
                    <Zap className="h-3.5 w-3.5" />
                    <span className="font-mono-tabular">
                      {isBn ? `লেভেল ${levelInfo.level}` : `Level ${levelInfo.level}`}
                    </span>
                    <span className="font-normal text-slate-400">
                      ({isBn ? levelInfo.rankLabelBn : levelInfo.rankLabelEn})
                    </span>
                  </span>
                  <span className="font-mono-tabular text-slate-400">
                    {levelInfo.xpIntoLevel.toLocaleString()} /{' '}
                    {levelInfo.xpForNextLevel.toLocaleString()} XP
                  </span>
                </div>

                <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-900">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${Math.max(4, levelInfo.levelProgressPct)}%`,
                      backgroundColor: 'var(--lumen-theme-accent)',
                    }}
                  />
                </div>

                {/* Next Unlock at Level X Indicator */}
                <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playTap();
                      setTab('rewards');
                    }}
                    className="inline-flex items-center gap-1.5 font-medium text-cyan-300 transition-colors hover:text-cyan-200"
                  >
                    <Gift className="h-3 w-3 shrink-0 text-amber-300" />
                    <span>
                      {nextUnlock
                        ? isBn
                          ? `পরবর্তী আনলক লেভেল ${nextUnlock.level}-এ · ${nextUnlock.headlineBn}`
                          : `Next Unlock at Level ${nextUnlock.level} · ${nextUnlock.headlineEn}`
                        : isBn
                          ? 'সকল লেভেল রিওয়ার্ড আনলক হয়েছে!'
                          : 'All Milestone Rewards Unlocked!'}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* 4-Tab Segmented Control */}
          <div className="mt-4 grid grid-cols-4 gap-1 rounded-xl border border-slate-800/80 bg-[#080C14]/85 p-1">
            <button
              type="button"
              onClick={() => {
                soundEngine.playTap();
                setTab('overview');
              }}
              className={`flex min-h-10 items-center justify-center gap-1.5 rounded-lg px-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                tab === 'overview'
                  ? 'bg-[#17233A] text-cyan-300'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Trophy className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{isBn ? 'স্ট্যাটস' : 'Overview'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.playTap();
                setTab('rewards');
              }}
              className={`flex min-h-10 items-center justify-center gap-1.5 rounded-lg px-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                tab === 'rewards'
                  ? 'bg-[#17233A] text-amber-300'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Gift className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{isBn ? 'রিওয়ার্ডস' : 'Rewards'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.playTap();
                setTab('edit');
              }}
              className={`flex min-h-10 items-center justify-center gap-1.5 rounded-lg px-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                tab === 'edit'
                  ? 'bg-[#17233A] text-emerald-300'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Edit3 className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{isBn ? 'এডিট' : 'Edit'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.playTap();
                setTab('social');
              }}
              className={`flex min-h-10 items-center justify-center gap-1.5 rounded-lg px-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                tab === 'social'
                  ? 'bg-[#17233A] text-violet-300'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Link2 className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{isBn ? 'সোশ্যাল' : 'Social'}</span>
            </button>
          </div>
        </div>

        {/* Scrollable Modal Body */}
        <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6">
          {/* TAB 1: OVERVIEW */}
          {tab === 'overview' && (
            <div className="space-y-5">
              {/* Native App Preferences: Sound, Vibration & Offline Ready Status */}
              <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-slate-800/90 bg-[#0E1524] px-3.5 py-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={onToggleMute}
                    className={`flex h-9 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                      !muted
                        ? 'border-cyan-400/45 bg-cyan-400/12 text-cyan-200'
                        : 'border-slate-700/80 bg-[#0A101C] text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {muted ? (
                      <VolumeX className="h-3.5 w-3.5 text-slate-500" />
                    ) : (
                      <Volume2 className="h-3.5 w-3.5 text-cyan-300" />
                    )}
                    <span>
                      {muted
                        ? isBn
                          ? 'শব্দ বন্ধ'
                          : 'Sound Off'
                        : isBn
                          ? 'শব্দ চালু'
                          : 'Sound On'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={onToggleVibration}
                    className={`flex h-9 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                      vibrationEnabled
                        ? 'border-emerald-400/45 bg-emerald-400/12 text-emerald-200'
                        : 'border-slate-700/80 bg-[#0A101C] text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {vibrationEnabled ? (
                      <Vibrate className="h-3.5 w-3.5 text-emerald-300" />
                    ) : (
                      <VibrateOff className="h-3.5 w-3.5 text-slate-500" />
                    )}
                    <span>
                      {vibrationEnabled
                        ? isBn
                          ? 'ভাইব্রেশন চালু'
                          : 'Vibration On'
                        : isBn
                          ? 'ভাইব্রেশন বন্ধ'
                          : 'Vibration Off'}
                    </span>
                  </button>
                </div>

                {(isOfflineReady || isOfflineNow) && (
                  <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/30 bg-emerald-400/10 px-2.5 py-1 text-[11px] font-semibold text-emerald-300 whitespace-nowrap">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                    <span>
                      {isOfflineNow
                        ? isBn
                          ? 'অফলাইন মোড চালু'
                          : 'Playing Offline'
                        : isBn
                          ? 'অফলাইন প্রস্তুত'
                          : 'Offline Ready'}
                    </span>
                  </span>
                )}
              </div>

              {/* Rank Ladder Strip */}
              <div>
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>{isBn ? 'র‍্যাঙ্ক অগ্রগতি' : 'Rank Ladder'}</span>
                  <span className="font-mono-tabular text-slate-300">
                    {isBn
                      ? `মোট ${levelInfo.totalXp.toLocaleString()} XP`
                      : `${levelInfo.totalXp.toLocaleString()} Total XP`}
                  </span>
                </div>
                <div className="mt-2 grid grid-cols-5 gap-1.5">
                  {RANK_LADDER.map((tier) => {
                    const reached = levelInfo.level >= tier.minLv;
                    const current = levelInfo.rankTitle === tier.key;
                    return (
                      <div
                        key={tier.key}
                        className={`rounded-lg border px-2 py-2 text-center ${
                          current
                            ? 'border-cyan-400/60 bg-cyan-400/12 text-cyan-200'
                            : reached
                              ? 'border-slate-700/80 bg-[#0F172A] text-slate-200'
                              : 'border-slate-800/70 bg-[#090F1A] text-slate-500'
                        }`}
                      >
                        <div className="truncate text-[11px] font-bold">
                          {isBn ? tier.bn : tier.en}
                        </div>
                        <div className="font-mono-tabular text-[10px] opacity-75">
                          Lv {tier.minLv}+
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Core 4-Stat Grid */}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-xl border border-slate-800/90 bg-[#0E1524] p-3.5">
                  <div className="text-[11px] text-slate-400">
                    {isBn ? 'মোট খেলা' : 'Games Played'}
                  </div>
                  <div className="font-mono-tabular mt-1 text-2xl font-extrabold text-slate-50">
                    {overview.totalGamesPlayed}
                  </div>
                </div>

                <div className="rounded-xl border border-slate-800/90 bg-[#0E1524] p-3.5">
                  <div className="flex items-center gap-1 text-[11px] text-slate-400">
                    <Flame className="h-3 w-3 text-amber-300" />
                    <span>{isBn ? 'সেরা স্ট্রিক' : 'Best Streak'}</span>
                  </div>
                  <div className="font-mono-tabular mt-1 text-2xl font-extrabold text-amber-300">
                    {overview.bestStreakOverall}
                  </div>
                </div>

                <div className="rounded-xl border border-slate-800/90 bg-[#0E1524] p-3.5">
                  <div className="flex items-center gap-1 text-[11px] text-slate-400">
                    <Swords className="h-3 w-3 text-cyan-300" />
                    <span>{isBn ? '১ বনাম ১ রেকর্ড' : '1v1 Record'}</span>
                  </div>
                  <div className="font-mono-tabular mt-1 text-2xl font-extrabold text-slate-50">
                    <span className="text-emerald-300">{overview.battleWins}</span>
                    <span className="mx-1 text-slate-600">-</span>
                    <span className="text-rose-300">{overview.battleLosses}</span>
                  </div>
                </div>

                <div className="rounded-xl border border-slate-800/90 bg-[#0E1524] p-3.5">
                  <div className="text-[11px] text-slate-400">
                    {isBn ? '১ বনাম ১ জয়ের হার' : '1v1 Win Rate'}
                  </div>
                  <div className="font-mono-tabular mt-1 text-2xl font-extrabold text-cyan-300">
                    {overview.battleTotal > 0 ? `${overview.battleWinRate}%` : '—'}
                  </div>
                </div>
              </div>

              {/* High Score Per Game */}
              <div>
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-sm font-bold text-slate-100">
                    {isBn ? 'প্রতিটি গেমে সর্বোচ্চ স্কোর' : 'High Score by Game'}
                  </h3>
                  <span className="font-mono-tabular text-xs text-slate-400">
                    {isBn
                      ? `ব্রেইন ইনডেক্স ${analytics.brainIndex}`
                      : `Brain Index ${analytics.brainIndex}`}
                  </span>
                </div>

                <div className="mt-2.5 divide-y divide-slate-800/70 rounded-xl border border-slate-800/90 bg-[#0E1524] px-3.5">
                  {GAME_LIST.map((game) => {
                    const s = storage.stats[game.id];
                    const copy = getLocalizedGame(game.id, lang);
                    return (
                      <div
                        key={game.id}
                        className="flex items-center justify-between gap-3 py-2.5 text-xs"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <GameGlyph gameId={game.id} className="h-7 w-7 shrink-0" />
                          <div className="min-w-0">
                            <div className="truncate font-semibold text-slate-100">
                              {copy.title}
                            </div>
                            <div className="text-[11px] text-slate-500">
                              {s.gamesPlayed > 0
                                ? formatLevel(s.maxLevel, lang)
                                : isBn
                                  ? 'এখনো খেলা হয়নি'
                                  : 'Unplayed'}
                            </div>
                          </div>
                        </div>
                        <div className="font-mono-tabular shrink-0 text-sm font-bold text-slate-100">
                          {s.highScore > 0 ? s.highScore.toLocaleString() : '—'}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: UNLOCKABLES & REWARDS TRACK */}
          {tab === 'rewards' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-base font-bold text-slate-100">
                    {isBn ? 'লেভেল-আপ আনলকেবল ও রিওয়ার্ডস' : 'Unlockables & Rewards Track'}
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-400">
                    {isBn
                      ? 'XP অর্জন করে লেভেল বাড়ান এবং নিয়ন থিম, অ্যাভাটার ফ্রেম, টাইটেল ও হার্ডকোর মোড আনলক করুন।'
                      : 'Earn XP across drills and 1v1 battles to unlock neon themes, avatar frames, titles, and Hardcore mode.'}
                  </p>
                </div>
                {storage.profile.equippedFrameId !== 'default' && (
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playTap();
                      onUpdateProfile(displayName, {
                        ...storage.profile,
                        equippedFrameId: 'default',
                      });
                    }}
                    className="text-xs font-medium text-slate-400 underline-offset-4 hover:text-slate-200 hover:underline"
                  >
                    {isBn ? 'ফ্রেম রিসেট' : 'Reset Frame'}
                  </button>
                )}
              </div>

              <div className="space-y-3">
                {REWARD_MILESTONES.map((tier) => {
                  const unlocked = levelInfo.level >= tier.level;
                  return (
                    <div
                      key={tier.level}
                      className={`rounded-xl border p-3.5 transition-colors ${
                        unlocked
                          ? 'border-slate-700/90 bg-[#0E1524]'
                          : 'border-slate-800/80 bg-[#090E19]/90'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 pb-2.5">
                        <div className="flex items-center gap-2">
                          <span
                            className={`font-mono-tabular text-xs font-extrabold ${
                              unlocked ? 'text-amber-300' : 'text-slate-500'
                            }`}
                          >
                            {isBn
                              ? tier.level === 10
                                ? 'লেভেল ১০+'
                                : `লেভেল ${tier.level}`
                              : tier.level === 10
                                ? 'Level 10+'
                                : `Level ${tier.level}`}
                          </span>
                          <span className="text-slate-700" aria-hidden="true">
                            ·
                          </span>
                          <span
                            className={`text-xs font-semibold ${
                              unlocked ? 'text-slate-200' : 'text-slate-500'
                            }`}
                          >
                            {isBn ? tier.headlineBn : tier.headlineEn}
                          </span>
                        </div>

                        {unlocked ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-300 whitespace-nowrap">
                            <Check className="h-3.5 w-3.5" />
                            <span>{isBn ? 'আনলককৃত' : 'Unlocked'}</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 whitespace-nowrap">
                            <Lock className="h-3 w-3" />
                            <span>
                              {isBn
                                ? `লেভেল ${tier.level}-এ আনলক হবে`
                                : `Unlocks at Level ${tier.level}`}
                            </span>
                          </span>
                        )}
                      </div>

                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {tier.rewards.map((item) => {
                          const equipped = unlocked && isRewardEquipped(item);
                          return (
                            <div
                              key={item.id}
                              className={`flex items-center justify-between gap-2.5 rounded-xl border px-3 py-2.5 ${
                                equipped
                                  ? 'border-cyan-400/55 bg-cyan-400/10'
                                  : unlocked
                                    ? 'border-slate-800 bg-[#0A101C]'
                                    : 'border-slate-800/60 bg-[#070B14] opacity-70'
                              }`}
                            >
                              <div className="flex min-w-0 items-center gap-2.5">
                                <span
                                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border"
                                  style={{
                                    borderColor: unlocked
                                      ? `${item.swatchHex}66`
                                      : 'rgba(51,65,85,0.6)',
                                    backgroundColor: unlocked
                                      ? `${item.swatchHex}1F`
                                      : 'rgba(15,23,42,0.7)',
                                    color: unlocked ? item.swatchHex : '#64748B',
                                  }}
                                >
                                  {!unlocked ? (
                                    <Lock className="h-3.5 w-3.5" />
                                  ) : item.kind === 'theme' ? (
                                    <Palette className="h-4 w-4" />
                                  ) : item.kind === 'frame' ? (
                                    <Crown className="h-4 w-4" />
                                  ) : item.kind === 'toggle' ? (
                                    <Flame className="h-4 w-4" />
                                  ) : item.kind === 'avatars' ? (
                                    <Sparkles className="h-4 w-4" />
                                  ) : (
                                    <Award className="h-4 w-4" />
                                  )}
                                </span>

                                <div className="min-w-0">
                                  <div className="truncate text-xs font-bold text-slate-100">
                                    {isBn ? item.nameBn : item.nameEn}
                                  </div>
                                  <div className="truncate text-[11px] text-slate-400">
                                    {isBn ? item.descBn : item.descEn}
                                  </div>
                                </div>
                              </div>

                              <button
                                type="button"
                                disabled={!unlocked}
                                onClick={() => handleEquipReward(item)}
                                className={`min-h-8 shrink-0 rounded-lg px-2.5 text-[11px] font-bold transition-colors whitespace-nowrap ${
                                  !unlocked
                                    ? 'cursor-not-allowed border border-slate-800 bg-slate-900/70 text-slate-600'
                                    : item.kind === 'toggle'
                                      ? equipped
                                        ? 'bg-rose-500 text-white hover:bg-rose-400'
                                        : 'border border-slate-700 bg-slate-900 text-slate-200 hover:border-rose-400/60'
                                      : equipped
                                        ? 'bg-emerald-400/20 text-emerald-300 border border-emerald-400/50'
                                        : 'bg-cyan-400 text-slate-950 hover:bg-cyan-300'
                                }`}
                              >
                                {!unlocked
                                  ? isBn
                                    ? `Lv ${item.unlockLevel}`
                                    : `Lv ${item.unlockLevel}`
                                  : item.kind === 'toggle'
                                    ? equipped
                                      ? isBn
                                        ? 'চালু'
                                        : 'ON'
                                      : isBn
                                        ? 'বন্ধ'
                                        : 'OFF'
                                    : equipped
                                      ? isBn
                                        ? 'সক্রিয়'
                                        : 'Equipped'
                                      : isBn
                                        ? 'ব্যবহার'
                                        : 'Equip'}
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 3: EDIT GUEST PROFILE */}
          {tab === 'edit' && (
            <div className="space-y-5">
              {/* Gamer Tag Input */}
              <div>
                <label
                  htmlFor="profile-gamer-tag"
                  className="text-xs font-semibold text-slate-300"
                >
                  {isBn ? 'গেমার ট্যাগ / নাম' : 'Gamer Tag / Display Name'}
                </label>
                <div className="mt-1.5 flex gap-2">
                  <input
                    id="profile-gamer-tag"
                    type="text"
                    maxLength={24}
                    value={nameDraft}
                    onChange={(e) => setNameDraft(e.target.value)}
                    placeholder={storage.profile.guestId}
                    className="h-11 flex-1 rounded-xl border border-slate-700 bg-[#0E1524] px-3.5 text-sm font-semibold text-slate-100 placeholder:text-slate-600 focus:border-cyan-400 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleRandomGuestTag}
                    title={isBn ? 'নতুন গেস্ট আইডি' : 'Randomize Guest Tag'}
                    className="flex h-11 items-center gap-1.5 rounded-xl border border-slate-700 bg-[#0E1524] px-3.5 text-xs font-semibold text-slate-300 transition-colors hover:border-cyan-400/60 hover:text-cyan-200 whitespace-nowrap"
                  >
                    <Dices className="h-4 w-4" />
                    <span className="hidden sm:inline">{isBn ? 'র‍্যান্ডম' : 'Random'}</span>
                  </button>
                </div>
              </div>

              {/* Neon Gaming Avatars Grid (12 Starter + 2 Level-2 Unlockable) */}
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-300">
                    {isBn ? 'নিয়ন গেমিং অ্যাভাটার বেছে নিন' : 'Choose Your Neon Gaming Avatar'}
                  </span>
                  <span className="text-[11px] text-slate-500">
                    {isBn ? '১ বনাম ১ অ্যারেনায় দেখাবে' : 'Synced to 1v1 Arena'}
                  </span>
                </div>

                <div className="mt-2.5 grid grid-cols-3 gap-2.5 sm:grid-cols-4">
                  {GAMING_AVATARS.map((av) => {
                    const reqLevel = av.unlockLevel ?? 1;
                    const isLocked = levelInfo.level < reqLevel;
                    const selected = avatarDraft === av.id;
                    return (
                      <button
                        key={av.id}
                        type="button"
                        disabled={isLocked}
                        onClick={() => {
                          if (isLocked) return;
                          soundEngine.playTap();
                          setAvatarDraft(av.id);
                        }}
                        className={`relative flex flex-col items-center gap-1.5 rounded-xl border p-2.5 transition-all duration-150 ${
                          isLocked
                            ? 'cursor-not-allowed border-slate-800/70 bg-[#090E18] opacity-60'
                            : selected
                              ? 'border-cyan-400 bg-cyan-400/12 shadow-[0_0_16px_rgba(34,211,238,0.18)]'
                              : 'border-slate-800 bg-[#0E1524] hover:border-slate-700'
                        }`}
                      >
                        <PlayerAvatar avatarId={av.id} size="md" />
                        <span
                          className={`truncate text-[11px] font-semibold ${
                            selected ? 'text-cyan-200' : 'text-slate-400'
                          }`}
                        >
                          {isBn ? av.nameBn : av.nameEn}
                        </span>
                        {isLocked && (
                          <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-amber-300">
                            <Lock className="h-2.5 w-2.5" />
                            <span>Lv {reqLevel}</span>
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Selectable Badge / Title */}
              <div>
                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-300">
                  <Award className="h-3.5 w-3.5 text-amber-300" />
                  <span>{isBn ? 'আপনার ব্যাজ / টাইটেল' : 'Select Badge / Title'}</span>
                </div>
                <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {PLAYER_TITLES.map((t) => {
                    const reqLevel = t.unlockLevel ?? 1;
                    const isLocked = levelInfo.level < reqLevel;
                    const selected = titleDraft === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        disabled={isLocked}
                        onClick={() => {
                          if (isLocked) return;
                          soundEngine.playTap();
                          setTitleDraft(t.id);
                        }}
                        className={`flex min-h-10 items-center justify-center gap-1.5 rounded-xl border px-2.5 py-2 text-center text-xs font-semibold transition-colors ${
                          isLocked
                            ? 'cursor-not-allowed border-slate-800/70 bg-[#090E18] text-slate-600'
                            : selected
                              ? 'border-amber-400/70 bg-amber-400/15 text-amber-200'
                              : 'border-slate-800 bg-[#0E1524] text-slate-400 hover:border-slate-700 hover:text-slate-200'
                        }`}
                      >
                        {isLocked && <Lock className="h-3 w-3 shrink-0" />}
                        <span className="truncate">{isBn ? t.labelBn : t.labelEn}</span>
                        {isLocked && (
                          <span className="font-mono-tabular text-[10px] opacity-80">
                            Lv {reqLevel}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="button"
                onClick={handleSaveGuestProfile}
                className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-emerald-400 px-5 text-sm font-bold text-slate-950 transition-transform hover:bg-emerald-300 active:scale-[0.98]"
              >
                {savedNotice ? (
                  <>
                    <Check className="h-4 w-4" />
                    <span>{isBn ? 'প্রোফাইল সংরক্ষিত হয়েছে!' : 'Profile Saved!'}</span>
                  </>
                ) : (
                  <>
                    <UserCheck className="h-4 w-4" />
                    <span>{isBn ? 'প্রোফাইল সংরক্ষণ করুন' : 'Save Profile Changes'}</span>
                  </>
                )}
              </button>
            </div>
          )}

          {/* TAB 4: OPTIONAL GOOGLE / FACEBOOK LOGIN */}
          {tab === 'social' && (
            <div className="space-y-5">
              <div className="rounded-xl border border-slate-800/90 bg-[#0E1524] p-4">
                <h3 className="font-display text-base font-bold text-slate-100">
                  {isBn
                    ? 'ঐচ্ছিক সোশ্যাল অ্যাকাউন্ট সংযোগ'
                    : 'Optional Social Profile Sync'}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-400">
                  {isBn
                    ? 'লগইন ছাড়াই গেস্ট হিসেবে সব খেলা খেলতে পারবেন। চাইলে আপনার নাম ও প্রোফাইল ছবি সিঙ্ক করতে Google বা Facebook যুক্ত করুন—আপনার সকল স্কোর এই ডিভাইসে সুরক্ষিত থাকবে।'
                    : 'No login is ever required to play. Optionally connect Google or Facebook to sync your display name, social badge, and avatar into 1v1 Mind Battles while keeping all local stats intact.'}
                </p>

                <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <button
                    type="button"
                    disabled={socialBusy}
                    onClick={() => handleStartSocialProvider('google')}
                    className="flex min-h-12 items-center justify-center gap-2.5 rounded-xl bg-white px-4 text-sm font-bold text-slate-900 transition-transform hover:bg-slate-100 active:scale-[0.98] disabled:opacity-60 whitespace-nowrap"
                  >
                    <GoogleIcon />
                    <span>{isBn ? 'Google দিয়ে চালিয়ে যান' : 'Continue with Google'}</span>
                  </button>

                  <button
                    type="button"
                    disabled={socialBusy}
                    onClick={() => handleStartSocialProvider('facebook')}
                    className="flex min-h-12 items-center justify-center gap-2.5 rounded-xl bg-[#1877F2] px-4 text-sm font-bold text-white transition-transform hover:bg-[#166FE5] active:scale-[0.98] disabled:opacity-60 whitespace-nowrap"
                  >
                    <FacebookIcon />
                    <span>{isBn ? 'Facebook দিয়ে চালিয়ে যান' : 'Continue with Facebook'}</span>
                  </button>
                </div>

                {linkingProvider && (
                  <form
                    onSubmit={handleConfirmSocialSync}
                    className="mt-4 space-y-3 rounded-xl border border-cyan-400/35 bg-[#080C14] p-4"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-cyan-300">
                        {linkingProvider === 'google'
                          ? isBn
                            ? 'Google প্রোফাইল সিঙ্ক করুন'
                            : 'Sync Google Profile'
                          : isBn
                            ? 'Facebook প্রোফাইল সিঙ্ক করুন'
                            : 'Sync Facebook Profile'}
                      </span>
                      <button
                        type="button"
                        onClick={() => setLinkingProvider(null)}
                        className="text-xs text-slate-400 hover:text-white"
                      >
                        {isBn ? 'বাতিল' : 'Cancel'}
                      </button>
                    </div>

                    <div>
                      <label className="text-[11px] font-medium text-slate-400">
                        {isBn ? 'প্রোফাইলের নাম' : 'Display Name'}
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={24}
                        value={socialNameDraft}
                        onChange={(e) => setSocialNameDraft(e.target.value)}
                        placeholder={isBn ? 'যেমন: রাহুল আহমেদ' : 'e.g. Alex Rivera'}
                        className="mt-1 h-11 w-full rounded-xl border border-slate-700 bg-[#0E1524] px-3 text-sm font-semibold text-slate-100 placeholder:text-slate-600 focus:border-cyan-400 focus:outline-none"
                      />
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label className="text-[11px] font-medium text-slate-400">
                          {isBn ? 'ইমেইল / হ্যান্ডেল (ঐচ্ছিক)' : 'Email or Handle (optional)'}
                        </label>
                        <input
                          type="text"
                          maxLength={64}
                          value={socialEmailDraft}
                          onChange={(e) => setSocialEmailDraft(e.target.value)}
                          placeholder={
                            linkingProvider === 'google' ? 'name@gmail.com' : '@username'
                          }
                          className="mt-1 h-10 w-full rounded-xl border border-slate-700 bg-[#0E1524] px-3 text-xs text-slate-200 placeholder:text-slate-600 focus:border-cyan-400 focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="text-[11px] font-medium text-slate-400">
                          {isBn ? 'প্রোফাইল ছবির URL (ঐচ্ছিক)' : 'Avatar Photo URL (optional)'}
                        </label>
                        <input
                          type="url"
                          value={socialPhotoDraft}
                          onChange={(e) => setSocialPhotoDraft(e.target.value)}
                          placeholder="https://..."
                          className="mt-1 h-10 w-full rounded-xl border border-slate-700 bg-[#0E1524] px-3 text-xs text-slate-200 placeholder:text-slate-600 focus:border-cyan-400 focus:outline-none"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-cyan-400 px-4 text-sm font-bold text-slate-950 hover:bg-cyan-300"
                    >
                      <Check className="h-4 w-4" />
                      <span>
                        {isBn
                          ? `${linkingProvider === 'google' ? 'Google' : 'Facebook'} প্রোফাইল যুক্ত করুন`
                          : `Link ${linkingProvider === 'google' ? 'Google' : 'Facebook'} Profile`}
                      </span>
                    </button>
                  </form>
                )}

                {socialMessage && (
                  <div className="mt-3 rounded-xl border border-emerald-400/35 bg-emerald-400/10 px-3.5 py-2.5 text-xs font-medium text-emerald-200">
                    {socialMessage}
                  </div>
                )}
              </div>

              {storage.profile.provider !== 'guest' && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800/90 bg-[#0E1524] px-4 py-3.5">
                  <div>
                    <div className="text-xs font-semibold text-slate-200">
                      {providerLabel}
                      {storage.profile.socialEmail ? ` · ${storage.profile.socialEmail}` : ''}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {isBn
                        ? 'আপনার সকল স্কোর ও র‍্যাঙ্ক সংরক্ষিত আছে'
                        : 'All scores, streaks, and 1v1 records are safely stored'}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleDisconnectSocial}
                    className="flex min-h-9 items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 text-xs font-semibold text-slate-300 hover:border-rose-400/50 hover:text-rose-200 whitespace-nowrap"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span>{isBn ? 'গেস্টে ফিরুন' : 'Switch to Guest'}</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Sticky Modal Footer: Share Profile Card + Full Brain Analytics */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-slate-800/90 bg-[#090F1A] px-5 py-3.5 sm:px-6">
          <button
            type="button"
            onClick={handleShareProfileCard}
            className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-amber-400 px-4 text-xs font-bold text-slate-950 transition-transform hover:bg-amber-300 active:scale-[0.98] whitespace-nowrap sm:text-sm"
          >
            {sharedCard ? (
              <>
                <Check className="h-4 w-4" />
                <span>{isBn ? 'প্রোফাইল কার্ড কপি হয়েছে!' : 'Profile Card Shared!'}</span>
              </>
            ) : (
              <>
                <Share2 className="h-4 w-4" />
                <span>{isBn ? 'প্রোফাইল কার্ড শেয়ার করুন' : 'Share Profile Card'}</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              soundEngine.playTap();
              onClose();
              onOpenFullAnalytics();
            }}
            className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-700/90 bg-[#0E1524] px-4 text-xs font-semibold text-slate-200 transition-colors hover:border-cyan-400/60 hover:text-cyan-200 whitespace-nowrap sm:text-sm"
          >
            <BarChart3 className="h-4 w-4 text-cyan-300" />
            <span>{isBn ? 'সম্পূর্ণ বিশ্লেষণ' : 'Brain Analytics'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              soundEngine.playTap();
              onClose();
              onOpenLegal('privacy');
            }}
            className="flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-emerald-400/35 bg-emerald-400/10 px-3.5 text-xs font-semibold text-emerald-200 transition-colors hover:bg-emerald-400/20 whitespace-nowrap"
          >
            <ShieldCheck className="h-4 w-4 text-emerald-300" />
            <span>{isBn ? 'গোপনীয়তা নীতি' : 'Privacy Policy'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
