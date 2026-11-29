import React, { useEffect } from 'react';
import { Award, Check, Crown, Flame, Gift, Palette, Sparkles, X } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { PlayerLevelInfo, UnlockableRewardItem } from '../utils/profile';
import { soundEngine } from '../utils/sound';

interface LevelUpRewardModalProps {
  levelInfo: PlayerLevelInfo;
  unlockedRewards: UnlockableRewardItem[];
  onEquipRewards: (rewards: UnlockableRewardItem[]) => void;
  onOpenRewardsTab: () => void;
  onClose: () => void;
}

export const LevelUpRewardModal: React.FC<LevelUpRewardModalProps> = ({
  levelInfo,
  unlockedRewards,
  onEquipRewards,
  onOpenRewardsTab,
  onClose,
}) => {
  const { lang } = useLanguage();
  const isBn = lang === 'bn';

  useEffect(() => {
    soundEngine.playVictory();
  }, []);

  const hasNewRewards = unlockedRewards.length > 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#04070D]/80 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={isBn ? 'নতুন রিওয়ার্ড আনলক হয়েছে!' : 'New Reward Unlocked!'}
      onClick={onClose}
    >
      <div
        className="animate-lumen-enter relative w-full max-w-md overflow-hidden rounded-2xl border border-amber-400/45 bg-[#0C1322] p-6 text-center shadow-[0_0_50px_rgba(250,204,21,0.18)]"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={() => {
            soundEngine.playTap();
            onClose();
          }}
          aria-label={isBn ? 'বন্ধ করুন' : 'Close'}
          className="absolute top-3.5 right-3.5 flex h-9 w-9 items-center justify-center rounded-xl border border-slate-800 bg-[#0A101C] text-slate-400 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Celebration Emblem */}
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-amber-400/55 bg-amber-400/15 text-amber-300 shadow-[0_0_28px_rgba(250,204,21,0.3)]">
          {levelInfo.level >= 10 ? (
            <Crown className="h-8 w-8" />
          ) : (
            <Gift className="h-8 w-8" />
          )}
        </div>

        <p className="mt-4 text-xs font-semibold text-amber-300">
          {isBn
            ? `লেভেল ${levelInfo.level} অর্জিত · ${levelInfo.rankLabelBn}`
            : `Level ${levelInfo.level} Reached · ${levelInfo.rankLabelEn}`}
        </p>

        <h2 className="font-display mt-1 text-2xl font-extrabold tracking-tight text-slate-50">
          {hasNewRewards
            ? isBn
              ? 'নতুন রিওয়ার্ড আনলক হয়েছে!'
              : 'New Reward Unlocked!'
            : isBn
              ? 'লেভেল আপ সম্পন্ন!'
              : 'Level Up!'}
        </h2>

        <p className="mt-1.5 text-xs text-slate-400">
          {hasNewRewards
            ? isBn
              ? 'আপনার প্রোফাইল ও অ্যারেনার জন্য নতুন কসমেটিক ও ফিচার আনলক হয়েছে।'
              : 'New cosmetics and perks have been unlocked for your profile and arena.'
            : isBn
              ? 'পরবর্তী মাইলস্টোন রিওয়ার্ডের আরও কাছাকাছি পৌঁছে গেছেন!'
              : 'You are one step closer to your next milestone unlock!'}
        </p>

        {hasNewRewards && (
          <div className="mt-5 space-y-2.5 text-left">
            {unlockedRewards.map((item) => (
              <div
                key={item.id}
                className="flex items-center gap-3 rounded-xl border border-slate-800 bg-[#090F1A] px-3.5 py-3"
              >
                <span
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border"
                  style={{
                    borderColor: `${item.swatchHex}66`,
                    backgroundColor: `${item.swatchHex}1F`,
                    color: item.swatchHex,
                  }}
                >
                  {item.kind === 'theme' ? (
                    <Palette className="h-4.5 w-4.5" />
                  ) : item.kind === 'frame' ? (
                    <Crown className="h-4.5 w-4.5" />
                  ) : item.kind === 'toggle' ? (
                    <Flame className="h-4.5 w-4.5" />
                  ) : item.kind === 'avatars' ? (
                    <Sparkles className="h-4.5 w-4.5" />
                  ) : (
                    <Award className="h-4.5 w-4.5" />
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-bold text-slate-100">
                    {isBn ? item.nameBn : item.nameEn}
                  </div>
                  <div className="truncate text-xs text-slate-400">
                    {isBn ? item.descBn : item.descEn}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
          {hasNewRewards && (
            <button
              type="button"
              onClick={() => {
                soundEngine.playLevelUp();
                onEquipRewards(unlockedRewards);
              }}
              className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-amber-400 px-4 text-xs font-bold text-slate-950 transition-transform hover:bg-amber-300 active:scale-[0.98] whitespace-nowrap"
            >
              <Check className="h-4 w-4" />
              <span>{isBn ? 'এখনই ব্যবহার করুন' : 'Equip New Rewards'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              soundEngine.playTap();
              onOpenRewardsTab();
            }}
            className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl border border-slate-700 bg-[#0E1524] px-4 text-xs font-semibold text-slate-100 transition-colors hover:border-cyan-400/60 hover:text-cyan-200 whitespace-nowrap"
          >
            <Gift className="h-4 w-4 text-cyan-300" />
            <span>{isBn ? 'রিওয়ার্ডস দেখুন' : 'View Rewards'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
