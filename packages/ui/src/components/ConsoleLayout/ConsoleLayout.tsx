import * as React from 'react';
import { Tooltip } from '../Tooltip/Tooltip';
import { IconButton } from '../IconButton/IconButton';
import { devWarn } from '../../internal/dev';
import { cx, useCut, watchSize } from '../../internal/util';
import { tr } from '../../i18n';
import { includeIcons } from '../../icons/store';
import phCornersIn from '../../icons/ph/corners-in';
import phCornersOut from '../../icons/ph/corners-out';

includeIcons(phCornersIn, phCornersOut);

/** A card that shows only when the screen is tall enough. */
export interface ConsoleExtra {
  /** Stable key for the card. */
  id: string;
  /** Optional: also needs the layout's logical height (the screen height divided by the zoom) to be at least this
   *  many px. Without it, the card shows whenever it fits under the side cards at its own height. */
  minHeight?: number;
  /** The card: usually a Card. */
  node: React.ReactNode;
}

export interface ConsoleLayoutProps {
  /** The product or screen name, the page's only heading: 「設施監控」. */
  title: string;
  /** Right after the title: a Tag 「示範資料」 with the info icon. Same size and color as the text around it. */
  tags?: React.ReactNode;
  /** Right side, before the KPIs: one short state in plain words, 「AI 最佳化中」. Shown in body size and ink color;
   *  pass plain text, not a Badge. */
  status?: React.ReactNode;
  /** Right side: `<KpiCard size="compact" />` side by side. In the top bar they lose their card look and sit between
   *  1 px lines. */
  kpis?: React.ReactNode;
  /** Right side, after the KPIs: the time and whether it is live, 「16:24 即時」. */
  clock?: React.ReactNode;
  /** Columns of a fixed width in the top bar, so it does not move while its figures and words change (a replay). It
   *  stays on one line with the clock and the full-screen button at the right end; what is too long is cut with 「…」.
   *  `true`: 160 px for each KPI, 112 px for the clock; `{ kpi: 180, clock: 96 }` sets them. KPIs get narrower only when
   *  the screen has no room for all. No effect when stacked. Default false: as wide as the content. */
  fixedTop?: boolean | { kpi?: number; clock?: number };
  /** A 「全螢幕」 button at the right end (Fullscreen API). Default true; hidden where the browser has no full screen. */
  fullscreen?: boolean;
  /** The main view, left of the side panel; it fills its cell (pass one Card, e.g. with a ZoneMap). */
  main: React.ReactNode;
  /** The side panel, 400 px (360 px under 1280 px): cards from top to bottom (TimeControl, EventTimeline). When they
   *  do not fit, the side panel scrolls on its own; the page never does. */
  side?: React.ReactNode;
  /** The bottom row under the main view, as tall as its content: e.g. a LineChart in a Card. The main view takes the
   *  height that is left. */
  bottom?: React.ReactNode;
  /** Cards added at the end of the side panel when they fit there at their own height, in order (the first that does
   *  not fit and every one after it stay out): `[{ id, node }]`. Stacked, all of them show. */
  extras?: ConsoleExtra[];
  /** Below this width of the layout (px) everything is one scrolling column (stacked). Default 1100: narrower, the main
   *  view beside the side panel would be under 700 px wide. */
  stackedBelow?: number;
  /** 'auto' (default): stacked below `stackedBelow`. 'console': never stacked. 'stacked': always stacked. */
  mode?: 'auto' | 'console' | 'stacked';
  /** Extra class on the root element. */
  className?: string;
}

/** Design size: at this size and up the layout zooms in. */
const BASE_W = 1440;
const BASE_H = 900;
const MAX_ZOOM = 1.5;
const STACKED_BELOW = 1100;
const PHONE = 600;

const noSubscribe = () => () => {};
const fullscreenEnabled = () => typeof document !== 'undefined' && document.fullscreenEnabled === true;
const serverFalse = () => false;

