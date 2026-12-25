import * as React from 'react';
import { cx } from '../../internal/util';
import { devWarn } from '../../internal/dev';
import { Icon } from '../../icons/Icon';
import { includeIcons } from '../../icons/store';
import phCaretRight from '../../icons/ph/caret-right';

includeIcons(phCaretRight);

/** True inside a Card: card-styled components drop their own shadow there. */
const InCard = React.createContext(false);

export interface CardProps extends Omit<React.HTMLAttributes<HTMLElement>, 'title'> {
  /** Heading at the top left. */
  title?: React.ReactNode;
  /** Buttons at the top right. */
  actions?: React.ReactNode;
  /** false: no inner padding, for a table or a tree that fills the card. */
  padding?: boolean;
  /** Element to render. Default 'section'. */
  as?: 'section' | 'div' | 'article' | 'aside' | 'form';
  /** The page this card stands for (a course, a project): the whole card is one link named by its title, with an arrow
   *  at the top right. Buttons in `actions` and `footer` still work on their own. onClick then runs on the link (a
   *  router may call preventDefault). Not beside a 「查看」 button that goes to the same page. */
  href?: string;
  /** The last line of the card: facts (InfoLine) at the left, a button at the right. It stands at the bottom, so in a
   *  row of cards the buttons are level however long each text is. */
  footer?: React.ReactNode;
  /** The block's content. */
  children?: React.ReactNode;
}

/** The block of a page. Never put a Card inside a Card: split the content into sections with headings instead. */
export function Card({ as: Tag = 'section', title, actions, footer, padding = true, href, onClick, className, children, ...native }: CardProps) {
  const nested = React.useContext(InCard);
  devWarn(nested, 'Card', 'a Card inside a Card gives two shadows. Use one Card and separate its parts with headings or a divider.');
  const titleId = React.useId();
  const link = href !== undefined;
  devWarn(link && !title && !native['aria-label'], 'Card', 'a Card with href needs a title (or aria-label): it is the name of the link.');
  return (
    <InCard.Provider value>
      <Tag
        {...native}
        onClick={link ? undefined : onClick}
        className={cx('ui-card', link && 'is-link', !padding && 'is-flush', footer != null && 'has-foot', className)}
      >
        {title || actions || link ? (
          <div className="ui-card-head">
            {title ? (
              <h2 id={link ? titleId : undefined} className="ui-card-title">
                {title}
              </h2>
            ) : null}
            {actions ? <div className="ui-card-actions">{actions}</div> : null}
            {link ? <Icon name="caret-right" size={16} className="ui-card-go" /> : null}
          </div>
        ) : null}
        {children}
        {footer != null ? <div className="ui-card-foot">{footer}</div> : null}
        {link ? (
          <a
            className="ui-card-open"
            href={href}
            aria-label={native['aria-label']}
            aria-labelledby={native['aria-label'] ? undefined : titleId}
            onClick={onClick as React.MouseEventHandler | undefined}
          />
        ) : null}
      </Tag>
    </InCard.Provider>
  );
}
