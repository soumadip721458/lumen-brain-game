import React from 'react';
import { GameId } from '../types/game';

export const LumenLogoMark: React.FC<{ className?: string }> = ({ className = 'w-7 h-7' }) => {
  const uid = React.useId().replace(/:/g, '');
  const borderGradId = `lumenBorderGrad-${uid}`;
  const outerGradId = `lumenOuterGrad-${uid}`;
  const coreGradId = `lumenCoreGrad-${uid}`;

  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect
        x="2"
        y="2"
        width="32"
        height="32"
        rx="8.5"
        stroke={`url(#${borderGradId})`}
        strokeWidth="1.5"
        fill="#080C14"
      />
      <path
        d="M18 6.8L29.2 18L18 29.2L6.8 18L18 6.8Z"
        stroke={`url(#${outerGradId})`}
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
      <path
        d="M18 11.8L24.2 18L18 24.2L11.8 18L18 11.8Z"
        fill={`url(#${coreGradId})`}
        stroke="#E0E7FF"
        strokeOpacity="0.65"
        strokeWidth="0.8"
      />
      <path
        d="M18 14.3L19.1 16.9L21.7 18L19.1 19.1L18 21.7L16.9 19.1L14.3 18L16.9 16.9L18 14.3Z"
        fill="#F8FAFC"
      />
      <defs>
        <linearGradient id={borderGradId} x1="2" y1="2" x2="34" y2="34" gradientUnits="userSpaceOnUse">
          <stop stopColor="#22D3EE" stopOpacity="0.7" />
          <stop offset="0.5" stopColor="#6366F1" stopOpacity="0.6" />
          <stop offset="1" stopColor="#8B5CF6" stopOpacity="0.65" />
        </linearGradient>
        <linearGradient id={outerGradId} x1="7" y1="7" x2="29" y2="29" gradientUnits="userSpaceOnUse">
          <stop stopColor="#22D3EE" />
          <stop offset="0.55" stopColor="#6366F1" />
          <stop offset="1" stopColor="#38BDF8" />
        </linearGradient>
        <linearGradient id={coreGradId} x1="12" y1="12" x2="24" y2="24" gradientUnits="userSpaceOnUse">
          <stop stopColor="#A855F7" />
          <stop offset="1" stopColor="#6366F1" />
        </linearGradient>
      </defs>
    </svg>
  );
};

export const LumenHeroLockup: React.FC = () => (
  <div className="flex items-center gap-3.5">
    <LumenLogoMark className="w-10 h-10 shrink-0" />
    <svg
      viewBox="0 0 180 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="h-9 w-auto"
      role="img"
      aria-label="Lumen"
    >
      <text
        x="0"
        y="30"
        fill="#F8FAFC"
        fontFamily="Plus Jakarta Sans, sans-serif"
        fontWeight="700"
        fontSize="31"
        letterSpacing="-0.03em"
      >
        Lumen
      </text>
      <line
        x1="108"
        y1="29"
        x2="146"
        y2="29"
        stroke="url(#lumenUnderline)"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <defs>
        <linearGradient id="lumenUnderline" x1="108" y1="29" x2="146" y2="29" gradientUnits="userSpaceOnUse">
          <stop stopColor="#22D3EE" />
          <stop offset="0.6" stopColor="#10B981" />
          <stop offset="1" stopColor="#F59E0B" />
        </linearGradient>
      </defs>
    </svg>
  </div>
);

