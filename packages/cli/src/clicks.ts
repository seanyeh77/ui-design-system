/* ui check --clicks: clicks everything on the page that looks clickable and lists what does nothing when clicked, such
   as a table row whose click is not wired up, a button with no handler or a legend that should filter its chart. */
import type { Page } from 'playwright';

/** At most this many elements a page; a click and its wait take about half a second. */
export const MAX_CLICKS = 40;
/** Clicks that could change data are not tried: the check runs on real pages too. */
const RISKY = '刪除|移除|登出|清除|重設|停用|封存|取消訂閱|delete|remove|sign out|log out|logout|reset|archive|disable|unsubscribe';

/**
 * Marks (data-ui-check-click) and names what looks clickable: buttons, role=button, tab, link, menuitem, option,
 * checkbox, switch and radio, links within the page (#…), and the outermost element with cursor: pointer (a table
 * row, a card, a legend item). Skips the hidden, the disabled, links to other documents (the browser opens those) and
 * anything named like a destructive action. Runs inside the page.
 */
export function findClickables({ max, risky }: { max: number; risky: string }) {
  const out: { id: string; label: string }[] = [];
  const bad = new RegExp(risky, 'i');
  const ROLES =
    'button, [role=button], [role=tab], [role=link], [role=menuitem], [role=option], [role=checkbox], [role=switch], [role=radio], summary, a[href]';
  const shown = (el: Element) => {
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && !el.closest('[inert], [aria-hidden="true"]');
  };
  const name = (el: Element) =>
    (el.getAttribute('aria-label') || (el as HTMLElement).innerText || el.textContent || el.getAttribute('title') || '')
      .trim()
      .replace(/\s+/g, ' ')
      .slice(0, 24) || el.tagName.toLowerCase();
  const kind = (el: Element) => el.getAttribute('role') || (el.tagName === 'TR' || el.classList.contains('ui-dt-row') ? 'row' : el.tagName.toLowerCase());
  const pointer = (el: Element | null) => !!el && getComputedStyle(el).cursor === 'pointer';
  for (const el of document.body.querySelectorAll('*')) {
    if (out.length >= max) break;
    const role = el.matches(ROLES);
    // The outermost box with a pointer: a row's cells inherit the row's cursor, and only the row counts.
    if (!role && !(pointer(el) && !pointer(el.parentElement))) continue;
    // Inside another candidate (a button's icon, a row's own link is its own candidate when it has a role).
    if (!role && el.parentElement?.closest('[data-ui-check-click]')) continue;
    if (!shown(el) || el.matches(':disabled, [aria-disabled="true"]') || el.closest('fieldset:disabled')) continue;
    // Already the chosen tab, page or option: clicking it again rightly does nothing.
    if (el.matches('[aria-selected="true"], [aria-current]:not([aria-current="false"]), [role=radio][aria-checked="true"]')) continue;
    if (el instanceof HTMLAnchorElement) {
      const href = el.getAttribute('href') ?? '';
      // A link to another document works by itself; a click would leave the page.
      if (!href.startsWith('#') || el.target === '_blank') continue;
    }
    if (el.closest('.ui-tooltip, [role=tooltip]')) continue;
    const label = name(el);
    if (bad.test(label) || el.matches('.is-danger, [data-variant="danger"]')) continue;
    const id = String(out.length);
    el.setAttribute('data-ui-check-click', id);
    out.push({ id, label: `"${label}" ${kind(el)}` });
  }
  return out;
}

/** Counts the changes a click makes. Hover and focus styles and a Tooltip do not count. Runs inside the page. */
export function watchChanges() {
  const w = window as unknown as { __uiCheckChanges: number; __uiCheckObserver?: MutationObserver };
  w.__uiCheckObserver?.disconnect();
  w.__uiCheckChanges = 0;
  const MEANING = /^(aria-(expanded|pressed|checked|selected|sort|current|hidden)|open|hidden|value|data-(state|open|checked|selected|pressed))$/;
  const tip = (n: Node) => n instanceof Element && !!n.closest?.('.ui-tooltip, .ui-tooltip-positioner, [role=tooltip]');
  const tipOnly = (nodes: NodeList) =>
    [...nodes].every((n) => tip(n) || (n instanceof Element && !!n.querySelector('.ui-tooltip, [role=tooltip]')) || n.nodeType === Node.COMMENT_NODE);
  w.__uiCheckObserver = new MutationObserver((recs) => {
    for (const r of recs) {
      if (tip(r.target)) continue;
      if (r.type === 'attributes' && !MEANING.test(r.attributeName ?? '')) continue;
      if (r.type === 'childList' && tipOnly(r.addedNodes) && tipOnly(r.removedNodes)) continue;
      w.__uiCheckChanges++;
    }
  });
  w.__uiCheckObserver.observe(document, { subtree: true, childList: true, attributes: true, characterData: true });
}

const changes = () => (window as unknown as { __uiCheckChanges?: number }).__uiCheckChanges ?? 0;
/** Something the click left open: a dialog, a drawer, a menu, a list of options. */
const overlayOpen = () =>
  [...document.querySelectorAll('[role=dialog], [role=alertdialog], [role=menu], [role=listbox]')].some((el) => {
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  });

/**
 * Clicks each element findClickables marks and returns the ones that changed nothing: no new or changed content, no
 * dialog, menu or new page, no change of URL, download or file chooser. A click that opened something is closed again
 * (Escape); the page is loaded again when that does not close it or the URL changed. load() loads the page and waits.
 */
export async function clickSmoke(page: Page, load: () => Promise<void>): Promise<{ dead: string[]; errors: string[] }> {
  const dead: string[] = [];
  const errors: string[] = [];
  // Set by the page events below; reset before each click.
  let reacted: boolean;
  const react = () => void (reacted = true);
  page.on('popup', (p) => {
    reacted = true;
    void p.close().catch(() => undefined);
  });
  page.on('download', react);
  page.on('filechooser', react);
  page.on('dialog', (d) => {
    reacted = true;
    void d.dismiss().catch(() => undefined);
  });
  const onError = (e: Error) => errors.push(String(e));
  const onConsole = (m: { type(): string; text(): string }) => void (m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', onError);
  page.on('console', onConsole);
  let targets = await page.evaluate(findClickables, { max: MAX_CLICKS, risky: RISKY });
  const start = page.url();
  for (let i = 0; i < targets.length; i++) {
    const t = targets[i];
    const el = page.locator(`[data-ui-check-click="${t.id}"]`);
    // Gone with an earlier click (a tab switched away): nothing to try.
    if (!(await el.count())) continue;
    await page.evaluate(watchChanges);
    reacted = false;
    const before = errors.length;
    try {
      await el.click({ timeout: 2000 });
    } catch {
      continue;
    }
    await page.waitForTimeout(400);
    const url = page.url();
    const changed = reacted || url !== start || (await page.evaluate(changes).catch(() => 1)) > 0;
    if (errors.length > before) errors.splice(before, errors.length - before, `after clicking ${t.label}: ${errors.slice(before, before + 3).join(' | ')}`);
    if (!changed) dead.push(t.label);
    if (changed) {
      await page.keyboard.press('Escape').catch(() => undefined);
      await page.waitForTimeout(150);
      if (page.url() !== start || (await page.evaluate(overlayOpen).catch(() => true))) {
        await load();
        // The same page again: the same elements in the same order get the same marks.
        targets = await page.evaluate(findClickables, { max: MAX_CLICKS, risky: RISKY });
      }
    }
  }
  page.off('pageerror', onError);
  page.off('console', onConsole);
  return { dead, errors };
}
