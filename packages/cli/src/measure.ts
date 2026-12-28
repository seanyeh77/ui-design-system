/* Runs inside the page (Playwright serializes this function): everything it needs is defined inside it. */
export interface Findings {
  overflow: string[];
  small: string[];
  inline: string[];
  nested: string[];
  markdown: string[];
  native: string[];
  wrapped: string[];
  /** Touch areas (::before / ::after) larger than their own control: on a static element they size against an ancestor. */
  escaped: string[];
  /** One row of a toolbar whose controls differ in height by more than 1 px. */
  mixed: string[];
  /** A status Badge with a shadow inside a table row or a card. */
  raised: string[];
  /** Page CSS outside any cascade layer, on element or universal selectors (resets, starter CSS), that overrides a declaration of a component. */
  unlayered: string[];
  /** Whether the page has <meta name="viewport">: without it a phone lays the page out 980 px wide. */
  viewportMeta: boolean;
  /** Interface text cut off by overflow: hidden or an ellipsis, with no tooltip or title giving the full text. */
  truncated: string[];
  /** Text that lies outside the box of its card (an axis label drawn past the edge), shown over it or clipped away. */
  outside: string[];
  /** Targets under 24 x 24 px whose 24 px circle meets another target (WCAG 2.2, 2.5.8): the desktop minimum. */
  small24: string[];
  /** Fields side by side in one form row (a FormGrid row, a flex row of fields) whose controls differ in height by more than 1 px. */
  formMixed: string[];
  /** Paragraphs of two or more lines set in text-align: center (reported by the caller at 390 px only). */
  centered: string[];
  /** An AppShell page whose document scrolls as well as its own main area: scrollHeight against the window height. */
  docScroll: string;
  /** Vertical gaps between neighbouring blocks (cards, KPIs, alerts, settings sections) in one column, when a page has
   *  more than one: each distinct gap in px with how often it occurs and one example. Empty when they are all equal. */
  blockGaps: string[];
  /** Buttons that end the cards of one row at different heights. */
  cardButtons: string[];
  /** Figures side by side that each have a line of their own above them, with a gap between the lines. */
  brokenLines: string[];
  /** Characters a word, a figure, ASCII punctuation or an icon can stand in for (guidelines: no special characters):
   *  ⚠ ▲ ▼ → ≤ × ± ・ · — – … § ✓ and emoji, in shown text and in names (aria-label, title). */
  special: string[];
  /** The first screen's share covered by content (the blocks that hold text, numbers, charts, images and controls),
   *  against margins, padding and gaps: percent, and the tallest empty bands. Null outside a page frame (AppShell,
   *  ConsoleLayout) and when the content does not fill the first screen. */
  contentShare: { pct: number; height: number; gaps: string[] } | null;
}

