import type * as React from 'react';
import { IconOf, type IconSource } from '../../icons/Icon';
import { cx } from '../../internal/util';
import { includeIcons } from '../../icons/store';
import phInfo from '../../icons/ph/info';
import phTrendUp from '../../icons/ph/trend-up';

includeIcons(phInfo, phTrendUp);

/** Text colour of a Tag. Categories stay 'neutral'; a colour only for a mark that says where values come from. */
export type TagTone = 'neutral' | 'info' | 'success' | 'warning' | 'danger';

export interface TagProps {
  /** The words, e.g. 「外部」 or 「預測」. */
  children?: React.ReactNode;
  /** An icon before the words: the tag then takes the size of the text beside it, e.g. 'trend-up' with 「預測」, 'info'
   *  with 「示範資料」 beside the brand. */
  icon?: IconSource;
  /** Without an icon the text is ink-muted; with an icon it keeps the colour of the text beside it. 'info' is accent
   *  text, e.g. for forecast values. */
  tone?: TagTone;
  /** Extra class on the root element. */
  className?: string;
}

/** What kind of thing an item is (「外部」「範本」): small gray text. Status uses Badge instead. With an icon it marks where
 *  values come from (預測, 示範資料), at the size of the text beside it. */
export function Tag({ children, icon, tone, className }: TagProps) {
  return (
    <span className={cx('ui-tag', icon && 'has-icon', tone && 'is-' + tone, className)}>
      {icon ? <IconOf icon={icon} size={16} /> : null}
      {children}
    </span>
  );
}