/** Zoom for a screen of w × h px: 1 up to 1440 × 900, then grows with the screen, at most 1.5. */
export function consoleZoom(w: number, h: number): number {
  return Math.max(1, Math.min(MAX_ZOOM, Math.min(w / BASE_W, h / BASE_H)));
}

/** A full-screen monitoring layout: a top bar (title, tags, then status, KPIs, clock and full screen on the right),
 *  the main view with a side panel beside it and a bottom row under it, filling the screen without scrolling. From
 *  1440 × 900 up everything zooms with the screen (at most 1.5×). Phones (under 600 px) get one scrolling column. */
export function ConsoleLayout({
  title,
  tags,
  status,
  kpis,
  clock,
  fixedTop = false,
  fullscreen = true,
  main,
  side,
  bottom,
  extras,
  stackedBelow = STACKED_BELOW,
  mode = 'auto',
  className,
}: ConsoleLayoutProps) {
  const ref = React.useRef<HTMLDivElement>(null);
  const sideRef = React.useRef<HTMLElement>(null);
  const [size, setSize] = React.useState<{ w: number; h: number } | null>(null);
  const [full, setFull] = React.useState(false);
  // false on the server and the first browser render, so the markup matches; then whether full screen is allowed.
  const canFull = React.useSyncExternalStore(noSubscribe, fullscreenEnabled, serverFalse);

  React.useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    return watchSize(el, () => setSize({ w: el.clientWidth, h: el.clientHeight }));
  }, []);

  React.useEffect(() => {
    const f = () => setFull(document.fullscreenElement != null && document.fullscreenElement === ref.current);
    document.addEventListener('fullscreenchange', f);
    return () => document.removeEventListener('fullscreenchange', f);
  }, []);

  const toggleFull = () => {
    const el = ref.current;
    if (!el) return;
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
    else void el.requestFullscreen().catch(() => undefined);
  };

  const stacked = mode === 'stacked' || (mode === 'auto' && size != null && size.w < stackedBelow);
  const phone = size != null && size.w < PHONE;
  // Stacked, the column scrolls and never zooms.
  // The zoom takes at most the window's height: a layout an app lets grow with its content would otherwise zoom in on
  // its own height.
  const zoomH = size ? Math.min(size.h, (typeof window !== 'undefined' && window.innerHeight) || size.h) : 0;
  const zoom = size && !stacked ? consoleZoom(size.w, zoomH) : 1;
  const logicalH = size ? size.h / zoom : 0;
  const allowed = (extras ?? []).filter((x) => stacked || x.minHeight == null || logicalH >= x.minHeight);
  const fit = useExtrasFit(sideRef, stacked ? -1 : allowed.length, `${allowed.map((x) => x.id).join('|')}|${size?.w}|${size?.h}|${zoom}`);
  const frameStyle: React.CSSProperties | undefined =
    size && !stacked && zoom !== 1 ? ({ zoom, width: size.w / zoom, height: size.h / zoom } as React.CSSProperties) : undefined;

  const titleRef = React.useRef<HTMLHeadingElement>(null);
  const cutTitle = useCut(titleRef, title);
  const fixed = !!fixedTop && !stacked;
  const widths = typeof fixedTop === 'object' ? fixedTop : {};
  const statusText = status != null ? <span className="ui-console-status">{status}</span> : null;
  const top = (
    <header
      className={cx('ui-console-top', fixed && 'is-fixed')}
      style={fixed ? ({ '--console-kpi': `${widths.kpi ?? 160}px`, '--console-clock': `${widths.clock ?? 112}px` } as React.CSSProperties) : undefined}
    >
      <div className="ui-console-start">
        <Tooltip label={title} wrap side="bottom" describe={false} tap disabled={!cutTitle}>
          <h1 ref={titleRef} className="ui-console-title" tabIndex={cutTitle ? 0 : undefined}>
            {title}
          </h1>
        </Tooltip>
        {tags}
        {/* Fixed: on the left of the KPIs' columns, so a longer state takes room from the title and moves nothing. */}
        {fixed ? statusText : null}
      </div>
      <div className="ui-console-end">
        {fixed ? null : statusText}
        {kpis != null ? <div className="ui-console-kpis">{kpis}</div> : null}
        {clock != null ? <span className="ui-console-clock">{clock}</span> : null}
        {fullscreen && canFull && !phone ? (
          <IconButton label={full ? tr('離開全螢幕') : tr('全螢幕')} icon={full ? 'corners-in' : 'corners-out'} onClick={toggleFull} />
        ) : null}
      </div>
    </header>
  );

  return (
    <div ref={ref} className={cx('ui-console', stacked && 'is-stacked', className)}>
      <div className={cx('ui-console-frame', bottom == null && 'no-bottom')} style={frameStyle}>
        {top}
        {/* The main landmark draws no box (display: contents): the main view and the bottom row stay grid cells, and
            stacked, the whole column after the top bar is in it. */}
        <main className="ui-console-content">
          <div className="ui-console-main">{main}</div>
          {stacked ? (
            <>
              {side != null ? <div className="ui-console-cards">{side}</div> : null}
              {bottom}
              {allowed.length ? (
                <div className="ui-console-cards">
                  {allowed.map((x) => (
                    <React.Fragment key={x.id}>{x.node}</React.Fragment>
                  ))}
                </div>
              ) : null}
            </>
          ) : bottom != null ? (
            <div className="ui-console-bottom">{bottom}</div>
          ) : null}
        </main>
        {stacked ? null : (
          <aside ref={sideRef} className="ui-console-side" aria-label={tr('側欄')}>
            {side}
            {/* Each extra in a wrapper that is measured; one that does not fit is laid out out of sight, at no height,
                so it is measured again when the panel grows. */}
            {allowed.map((x, i) => {
              const out = i >= fit;
              return (
                <div key={x.id} className={cx('ui-console-extra', out && 'is-out')} data-extra="" aria-hidden={out || undefined} inert={out || undefined}>
                  {x.node}
                </div>
              );
            })}
          </aside>
        )}
      </div>
    </div>
  );
}