export const GameGlyph: React.FC<{ gameId: GameId; className?: string }> = ({
  gameId,
  className = 'w-11 h-11',
}) => {
  switch (gameId) {
    case 'pattern-matrix':
      return (
        <svg viewBox="0 0 44 44" fill="none" className={className} aria-hidden="true">
          <rect x="4" y="4" width="10" height="10" rx="2.5" fill="#1E293B" stroke="#334155" strokeWidth="1" />
          <rect x="17" y="4" width="10" height="10" rx="2.5" fill="#22D3EE" fillOpacity="0.88" />
          <rect x="30" y="4" width="10" height="10" rx="2.5" fill="#1E293B" stroke="#334155" strokeWidth="1" />
          <rect x="4" y="17" width="10" height="10" rx="2.5" fill="#22D3EE" fillOpacity="0.88" />
          <rect x="17" y="17" width="10" height="10" rx="2.5" fill="#1E293B" stroke="#334155" strokeWidth="1" />
          <rect x="30" y="17" width="10" height="10" rx="2.5" fill="#22D3EE" fillOpacity="0.45" />
          <rect x="4" y="30" width="10" height="10" rx="2.5" fill="#1E293B" stroke="#334155" strokeWidth="1" />
          <rect x="17" y="30" width="10" height="10" rx="2.5" fill="#1E293B" stroke="#334155" strokeWidth="1" />
          <rect x="30" y="30" width="10" height="10" rx="2.5" fill="#22D3EE" fillOpacity="0.88" />
        </svg>
      );
    case 'stroop-reflex':
      return (
        <svg viewBox="0 0 44 44" fill="none" className={className} aria-hidden="true">
          <circle cx="16" cy="17" r="9.5" stroke="#10B981" strokeWidth="2.2" fill="#10B981" fillOpacity="0.14" />
          <circle cx="28" cy="17" r="9.5" stroke="#FB7185" strokeWidth="2.2" fill="#FB7185" fillOpacity="0.12" />
          <circle cx="22" cy="27.5" r="9.5" stroke="#FBBF24" strokeWidth="2.2" fill="#FBBF24" fillOpacity="0.12" />
        </svg>
      );
    case 'quick-math':
      return (
        <svg viewBox="0 0 44 44" fill="none" className={className} aria-hidden="true">
          <rect x="4" y="4" width="16" height="16" rx="4" fill="#1E293B" stroke="#F59E0B" strokeOpacity="0.45" />
          <path d="M12 8.5V15.5M8.5 12H15.5" stroke="#F59E0B" strokeWidth="2" strokeLinecap="round" />
          <rect x="24" y="4" width="16" height="16" rx="4" fill="#1E293B" stroke="#334155" />
          <path d="M28.5 12H35.5" stroke="#94A3B8" strokeWidth="2" strokeLinecap="round" />
          <rect x="4" y="24" width="16" height="16" rx="4" fill="#1E293B" stroke="#334155" />
          <path d="M9.5 29.5L14.5 34.5M14.5 29.5L9.5 34.5" stroke="#94A3B8" strokeWidth="2" strokeLinecap="round" />
          <rect x="24" y="24" width="16" height="16" rx="4" fill="#F59E0B" fillOpacity="0.18" stroke="#F59E0B" strokeOpacity="0.7" />
          <path d="M28.5 32H35.5" stroke="#FBBF24" strokeWidth="2" strokeLinecap="round" />
          <circle cx="32" cy="28.5" r="1.2" fill="#FBBF24" />
          <circle cx="32" cy="35.5" r="1.2" fill="#FBBF24" />
        </svg>
      );
    case 'sequence-trail':
      return (
        <svg viewBox="0 0 44 44" fill="none" className={className} aria-hidden="true">
          <path
            d="M11 33L18 14L33 26L34 10"
            stroke="#38BDF8"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray="3 3"
          />
          <circle cx="11" cy="33" r="5" fill="#0F172A" stroke="#22D3EE" strokeWidth="2" />
          <circle cx="18" cy="14" r="5" fill="#0F172A" stroke="#38BDF8" strokeWidth="2" />
          <circle cx="33" cy="26" r="5" fill="#0F172A" stroke="#10B981" strokeWidth="2" />
          <circle cx="34" cy="10" r="4" fill="#38BDF8" />
        </svg>
      );
    case 'dual-n-back':
      return (
        <svg viewBox="0 0 44 44" fill="none" className={className} aria-hidden="true">
          <rect x="5" y="13" width="18" height="18" rx="4" fill="#1E293B" stroke="#475569" strokeWidth="1.4" />
          <rect x="13" y="9" width="18" height="18" rx="4" fill="#151D30" stroke="#A78BFA" strokeOpacity="0.55" strokeWidth="1.4" />
          <rect x="21" y="5" width="18" height="18" rx="4" fill="#A78BFA" fillOpacity="0.22" stroke="#A78BFA" strokeWidth="1.8" />
          <path d="M27.5 14L29.5 16L33.5 12" stroke="#DDD6FE" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'logic-deductor':
      return (
        <svg viewBox="0 0 44 44" fill="none" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="5.5" stroke="#2DD4BF" strokeWidth="2" fill="#2DD4BF" fillOpacity="0.18" />
          <rect x="26.5" y="6.5" width="11" height="11" rx="2.5" stroke="#475569" strokeWidth="1.8" fill="#1E293B" />
          <polygon points="22,24 30,37 14,37" stroke="#2DD4BF" strokeWidth="2" fill="#134E4A" fillOpacity="0.35" strokeLinejoin="round" />
          <path d="M17.5 12H26.5M14.5 17L19 25" stroke="#64748B" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    case 'odd-one-out':
      return (
        <svg viewBox="0 0 44 44" fill="none" className={className} aria-hidden="true">
          <rect x="5" y="5" width="15" height="15" rx="3.5" fill="#1E293B" stroke="#334155" strokeWidth="1.2" />
          <path d="M10 15L12.5 10L15 15" stroke="#94A3B8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="24" y="5" width="15" height="15" rx="3.5" fill="#1E293B" stroke="#334155" strokeWidth="1.2" />
          <path d="M29 15L31.5 10L34 15" stroke="#94A3B8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="5" y="24" width="15" height="15" rx="3.5" fill="#1E293B" stroke="#334155" strokeWidth="1.2" />
          <path d="M10 34L12.5 29L15 34" stroke="#94A3B8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="24" y="24" width="15" height="15" rx="3.5" fill="#FB7185" fillOpacity="0.18" stroke="#FB7185" strokeWidth="1.6" />
          <path d="M29 29L31.5 34L34 29" stroke="#FB7185" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'chimp-grid':
      return (
        <svg viewBox="0 0 44 44" fill="none" className={className} aria-hidden="true">
          <rect x="4" y="4" width="16" height="16" rx="4" fill="#10B981" fillOpacity="0.2" stroke="#34D399" strokeWidth="1.6" />
          <text
            x="12"
            y="16"
            textAnchor="middle"
            fill="#A7F3D0"
            fontFamily="JetBrains Mono, monospace"
            fontWeight="700"
            fontSize="11.5"
          >
            1
          </text>
          <rect x="24" y="4" width="16" height="16" rx="4" fill="#34D399" fillOpacity="0.88" />
          <rect x="30.2" y="10.2" width="3.6" height="3.6" rx="0.8" transform="rotate(45 32 12)" fill="#052E16" fillOpacity="0.55" />
          <rect x="4" y="24" width="16" height="16" rx="4" fill="#1E293B" stroke="#334155" strokeWidth="1.2" />
          <rect x="24" y="24" width="16" height="16" rx="4" fill="#22D3EE" fillOpacity="0.82" />
          <rect x="30.2" y="30.2" width="3.6" height="3.6" rx="0.8" transform="rotate(45 32 32)" fill="#083344" fillOpacity="0.55" />
        </svg>
      );
    case 'laser-bounce':
      return (
        <svg viewBox="0 0 44 44" fill="none" className={className} aria-hidden="true">
          <rect x="4" y="4" width="36" height="36" rx="8" fill="#0F172A" stroke="#1E293B" strokeWidth="1.2" />
          {/* Glowing bounced laser path */}
          <path
            d="M11 31H31V13"
            stroke="#22D3EE"
            strokeOpacity="0.32"
            strokeWidth="5.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M11 31H31V13"
            stroke="#67E8F9"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* 45-degree mirror blade at corner (31,31) */}
          <line x1="26" y1="36" x2="36" y2="26" stroke="#F8FAFC" strokeWidth="2.6" strokeLinecap="round" />
          {/* Reflection spark */}
          <circle cx="31" cy="31" r="2.2" fill="#FFFFFF" />
          {/* Emitter node */}
          <rect x="7" y="27" width="8" height="8" rx="2.2" fill="#083344" stroke="#22D3EE" strokeWidth="1.5" />
          {/* Target Core */}
          <circle cx="31" cy="12" r="4.8" fill="#34D399" fillOpacity="0.22" stroke="#34D399" strokeWidth="1.8" />
          <circle cx="31" cy="12" r="1.8" fill="#A7F3D0" />
        </svg>
      );
  }
};
