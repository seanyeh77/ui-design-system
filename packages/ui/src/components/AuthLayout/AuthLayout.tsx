import * as React from 'react';
import { tr } from '../../i18n';
import { cx, resizeObserver } from '../../internal/util';
import { codeText } from '../InlineCode/InlineCode';
import { Stepper, stepsWidth, type StepperStep } from '../Stepper/Stepper';

const useIsoLayoutEffect = typeof window === 'undefined' ? React.useEffect : React.useLayoutEffect;

/** One of the other ways out of a sign-in card: 「註冊新帳號」, 「返回登入」. */
export interface AuthLink {
  /** Where it goes, in words: 「已有帳號，前往登入」. */
  label: string;
  /** The page it opens. Without it the link is a button that runs onClick. */
  href?: string;
  /** Runs on press; with href a router may call preventDefault. */
  onClick?: (e: React.MouseEvent) => void;
}

export interface AuthLayoutProps {
  /** The product's mark (an <svg> or <img>, 32 px tall) beside the brand name. */
  logo?: React.ReactNode;
  /** Product name at the top of the card. */
  brand?: React.ReactNode;
  /** The page's title: 「解鎖」, or the current step's name in a wizard. */
  title: string;
  /** One or two sentences under the title; `backticks` are code. An element when a word in it needs a Term. */
  description?: React.ReactNode;
  /** A wizard's steps (「第一次設定」), over the title with 「第 3 步，共 6 步」. Give 'locked' to the steps that cannot start
   *  yet. The card is 480 px wide, or up to 820 px when the steps then fit on one line. */
  steps?: StepperStep[];
  /** The id of the current step. */
  value?: string;
  /** Accessible name of the steps. Default 「進度」. */
  stepsLabel?: string;
  /** The card's content: fields, a button. */
  children?: React.ReactNode;
  /** The buttons at the end of the card, sharing its width: 「上一步」 then 「下一步」. */
  actions?: React.ReactNode;
  /** Text links centered at the end of the card, one group: 「註冊新帳號」「先瀏覽課程」, 「返回登入」. */
  links?: AuthLink[];
  /** Extra class on the root element. */
  className?: string;
}

/** The page of sign-in, unlock and first-time setup: one card in the middle of the page ground, with the brand, the
 *  steps of a wizard, a title and your content. Account and password: LoginCard. Passkey: PasskeyLogin. */
export function AuthLayout({ logo, brand, title, description, steps, value, stepsLabel, children, actions, links, className }: AuthLayoutProps) {
  const page = React.useRef<HTMLElement>(null);
  const card = React.useRef<HTMLDivElement>(null);
  const hasSteps = !!steps?.length;
  // Wide only when the steps' titles fit on one line there and not in 480 px. From the page's width, not the card's:
  // the card's own width would answer for the size it already has. Set on the element, so it follows before the paint.
  useIsoLayoutEffect(() => {
    const p = page.current;
    const c = card.current;
    if (!p || !c || !hasSteps) return;
    const fit = () => {
      const stepper = c.querySelector<HTMLElement>('.ui-stepper');
      if (!stepper) return;
      const px = (el: Element) => {
        const s = getComputedStyle(el);
        return parseFloat(s.paddingLeft) + parseFloat(s.paddingRight);
      };
      const inset = px(c);
      const need = stepsWidth(stepper);
      const room = Math.min(820, p.clientWidth - px(p)) - inset;
      c.toggleAttribute('data-wide', need > 480 - inset && need <= room);
    };
    fit();
    let live = true;
    document.fonts?.ready.then(() => live && fit());
    const ro = resizeObserver(fit);
    ro?.observe(p);
    return () => {
      live = false;
      ro?.disconnect();
    };
  });
  return (
    <main ref={page} className={cx('ui-authpage', className)}>
      <div ref={card} className={cx('ui-authcard', hasSteps && 'has-steps')}>
        {logo || brand ? (
          <div className="ui-auth-brand">
            {logo ? <span className="ui-auth-logo">{logo}</span> : null}
            {brand}
          </div>
        ) : null}
        {hasSteps ? <Stepper compact steps={steps} value={value} label={stepsLabel || tr('進度')} /> : null}
        <h1 className="ui-auth-title">{title}</h1>
        {description ? <p className="ui-auth-desc">{codeText(description)}</p> : null}
        {children}
        {actions ? <div className="ui-auth-actions">{actions}</div> : null}
        {links?.length ? (
          <div className="ui-auth-links">
            {links.map((l) =>
              l.href !== undefined ? (
                <a key={l.label} href={l.href} className="ui-textlink ui-auth-link" onClick={l.onClick}>
                  {l.label}
                </a>
              ) : (
                <button key={l.label} type="button" className="ui-textlink ui-auth-link" onClick={l.onClick}>
                  {l.label}
                </button>
              ),
            )}
          </div>
        ) : null}
      </div>
    </main>
  );
}
