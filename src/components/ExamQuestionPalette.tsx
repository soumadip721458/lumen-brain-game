import React from 'react';
import { Bookmark, Grid, X } from 'lucide-react';
import type { ExamQuestion, OfficialExamPattern } from '../utils/examBank';

interface ExamQuestionPaletteProps {
  pattern: OfficialExamPattern;
  questions: ExamQuestion[];
  currentIndex: number;
  selections: ReadonlyMap<number, number>;
  markedForReview: ReadonlySet<number>;
  paletteOpen: boolean;
  isBn: boolean;
  onTogglePalette: () => void;
  onJumpToQuestion: (index: number) => void;
}

export const ExamQuestionPalette: React.FC<ExamQuestionPaletteProps> = ({
  pattern,
  questions,
  currentIndex,
  selections,
  markedForReview,
  paletteOpen,
  isBn,
  onTogglePalette,
  onJumpToQuestion,
}) => {
  // Compute section start/end index ranges cleanly
  const sectionRanges = React.useMemo(() => {
    const ranges: Array<{
      code: 'A' | 'B' | 'C' | 'D';
      subject: string;
      shortEn: string;
      shortBn: string;
      accentClass: string;
      startIdx: number;
      endIdx: number;
      answeredCount: number;
      totalCount: number;
    }> = [];

    let cursor = 0;
    for (const sec of pattern.sections) {
      const startIdx = cursor;
      let count = 0;
      let answeredCount = 0;
      while (cursor < questions.length && count < sec.questionCount) {
        if (selections.has(cursor)) answeredCount += 1;
        cursor += 1;
        count += 1;
      }
      if (count > 0) {
        ranges.push({
          code: sec.code,
          subject: sec.subject,
          shortEn: sec.shortEn,
          shortBn: sec.shortBn,
          accentClass: sec.accentClass,
          startIdx,
          endIdx: cursor - 1,
          answeredCount,
          totalCount: count,
        });
      }
    }
    return ranges;
  }, [pattern.sections, questions.length, selections]);

  const totalAnswered = selections.size;
  const totalMarked = markedForReview.size;
  const totalUnanswered = Math.max(0, questions.length - totalAnswered);

  return (
    <div className="mt-3.5 space-y-2.5">
      {/* Section Tabs Bar + Palette Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-800/90 bg-[#0E1524] p-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {sectionRanges.map((sec) => {
            const isCurrentSec = currentIndex >= sec.startIdx && currentIndex <= sec.endIdx;
            return (
              <button
                key={sec.code}
                type="button"
                onClick={() => onJumpToQuestion(sec.startIdx)}
                className={`flex min-h-9 items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-[11px] font-bold transition-colors whitespace-nowrap ${
                  isCurrentSec
                    ? 'border-cyan-400/75 bg-cyan-400/15 text-white'
                    : 'border-slate-800 bg-[#090D16] text-slate-300 hover:border-slate-700 hover:text-white'
                }`}
              >
                <span className={sec.accentClass}>
                  {isBn ? `বিভাগ ${sec.code}` : `Sec ${sec.code}`}: {isBn ? sec.shortBn : sec.shortEn}
                </span>
                <span className="font-mono-tabular text-[10px] text-slate-400">
                  ({sec.answeredCount}/{sec.totalCount})
                </span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onTogglePalette}
          className={`flex min-h-9 items-center gap-1.5 rounded-xl border px-3 py-1.5 text-[11px] font-bold transition-colors whitespace-nowrap ${
            paletteOpen
              ? 'border-amber-400/70 bg-amber-400/15 text-amber-200'
              : 'border-slate-700 bg-slate-900 text-slate-200 hover:border-cyan-400/60'
          }`}
        >
          {paletteOpen ? <X className="h-3.5 w-3.5" /> : <Grid className="h-3.5 w-3.5 text-cyan-300" />}
          <span>
            {isBn
              ? `প্যালেট (${totalAnswered}/${questions.length})`
              : `Palette (${totalAnswered}/${questions.length})`}
          </span>
        </button>
      </div>

      {/* Expandable Question Navigator Grid (Q1 to Q50/Q80/Q100) */}
      {paletteOpen && (
        <div className="rounded-2xl border border-cyan-400/35 bg-[#0B1220] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-3 text-[11px]">
            <div className="flex flex-wrap items-center gap-3">
              <span className="flex items-center gap-1.5 text-emerald-300">
                <span className="h-2.5 w-2.5 rounded-sm bg-emerald-400" />
                {isBn ? `উত্তর দেওয়া (${totalAnswered})` : `Answered (${totalAnswered})`}
              </span>
              <span className="flex items-center gap-1.5 text-violet-300">
                <span className="h-2.5 w-2.5 rounded-sm bg-violet-400" />
                {isBn ? `রিভিউ (${totalMarked})` : `Review (${totalMarked})`}
              </span>
              <span className="flex items-center gap-1.5 text-slate-400">
                <span className="h-2.5 w-2.5 rounded-sm border border-slate-600 bg-slate-900" />
                {isBn ? `বাকি (${totalUnanswered})` : `Unanswered (${totalUnanswered})`}
              </span>
            </div>
            <span className="text-[11px] text-slate-400">
              {isBn ? 'যেকোনো নম্বরে ট্যাপ করে যান' : 'Tap any number to jump'}
            </span>
          </div>

          <div className="mt-3 max-h-64 space-y-3 overflow-y-auto pr-1">
            {sectionRanges.map((sec) => (
              <div key={sec.code}>
                <div className="mb-1.5 flex items-center justify-between text-[11px]">
                  <span className={`font-bold ${sec.accentClass}`}>
                    {isBn ? `বিভাগ ${sec.code}` : `Section ${sec.code}`} ·{' '}
                    {isBn ? sec.shortBn : sec.shortEn} (Q{sec.startIdx + 1}–Q{sec.endIdx + 1})
                  </span>
                  <span className="font-mono-tabular text-slate-400">
                    {sec.answeredCount}/{sec.totalCount}
                  </span>
                </div>
                <div className="grid grid-cols-6 gap-1.5 sm:grid-cols-10">
                  {Array.from({ length: sec.totalCount }, (_, offset) => {
                    const qIdx = sec.startIdx + offset;
                    const isCurrent = qIdx === currentIndex;
                    const isAnswered = selections.has(qIdx);
                    const isMarked = markedForReview.has(qIdx);

                    let tileClass =
                      'border-slate-800 bg-[#080C14] text-slate-300 hover:border-slate-600';
                    if (isMarked && isAnswered) {
                      tileClass = 'border-violet-400 bg-violet-500/25 text-violet-100';
                    } else if (isMarked) {
                      tileClass = 'border-violet-400/80 bg-violet-500/15 text-violet-200';
                    } else if (isAnswered) {
                      tileClass = 'border-emerald-400/75 bg-emerald-500/20 text-emerald-100';
                    }

                    return (
                      <button
                        key={qIdx}
                        type="button"
                        onClick={() => onJumpToQuestion(qIdx)}
                        className={`relative flex h-9 items-center justify-center rounded-lg border font-mono-tabular text-xs font-bold transition-transform active:scale-95 ${tileClass} ${
                          isCurrent ? 'ring-2 ring-cyan-400 ring-offset-1 ring-offset-[#0B1220]' : ''
                        }`}
                      >
                        {qIdx + 1}
                        {isMarked && isAnswered && (
                          <span
                            aria-hidden="true"
                            className="absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full bg-emerald-400"
                          />
                        )}
                        {isMarked && !isAnswered && (
                          <Bookmark className="absolute -top-1 -right-1 h-2.5 w-2.5 fill-violet-400 text-violet-400" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