export function measure(): Findings {
  const out: Findings = {
    overflow: [],
    small: [],
    inline: [],
    nested: [],
    markdown: [],
    native: [],
    wrapped: [],
    escaped: [],
    mixed: [],
    raised: [],
    unlayered: [],
    viewportMeta: !!document.querySelector('meta[name="viewport" i]'),
    truncated: [],
    outside: [],
    small24: [],
    formMixed: [],
    centered: [],
    docScroll: '',
    blockGaps: [],
    cardButtons: [],
    brokenLines: [],
    special: [],
    contentShare: null,
  };
  const describe = (el: Element) => {
    let s = el.tagName.toLowerCase();
    const cls = [...el.classList].filter((c) => c.startsWith('ui-')).slice(0, 2);
    if (cls.length) s += '.' + cls.join('.');
    const label = el.getAttribute('aria-label') || (el.textContent || '').trim();
    if (label) s += ' "' + label.slice(0, 24) + '"';
    return s;
  };
  const isInline = (el: Element, cs: CSSStyleDeclaration) => {
    if (!cs.display.startsWith('inline')) return false;
    const p = el.parentElement;
    return !!p && [...p.childNodes].some((n) => n.nodeType === 3 && !!n.textContent?.trim());
  };
  // Text only for screen readers: a 1 px box, or clipped away (clip: rect(0 0 0 0), clip-path: inset(50%)).
  const srOnly = (el: Element, cs = getComputedStyle(el)) => {
    const r = el.getBoundingClientRect();
    return (r.width <= 1 && r.height <= 1) || /rect\(0(px)?,? 0(px)?,? 0(px)?,? 0(px)?\)/.test(cs.clip) || cs.clipPath === 'inset(50%)';
  };
  const visible = (el: Element) => {
    const cs = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    return cs.visibility !== 'hidden' && cs.display !== 'none' && r.width > 0 && r.height > 0 && !srOnly(el, cs);
  };

  // 1. Horizontal overflow (checked at 390 px by the caller).
  const vw = document.documentElement.clientWidth;
  if (document.documentElement.scrollWidth > vw + 1) {
    for (const el of document.body.querySelectorAll('*')) {
      const r = el.getBoundingClientRect();
      if (r.width && r.right > vw + 1 && getComputedStyle(el).position !== 'fixed') {
        const parent = el.parentElement?.getBoundingClientRect();
        if (!parent || parent.right <= vw + 1) out.overflow.push(`${describe(el)} right ${Math.round(r.right)} px`);
      }
      if (out.overflow.length >= 8) break;
    }
    if (!out.overflow.length) out.overflow.push(`page scrollWidth ${document.documentElement.scrollWidth} px`);
  }

  // 2. Touch targets under 48 px. A target counts a larger hit area drawn by ::before or ::after. Text fields need 40 px
  // (control-height, the height of the buttons beside them): an input cannot carry a pseudo-element.
  // Links and buttons inside a line of text are exempt (WCAG 2.2, 2.5.8 inline exception) and listed apart.
  const sel =
    'a[href], button, input:not([type=hidden]), select, textarea, summary, [role=button], [role=tab], [role=switch], [role=checkbox], [role=radio], [role=option], [role=menuitem], [role=link], [tabindex]:not([tabindex="-1"])';
  const control = sel.replace(', [tabindex]:not([tabindex="-1"])', '') + ', [role=slider], [role=separator], [role=combobox], [role=treeitem]';
  // A link whose whole row or card opens it too (DataTable's a.ui-dt-rowlink, a card that is clickable as a whole): the
  // row is the touch target. An ancestor up to the row or card that shows a pointer and is at least 48 px tall counts.
  const wholeRow = (el: Element) => {
    if (el.matches('.ui-dt-rowlink')) return true;
    if (!el.matches('a[href]')) return false;
    for (let a = el.parentElement; a && a !== document.body; a = a.parentElement) {
      if (getComputedStyle(a).cursor === 'pointer' && a.getBoundingClientRect().height >= 47.5) return true;
      if (a.matches('tr, [role=row], li, [role=listitem], .ui-card, article')) break;
    }
    return false;
  };
  // Every target's box, for the 24 px spacing check below.
  const targets: { el: HTMLElement; r: DOMRect; w: number; h: number; inline: boolean }[] = [];
  // In a line of text (a link in a sentence, a code reference in a list item, anything in Markdown content) a target's
  // size is set by the line height: WCAG 2.5.8 exempts it.
  const inText = (el: Element, cs: CSSStyleDeclaration) => isInline(el, cs) || cs.display === 'inline' || !!el.closest('.ui-md');
  // A term in a sentence (Term variant="inline", or the default Term beside text) is exempt like a link in a sentence,
  // also when the text around it sits in sibling elements rather than in the term's own parent.
  const inSentence = (el: Element, cs: CSSStyleDeclaration) => isInline(el, cs) || el.matches('.ui-term.is-word, .ui-term.is-inline');
  for (const el of new Set(document.querySelectorAll<HTMLElement>(sel))) {
    if (el.closest('[aria-hidden="true"], [inert]')) continue;
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || cs.display === 'none' || cs.pointerEvents === 'none') continue;
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height || srOnly(el, cs)) continue;
    // A region focusable only so the keyboard can scroll it (a code block, pre.ui-cv-body; a Markdown table,
    // .ui-md-table-wrap; any scroll box with tabindex="0"): content, not a control. Tapping it does nothing, and a
    // finger scrolls it anyway. Only an element with no control tag or widget role counts.
    if (!el.matches(control) && /auto|scroll/.test(cs.overflowX + ' ' + cs.overflowY)) continue;
    const input = el as HTMLInputElement;
    if ((input.type === 'checkbox' || input.type === 'radio') && el.closest('label')) continue;
    // An input inside a field box that focuses it on click uses the box as target.
    const box = el.tagName === 'INPUT' && el.closest('.ui-pwfield, .ui-datefield, .ui-ms, .ui-searchfield');
    if (box) {
      const br = box.getBoundingClientRect();
      if (br.height >= 39.5 && br.width >= 47.5) continue;
    }
    const typed = el.tagName === 'TEXTAREA' || (el.tagName === 'INPUT' && !/^(checkbox|radio|range|color|file|button|submit|reset|image)$/.test(input.type));
    if (typed && r.height >= 39.5 && r.width >= 47.5) continue;
    let w = r.width;
    let h = r.height;
    for (const pe of ['::before', '::after']) {
      const ps = getComputedStyle(el, pe);
      if (ps.content && ps.content !== 'none' && ps.position === 'absolute' && ps.pointerEvents !== 'none') {
        // Computed sizes are before any transform: scale them by the transforms on the control and its ancestors.
        let sx = 1;
        let sy = 1;
        for (let n: Element | null = el; n; n = n.parentElement) {
          const t = getComputedStyle(n).transform;
          if (!t || t === 'none') continue;
          const m = new DOMMatrixReadOnly(t);
          sx *= Math.hypot(m.a, m.b);
          sy *= Math.hypot(m.c, m.d);
        }
        const pw = (parseFloat(ps.width) || 0) * sx;
        const ph = (parseFloat(ps.height) || 0) * sy;
        // An area bigger than the control and the 48 px target is measured against an ancestor (the control is not
        // positioned): it covers other controls, up to the whole page. It does not count as this control's target.
        if (cs.position === 'static' || pw > Math.max(r.width, 48) + 1 || ph > Math.max(r.height, 48) + 1) {
          if (out.escaped.length < 8) out.escaped.push(`${describe(el)}${pe} ${Math.round(pw)} x ${Math.round(ph)} px`);
          continue;
        }
        w = Math.max(w, pw);
        h = Math.max(h, ph);
      }
    }
    targets.push({ el, r, w, h, inline: inText(el, cs) || inSentence(el, cs) });
    if (w >= 47.5 && h >= 47.5) continue;
    if (wholeRow(el)) {
      out.inline.push(`${describe(el)} (its row or card is the target)`);
      continue;
    }
    // A selectable line in a LayerGraph: its label is the touch target; a line without one is hard to tap on phones,
    // which its README accepts. Listed with the exempt targets, not as a failure.
    if (el.matches('.ui-lg-hit')) {
      out.inline.push(`${describe(el)} line`);
      continue;
    }
    (inSentence(el, cs) ? out.inline : out.small).push(`${describe(el)} ${Math.round(w)} x ${Math.round(h)} px`);
  }

  // A box cut to the ancestors that clip their overflow (overflow other than visible, or clip): what of it shows and
  // takes clicks. null when nothing of it shows.
  const shownPart = (el: Element, r: DOMRect) => {
    let { left, top, right, bottom } = r;
    // A fixed box (a popup, a floating bar) is not clipped by the boxes it sits in.
    if (getComputedStyle(el).position === 'fixed') return { left, top, right, bottom };
    for (let a = el.parentElement; a && a !== document.body; a = a.parentElement) {
      const cs = getComputedStyle(a);
      const cutX = cs.overflowX !== 'visible';
      const cutY = cs.overflowY !== 'visible';
      if (!cutX && !cutY) continue;
      const ar = a.getBoundingClientRect();
      if (cutX) [left, right] = [Math.max(left, ar.left), Math.min(right, ar.right)];
      if (cutY) [top, bottom] = [Math.max(top, ar.top), Math.min(bottom, ar.bottom)];
      if (right <= left || bottom <= top) return null;
    }
    return { left, top, right, bottom };
  };
  // 2b. Targets under 24 x 24 px (WCAG 2.2, 2.5.8, the minimum on any screen). The spacing exception: an undersized
  // target passes when a 24 px circle on its center meets no other target and no other undersized target's circle.
  // Inline links in text and the exempt lines above are left out, as in the 48 px check.
  for (const t of targets) {
    if (out.small24.length >= 60) break;
    if (t.w >= 23.5 && t.h >= 23.5) continue;
    if (t.inline || t.el.matches('.ui-lg-hit') || wholeRow(t.el)) continue;
    const cx = t.r.left + t.r.width / 2;
    const cy = t.r.top + t.r.height / 2;
    // A target under an open menu or popover cannot be reached until it closes: not counted while covered.
    if (cx >= 0 && cy >= 0 && cx < innerWidth && cy < innerHeight) {
      const top = document.elementFromPoint(cx, cy);
      if (top && !t.el.contains(top) && !top.contains(t.el)) continue;
    }
    const near = targets.find((o) => {
      if (o === t || o.el.contains(t.el) || t.el.contains(o.el)) return false;
      // The part of the other target that shows: a link cut off by its cell (overflow hidden, a long text with an
      // ellipsis) can neither be seen nor clicked where it runs on under the next cell.
      const v = shownPart(o.el, o.r);
      if (!v) return false;
      // Distance from this center to the other target's box, and to the other's center when it is undersized too.
      const dx = Math.max(v.left - cx, 0, cx - v.right);
      const dy = Math.max(v.top - cy, 0, cy - v.bottom);
      if (Math.hypot(dx, dy) < 12) return true;
      const small = o.w < 23.5 || o.h < 23.5;
      return small && Math.hypot((v.left + v.right) / 2 - cx, (v.top + v.bottom) / 2 - cy) < 24;
    });
    if (near) out.small24.push(`${describe(t.el)} ${Math.round(t.w)} x ${Math.round(t.h)} px, next to ${describe(near.el)}`);
  }

  // 3. A card inside a card: two nested elements that both cast an outer shadow with blur.
  const cardLike = (el: Element) => {
    const sh = getComputedStyle(el).boxShadow;
    if (!sh || sh === 'none') return false;
    return sh.split(/,(?![^(]*\))/).some((x) => {
      const px = x.match(/(-?[\d.]+)px/g) || [];
      // A one-edge shadow (a sticky column's edge: negative spread that hides most of the blur) is no card.
      const blur = parseFloat(px[2] ?? '0');
      return !/inset/.test(x) && px.length >= 3 && blur >= 4 && parseFloat(px[3] ?? '0') > -blur / 2;
    });
  };
  for (const el of document.body.querySelectorAll('*')) {
    if (out.nested.length >= 6) break;
    if (!cardLike(el) || !visible(el)) continue;
    // A floating hint (a tooltip, a chart's or plan's pointer tip) has a shadow but is no card.
    if (el.matches('[role=tooltip], [popover], .ui-chart-tip, .ui-fp-tip')) continue;
    for (let a = el.parentElement; a && a !== document.body; a = a.parentElement) {
      if (getComputedStyle(a).position === 'fixed') break;
      if (cardLike(a)) {
        out.nested.push(`${describe(el)} inside ${describe(a)}`);
        break;
      }
    }
  }

  // 4. Markdown shown raw: backticks, **bold**, a heading mark at the start of a line. Code and program output
  //    (CodeView, LogView, samp) show such text literally on purpose.
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n && out.markdown.length < 6; n = walker.nextNode()) {
    const t = n.textContent || '';
    const parent = n.parentElement;
    if (!parent || parent.closest('pre, code, samp, script, style, textarea, .ui-cv, .ui-log') || !visible(parent)) continue;
    if (/`[^`]+`|\*\*[^*]+\*\*|^\s*#{1,6}\s/.test(t)) out.markdown.push(`${describe(parent)}: ${t.trim().slice(0, 40)}`);
  }

  // 5. Native controls that the design system replaces.
  const replacements: Record<string, string> = {
    select: 'Select',
    table: 'DataTable',
    dialog: 'Dialog',
    'input[type=checkbox]': 'Checkbox',
    'input[type=radio]': 'RadioGroup',
    'input[type=date]': 'DatePicker',
    progress: 'ProgressBar',
    'input[type=search]': 'SearchField',
    'input[type=file]': 'FileUpload',
    'input[type=color]': 'AccentPicker',
  };
  const UI_CLASS = '[class^="ui-"], [class*=" ui-"]';
  // Buttons, links and text fields too: a hand-written one misses the focus ring, the sizes and the states.
  replacements.button = 'Button or IconButton';
  replacements['a[href]'] = 'Link';
  replacements['input:is(:not([type]), [type=text], [type=email], [type=password], [type=number], [type=tel], [type=url])'] = 'TextField';
  replacements.textarea = 'TextArea';
  for (const [q, use] of Object.entries(replacements))
    // Controls a component renders carry its ui-* class; Markdown content holds what its author wrote (links). Anything
    // else is hand-written.
    for (const el of document.querySelectorAll(q))
      if (visible(el) && !el.matches(UI_CLASS) && !el.closest('.ui-md')) out.native.push(`${describe(el)} → use ${use}`);

  // An href on something that is not a link (a component without that prop passed it on): pressing it goes nowhere.
  for (const el of document.querySelectorAll('button[href], div[href], span[href], section[href]'))
    if (visible(el)) out.native.push(`${describe(el)} has href but is no link, so it opens nothing → use Link, or Button and Card with href`);

  // 6. Text that must stay on one line: buttons, tabs, table headers, labels, interface headings. Headings in
  // Markdown content (.ui-md-h) are written by the document's author, whose length the page cannot control: they wrap. PageHeader's title, a record's name, takes two lines on phones.
  for (const el of document.querySelectorAll<HTMLElement>('.ui-btn, .ui-tab, [role=columnheader], .ui-field-label, h1, h2, h3, h4')) {
    if (out.wrapped.length >= 8 || !visible(el) || el.matches('.ui-md-h, .ui-pagehead-title')) continue;
    // A text node that breaks onto a second line returns rects at different heights.
    const wraps = [...el.querySelectorAll('*'), el].some((node) =>
      [...node.childNodes].some((t) => {
        if (t.nodeType !== 3 || !t.textContent?.trim()) return false;
        const range = document.createRange();
        range.selectNodeContents(t);
        return new Set([...range.getClientRects()].filter((r) => r.width > 1).map((r) => Math.round(r.top / 4))).size > 1;
      }),
    );
    if (wraps) out.wrapped.push(describe(el));
  }

  // 6b. Interface text cut off: a button, tab, table header, heading or title whose text overflows its box under
  // overflow: hidden or text-overflow: ellipsis. Passes when the full text is at hand: a title attribute, a Tooltip
  // (data-ui-tip) or an aria-label on the element or around it. Markdown content is the author's and is left out.
  const titled = (n: Element, el: Element) => {
    if (n.closest('[title], [data-ui-tip]')) return true;
    const named = n.closest('[aria-label]');
    return !!named && (named === el || el.contains(named));
  };
  const cut = (el: HTMLElement) => {
    const cs = getComputedStyle(el);
    if (cs.overflowX === 'visible' && cs.textOverflow !== 'ellipsis') return false;
    if (/auto|scroll/.test(cs.overflowX)) return false;
    return el.scrollWidth > el.clientWidth + 1 && !!el.textContent?.trim();
  };
  const labels = '.ui-btn, .ui-tab, [role=tab], [role=columnheader], h1, h2, h3, h4, h5, h6, [class*="-title"]';
  // Titles are the system's ui-…-title classes (ui-card-title, ui-dialog-title); other classes that only contain "-title" are not.
  const isLabel = (el: Element) =>
    !el.matches('[class*="-title"]') || el.matches(labels.replace(', [class*="-title"]', '')) || [...el.classList].some((c) => /^ui-[\w-]+-title$/.test(c));
  for (const el of [...document.querySelectorAll<HTMLElement>(labels)].filter(isLabel)) {
    if (out.truncated.length >= 30) break;
    if (!visible(el) || el.closest('.ui-md, .ui-md-h, [aria-hidden="true"]')) continue;
    const hit = [el, ...el.querySelectorAll<HTMLElement>('*')].find((n) => visible(n) && cut(n) && !titled(n, el));
    if (hit) out.truncated.push(`${describe(el)}: "${(hit.textContent || '').trim().slice(0, 32)}" is cut off`);
  }

  // 6c. Text outside its card: a label (a chart's axis label, a long word) that lies past the card's edge, drawn over
  // the border or clipped away. Text inside a scroll box within the card scrolls into view and is left out. Text clipped
  // by an element inside the card (overflow hidden or clip, as text-overflow: ellipsis needs) is measured by the part
  // that shows: its box cut to that element's box.
  for (const card of document.querySelectorAll<HTMLElement>('.ui-card')) {
    if (out.outside.length >= 6) break;
    if (!visible(card)) continue;
    const box = card.getBoundingClientRect();
    const scrolls = (n: Element) => {
      for (let a = n.parentElement; a && a !== card; a = a.parentElement)
        if (/auto|scroll/.test(getComputedStyle(a).overflowX + getComputedStyle(a).overflowY)) return true;
      return false;
    };
    const past = (r: DOMRect) =>
      r.width > 1 && r.height > 1 && (r.left < box.left - 1 || r.right > box.right + 1 || r.top < box.top - 1 || r.bottom > box.bottom + 1);
    const walkText = document.createTreeWalker(card, NodeFilter.SHOW_TEXT);
    for (let n = walkText.nextNode(); n; n = walkText.nextNode()) {
      const parent = n.parentElement;
      if (!parent || !n.textContent?.trim() || !visible(parent) || scrolls(parent)) continue;
      // Visually hidden text (clip: rect(0 0 0 0), 1 px boxes) is for screen readers.
      if (parent.closest('[class*="sr-only"], [class*="visually-hidden"]') || getComputedStyle(parent).position === 'fixed') continue;
      const range = document.createRange();
      range.selectNodeContents(n);
      const clipTo = (r: DOMRect) => {
        let { left, right, top, bottom } = r;
        for (let a: Element | null = parent; a && a !== card; a = a.parentElement) {
          const cs = getComputedStyle(a);
          const ab = a.getBoundingClientRect();
          if (/hidden|clip/.test(cs.overflowX)) {
            left = Math.max(left, ab.left);
            right = Math.min(right, ab.right);
          }
          if (/hidden|clip/.test(cs.overflowY)) {
            top = Math.max(top, ab.top);
            bottom = Math.min(bottom, ab.bottom);
          }
        }
        return new DOMRect(left, top, Math.max(0, right - left), Math.max(0, bottom - top));
      };
      const r = [...range.getClientRects()].map(clipTo).find(past);
      if (r) {
        out.outside.push(
          `${describe(card)}: "${n.textContent.trim().slice(0, 24)}" ${Math.round(Math.max(box.left - r.left, r.right - box.right, box.top - r.top, r.bottom - box.bottom))} px outside`,
        );
        break;
      }
    }
  }

  // 7. One row of controls with mixed heights: in a toolbar, controls on the same line must share one height.
  // A field box (search, password) counts as the control instead of its input, and a tab list (a segmented control)
  // instead of its tabs; controls inside another control (the clear button of a search field) are part of it. Only
  // the outermost toolbar is measured.
  const bars = '.ui-dt-tools, .ui-dt-actions, .ui-card-actions, [role=toolbar]';
  const boxes = '.ui-searchfield, .ui-pwfield, .ui-datefield, .ui-field-box, .ui-ms, .ui-select, [role=tablist]';
  const controls = 'button, a[href], input:not([type=hidden]), [role=button], [role=combobox], ' + boxes;
  for (const bar of document.querySelectorAll(bars)) {
    if (out.mixed.length >= 6) break;
    if (bar.parentElement?.closest(bars) || !visible(bar)) continue;
    const items: { el: Element; r: DOMRect }[] = [];
    for (const el of bar.querySelectorAll(controls)) {
      const own = el.parentElement?.closest(controls);
      if ((own && bar.contains(own)) || !visible(el) || el.closest('[aria-hidden="true"]')) continue;
      items.push({ el, r: el.getBoundingClientRect() });
    }
    let hit = '';
    for (let i = 0; i < items.length && !hit; i++)
      for (let j = i + 1; j < items.length && !hit; j++) {
        const a = items[i].r;
        const b = items[j].r;
        const sameLine = Math.min(a.bottom, b.bottom) > Math.max(a.top, b.top);
        if (sameLine && Math.abs(a.height - b.height) > 1)
          hit = `${describe(bar)}: ${describe(items[i].el)} ${Math.round(a.height)} px, ${describe(items[j].el)} ${Math.round(b.height)} px`;
      }
    if (hit) out.mixed.push(hit);
  }

  // 7b. Fields side by side in a form: the controls of one row (a FormGrid row, or fields in one flex row) share one
  // height, as in a toolbar. The control of a field is its outermost input box (a field box, a select trigger, an
  // input); a TextArea is taller on purpose and is left out. Fields in a toolbar are measured by 7.
  const fieldControls = 'input:not([type=hidden]):not([type=checkbox]):not([type=radio]):not([type=range]), [role=combobox], ' + boxes + ', .ui-input';
  const rows = new Map<Element, { field: Element; el: Element; r: DOMRect }[]>();
  for (const field of document.querySelectorAll('.ui-field')) {
    if (field.parentElement?.closest('.ui-field') || field.closest(bars) || !visible(field)) continue;
    const el = [...field.querySelectorAll(fieldControls)].find((c) => {
      const own = c.parentElement?.closest(fieldControls);
      return !(own && field.contains(own)) && visible(c) && !c.closest('[aria-hidden="true"], [role=listbox], [role=dialog]');
    });
    if (!el || el.matches('textarea') || el.querySelector('textarea')) continue;
    // The row: the nearest ancestor that lays its children out side by side (a grid, or a flex row).
    let row: Element | null = field.parentElement;
    for (; row && row !== document.body; row = row.parentElement) {
      const cs = getComputedStyle(row);
      if (/grid/.test(cs.display) || (/flex/.test(cs.display) && !cs.flexDirection.startsWith('column'))) break;
    }
    if (!row || row === document.body) continue;
    rows.set(row, [...(rows.get(row) ?? []), { field, el, r: el.getBoundingClientRect() }]);
  }
  for (const [row, items] of rows) {
    if (out.formMixed.length >= 6) break;
    let hit = '';
    for (let i = 0; i < items.length && !hit; i++)
      for (let j = i + 1; j < items.length && !hit; j++) {
        const a = items[i].r;
        const b = items[j].r;
        const sameLine = Math.min(a.bottom, b.bottom) > Math.max(a.top, b.top);
        if (sameLine && Math.abs(a.height - b.height) > 1) {
          const name = (f: Element) => f.querySelector('.ui-field-label, label')?.textContent?.trim().slice(0, 16) || describe(f);
          hit = `${describe(row)}: "${name(items[i].field)}" ${Math.round(a.height)} px, "${name(items[j].field)}" ${Math.round(b.height)} px`;
        }
      }
    if (hit) out.formMixed.push(hit);
  }

  // 7c. Long text centered: a paragraph of two or more lines in text-align: center is hard to read on a phone (each
  // line starts somewhere else). Only blocks of running text count (at least 160 px wide, with inline content only);
  // labels, buttons, table cells and chart labels are short and left out, and so are EmptyState and ErrorPage, whose
  // title and short description are centered by design.
  for (const el of document.body.querySelectorAll<HTMLElement>('*')) {
    if (out.centered.length >= 6) break;
    const cs = getComputedStyle(el);
    if (!/center/.test(cs.textAlign) || cs.display.startsWith('inline') || /flex|grid/.test(cs.display)) continue;
    if (![...el.childNodes].some((n) => n.nodeType === 3 && !!n.textContent?.trim())) continue;
    if ([...el.children].some((c) => !getComputedStyle(c).display.startsWith('inline') && getComputedStyle(c).display !== 'none')) continue;
    if (
      el.closest(
        '.ui-empty, .ui-errorpage, button, [role=button], td, th, [role=cell], [role=gridcell], [role=columnheader], svg, .ui-md table, [aria-hidden="true"]',
      )
    )
      continue;
    if (!visible(el) || el.getBoundingClientRect().width < 160) continue;
    const range = document.createRange();
    range.selectNodeContents(el);
    const lines = new Set([...range.getClientRects()].filter((r) => r.width > 1).map((r) => Math.round(r.top / 4))).size;
    if (lines >= 2) out.centered.push(`${describe(el)} (${lines} lines)`);
  }

  // 7d. A page in AppShell scrolls inside its main area (.ui-shell-main); when the document scrolls too, the page
  // has two scroll bars and the top bar scrolls away (page padding or margin around the frame, content past it).
  if (document.querySelector('.ui-shell')) {
    const doc = document.scrollingElement ?? document.documentElement;
    if (doc.scrollHeight > innerHeight + 1) out.docScroll = `document ${doc.scrollHeight} px tall in a ${innerHeight} px window`;
  }

  // 8. A raised status chip: inside a table row or a card a Badge is a dot and text, with no shadow of its own.
  for (const el of document.querySelectorAll('.ui-dt-body .ui-badge, .ui-card .ui-badge')) {
    if (out.raised.length >= 6) break;
    const sh = getComputedStyle(el).boxShadow;
    if (sh && sh !== 'none' && visible(el)) out.raised.push(describe(el));
  }

  // 9. Page CSS outside a layer that overrides a component. The system's CSS is in @layer ui, so any unlayered rule
  // wins over it, even `button { background: none }`: a reset, normalize or starter stylesheet (Vite's index.css)
  // restyles every component. Only rules on element or universal selectors (button, *, h1, ul li) count: a page's own
  // rule on a class is a deliberate override. A rule counts when a component rule on the same element declares the
  // same property with another value.
  interface Rule {
    selector: string;
    style: CSSStyleDeclaration;
    sheet: string;
  }
  const page: Rule[] = [];
  // The ui layer's rules by a class of their last compound (.ui-a .ui-b:hover under ui-b), so an element is matched
  // only against the rules that can style it; rules without one under ''.
  const system = new Map<string, Rule[]>();
  const parts = (sel: string) => sel.split(/,(?![^(]*\))/).map((x) => x.trim());
  const keys = (sel: string) => {
    const last =
      sel
        .replace(/\([^()]*\)/g, '')
        .split(/[\s>+~]+/)
        .pop() ?? '';
    const cls = [...last.matchAll(/\.([\w-]+)/g)].map((m) => m[1]);
    return cls.length ? cls.slice(0, 1) : [''];
  };
  const applies = (rule: CSSRule) => {
    if (rule instanceof CSSMediaRule) return matchMedia(rule.conditionText).matches;
    if (rule instanceof CSSSupportsRule) return CSS.supports(rule.conditionText);
    return true;
  };
  const walk = (rules: CSSRuleList, sheet: string, layer: string | null) => {
    for (const rule of rules) {
      if (rule instanceof CSSImportRule) {
        const name = rule.layerName === null ? layer : [layer, rule.layerName].filter(Boolean).join('.');
        try {
          if (rule.styleSheet) walk(rule.styleSheet.cssRules, rule.styleSheet.href?.split('/').pop() || sheet, name);
        } catch {
          // a cross-origin sheet (web fonts): its rules cannot be read
        }
      } else if (rule instanceof CSSLayerBlockRule) walk(rule.cssRules, sheet, [layer, rule.name].filter(Boolean).join('.'));
      else if (rule instanceof CSSStyleRule) {
        if (layer === null) page.push({ selector: rule.selectorText, style: rule.style, sheet });
        else if (layer === 'ui' || layer.startsWith('ui.'))
          for (const selector of parts(rule.selectorText))
            for (const k of keys(selector)) {
              const list = system.get(k) ?? [];
              list.push({ selector, style: rule.style, sheet });
              system.set(k, list);
            }
      } else if (rule instanceof CSSGroupingRule && applies(rule)) walk(rule.cssRules, sheet, layer);
    }
  };
  for (const sheet of document.styleSheets) {
    try {
      walk(sheet.cssRules, sheet.href?.split('/').pop() || 'a <style> element', null);
    } catch {
      // cross-origin
    }
  }
  // Element and universal selectors only: no class, id, attribute or pseudo-class (::before and ::after are fine).
  const plain = (sel: string) => !/[.#[]|:(?!:)/.test(sel.replace(/::?(before|after|marker|placeholder)\b/g, ''));
  const matches = (el: Element, sel: string) => {
    try {
      return el.matches(sel);
    } catch {
      return false;
    }
  };
  // A longhand's value, or that of the shorthand that set it with var() (its longhands then read as '').
  const valueOf = (style: CSSStyleDeclaration, prop: string) => {
    const names = [prop];
    for (let p = prop; p.includes('-');) names.push((p = p.slice(0, p.lastIndexOf('-'))));
    const side = /^border-(?:top|right|bottom|left)-(color|width|style)$/.exec(prop);
    if (side) names.splice(2, 0, `border-${side[1]}`);
    for (const n of names) {
      const v = style.getPropertyValue(n).trim();
      if (v) return v;
    }
    return '';
  };
  const seen = new Set<string>();
  for (const rule of page) {
    if (out.unlayered.length >= 6) break;
    const selectors = parts(rule.selector).filter((x) => plain(x) && !/::/.test(x));
    if (!selectors.length) continue;
    const hits = new Map<string, string>(); // property -> component selector it overrides
    for (const el of document.querySelectorAll(selectors.join(', '))) {
      const classes = [...el.classList].filter((c) => c.startsWith('ui-'));
      if (!classes.length) continue;
      const candidates = [...classes, ''].flatMap((c) => system.get(c) ?? []);
      for (const prop of rule.style) {
        if (hits.has(prop)) continue;
        const value = valueOf(rule.style, prop);
        const own = candidates.find((r) => {
          const v = valueOf(r.style, prop);
          return v !== '' && v !== value && !r.style.getPropertyPriority(prop) && matches(el, r.selector);
        });
        if (own) hits.set(prop, own.selector);
      }
    }
    if (!hits.size) continue;
    const key = rule.sheet + rule.selector;
    if (seen.has(key)) continue;
    seen.add(key);
    const props = [...hits.keys()];
    out.unlayered.push(
      `${rule.selector} { ${props.slice(0, 4).join(', ')}${props.length > 4 ? ', …' : ''} } in ${rule.sheet} overrides ${[...new Set(hits.values())].slice(0, 2).join(', ')}`,
    );
  }
  // 8. Block rhythm: blocks one under the other in the same column are all the same distance apart (block-gap), however
  // they are stacked. A pair counts only when nothing lies between them (the middle of the gap shows their container)
  // and the gap is under 96 px; blocks inside ConsoleLayout (its own 12 px grid), dialogs, drawers, popovers and
  // other blocks are left out.
  {
    const BLOCKS = '.ui-card, .ui-kpi, .ui-alert, .ui-settings-section, .ui-dangerzone';
    const blocks = [...document.querySelectorAll<HTMLElement>(BLOCKS)].filter(
      (el) =>
        visible(el) &&
        !el.parentElement?.closest(BLOCKS) &&
        !el.closest('.ui-console, [role=dialog], [role=alertdialog], [popover], .ui-console-kpis, .ui-tour'),
    );
    const rects = blocks.map((el) => ({ el, r: el.getBoundingClientRect() }));
    const seen = new Map<number, { n: number; ex: string }>();
    for (const a of rects) {
      const below = rects
        .filter(
          (b) => b !== a && b.r.top >= a.r.bottom - 1 && Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left) > Math.min(a.r.width, b.r.width) / 2,
        )
        .sort((x, y) => x.r.top - y.r.top)[0];
      if (!below) continue;
      // Under two columns of different lengths only the longer one is next to the block below.
      if (
        rects.some(
          (c) =>
            c !== a && c.r.bottom > a.r.bottom + 1 && c.r.bottom <= below.r.top + 1 && Math.min(c.r.right, below.r.right) > Math.max(c.r.left, below.r.left),
        )
      )
        continue;
      const gap = Math.round(below.r.top - a.r.bottom);
      if (gap < 1 || gap >= 96) continue;
      const x = (Math.max(a.r.left, below.r.left) + Math.min(a.r.right, below.r.right)) / 2;
      const hit = document.elementFromPoint(x, (a.r.bottom + below.r.top) / 2);
      if (hit && !(hit.contains(a.el) && hit.contains(below.el))) continue;
      const cur = seen.get(gap);
      if (cur) cur.n++;
      else seen.set(gap, { n: 1, ex: `${describe(a.el)} → ${describe(below.el)}` });
    }
    if (seen.size > 1) out.blockGaps = [...seen].sort((x, y) => y[1].n - x[1].n).map(([gap, v]) => `${gap} px ×${v.n} (${v.ex})`);
  }
  // 9. A row of cards that each end with a button: the buttons are level.
  for (const grid of document.querySelectorAll<HTMLElement>('.ui-grid:not(.is-ratio)')) {
    const rows = new Map<number, { card: HTMLElement; top: number }[]>();
    for (const card of grid.querySelectorAll<HTMLElement>(':scope > .ui-card')) {
      if (!visible(card)) continue;
      const end = card.lastElementChild;
      const btn = end && !end.matches('.ui-card-head') ? (end.matches('.ui-btn') ? end : [...end.querySelectorAll('.ui-btn')].pop()) : null;
      // Only a button that is the end of the card, not one inside a form, a table or a list.
      if (!btn || btn.closest('form, table, ul, ol, .ui-dt, .ui-tree, .ui-alert, .ui-empty')) continue;
      const c = card.getBoundingClientRect();
      const row = rows.get(Math.round(c.top)) ?? [];
      row.push({ card, top: btn.getBoundingClientRect().top });
      rows.set(Math.round(c.top), row);
    }
    for (const row of rows.values()) {
      const tops = row.map((x) => x.top);
      const off = Math.round(Math.max(...tops) - Math.min(...tops));
      if (off > 2) out.cardButtons.push(`${row.length} cards from ${describe(row[0].card)}, ${off} px apart`);
    }
  }
  // Special characters: in text that shows and in names, not in code (a path or a snippet is the data itself).
  {
    // The same test as the lint rule ui/no-special-chars: by Unicode category, with Chinese sentence punctuation, the
    // unit signs ° ‰ ² ³, currency signs and the minus sign allowed.
    const CJK_PUNCT = new Set([...'，。、：；！？「」『』（）【】《》〈〉〔〕〖〗［］｛｝']);
    const UNIT_OK = new Set(['°', '‰', '²', '³', '\u2212']);
    const specialChar = (text: string): string | null => {
      for (const ch of text) {
        const c = ch.codePointAt(0) ?? 0;
        if (c < 0x80 || UNIT_OK.has(ch) || CJK_PUNCT.has(ch)) continue;
        // Currency signs (€, £, ¥, ₩), except the full-width ones.
        if (c < 0xff00 && /\p{Sc}/u.test(ch)) continue;
        if (/[\p{S}\p{No}\p{P}]/u.test(ch)) return ch;
        if (c >= 0xff00 && c <= 0xffef && /[\p{L}\p{Nd}]/u.test(ch)) return ch;
      }
      return null;
    };
    const seenSp = new Set<string>();
    const add = (el: Element, t: string) => {
      const ch = specialChar(t);
      if (!ch || out.special.length >= 12) return;
      const key = ch + describe(el);
      if (seenSp.has(key)) return;
      seenSp.add(key);
      out.special.push(`「${ch}」 in ${describe(el)}: ${t.trim().slice(0, 32)}`);
    };
    const skip = (el: Element | null) => !el || !!el.closest('code, pre, .ui-code, .ui-codeview, script, style, [aria-hidden="true"] code');
    const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = tw.nextNode(); n; n = tw.nextNode()) {
      const el = n.parentElement;
      if (!el || skip(el) || !n.textContent?.trim()) continue;
      if (!visible(el) && !el.closest('.ui-visually-hidden')) continue;
      add(el, n.textContent);
    }
    for (const el of document.querySelectorAll('[aria-label], [title], [aria-description], [placeholder]'))
      if (!skip(el)) for (const a of ['aria-label', 'title', 'aria-description', 'placeholder']) add(el, el.getAttribute(a) ?? '');
  }
  // 10b. A line over each figure of a row, with gaps between the lines: they look like leftovers, not like a divider.
  // Only short items with a figure in them; a frame (other sides too) and table cells are not lines of this kind.
  {
    const line = (el: Element) => {
      const cs = getComputedStyle(el);
      const w = (side: string) => (cs.getPropertyValue(`border-${side}-style`) === 'none' ? 0 : parseFloat(cs.getPropertyValue(`border-${side}-width`)));
      const clear = /^transparent$|, 0\)$|\/ 0\)$/.test(cs.borderTopColor);
      return w('top') > 0 && w('top') <= 2 && !clear && !w('left') && !w('right') && !w('bottom');
    };
    const seen = new Set<Element>();
    for (const el of document.body.querySelectorAll('*')) {
      const parent = el.parentElement;
      if (!parent || seen.has(parent) || el.closest('svg, table, [role=table], [role=grid], [role=treegrid]')) continue;
      if (!line(el) || !visible(el)) continue;
      seen.add(parent);
      const row = [...parent.children]
        .filter((c) => line(c) && visible(c) && /\d/.test(c.textContent ?? '') && (c.textContent ?? '').trim().length <= 60)
        .map((c) => ({ c, r: c.getBoundingClientRect() }))
        .filter(({ r }) => r.height <= 160)
        .sort((a, b) => a.r.top - b.r.top || a.r.left - b.r.left);
      const apart = row.some(({ r }, i) => i > 0 && Math.abs(r.top - row[i - 1].r.top) <= 1 && r.left - row[i - 1].r.right >= 2);
      if (apart) out.brokenLines.push(`${row.length} items from ${describe(row[0].c)}`);
    }
  }
  // 11. Content share of the first screen: the union of what a reader takes in (text lines, images, charts, controls)
  // on a 2 px grid, against the window's width times the content's height within one screen.
  {
    const CELL = 2;
    const W = innerWidth;
    const rects: DOMRect[] = [];
    const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = tw.nextNode(); n; n = tw.nextNode()) {
      const el = n.parentElement;
      if (!el || !n.textContent?.trim() || el.closest('script, style, noscript')) continue;
      if (!visible(el) || srOnly(el)) continue;
      const range = document.createRange();
      range.selectNodeContents(n);
      const lines = [...range.getClientRects()].filter((r) => r.width > 1 && r.height > 1);
      if (!lines.length) continue;
      // As the lab measured it: the block that holds the text counts across its content box (a table row, a title, a
      // list item), without its padding or the gaps around it. A tall block (a card with text in one corner) counts
      // only as high as the text's lines.
      let block: Element | null = el;
      while (block && block !== document.body && getComputedStyle(block).display.startsWith('inline')) block = block.parentElement;
      const top = Math.min(...lines.map((r) => r.top));
      const bot = Math.max(...lines.map((r) => r.bottom));
      if (!block || block === document.body) {
        rects.push(...lines);
        continue;
      }
      const cs = getComputedStyle(block);
      const b = block.getBoundingClientRect();
      const px = (v: string) => parseFloat(v) || 0;
      const box = new DOMRect(
        b.left + px(cs.borderLeftWidth) + px(cs.paddingLeft),
        b.top + px(cs.borderTopWidth) + px(cs.paddingTop),
        b.width - px(cs.borderLeftWidth) - px(cs.paddingLeft) - px(cs.borderRightWidth) - px(cs.paddingRight),
        b.height - px(cs.borderTopWidth) - px(cs.paddingTop) - px(cs.borderBottomWidth) - px(cs.paddingBottom),
      );
      const tall = box.height > 2.5 * (bot - top);
      const y = tall ? top : box.top;
      const h = tall ? bot - top : box.height;
      rects.push(new DOMRect(box.left, y, box.width, h));
      // In a row (of a table, a list) each part is often a block of its own, only as wide as its words: a line of the row
      // counts across the row's content box, as a title does. Only the line's own height: the row's padding stays empty.
      const row = block.closest('[role=row], tr, li, [role=listitem]');
      if (!row || row === block) continue;
      const rs = getComputedStyle(row);
      const rb = row.getBoundingClientRect();
      const from = rb.left + px(rs.borderLeftWidth) + px(rs.paddingLeft);
      rects.push(new DOMRect(from, y, rb.right - px(rs.borderRightWidth) - px(rs.paddingRight) - from, h));
    }
    const things =
      'img, svg, canvas, video, input, select, textarea, button, [role=button], [role=switch], [role=checkbox], [role=radio], [role=slider], [role=tab], [role=img], [role=progressbar], [role=meter]';
    // A tree row is one control, pressed anywhere along it, and at least 48 px tall on a phone: it counts whole, as a button
    // does. An item that holds its children too (nested markup) is not a row.
    const treeRow = '[role=treeitem]:not(:has([role=treeitem], [role=group]))';
    for (const el of document.body.querySelectorAll(`${things}, ${treeRow}`)) {
      if (el.parentElement?.closest('svg, button, [role=button], [role=img]') || !visible(el)) continue;
      const r = el.getBoundingClientRect();
      if (r.width > 1 && r.height > 1) rects.push(r);
    }
    // The page's own end: a bar along the bottom of the window (MobileTabBar, a fixed or sticky bar) is not where the
    // content stops.
    const bars = [...document.querySelectorAll('.ui-tabbar, nav, [role=tablist], [role=toolbar]')].filter((e) => {
      const r = e.getBoundingClientRect();
      return r.top > innerHeight / 2 && r.bottom >= innerHeight - 2;
    });
    for (const e of document.body.querySelectorAll('*'))
      if (/fixed|sticky/.test(getComputedStyle(e).position) && e.getBoundingClientRect().top > innerHeight / 2) bars.push(e);
    const barTop = Math.min(innerHeight, ...bars.map((e) => e.getBoundingClientRect().top));
    const pinned = (r: DOMRect) => barTop < innerHeight && r.top >= barTop - 1;
    const bottom = Math.min(innerHeight, Math.max(0, ...rects.filter((r) => !pinned(r)).map((r) => r.bottom)));
    // Only pages in a page frame (AppShell, ConsoleLayout), and only when their content fills the first screen (reaches
    // within 64 px of its end): a component's own preview is not a page, and a short page has nothing below to bring up.
    const frame = document.querySelector('.ui-shell, .ui-console');
    if (frame && bottom >= barTop - 64) {
      const cols = Math.ceil(W / CELL);
      const rows = Math.ceil(bottom / CELL);
      const grid = new Uint8Array(cols * rows);
      for (const r of rects) {
        const x0 = Math.max(0, Math.floor(r.left / CELL));
        const x1 = Math.min(cols, Math.ceil(r.right / CELL));
        const y0 = Math.max(0, Math.floor(r.top / CELL));
        const y1 = Math.min(rows, Math.ceil(r.bottom / CELL));
        for (let y = y0; y < y1; y++) grid.fill(1, y * cols + x0, y * cols + Math.max(x0, x1));
      }
      let covered = 0;
      for (const v of grid) covered += v;
      // Empty bands: runs of whole rows with nothing on them, tallest first, each named by what lies there.
      const bands: [number, number][] = [];
      let start = -1;
      for (let y = 0; y <= rows; y++) {
        const empty = y < rows && !grid.subarray(y * cols, (y + 1) * cols).some((v) => v);
        if (empty && start < 0) start = y;
        if (!empty && start >= 0) {
          if ((y - start) * CELL >= 16) bands.push([start * CELL, y * CELL]);
          start = -1;
        }
      }
      bands.sort((a, b) => b[1] - b[0] - (a[1] - a[0]));
      const gaps = bands.slice(0, 3).map(([a, b]) => {
        const at = document.elementFromPoint(W / 2, (a + b) / 2);
        return `${b - a} px empty at ${a}-${b} px${at && at !== document.body ? ' (' + describe(at).slice(0, 48) + ')' : ''}`;
      });
      out.contentShare = { pct: Math.round((covered / (cols * rows)) * 100), height: Math.round(bottom), gaps };
    }
  }
  return out;
}
