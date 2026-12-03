import React, { useState } from 'react';
import { AvatarFrameId, SocialAuthProvider } from '../types/game';
import { getAvatarDef } from '../utils/profile';
import { sanitizeHttpsUrl } from '../utils/security';

interface PlayerAvatarProps {
  avatarId?: string | null;
  photoUrl?: string | null;
  frameId?: AvatarFrameId;
  name?: string;
  provider?: SocialAuthProvider;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  showProviderBadge?: boolean;
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<PlayerAvatarProps['size']>, string> = {
  xs: 'h-7 w-7 rounded-lg',
  sm: 'h-9 w-9 rounded-xl',
  md: 'h-12 w-12 rounded-xl',
  lg: 'h-16 w-16 rounded-2xl',
  xl: 'h-20 w-20 rounded-2xl',
};

const AvatarGlyph: React.FC<{ id: string; accent: string; secondary: string }> = ({
  id,
  accent,
  secondary,
}) => {
  switch (id) {
    case 'cyber-fox':
      return (
        <g stroke={accent} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <path d="M12 14L19 22L24 19L29 22L36 14L34 30L24 37L14 30L12 14Z" fill={accent} fillOpacity="0.16" />
          <path d="M19 26L22 27.5M29 26L26 27.5" stroke={secondary} strokeWidth="2.4" />
          <path d="M21 32L24 34L27 32" />
        </g>
      );
    case 'neon-owl':
      return (
        <g stroke={accent} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <path d="M14 15L20 19H28L34 15V29C34 34 29.5 37 24 37C18.5 37 14 34 14 29V15Z" fill={accent} fillOpacity="0.16" />
          <circle cx="19.5" cy="25" r="3" stroke={secondary} />
          <circle cx="28.5" cy="25" r="3" stroke={secondary} />
          <path d="M24 28L22.5 31H25.5L24 28Z" fill={accent} />
        </g>
      );
    case 'laser-wolf':
      return (
        <g stroke={accent} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <path d="M13 13L20 20H28L35 13L33 28L24 37L15 28L13 13Z" fill={accent} fillOpacity="0.16" />
          <path d="M18 25L22 26M30 25L26 26" stroke={secondary} strokeWidth="2.5" />
          <path d="M20 31H28" />
        </g>
      );
    case 'quantum-cat':
      return (
        <g stroke={accent} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <path d="M14 14L20 19H28L34 14V27C34 33 29.5 36 24 36C18.5 36 14 33 14 27V14Z" fill={accent} fillOpacity="0.16" />
          <path d="M19 25.5L21 24.5M29 25.5L27 24.5" stroke={secondary} strokeWidth="2.5" />
          <path d="M11 27H15M33 27H37M12 31H16M32 31H36" strokeOpacity="0.7" />
        </g>
      );
    case 'plasma-dragon':
      return (
        <g stroke={accent} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <path d="M13 15L19 18L24 12L29 18L35 15L32 29L24 37L16 29L13 15Z" fill={accent} fillOpacity="0.18" />
          <path d="M19 24L22 26M29 24L26 26" stroke={secondary} strokeWidth="2.5" />
          <path d="M20 31L24 29L28 31" />
        </g>
      );
    case 'spark-bot':
      return (
        <g stroke={accent} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <path d="M24 11V15" stroke={secondary} />
          <circle cx="24" cy="10" r="1.5" fill={secondary} />
          <rect x="13" y="16" width="22" height="19" rx="5" fill={accent} fillOpacity="0.16" />
          <rect x="17.5" y="22" width="4" height="4" rx="1" fill={secondary} stroke="none" />
          <rect x="26.5" y="22" width="4" height="4" rx="1" fill={secondary} stroke="none" />
          <path d="M19 30H29" />
        </g>
      );
    case 'astro-knight':
      return (
        <g stroke={accent} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <path d="M15 22C15 15.5 19 12 24 12C29 12 33 15.5 33 22V31L24 37L15 31V22Z" fill={accent} fillOpacity="0.16" />
          <path d="M17 22H31L29 27H19L17 22Z" fill={secondary} fillOpacity="0.35" stroke={secondary} />
          <path d="M24 27V36" />
        </g>
      );
    case 'prism-falcon':
      return (
        <g stroke={accent} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <path d="M11 19L24 12L37 19L30 27L24 37L18 27L11 19Z" fill={accent} fillOpacity="0.18" />
          <path d="M17 21L24 25L31 21" stroke={secondary} />
          <path d="M24 25V36" />
        </g>
      );
    case 'pulse-tiger':
      return (
        <g stroke={accent} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <path d="M14 15L19 17H29L34 15L35 28L24 37L13 28L14 15Z" fill={accent} fillOpacity="0.16" />
          <path d="M24 17V22M15 22L18 23M33 22L30 23" stroke={secondary} />
          <path d="M19 26H21.5M26.5 26H29" strokeWidth="2.6" />
          <path d="M21 31L24 33L27 31" />
        </g>
      );
    case 'nova-phoenix':
      return (
        <g stroke={accent} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <path d="M11 16C15 17 18 20 20 24L24 12L28 24C30 20 33 17 37 16C35 24 31 30 24 37C17 30 13 24 11 16Z" fill={accent} fillOpacity="0.18" />
          <path d="M24 19V30" stroke={secondary} />
          <circle cx="24" cy="24" r="2.2" fill={secondary} stroke="none" />
        </g>
      );
    case 'cipher-ghost':
      return (
        <g stroke={accent} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <path d="M15 24C15 17 19 13 24 13C29 13 33 17 33 24V36L29 33L24 36L19 33L15 36V24Z" fill={accent} fillOpacity="0.16" />
          <circle cx="20.5" cy="23.5" r="2" fill={secondary} stroke="none" />
          <circle cx="27.5" cy="23.5" r="2" fill={secondary} stroke="none" />
        </g>
      );
    case 'emerald-viper':
      return (
        <g stroke={accent} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <path d="M14 21L24 12L34 21L30 33L24 37L18 33L14 21Z" fill={accent} fillOpacity="0.2" />
          <path d="M19 22L22 25M29 22L26 25" stroke={secondary} strokeWidth="2.6" />
          <path d="M21 31L22.5 34M27 31L25.5 34" stroke={secondary} />
        </g>
      );
    case 'cyber-samurai':
      return (
        <g stroke={accent} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <path d="M12 18L24 11L36 18L33 24H15L12 18Z" fill={accent} fillOpacity="0.2" />
          <path d="M15 24V31L24 37L33 31V24" fill={accent} fillOpacity="0.12" />
          <path d="M19 27H29" stroke={secondary} strokeWidth="2.6" />
          <path d="M18 14L24 18L30 14" stroke={secondary} />
        </g>
      );
    case 'apex-crown':
    default:
      return (
        <g stroke={accent} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <path d="M12 31L15 17L21 23L24 14L27 23L33 17L36 31H12Z" fill={accent} fillOpacity="0.2" />
          <path d="M14 35H34" stroke={secondary} strokeWidth="2.5" />
          <circle cx="24" cy="26" r="2" fill={secondary} stroke="none" />
        </g>
      );
  }
};

export const PlayerAvatar: React.FC<PlayerAvatarProps> = ({
  avatarId,
  photoUrl,
  frameId = 'default',
  name,
  provider,
  size = 'md',
  showProviderBadge = false,
  className = '',
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const def = getAvatarDef(avatarId);
  const safePhotoUrl = sanitizeHttpsUrl(photoUrl);
  const showPhoto = Boolean(safePhotoUrl && !imgFailed);

  const isGoldFrame = frameId === 'glowing-gold';
  const isPlasmaFrame = frameId === 'animated-plasma';
  const isCrownFrame = frameId === 'grandmaster-crown';

  const frameBorderStyle: React.CSSProperties = isGoldFrame
    ? {
        backgroundColor: def.bgHex,
        border: '2px solid #FACC15',
        boxShadow: '0 0 18px rgba(250, 204, 21, 0.55), inset 0 0 10px rgba(250, 204, 21, 0.22)',
      }
    : isCrownFrame
      ? {
          backgroundColor: def.bgHex,
          border: '2px solid #C084FC',
          boxShadow: '0 0 22px rgba(192, 132, 252, 0.55), 0 0 0 2px rgba(250, 204, 21, 0.35)',
        }
      : isPlasmaFrame
        ? {
            backgroundColor: def.bgHex,
            boxShadow: '0 0 20px rgba(56, 189, 248, 0.45)',
          }
        : {
            backgroundColor: def.bgHex,
            border: `1.5px solid ${def.accentHex}70`,
            boxShadow: `0 0 18px ${def.accentHex}24`,
          };

  return (
    <div
      className={`relative inline-flex shrink-0 items-center justify-center ${SIZE_CLASSES[size]} ${className}`}
      style={frameBorderStyle}
    >
      {/* Animated Plasma Rotating Neon Ring (Level 8 Reward) */}
      {isPlasmaFrame && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-[2.5px] overflow-hidden rounded-[inherit]"
        >
          <div
            className="animate-lumen-plasma absolute -inset-4"
            style={{
              background:
                'conic-gradient(from 0deg, #22D3EE, #A855F7, #F43F5E, #34D399, #22D3EE)',
            }}
          />
          <div
            className="absolute inset-[2.5px] rounded-[inherit]"
            style={{ backgroundColor: def.bgHex }}
          />
        </div>
      )}

      {/* Avatar Visual Layer */}
      <div className="relative z-10 flex h-full w-full items-center justify-center overflow-hidden rounded-[inherit]">
        {showPhoto && safePhotoUrl ? (
          <img
            src={safePhotoUrl}
            alt={name || def.nameEn}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover"
          />
        ) : (
          <svg viewBox="0 0 48 48" className="h-full w-full" aria-hidden="true">
            <AvatarGlyph id={def.id} accent={def.accentHex} secondary={def.secondaryHex} />
          </svg>
        )}
      </div>

      {/* Lumen Grandmaster Crown Badge Crest (Level 10+ Reward) */}
      {isCrownFrame && (
        <span
          aria-label="Lumen Grandmaster Crown"
          className={`pointer-events-none absolute z-20 flex items-center justify-center rounded-full border border-amber-300 bg-[#1B1033] text-amber-300 shadow-[0_0_12px_rgba(250,204,21,0.6)] ${
            size === 'xs'
              ? '-top-2 left-1/2 h-4 w-4 -translate-x-1/2'
              : size === 'sm'
                ? '-top-2.5 left-1/2 h-4.5 w-4.5 -translate-x-1/2'
                : '-top-3 left-1/2 h-6 w-6 -translate-x-1/2'
          }`}
        >
          <svg viewBox="0 0 20 20" className="h-3/4 w-3/4" fill="currentColor" aria-hidden="true">
            <path d="M3 14L4.5 6.5L8.2 10L10 5L11.8 10L15.5 6.5L17 14H3ZM4 16H16V17.5H4V16Z" />
          </svg>
        </span>
      )}

      {showProviderBadge && provider && provider !== 'guest' && (
        <span
          aria-label={provider === 'google' ? 'Google linked' : 'Facebook linked'}
          className={`absolute -right-1 -bottom-1 z-20 flex h-4.5 w-4.5 items-center justify-center rounded-full border border-[#080C14] text-[10px] font-extrabold shadow-sm ${
            provider === 'google'
              ? 'bg-white text-slate-900'
              : 'bg-[#1877F2] text-white'
          }`}
        >
          {provider === 'google' ? 'G' : 'f'}
        </span>
      )}
    </div>
  );
};
