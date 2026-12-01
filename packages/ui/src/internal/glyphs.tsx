import { Icon } from '../icons/Icon';
import { includeIcons } from '../icons/store';
import phCaretUp from '../icons/ph/caret-up';
import phCaretDown from '../icons/ph/caret-down';
import phWarning from '../icons/ph/warning';

includeIcons(phCaretUp, phCaretDown, phWarning);

/* Icons in place of characters (guidelines: no special characters). Text and screen readers carry the words; these
   only show. Each is sized by the text around it (em), so it lines up with the figure or word beside it. */

/** ▲ ▼ as an icon: a filled caret, 0.75 em, up for a rise and down for a fall. */
export function TrendIcon({ up }: { up: boolean }) {
  return <Icon name={up ? 'caret-up' : 'caret-down'} filled size={12} className="ui-glyph-trend" />;
}

/** The warning mark before 「注意」「超過上限」: Phosphor warning, 1 em. */
export function WarnIcon() {
  return <Icon name="warning" size={16} className="ui-glyph-warn" />;
}

/** The dot between the parts of one line (a name, a date, a count): drawn, not a 「·」, so copied text and screen
 *  readers get the comma inside it instead. */
export function SepDot({ tight }: { tight?: boolean }) {
  // tight: after a full-width 「）」 or 「」」, which already leaves half a character of room.
  return (
    <span className={tight ? 'ui-sepdot is-tight' : 'ui-sepdot'}>
      <span className="ui-visually-hidden">，</span>
    </span>
  );
}
