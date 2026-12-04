import React, { useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FileText,
  Mail,
  ShieldCheck,
  WifiOff,
  X,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

export type LegalPage = 'privacy' | 'terms' | 'contact';
export type LegalModalPage = LegalPage;

interface LegalModalProps {
  page: LegalPage;
  onChangePage?: (page: LegalPage) => void;
  onClose: () => void;
}

const DEVELOPER_EMAIL = 'soumdip41@gmail.com';
const APP_NAME = 'Lumen Brain Game';
const APP_PACKAGE_ID = 'com.lumen.braingame';
const EFFECTIVE_DATE_EN = 'April 2026';
const EFFECTIVE_DATE_BN = 'এপ্রিল ২০২৬';

export const LegalModal: React.FC<LegalModalProps> = ({ page, onChangePage, onClose }) => {
  const { lang } = useLanguage();
  const isBn = lang === 'bn';
  const [activeTab, setActiveTab] = useState<LegalPage>(page);
  const [copied, setCopied] = useState(false);

  const currentTab = onChangePage ? page : activeTab;

  const handleSelectTab = (next: LegalPage) => {
    setActiveTab(next);
    onChangePage?.(next);
  };

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(DEVELOPER_EMAIL);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const titles: Record<LegalPage, string> = {
    privacy: isBn ? 'গোপনীয়তা নীতি (Privacy Policy)' : 'Privacy Policy',
    terms: isBn ? 'ব্যবহারের শর্তাবলী' : 'Terms of Use',
    contact: isBn ? 'যোগাযোগ ও অ্যাপ তথ্য' : 'Contact & App Info',
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-[#04070E]/85 px-4 py-6 backdrop-blur-md sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-label={titles[currentTab]}
      onClick={onClose}
    >
      <div
        className="my-auto flex max-h-[88dvh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-800 bg-[#0B111E] shadow-[0_24px_72px_rgba(0,0,0,0.7)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Sticky Modal Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-800/90 px-5 py-4 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-cyan-400/35 bg-cyan-400/10 text-cyan-300">
              {currentTab === 'privacy' && <ShieldCheck className="h-5 w-5" />}
              {currentTab === 'terms' && <FileText className="h-5 w-5" />}
              {currentTab === 'contact' && <Mail className="h-5 w-5" />}
            </div>
            <div className="min-w-0">
              <h2 className="font-display truncate text-base font-bold text-slate-50 sm:text-lg">
                {titles[currentTab]}
              </h2>
              <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-400">
                <span>
                  {APP_NAME} ({APP_PACKAGE_ID})
                </span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 text-emerald-300">
                  <WifiOff className="h-3 w-3" />
                  {isBn ? 'অফলাইনেও পড়া যায়' : 'Available Offline'}
                </span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={isBn ? 'বন্ধ করুন' : 'Close'}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-800 bg-slate-900/80 text-slate-400 transition-colors hover:border-slate-700 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Section Switcher Tabs */}
        <div className="grid grid-cols-3 gap-1.5 border-b border-slate-800/80 bg-[#090F1A] px-5 py-2.5 sm:px-6">
          {(
            [
              { id: 'privacy', labelEn: 'Privacy Policy', labelBn: 'গোপনীয়তা নীতি' },
              { id: 'terms', labelEn: 'Terms of Use', labelBn: 'শর্তাবলী' },
              { id: 'contact', labelEn: 'Contact & Icon', labelBn: 'যোগাযোগ ও আইকন' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleSelectTab(tab.id)}
              className={`min-h-9 rounded-lg px-2.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                currentTab === tab.id
                  ? 'bg-cyan-400/15 text-cyan-200 ring-1 ring-cyan-400/40'
                  : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
              }`}
            >
              {isBn ? tab.labelBn : tab.labelEn}
            </button>
          ))}
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-5 py-5 text-sm leading-relaxed text-slate-300 sm:px-6">
          {currentTab === 'privacy' && (
            <div className="space-y-4">
              <div className="rounded-xl border border-cyan-400/25 bg-cyan-400/5 p-3.5 text-xs text-slate-300">
                <p className="font-semibold text-cyan-200">
                  {isBn
                    ? `কার্যকর তারিখ: ${EFFECTIVE_DATE_BN} · অ্যাপ আইডি: ${APP_PACKAGE_ID}`
                    : `Effective Date: ${EFFECTIVE_DATE_EN} · Package ID: ${APP_PACKAGE_ID}`}
                </p>
                <p className="mt-1 leading-relaxed text-slate-300">
                  {isBn
                    ? 'Lumen Brain Game আপনার গোপনীয়তাকে সর্বোচ্চ গুরুত্ব দেয়। এই সম্পূর্ণ গোপনীয়তা নীতি অ্যাপের ভেতরেই ১০০% অফলাইনে পড়ার জন্য উপলব্ধ এবং কোনো ইন্টারনেট সংযোগ ছাড়াই দেখা যায়।'
                    : 'Lumen Brain Game respects your privacy. This complete Privacy Policy is bundled directly inside the app so you can read it anytime—even 100% offline.'}
                </p>
              </div>

              <section>
                <h3 className="font-display text-sm font-bold text-slate-100">
                  {isBn ? '১. অফলাইন লোকাল স্টোরেজ (localStorage)' : '1. Offline Local Storage (localStorage)'}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-300 sm:text-sm">
                  {isBn
                    ? 'আপনার সমস্ত গেমের অগ্রগতি, দৈনিক স্ট্রিক, আনলক করা লেভেল, ব্রেইন ইনডেক্স অ্যানালিটিক্স, কম্পিটিটিভ এক্সাম মক টেস্ট স্কোর, বেছে নেওয়া ভাষা (English / বাংলা), শব্দ/ভাইব্রেশন পছন্দ এবং প্রোফাইল অ্যাভাটার শুধুমাত্র আপনার নিজের ডিভাইসে localStorage-এ সংরক্ষিত হয়। খেলার জন্য কোনো অ্যাকাউন্ট তৈরি, লগইন বা ক্লাউড সার্ভারে ব্যক্তিগত তথ্য জমা দেওয়ার প্রয়োজন নেই।'
                    : 'All your game progress, daily streaks, unlocked levels, Brain Index analytics, Competitive Exam mock test scores, language preference (English / Bengali), audio/vibration settings, and chosen profile avatar are stored exclusively on your own device using localStorage. No account registration, login, or personal cloud profile storage is required.'}
                </p>
              </section>

              <section>
                <h3 className="font-display text-sm font-bold text-slate-100">
                  {isBn
                    ? '২. ঐচ্ছিক অনলাইন ফিচার (Current Affairs ও মাল্টিপ্লেয়ার রুম)'
                    : '2. Optional Online Features (Current Affairs Sync & Multiplayer Rooms)'}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-300 sm:text-sm">
                  {isBn
                    ? 'সব ৯টি ব্রেইন গেম এবং মূল এক্সাম প্রশ্নব্যাংক ১০০% অফলাইনে কাজ করে। শুধুমাত্র আপনি ইন্টারনেট চালু রেখে ঐচ্ছিক অনলাইন ফিচার ব্যবহার করলে:'
                    : 'All 9 brain drills and core competitive exam question banks work 100% offline. Only when you are online and choose to use optional connected features:'}
                </p>
                <ul className="mt-1.5 list-disc space-y-1 pl-5 text-xs text-slate-300 sm:text-sm">
                  <li>
                    {isBn
                      ? 'সাম্প্রতিক ঘটনাবলী (Current Affairs 2026): অনলাইনে থাকলে অ্যাপটি Wikipedia বা OpenTDB-এর মতো ফ্রি পাবলিক শিক্ষামূলক API থেকে সাম্প্রতিক প্রশ্ন সংগ্রহ করে আপনার ডিভাইসের localStorage-এ ক্যাশ করতে পারে। অফলাইনে থাকলে স্বয়ংক্রিয়ভাবে বিল্ট-ইন ২০২৬ অফলাইন প্রশ্নব্যাংক ব্যবহৃত হয়।'
                      : 'Current Affairs (2026): When online and opened by the user, the app may fetch public educational headlines/questions from free public APIs (such as Wikipedia or OpenTDB) and cache them locally in localStorage, falling back seamlessly to the built-in 2026 offline bank when offline.'}
                  </li>
                  <li>
                    {isBn
                      ? '১v১ মাইন্ড ব্যাটল ও গ্রুপ এক্সাম রুম: আপনি রুম তৈরি করলে বা জয়েন করলে, শুধুমাত্র আপনার দেওয়া ডাকনাম ও লাইভ রাউন্ডের স্কোর পিয়ার-টু-পিয়ার (WebRTC / PeerJS) সংযোগের মাধ্যমে সেই ম্যাচের খেলোয়াড়দের সাথে আদান-প্রদান হয়। কোনো ব্যক্তিগত বার্তা বা প্রোফাইল স্থায়ীভাবে সার্ভারে সংরক্ষিত হয় না।'
                      : '1v1 Mind Battle & Group Exam Rooms: If you create or join a live room, only your chosen display name and live round scores are shared transiently over peer-to-peer WebRTC signaling (PeerJS) for the duration of the match. No personal profiles or chat histories are persisted on our servers.'}
                  </li>
                </ul>
              </section>

              <section>
                <h3 className="font-display text-sm font-bold text-slate-100">
                  {isBn ? '৩. নন-ইন্ট্রুসিভ বিজ্ঞাপন (Non-Intrusive Ads)' : '3. Non-Intrusive Advertising'}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-300 sm:text-sm">
                  {isBn
                    ? 'Lumen Brain Game-এর সমস্ত ব্রেইন ড্রিল ও পরীক্ষার মক টেস্ট বিনামূল্যে রাখার জন্য ইন্টারনেট চালু থাকাকালীন নন-ইন্ট্রুসিভ ব্যানার বিজ্ঞাপন (যেমন Google AdMob / AdSense বা Adsterra) দেখানো হতে পারে। বিজ্ঞাপন অংশীদাররা তাদের নিজস্ব গোপনীয়তা নীতি অনুযায়ী অ্যানোনিমাস ডিভাইস বা অ্যাডভার্টাইজিং আইডি ব্যবহার করতে পারে। আপনি আপনার অ্যান্ড্রয়েড ফোনের Settings → Google → Ads থেকে বিজ্ঞাপন পার্সোনালাইজেশন নিয়ন্ত্রণ বা অপ্ট-আউট করতে পারবেন, অথবা সম্পূর্ণ অফলাইনে বিজ্ঞাপন ছাড়াই খেলতে পারবেন।'
                    : 'To keep all brain games and exam mock tests free for students, non-intrusive ads (via third-party ad partners such as Google AdMob / AdSense or Adsterra) may be shown while connected to the internet. Ad partners may use anonymous device or advertising identifiers under their own privacy policies. You can manage or opt out of personalized ads anytime in Android Settings → Google → Ads, or play completely offline without ads.'}
                </p>
              </section>

              <section>
                <h3 className="font-display text-sm font-bold text-slate-100">
                  {isBn ? '৪. শিশু ও শিক্ষার্থীদের ডেটা নিরাপত্তা' : '4. Children & Student Data Safety'}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-300 sm:text-sm">
                  {isBn
                    ? 'এই অ্যাপটি শিক্ষার্থী এবং সকল বয়সের ব্যবহারকারীদের জন্য নিরাপদভাবে তৈরি। আমরা জেনেশুনে কোনো শিশু বা শিক্ষার্থীর ব্যক্তিগত শনাক্তকরণযোগ্য তথ্য (PII)—যেমন আসল নাম, ফোন নম্বর, বাড়ির ঠিকানা, ইমেইল, লোকেশন, কন্টাক্টস, ক্যামেরা বা মাইক্রোফোন ডেটা—সংগ্রহ, বিক্রি বা শেয়ার করি না।'
                    : 'Lumen Brain Game is designed to be safe for students and learners of all ages. We do not knowingly collect, store, sell, or share personally identifiable information (PII) such as legal names, phone numbers, home addresses, GPS location, contacts, photos, camera, or microphone recordings.'}
                </p>
              </section>

              <section>
                <h3 className="font-display text-sm font-bold text-slate-100">
                  {isBn ? '৫. অ্যাপের অনুমতি (Permissions)' : '5. Device Permissions'}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-300 sm:text-sm">
                  {isBn
                    ? 'Lumen Brain Game কোনো সংবেদনশীল অ্যান্ড্রয়েড অনুমতি (লোকেশন, কন্টাক্টস, SMS, কল লগ, ক্যামেরা বা মাইক্রোফোন) চায় না। শুধুমাত্র ঐচ্ছিক অনলাইন ফিচারের জন্য ইন্টারনেট অ্যাক্সেস এবং ঐচ্ছিক হ্যাপটিক ফিডব্যাকের জন্য ভাইব্রেশন ব্যবহৃত হয়।'
                    : 'Lumen Brain Game does not request sensitive Android permissions (no location, contacts, SMS, call logs, camera, or microphone access). Only standard network access (for optional online sync/multiplayer/ads) and vibration (for optional haptic feedback) are used.'}
                </p>
              </section>

              <section>
                <h3 className="font-display text-sm font-bold text-slate-100">
                  {isBn ? '৬. আপনার ডেটা নিয়ন্ত্রণ ও মুছে ফেলা' : '6. Data Control & Deletion'}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-300 sm:text-sm">
                  {isBn
                    ? 'আপনার সংরক্ষিত ডেটার ওপর আপনার সম্পূর্ণ নিয়ন্ত্রণ রয়েছে। অ্যান্ড্রয়েড Settings → Apps → Lumen Brain Game → Storage → Clear Data (অথবা ব্রাউজারের সাইট ডেটা ক্লিয়ার) করলে আপনার ডিভাইসে সংরক্ষিত সমস্ত অগ্রগতি ও প্রোফাইল তথ্য তাৎক্ষণিকভাবে এবং স্থায়ীভাবে মুছে যাবে।'
                    : 'You remain in full control of your data. Clearing the app storage in Android Settings → Apps → Lumen Brain Game → Storage → Clear Data (or clearing browser site data) immediately and permanently erases all locally stored progress and preferences.'}
                </p>
              </section>

              <section className="rounded-xl border border-slate-800 bg-[#0E1524] p-4">
                <h3 className="font-display text-sm font-bold text-slate-100">
                  {isBn ? '৭. ডেভেলপারের সাথে যোগাযোগ' : '7. Developer Contact'}
                </h3>
                <p className="mt-1 text-xs text-slate-400">
                  {isBn
                    ? 'এই গোপনীয়তা নীতি সম্পর্কে কোনো প্রশ্ন, পরামর্শ বা ডেটা সংক্রান্ত অনুরোধ থাকলে সরাসরি ডেভেলপারের সাথে যোগাযোগ করুন:'
                    : 'For any privacy questions, student safety concerns, or support requests, contact the developer directly:'}
                </p>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2.5">
                  <div>
                    <div className="text-xs font-semibold text-slate-200">
                      Soumadip Santra · {APP_NAME}
                    </div>
                    <div className="font-mono-tabular text-xs font-semibold text-cyan-300">
                      {DEVELOPER_EMAIL}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyEmail}
                    className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-cyan-400/35 bg-cyan-400/10 px-3 text-xs font-semibold text-cyan-200 transition-colors hover:bg-cyan-400/20"
                  >
                    {copied ? <Check className="h-3.5 w-3.5 text-emerald-300" /> : <Copy className="h-3.5 w-3.5" />}
                    <span>
                      {copied
                        ? isBn
                          ? 'কপি হয়েছে'
                          : 'Copied'
                        : isBn
                          ? 'ইমেইল কপি করুন'
                          : 'Copy Email'}
                    </span>
                  </button>
                </div>
              </section>
            </div>
          )}

          {currentTab === 'terms' && (
            <div className="space-y-4">
              <section>
                <h3 className="font-display text-sm font-bold text-slate-100">
                  {isBn ? '১. শিক্ষামূলক ও বিনোদনমূলক ব্যবহার' : '1. Educational & Cognitive Training Use'}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-300 sm:text-sm">
                  {isBn
                    ? 'Lumen Brain Game স্মৃতিশক্তি, মনোযোগ, দ্রুত গণনা ও যুক্তি অনুশীলন এবং SSC GD, Agniveer GD, KP ও WBP-এর মতো প্রতিযোগিতামূলক পরীক্ষার অনুশীলনের জন্য তৈরি। এটি কোনো চিকিৎসা পরামর্শ, ক্লিনিকাল ডায়াগনসিস বা সরকারি নিয়োগ বোর্ডের অফিসিয়াল অ্যাপ নয়।'
                    : 'Lumen Brain Game is provided for personal cognitive training and competitive exam practice (including SSC GD, Agniveer GD, KP, and WBP preparation). It is not a medical tool, clinical diagnostic service, or an official government examination portal.'}
                </p>
              </section>

              <section>
                <h3 className="font-display text-sm font-bold text-slate-100">
                  {isBn ? '২. ফেয়ার প্লে ও মাল্টিপ্লেয়ার আচরণ' : '2. Fair Play & Multiplayer Etiquette'}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-300 sm:text-sm">
                  {isBn
                    ? '১v১ মাইন্ড ব্যাটল ও গ্রুপ এক্সাম রুমে শালীন ও সম্মানজনক ডাকনাম ব্যবহার করুন এবং কোনো অটোমেটেড স্ক্রিপ্ট বা চিট টুল ব্যবহার করবেন না।'
                    : 'When using 1v1 Mind Battle or Group Exam Rooms, choose respectful display names and do not use automated scripts or score-tampering tools.'}
                </p>
              </section>

              <section>
                <h3 className="font-display text-sm font-bold text-slate-100">
                  {isBn ? '৩. কোনো ওয়ারেন্টি নেই' : '3. As-Is Availability'}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-300 sm:text-sm">
                  {isBn
                    ? 'অ্যাপটি "যেমন আছে" (as-is) ভিত্তিতে সরবরাহ করা হয়। নিয়মিত অফলাইন প্রশ্নব্যাংক ও ফিচার আপডেট করা হতে পারে।'
                    : 'The application is provided on an "as-is" basis without express or implied warranties. Question banks and features may be improved over time.'}
                </p>
              </section>
            </div>
          )}

          {currentTab === 'contact' && (
            <div className="space-y-4">
              <p className="text-xs leading-relaxed text-slate-300 sm:text-sm">
                {isBn
                  ? 'Lumen Brain Game নিয়ে কোনো প্রশ্ন, বাগ রিপোর্ট, প্রশ্নব্যাংক পরামর্শ বা অ্যাপ স্টোর রিভিউ সংক্রান্ত যোগাযোগের জন্য ডেভেলপারের সাথে সরাসরি ইমেইল করুন।'
                  : 'Have a question, bug report, exam content suggestion, or store review inquiry? Reach out directly to the developer.'}
              </p>

              <div className="rounded-xl border border-slate-800 bg-[#0E1524] p-4">
                <div className="text-[11px] font-medium text-slate-400">
                  {isBn ? 'ডেভেলপার ও সাপোর্ট ইমেইল' : 'Developer & Support Email'}
                </div>
                <div className="mt-1.5 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-bold text-slate-100">Soumadip Santra</div>
                    <a
                      href={`mailto:${DEVELOPER_EMAIL}`}
                      className="font-mono-tabular text-sm font-semibold text-cyan-300 hover:text-cyan-200"
                    >
                      {DEVELOPER_EMAIL}
                    </a>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyEmail}
                    className="flex min-h-9 items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 text-xs font-semibold text-slate-200 transition-colors hover:border-cyan-400/60 hover:text-cyan-200"
                  >
                    {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                    <span>
                      {copied
                        ? isBn
                          ? 'কপি হয়েছে'
                          : 'Copied'
                        : isBn
                          ? 'কপি করুন'
                          : 'Copy'}
                    </span>
                  </button>
                </div>
              </div>

              {/* Exact 512x512 App Store Icon Preview & Download */}
              <div className="rounded-xl border border-indigo-400/30 bg-[#0E1524] p-4">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <img
                      src="./icon-512.png"
                      alt="Lumen Brain Game 512x512 App Icon"
                      referrerPolicy="no-referrer"
                      className="h-14 w-14 shrink-0 rounded-2xl border border-cyan-400/40 bg-[#080C14] object-cover shadow-[0_0_20px_rgba(99,102,241,0.3)]"
                    />
                    <div className="min-w-0">
                      <div className="font-display text-sm font-bold text-slate-100">
                        {APP_NAME}
                      </div>
                      <div className="font-mono-tabular text-[11px] text-slate-400">
                        {APP_PACKAGE_ID} · 512×512 PNG
                      </div>
                    </div>
                  </div>
                  <a
                    href="./icon-512.png"
                    download="lumen-brain-game-icon-512.png"
                    className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-cyan-400/40 bg-cyan-400/12 px-3 text-xs font-semibold text-cyan-200 transition-colors hover:bg-cyan-400/20 whitespace-nowrap"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>{isBn ? '৫১২×৫১২ আইকন ডাউনলোড' : 'Download 512×512 Icon'}</span>
                  </a>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Sticky Footer */}
        <div className="flex items-center justify-between gap-3 border-t border-slate-800/90 bg-[#090F1A] px-5 py-3.5 sm:px-6">
          <span className="text-[11px] text-slate-500">
            {APP_NAME} · {APP_PACKAGE_ID}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="min-h-10 rounded-xl bg-cyan-400 px-5 text-xs font-bold text-slate-950 transition-colors hover:bg-cyan-300 sm:text-sm"
          >
            {isBn ? 'বন্ধ করুন' : 'Close'}
          </button>
        </div>
      </div>
    </div>
  );
};
