import { Icon } from '../../icons/Icon';
import { includeIcons } from '../../icons/store';
import phCheck from '../../icons/ph/check';
import { TrendIcon, WarnIcon } from '../../internal/glyphs';

includeIcons(phCheck);

export interface StatusGlyphProps {
  /** 'warning': the warning mark before 「注意」「超過上限」; 'up' and 'down': a rise or a fall (filled carets, as in
   *  Change); 'done': the check after 「完成」. */
  kind: 'warning' | 'up' | 'down' | 'done';
}

/** The icons the components use in place of ⚠ ▲ ▼ ✓, for a page's own text (a table cell, a line of words): sized by
 *  the text around it and colored by it. Shows only: write the word next to it (「注意」「上漲 1.85 %」「完成」). */
export function StatusGlyph({ kind }: StatusGlyphProps) {
  if (kind === 'warning') return <WarnIcon />;
  if (kind === 'done') return <Icon name="check" size={16} className="ui-glyph-check" />;
  return <TrendIcon up={kind === 'up'} />;
}