/** How many extras fit in the side panel under its other cards, each at its own height, in order. n is how many there
 *  are (-1: none are measured, stacked). Measured again when the panel or any card changes size. */
function useExtrasFit(sideRef: React.RefObject<HTMLElement | null>, n: number, key: string): number {
  const [fit, setFit] = React.useState(0);
  React.useLayoutEffect(() => {
    const side = sideRef.current;
    if (!side || n <= 0) return setFit(0);
    const measure = () => {
      const cs = getComputedStyle(side);
      const gap = parseFloat(cs.rowGap) || 0;
      const room = side.clientHeight - (parseFloat(cs.paddingTop) || 0) - (parseFloat(cs.paddingBottom) || 0);
      const kids = [...side.children] as HTMLElement[];
      const cards = kids.filter((k) => !k.hasAttribute('data-extra'));
      const extraEls = kids.filter((k) => k.hasAttribute('data-extra'));
      devWarn(
        cards.some((k) => k.scrollHeight > k.clientHeight + 1 && !/auto|scroll/.test(getComputedStyle(k).overflowY)),
        'ConsoleLayout',
        'a side card is shorter than its content, so the content is cut. Keep side cards at their own height: do not give them flex: 1 or min-height: 0; the side panel scrolls when they do not fit.',
      );
      let used = cards.reduce((t, k, i) => t + k.offsetHeight + (i ? gap : 0), 0);
      let count = 0;
      for (const ex of extraEls) {
        // An extra out of sight has no height of its own: its card's height counts.
        const h = ex.classList.contains('is-out') ? ((ex.firstElementChild as HTMLElement | null)?.offsetHeight ?? 0) : ex.offsetHeight;
        const need = h + (used > 0 ? gap : 0);
        if (used + need > room + 0.5) break;
        used += need;
        count++;
      }
      setFit((f) => (f === count ? f : count));
    };
    return watchSize(
      side,
      measure,
      [...side.children].flatMap((k) => (k.firstElementChild ? [k, k.firstElementChild] : [k])),
    );
  }, [sideRef, n, key]);
  return n < 0 ? 0 : fit;
}
