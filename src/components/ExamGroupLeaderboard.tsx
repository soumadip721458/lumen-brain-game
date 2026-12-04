import React from 'react';
import { Award, CheckCircle2, Clock, Crown, Trophy, Users } from 'lucide-react';
import type {
  GroupParticipantSnapshot,
  OfficialSectionSubject,
  SubjectBreakdownItem,
} from '../utils/examBank';

function formatMarks(val: number): string {
  const rounded = Math.round(val * 100) / 100;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(2).replace(/0$/, '');
}

function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

const SHORT_SUBJECT_LABELS: Record<OfficialSectionSubject, { en: string; bn: string }> = {
  gk: { en: 'GK', bn: 'GK' },
  science: { en: 'Sci', bn: 'বিজ্ঞান' },
  math: { en: 'Math', bn: 'গণিত' },
  reasoning: { en: 'Rsn', bn: 'রিজনিং' },
  english: { en: 'Eng', bn: 'ইংরেজি' },
};

/* ============================================================================
 * SUBJECT-WISE SCORECARD BREAKDOWN
 * ============================================================================ */

interface SubjectWiseScorecardProps {
  breakdown: SubjectBreakdownItem[];
  totalScore: number;
  totalMaxMarks: number;
  isBn: boolean;
}

export const SubjectWiseScorecard: React.FC<SubjectWiseScorecardProps> = ({
  breakdown,
  totalScore,
  totalMaxMarks,
  isBn,
}) => {
  if (breakdown.length === 0) return null;

  return (
    <section className="mt-5 rounded-2xl border border-slate-800/90 bg-[#0E1524] p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-display text-base font-bold text-slate-50">
            {isBn ? 'বিষয়-ভিত্তিক স্কোরকার্ড (Subject-Wise Breakdown)' : 'Subject-Wise Scorecard'}
          </h2>
          <p className="mt-0.5 text-xs text-slate-400">
            {isBn
              ? 'প্রতিটি বিভাগের নম্বর, সঠিকতা এবং উত্তর বিশ্লেষণ'
              : 'Section-by-section marks, accuracy, and attempt breakdown'}
          </p>
        </div>
        <div className="rounded-xl border border-emerald-400/40 bg-emerald-500/10 px-3 py-1.5 font-mono-tabular text-sm font-extrabold text-emerald-300">
          {isBn ? 'মোট:' : 'Total:'} {formatMarks(totalScore)} / {formatMarks(totalMaxMarks)}
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
        {breakdown.map((sec) => {
          const pct = sec.maxMarks > 0 ? Math.min(100, Math.round((sec.marks / sec.maxMarks) * 100)) : 0;
          return (
            <div
              key={sec.subject}
              className="rounded-xl border border-slate-800 bg-[#090D16] p-3.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className={`text-xs font-bold ${sec.accentClass}`}>
                  {sec.code ? `${isBn ? 'বিভাগ' : 'Sec'} ${sec.code} · ` : ''}
                  {isBn ? sec.shortBn : sec.shortEn}
                </span>
                <span className="font-mono-tabular text-sm font-extrabold text-slate-100">
                  {formatMarks(sec.marks)}/{formatMarks(sec.maxMarks)}
                </span>
              </div>

              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-emerald-400 transition-all duration-300"
                  style={{ width: `${pct}%` }}
                />
              </div>

              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 font-mono-tabular text-[11px] text-slate-400">
                <span>
                  <strong className="text-emerald-300">✓{sec.correctCount}</strong> ·{' '}
                  <strong className="text-rose-300">✗{sec.wrongCount}</strong> ·{' '}
                  <span>–{sec.skippedCount}</span>
                </span>
                <span>
                  {isBn ? 'সঠিকতা' : 'Acc'}:{' '}
                  <strong className="text-cyan-300">{sec.accuracy}%</strong>
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};

/* ============================================================================
 * LIVE MULTI-PLAYER GROUP EXAM LEADERBOARD (RANK 1, 2, 3...)
 * ============================================================================ */

interface GroupExamLeaderboardProps {
  participants: GroupParticipantSnapshot[];
  localParticipantId: string;
  isOfficialFormat: boolean;
  compact?: boolean;
  isBn: boolean;
}

export const GroupExamLeaderboard: React.FC<GroupExamLeaderboardProps> = ({
  participants,
  localParticipantId,
  isOfficialFormat,
  compact = false,
  isBn,
}) => {
  if (participants.length === 0) return null;

  const finishedCount = participants.filter((p) => p.finished).length;

  return (
    <section
      className={`rounded-2xl border border-amber-400/40 bg-[#0E1524] ${compact ? 'p-3.5' : 'mt-5 p-5'}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Trophy className="h-4 w-4 text-amber-300" />
          <h2 className={`font-display font-bold text-slate-50 ${compact ? 'text-xs' : 'text-base'}`}>
            {isBn
              ? `লাইভ গ্রুপ লিডারবোর্ড (${participants.length} জন পরীক্ষার্থী)`
              : `Live Group Leaderboard (${participants.length} Candidates)`}
          </h2>
        </div>
        <div className="flex items-center gap-1.5 font-mono-tabular text-[11px] text-slate-400">
          <Users className="h-3.5 w-3.5 text-cyan-300" />
          <span>
            {finishedCount}/{participants.length} {isBn ? 'জমা দিয়েছে' : 'submitted'}
          </span>
        </div>
      </div>

      <div className={`mt-3 space-y-2 ${compact ? 'max-h-56 overflow-y-auto pr-1' : ''}`}>
        {participants.map((p, idx) => {
          const rank = idx + 1;
          const isMe = p.id === localParticipantId;
          const rankStyle =
            rank === 1
              ? 'border-amber-400/70 bg-amber-400/15 text-amber-200'
              : rank === 2
                ? 'border-slate-300/60 bg-slate-300/10 text-slate-200'
                : rank === 3
                  ? 'border-orange-400/60 bg-orange-500/10 text-orange-200'
                  : 'border-slate-800 bg-slate-900 text-slate-400';

          return (
            <div
              key={p.id}
              className={`rounded-xl border p-3 transition-colors ${
                isMe
                  ? 'border-cyan-400/70 bg-cyan-500/10'
                  : rank === 1
                    ? 'border-amber-400/35 bg-[#121828]'
                    : 'border-slate-800/90 bg-[#090D16]'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border font-mono-tabular text-xs font-extrabold ${rankStyle}`}
                  >
                    {rank === 1 ? <Crown className="h-3.5 w-3.5" /> : `#${rank}`}
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="truncate text-xs font-bold text-slate-100 sm:text-sm">
                        {p.name}
                      </span>
                      {isMe && (
                        <span className="text-[10px] font-bold text-cyan-300">
                          ({isBn ? 'আপনি' : 'You'})
                        </span>
                      )}
                      {p.isHost && (
                        <span className="text-[10px] font-semibold text-amber-300">
                          · {isBn ? 'হোস্ট' : 'Host'}
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-2 font-mono-tabular text-[11px] text-slate-400">
                      <span>
                        {p.correctCount}/{p.totalQuestions} {isBn ? 'সঠিক' : 'correct'} ({p.accuracy}%)
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {formatClock(p.timeTakenSec)}
                      </span>
                      <span aria-hidden="true">·</span>
                      {p.finished ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-emerald-300">
                          <CheckCircle2 className="h-3 w-3" />
                          {isBn ? 'সম্পন্ন' : 'Done'}
                        </span>
                      ) : (
                        <span className="font-semibold text-cyan-300">
                          {isBn ? `চলছে (${p.answeredCount}/${p.totalQuestions})` : `Live (${p.answeredCount}/${p.totalQuestions})`}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="text-right font-mono-tabular">
                  <div className="flex items-baseline justify-end gap-1">
                    <span className="text-base font-extrabold text-slate-50 sm:text-lg">
                      {formatMarks(p.score)}
                    </span>
                    <span className="text-[11px] text-slate-400">
                      {isOfficialFormat ? `/ ${formatMarks(p.maxMarks)}` : 'pts'}
                    </span>
                  </div>
                  {rank <= 3 && !compact && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-300">
                      <Award className="h-3 w-3" />
                      {isBn ? `র‍্যাঙ্ক #${rank}` : `Rank #${rank}`}
                    </span>
                  )}
                </div>
              </div>

              {/* Subject-Wise Breakdown Line (for Official Multi-Section Mocks) */}
              {!compact && p.subjectScores.length > 0 && (
                <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-slate-800/70 pt-2 font-mono-tabular text-[11px] text-slate-300">
                  {p.subjectScores.map((sc) => (
                    <span key={sc.subject}>
                      <span className="text-slate-400">
                        {isBn ? SHORT_SUBJECT_LABELS[sc.subject].bn : SHORT_SUBJECT_LABELS[sc.subject].en}:
                      </span>{' '}
                      <strong className="text-slate-100">
                        {formatMarks(sc.marks)}/{formatMarks(sc.maxMarks)}
                      </strong>
                    </span>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
};
