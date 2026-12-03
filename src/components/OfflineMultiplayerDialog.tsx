import React from 'react';
import { Bot, Brain, GraduationCap, WifiOff, X } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { soundEngine } from '../utils/sound';

interface OfflineMultiplayerDialogProps {
  onClose: () => void;
  onPlayAIBattle?: () => void;
  onPlayOfflineMock?: () => void;
  onPlaySoloDrills?: () => void;
}

/**
 * Clean native in-app dialog displayed whenever the player taps an Online Multiplayer
 * option while offline, offering instant 1-tap access to 100% offline game modes.
 */
export const OfflineMultiplayerDialog: React.FC<OfflineMultiplayerDialogProps> = ({
  onClose,
  onPlayAIBattle,
  onPlayOfflineMock,
  onPlaySoloDrills,
}) => {
  const { lang } = useLanguage();
  const isBn = lang === 'bn';

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="lumen-offline-mp-title"
      aria-describedby="lumen-offline-mp-desc"
      onClick={() => {
        soundEngine.playTap();
        onClose();
      }}
      className="fixed inset-0 z-[75] flex items-center justify-center bg-[#04070D]/80 p-4 backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-lumen-enter w-full max-w-sm rounded-2xl border border-slate-800/90 bg-[#0D1526] p-6 shadow-[0_24px_64px_rgba(0,0,0,0.75)]"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-amber-400/40 bg-amber-400/12 text-amber-300">
              <WifiOff className="h-5 w-5" />
            </div>
            <div>
              <h2
                id="lumen-offline-mp-title"
                className="font-display text-lg font-bold tracking-tight text-slate-50"
              >
                {isBn ? 'আপনি অফলাইনে আছেন' : "You're Offline"}
              </h2>
              <p className="text-xs font-medium text-amber-300/90">
                {isBn ? 'অনলাইন মাল্টিপ্লেয়ারে ইন্টারনেট প্রয়োজন' : 'Online Multiplayer needs internet'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              soundEngine.playTap();
              onClose();
            }}
            aria-label={isBn ? 'বন্ধ করুন' : 'Close'}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-800 bg-slate-900/90 text-slate-400 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p id="lumen-offline-mp-desc" className="mt-3.5 text-sm leading-relaxed text-slate-300">
          {isBn
            ? 'কোনো ইন্টারনেট ছাড়াই সোলো ব্রেইন ড্রিল, কম্পিউটার AI ব্যাটেল বা অফলাইন মক টেস্ট খেলুন।'
            : 'Play Solo Drills, AI Battle, or Offline Mock Tests — all 100% available offline.'}
        </p>

        <div className="mt-5 space-y-2.5">
          {onPlayAIBattle && (
            <button
              type="button"
              onClick={() => {
                soundEngine.playTap();
                onClose();
                onPlayAIBattle();
              }}
              className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-amber-400 px-4 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-300"
            >
              <Bot className="h-4 w-4" />
              <span>{isBn ? 'কম্পিউটার AI-এর সাথে খেলুন' : 'Play vs AI Battle'}</span>
            </button>
          )}

          {onPlayOfflineMock && (
            <button
              type="button"
              onClick={() => {
                soundEngine.playTap();
                onClose();
                onPlayOfflineMock();
              }}
              className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-emerald-400 px-4 py-2.5 text-sm font-bold text-slate-950 hover:bg-emerald-300"
            >
              <GraduationCap className="h-4 w-4" />
              <span>{isBn ? 'অফলাইন মক টেস্ট শুরু করুন' : 'Start Offline Mock Test'}</span>
            </button>
          )}

          {onPlaySoloDrills && (
            <button
              type="button"
              onClick={() => {
                soundEngine.playTap();
                onClose();
                onPlaySoloDrills();
              }}
              className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-slate-700/90 bg-slate-900 px-4 py-2.5 text-sm font-semibold text-slate-200 hover:border-cyan-400/50 hover:text-cyan-200"
            >
              <Brain className="h-4 w-4 text-cyan-300" />
              <span>{isBn ? 'সোলো ব্রেইন ড্রিল খেলুন' : 'Play Solo Drills'}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
