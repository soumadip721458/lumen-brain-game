import React, { useState } from 'react';
import { Check, Copy, FileText, Info, Mail, ShieldCheck, X } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

export type LegalModalPage = 'privacy' | 'terms' | 'contact';

interface LegalModalProps {
  page: LegalModalPage;
  onClose: () => void;
}

const SUPPORT_EMAIL = 'support@lumengame.app';
const APP_VERSION = 'v1.0';

export const LegalModal: React.FC<LegalModalProps> = ({ page, onClose }) => {
  const { lang } = useLanguage();
  const isBn = lang === 'bn';
  const [copiedEmail, setCopiedEmail] = useState(false);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(SUPPORT_EMAIL);
      setCopiedEmail(true);
      window.setTimeout(() => setCopiedEmail(false), 2000);
    } catch {
      // Fallback for restricted clipboard environments
      const input = document.createElement('input');
      input.value = SUPPORT_EMAIL;
      document.body.appendChild(input);
      input.select();
      try {
        document.execCommand('copy');
        setCopiedEmail(true);
        window.setTimeout(() => setCopiedEmail(false), 2000);
      } finally {
        document.body.removeChild(input);
      }
    }
  };

  const headerConfig: Record<
    LegalModalPage,
    { icon: React.ReactNode; title: string; subtitle: string }
  > = {
    privacy: {
      icon: <ShieldCheck className="h-5 w-5 text-emerald-300" />,
      title: isBn ? 'গোপনীয়তা নীতি' : 'Privacy Policy',
      subtitle: isBn
        ? 'আপনার ডেটা ও বিজ্ঞাপন সংক্রান্ত স্বচ্ছ তথ্য'
        : 'How your game data and online ads work',
    },
    terms: {
      icon: <FileText className="h-5 w-5 text-cyan-300" />,
      title: isBn ? 'ব্যবহারের শর্তাবলী' : 'Terms of Use',
      subtitle: isBn
        ? 'লুমেন অ্যাপ ব্যবহারের সহজ নিয়মাবলী'
        : 'Simple guidelines for using Lumen',
    },
    contact: {
      icon: <Info className="h-5 w-5 text-amber-300" />,
      title: isBn ? 'যোগাযোগ ও পরিচিতি' : 'Contact & About',
      subtitle: isBn
        ? `লুমেন ব্রেইন ট্রেনিং · সংস্করণ ${APP_VERSION}`
        : `Lumen Brain Training · Version ${APP_VERSION}`,
    },
  };

  const activeHeader = headerConfig[page];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#060911]/82 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="legal-modal-title"
      onClick={onClose}
    >
      <div
        className="animate-lumen-enter my-auto flex max-h-[85vh] w-full max-w-lg flex-col rounded-2xl border border-slate-800 bg-[#0F1625] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-800/80 px-5 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-800 bg-[#0A101C]">
              {activeHeader.icon}
            </div>
            <div>
              <h2
                id="legal-modal-title"
                className="font-display text-lg font-bold tracking-tight text-slate-50 sm:text-xl"
              >
                {activeHeader.title}
              </h2>
              <p className="mt-0.5 text-xs text-slate-400">{activeHeader.subtitle}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={isBn ? 'বন্ধ করুন' : 'Close dialog'}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-800 bg-slate-900 text-slate-400 transition-colors hover:border-slate-700 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-5 py-5 text-sm leading-relaxed text-slate-300 sm:px-6">
          {page === 'privacy' && (
            <div className="space-y-5">
              <section className="space-y-1.5">
                <h3 className="font-display text-sm font-semibold text-slate-100">
                  {isBn
                    ? '১. লোকাল ডিভাইস স্টোরেজ (localStorage)'
                    : '1. Local Device Storage (localStorage)'}
                </h3>
                <p className="text-slate-300/90">
                  {isBn
                    ? 'আপনার খেলার অগ্রগতি, সর্বোচ্চ স্কোর, দৈনিক ব্রেইন স্কোর, বিশ্লেষণ ইতিহাস, ভাষা এবং সাউন্ড সেটিংস সম্পূর্ণভাবে আপনার নিজের ডিভাইসে (ব্রাউজারের localStorage-এ) সংরক্ষিত থাকে। আমরা আপনার ব্যক্তিগত খেলার প্রোফাইল কোনো কেন্দ্রীয় সার্ভারে জমা রাখি না।'
                    : 'Your game progress, high scores, cognitive analytics, daily streaks, language choice, and audio settings are stored locally on your own device using browser localStorage. We do not require account registration or store your personal gameplay profile on a central server.'}
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="font-display text-sm font-semibold text-slate-100">
                  {isBn
                    ? '২. তৃতীয়-পক্ষ বিজ্ঞাপন ও কুকিজ'
                    : '2. Third-Party Advertising & Cookies'}
                </h3>
                <p className="text-slate-300/90">
                  {isBn
                    ? 'লুমেনকে সবার জন্য বিনামূল্যে সচল রাখতে অনলাইনে খেলার সময় তৃতীয়-পক্ষ বিজ্ঞাপন পার্টনার (যেমন Google AdSense, Adsterra বা AdMob) প্রাসঙ্গিক বিজ্ঞাপন দেখানোর জন্য কুকিজ বা ডিভাইস আইডেন্টিফায়ার ব্যবহার করতে পারে। আপনি যেকোনো সময় আপনার ব্রাউজার বা ডিভাইস সেটিংস থেকে কুকিজ ও বিজ্ঞাপন পছন্দ নিয়ন্ত্রণ করতে পারেন।'
                    : 'To keep Lumen free to play, third-party advertising partners (such as Google AdSense, Adsterra, or AdMob) may use cookies, web beacons, or device identifiers to serve relevant ads while you play online. You can manage cookie preferences or opt out of personalized ads through your browser or device settings.'}
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="font-display text-sm font-semibold text-slate-100">
                  {isBn
                    ? '৩. ব্যক্তিগত তথ্য বিক্রি করা হয় না'
                    : '3. No Sale of Sensitive Personal Data'}
                </h3>
                <p className="text-slate-300/90">
                  {isBn
                    ? 'আমরা কখনোই আপনার কোনো সংবেদনশীল ব্যক্তিগত তথ্য সংগ্রহ করি না বা কোনো তৃতীয় পক্ষের কাছে বিক্রি করি না। বন্ধুদের সাথে চ্যালেঞ্জ লিংক শেয়ার করলে শুধুমাত্র আপনার দেওয়া নাম, সিড কোড এবং সেই রাউন্ডের স্কোর লিংকে যুক্ত থাকে।'
                    : 'We do not collect, trade, or sell sensitive personal data to third parties. When you share a friend challenge or result reply link, only the display name, puzzle seed, and round score you choose to share are encoded in the link.'}
                </p>
              </section>

              <p className="border-t border-slate-800/80 pt-3 text-xs text-slate-500">
                {isBn
                  ? `গোপনীয়তা সংক্রান্ত যেকোনো প্রশ্নে যোগাযোগ করুন: ${SUPPORT_EMAIL}`
                  : `Questions about privacy? Contact us at ${SUPPORT_EMAIL}`}
              </p>
            </div>
          )}

          {page === 'terms' && (
            <div className="space-y-5">
              <section className="space-y-1.5">
                <h3 className="font-display text-sm font-semibold text-slate-100">
                  {isBn
                    ? '১. মানসিক অনুশীলন ও বিনোদন'
                    : '1. Cognitive Practice & Entertainment'}
                </h3>
                <p className="text-slate-300/90">
                  {isBn
                    ? 'লুমেন শুধুমাত্র দৈনন্দিন মানসিক অনুশীলন, স্মৃতি ও মনোযোগ চর্চা এবং বিনোদনের উদ্দেশ্যে তৈরি করা হয়েছে। এটি কোনো চিকিৎসাবিজ্ঞান-ভিত্তিক পরীক্ষা, ডায়াগনস্টিক টুল বা পেশাদার স্বাস্থ্যসেবার বিকল্প নয়।'
                    : 'Lumen is provided solely for everyday cognitive practice, mental agility exercises, and entertainment. It is not a medical device, clinical assessment, or substitute for professional medical or psychological advice.'}
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="font-display text-sm font-semibold text-slate-100">
                  {isBn
                    ? '২. অনলাইন সংযোগ ও ব্যবহারবিধি'
                    : '2. Online Access & Fair Play'}
                </h3>
                <p className="text-slate-300/90">
                  {isBn
                    ? 'অনলাইন বিজ্ঞাপন, দৈনিক সিঙ্ক এবং বন্ধুদের সাথে চ্যালেঞ্জ ফিচার ব্যবহারের জন্য সক্রিয় ইন্টারনেট সংযোগ প্রয়োজন। চ্যালেঞ্জ লিংক শেয়ার করার সময় অনুগ্রহ করে শালীন প্রোফাইল নাম ব্যবহার করুন।'
                    : 'An active internet connection is required to play online, support ads, and participate in seeded friend challenges. Please use respectful display names when sharing battle links with friends.'}
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="font-display text-sm font-semibold text-slate-100">
                  {isBn ? '৩. স্থানীয় ডেটা ও প্রাপ্যতা' : '3. Local Data & Service Availability'}
                </h3>
                <p className="text-slate-300/90">
                  {isBn
                    ? 'আপনার স্কোর ও পরিসংখ্যান ব্রাউজারের localStorage-এ সংরক্ষিত থাকে; ব্রাউজার ডেটা মুছে ফেললে বা ডিভাইস পরিবর্তন করলে সংরক্ষিত ইতিহাস রিসেট হতে পারে। অ্যাপটি "যেমন আছে" (as-is) ভিত্তিতে প্রদান করা হচ্ছে।'
                    : 'Because progress is stored in your browser’s local storage, clearing site data or switching devices may reset your saved history. Lumen is provided on an "as-is" basis without warranties of uninterrupted availability.'}
                </p>
              </section>
            </div>
          )}

          {page === 'contact' && (
            <div className="space-y-5">
              <p className="text-slate-300/90">
                {isBn
                  ? 'লুমেন হলো একটি আধুনিক ও মিনিমালিস্ট ব্রেইন-ট্রেনিং ওয়েব গেম, যা ৭টি দ্রুতগতির এবং অসীম লেভেলযুক্ত অনুশীলনের মাধ্যমে আপনার স্মৃতি, মনোযোগ, যুক্তি ও দ্রুততা শানিত করতে সাহায্য করে।'
                  : 'Lumen is a minimalist brain-training web game designed to sharpen memory, focus, logic, and processing speed through seven rapid-fire drills with infinite level progression.'}
              </p>

              <div className="divide-y divide-slate-800/80 rounded-xl border border-slate-800 bg-[#0B111E]">
                <div className="flex items-center justify-between gap-4 px-4 py-3">
                  <span className="text-xs text-slate-400">
                    {isBn ? 'অ্যাপ সংস্করণ' : 'App Version'}
                  </span>
                  <span className="font-mono-tabular text-sm font-semibold text-cyan-300">
                    Lumen {APP_VERSION}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-4 px-4 py-3">
                  <span className="text-xs text-slate-400">
                    {isBn ? 'ডেভেলপার' : 'Developer'}
                  </span>
                  <span className="text-sm font-medium text-slate-100">
                    {isBn ? 'লুমেন ইন্টারেক্টিভ স্টুডিও' : 'Lumen Interactive Studio'}
                  </span>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                  <span className="text-xs text-slate-400">
                    {isBn ? 'সাপোর্ট ইমেইল' : 'Support Email'}
                  </span>
                  <div className="flex items-center gap-2">
                    <a
                      href={`mailto:${SUPPORT_EMAIL}`}
                      className="inline-flex items-center gap-1.5 text-sm font-medium text-cyan-300 transition-colors hover:text-cyan-200 hover:underline"
                    >
                      <Mail className="h-3.5 w-3.5 shrink-0" />
                      <span>{SUPPORT_EMAIL}</span>
                    </a>
                    <button
                      type="button"
                      onClick={handleCopyEmail}
                      aria-label={isBn ? 'ইমেইল কপি করুন' : 'Copy support email'}
                      className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-700/90 bg-[#111A2C] px-2.5 text-xs font-medium text-slate-200 transition-colors hover:border-cyan-400/50 hover:text-cyan-200"
                    >
                      {copiedEmail ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-400" />
                          <span className="text-emerald-300">
                            {isBn ? 'কপি হয়েছে' : 'Copied'}
                          </span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          <span>{isBn ? 'কপি' : 'Copy'}</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>

              <p className="text-xs text-slate-400">
                {isBn
                  ? 'মতামত, বাগ রিপোর্ট বা সহায়তার জন্য উপরের ইমেইলে আমাদের সাথে যোগাযোগ করতে পারেন।'
                  : 'For feedback, bug reports, or partnership inquiries, feel free to reach out using the support email above.'}
              </p>
            </div>
          )}
        </div>

        {/* Footer Action */}
        <div className="border-t border-slate-800/80 px-5 py-4 sm:px-6">
          <button
            type="button"
            onClick={onClose}
            className="flex min-h-11 w-full items-center justify-center rounded-xl bg-cyan-400 px-5 py-2.5 text-sm font-semibold text-slate-950 transition-transform duration-150 hover:bg-cyan-300 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300 whitespace-nowrap"
          >
            {isBn ? 'বন্ধ করুন' : 'Close'}
          </button>
        </div>
      </div>
    </div>
  );
};
