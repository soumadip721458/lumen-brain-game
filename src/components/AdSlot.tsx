import React, { useEffect, useRef, useState } from 'react';
import { useLanguage } from '../context/LanguageContext';

/**
 * ============================================================================
 * LUMEN AD BANNER CONFIGURATION (ONE-PLACE SETUP)
 * ============================================================================
 * Paste your real Adsterra, Monetag, or Google AdSense banner HTML/JS snippet
 * inside the backticks below. Leave empty ('') to show the default placeholder.
 *
 * Tips for zero layout shift:
 * - Mobile screens (< 640px) reserve a fixed 320x50 container.
 * - Desktop screens (>= 640px) reserve a fixed 728x50 container.
 * - Global Popunder / Social Bar / AdSense loader scripts go in index.html <head>.
 * ============================================================================
 */
export const AD_BANNER_CONFIG = {
  /**
   * Primary Banner Ad Snippet (Desktop 728x50 or Responsive AdSense / Monetag / Adsterra).
   *
   * Example — Adsterra Banner:
   * `<script type="text/javascript">
   *   atOptions = {
   *     'key': 'YOUR_ADSTERRA_KEY',
   *     'format': 'iframe',
   *     'height': 50,
   *     'width': 320,
   *     'params': {}
   *   };
   * </script>
   * <script type="text/javascript" src="https://www.highperformanceformat.com/YOUR_ADSTERRA_KEY/invoke.js"></script>`
   *
   * Example — Google AdSense Display Unit (also add adsbygoogle.js in index.html <head>):
   * `<ins class="adsbygoogle"
   *   style="display:inline-block;width:320px;height:50px"
   *   data-ad-client="ca-pub-XXXXXXXXXXXXXXXX"
   *   data-ad-slot="XXXXXXXXXX"></ins>
   * <script>(adsbygoogle = window.adsbygoogle || []).push({});</script>`
   *
   * Example — Monetag Banner:
   * `<script async src="https://your-monetag-domain.com/tag.min.js" data-zone="XXXXXXX"></script>`
   */
  bannerHtml: `<script>
  atOptions = {
    'key' : 'aadbdd7364e10dc4ff16fc9d1a4bbfac',
    'format' : 'iframe',
    'height' : 50,
    'width' : 320,
    'params' : {}
  };
</script>
<script data-cfasync="false" src="https://bicea.org/22/aadbdd7364e10dc4ff16fc9d1a4bbfac"></script>`,

  /**
   * Optional Mobile-Only Banner Snippet (320x50 for screens < 640px).
   * If left empty, automatically uses `bannerHtml` on both mobile and desktop.
   */
  mobileBannerHtml: ``,
} as const;

interface AdSlotProps {
  /** DOM id of the ad container (defaults to "ad-banner-slot"). */
  id?: string;
  /** Optional override for the primary/desktop ad HTML/JS snippet. */
  html?: string;
  /** Optional override for the mobile (< 640px) ad HTML/JS snippet. */
  mobileHtml?: string;
  /** Optional slot metadata attribute for ad targeting or debugging. */
  slotName?: string;
  /** Fixed height preset in pixels to guarantee zero layout shift (default: 50). */
  height?: 50 | 60 | 90;
}

const HEIGHT_CLASS_MAP: Record<50 | 60 | 90, string> = {
  50: 'h-[50px] min-h-[50px]',
  60: 'h-[60px] min-h-[60px]',
  90: 'h-[90px] min-h-[90px]',
};

const ALLOWED_CONTAINER_TAGS = new Set(['ins', 'div', 'span', 'a', 'img', 'iframe']);

const SAFE_SCRIPT_ATTRS = new Set([
  'type',
  'async',
  'defer',
  'crossorigin',
  'referrerpolicy',
  'id',
  'nonce',
]);

const SAFE_ELEMENT_ATTRS = new Set([
  'id',
  'class',
  'style',
  'width',
  'height',
  'title',
  'alt',
  'loading',
  'scrolling',
  'frameborder',
  'allowtransparency',
  'referrerpolicy',
  'sandbox',
  'target',
  'rel',
]);

/**
 * Validates that external script/frame/link URLs use HTTPS (or protocol-relative //),
 * blocking javascript:, data:, vbscript:, and mixed-content http: schemes.
 */
function isSafeHttpsUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;
  try {
    const resolved = new URL(trimmed, 'https://ad-url-check.invalid');
    return resolved.protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * Safely clones a parsed DOM node into a live executable DOM node for developer-configured
 * ad snippets (Adsterra / Monetag / AdSense), recreating <script> elements so the browser
 * executes them properly inside React while rejecting unsafe URLs and inline event handlers.
 */
function buildExecutableAdNode(node: ChildNode): Node | null {
  if (node.nodeType === Node.TEXT_NODE) {
    const text = node.textContent ?? '';
    return text.trim() ? document.createTextNode(text) : null;
  }

  if (node.nodeType !== Node.ELEMENT_NODE) {
    return null;
  }

  const sourceEl = node as HTMLElement;
  const tagName = sourceEl.tagName.toLowerCase();

  if (tagName === 'script') {
    const scriptEl = document.createElement('script');
    const src = sourceEl.getAttribute('src');

    if (src) {
      if (!isSafeHttpsUrl(src)) {
        return null;
      }
      scriptEl.src = src.trim();
      // Preserve sequential order for multi-script ad tags unless async is explicitly specified
      scriptEl.async = sourceEl.hasAttribute('async');
    }

    for (const attr of Array.from(sourceEl.attributes)) {
      const name = attr.name.toLowerCase();
      if (name === 'src' || name.startsWith('on')) continue;
      if (SAFE_SCRIPT_ATTRS.has(name) || name.startsWith('data-')) {
        scriptEl.setAttribute(name, attr.value);
      }
    }

    if (!src && sourceEl.textContent) {
      scriptEl.textContent = sourceEl.textContent;
    }

    return scriptEl;
  }

  if (!ALLOWED_CONTAINER_TAGS.has(tagName)) {
    return null;
  }

  const cloneEl = document.createElement(tagName);
  for (const attr of Array.from(sourceEl.attributes)) {
    const name = attr.name.toLowerCase();
    if (name.startsWith('on')) continue;

    if (name === 'src' || name === 'href') {
      if (isSafeHttpsUrl(attr.value)) {
        cloneEl.setAttribute(name, attr.value.trim());
      }
      continue;
    }

    if (SAFE_ELEMENT_ATTRS.has(name) || name.startsWith('data-')) {
      cloneEl.setAttribute(name, attr.value);
    }
  }

  if (tagName === 'a') {
    cloneEl.setAttribute('rel', 'noopener noreferrer sponsored');
    if (!cloneEl.getAttribute('target')) {
      cloneEl.setAttribute('target', '_blank');
    }
  }

  if (tagName === 'iframe') {
    if (!cloneEl.getAttribute('sandbox')) {
      cloneEl.setAttribute(
        'sandbox',
        'allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox'
      );
    }
    cloneEl.setAttribute('referrerpolicy', 'no-referrer-when-downgrade');
    cloneEl.setAttribute('loading', 'lazy');
  }

  for (const child of Array.from(sourceEl.childNodes)) {
    const builtChild = buildExecutableAdNode(child);
    if (builtChild) {
      cloneEl.appendChild(builtChild);
    }
  }

  return cloneEl;
}

export function hasConfiguredBannerAd(): boolean {
  return Boolean(
    AD_BANNER_CONFIG.bannerHtml.trim() || AD_BANNER_CONFIG.mobileBannerHtml.trim()
  );
}

export const AdSlot: React.FC<AdSlotProps> = ({
  id = 'ad-banner-slot',
  html = AD_BANNER_CONFIG.bannerHtml,
  mobileHtml = AD_BANNER_CONFIG.mobileBannerHtml,
  slotName = 'bottom-banner',
  height = 50,
}) => {
  const { lang } = useLanguage();
  const isBn = lang === 'bn';
  const mountRef = useRef<HTMLDivElement | null>(null);

  const [isMobileViewport, setIsMobileViewport] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.matchMedia('(max-width: 639px)').matches : false
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(max-width: 639px)');
    const handleChange = (e: MediaQueryListEvent) => setIsMobileViewport(e.matches);
    setIsMobileViewport(mq.matches);
    mq.addEventListener('change', handleChange);
    return () => mq.removeEventListener('change', handleChange);
  }, []);

  const activeSnippet = (isMobileViewport && mobileHtml.trim() ? mobileHtml : html).trim();
  const hasConfiguredAd = activeSnippet.length > 0;
  const heightClass = HEIGHT_CLASS_MAP[height];

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    container.replaceChildren();
    if (!activeSnippet) return;

    const parser = new DOMParser();
    const parsedDoc = parser.parseFromString(activeSnippet, 'text/html');
    const nodes = [
      ...Array.from(parsedDoc.head.childNodes),
      ...Array.from(parsedDoc.body.childNodes),
    ];

    const fragment = document.createDocumentFragment();
    for (const node of nodes) {
      const built = buildExecutableAdNode(node);
      if (built) {
        fragment.appendChild(built);
      }
    }

    container.appendChild(fragment);

    // Harden dynamically injected ad iframes (sandbox, referrerPolicy, and block cleartext http://)
    const hardenInjectedFrames = () => {
      const frames = container.querySelectorAll('iframe');
      frames.forEach((frame) => {
        const frameSrc = frame.getAttribute('src');
        if (frameSrc && frameSrc.trim().toLowerCase().startsWith('http://')) {
          frame.remove();
          return;
        }
        if (!frame.getAttribute('sandbox')) {
          frame.setAttribute(
            'sandbox',
            'allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox'
          );
        }
        if (!frame.getAttribute('referrerpolicy')) {
          frame.setAttribute('referrerpolicy', 'no-referrer-when-downgrade');
        }
      });
    };

    hardenInjectedFrames();
    const observer = new MutationObserver(() => hardenInjectedFrames());
    observer.observe(container, { childList: true, subtree: true });

    return () => {
      observer.disconnect();
      container.replaceChildren();
    };
  }, [activeSnippet]);

  if (!hasConfiguredAd) {
    return (
      <div
        id={id}
        data-ad-slot={slotName}
        data-ad-configured="false"
        className="hidden"
        aria-hidden="true"
      />
    );
  }

  return (
    <div
      id={id}
      data-ad-slot={slotName}
      data-ad-configured="true"
      className={`relative flex w-full max-w-[320px] items-center justify-center overflow-hidden rounded-lg border border-slate-800/80 bg-[#0B1220] px-0 sm:max-w-[728px] sm:justify-between sm:gap-2.5 sm:px-3.5 ${heightClass}`}
    >
      <span className="hidden shrink-0 text-[10px] font-semibold uppercase tracking-wider text-slate-400 sm:inline">
        {isBn ? 'বিজ্ঞাপন' : 'Advertisement'}
      </span>

      {/* Live script mount target (full 320x50 unclipped on mobile, centered on desktop) */}
      <div
        ref={mountRef}
        className="flex h-full min-w-0 flex-1 items-center justify-center overflow-hidden"
      />
    </div>
  );
};
