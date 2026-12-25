import * as React from 'react';
import { cx } from '../../internal/util';
import { devWarn } from '../../internal/dev';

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
  /** The last line of the card: facts (InfoLine) at the left, its button at the right. It stands at the bottom, so in a
   *  row of cards the buttons are level however long each text is. */
  footer?: React.ReactNode;
  /** The block's content. */
  children?: React.ReactNode;
}

/** The block of a page. Never put a Card inside a Card: split the content into sections with headings instead. */
export function Card({ as: Tag = 'section', title, actions, footer, padding = true, className, children, ...native }: CardProps) {
  const nested = React.useContext(InCard);
  devWarn(nested, 'Card', 'a Card inside a Card gives two shadows. Use one Card and separate its parts with headings or a divider.');
  return (
    <InCard.Provider value>
      <Tag {...native} className={cx('ui-card', !padding && 'is-flush', footer != null && 'has-foot', className)}>
        {title || actions ? (
          <div className="ui-card-head">
            {title ? <h2 className="ui-card-title">{title}</h2> : null}
            {actions ? <div className="ui-card-actions">{actions}</div> : null}
          </div>
        ) : null}
        {children}
        {footer != null ? <div className="ui-card-foot">{footer}</div> : null}
      </Tag>
    </InCard.Provider>
  );
}
