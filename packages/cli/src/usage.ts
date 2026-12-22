/* The 用法 block of a component README: the part an agent reads by default (`ui docs <Name>`).
   A README starts with `# Name`, then `## 用法` (one sentence, a minimal example, the rules most often gotten wrong),
   then the detailed sections. */

const USAGE = /^## 用法[ \t]*$/m;

/** The title and the 用法 section, up to the next level-2 heading; null when the file has no 用法 section. */
export function usageBlock(md: string): string | null {
  const start = USAGE.exec(md);
  if (!start) return null;
  const after = start.index + start[0].length;
  // Skip fenced code: a line starting with ## inside an example is not a heading.
  let fenced = false;
  let end = md.length;
  let pos = after;
  for (const line of md.slice(after).split('\n')) {
    if (/^\s*(```|~~~)/.test(line)) fenced = !fenced;
    else if (!fenced && /^## /.test(line)) {
      end = pos;
      break;
    }
    pos += line.length + 1;
  }
  return md.slice(0, Math.min(end, md.length)).trimEnd() + '\n';
}

/** One sentence about the file: the first sentence of the 用法 section, or of the first text line after the title. */
export function summary(md: string): string {
  const start = USAGE.exec(md);
  const from = start ? md.slice(start.index + start[0].length) : md;
  const line =
    from
      .split('\n')
      .find((l) => l.trim() && !l.startsWith('#') && !l.startsWith('|'))
      ?.trim() ?? '';
  // Up to the first 。 outside backticks; a line without one is returned whole.
  let code = false;
  for (let i = 0; i < line.length; i++) {
    if (line[i] === '`') code = !code;
    else if (!code && line[i] === '。') return line.slice(0, i + 1);
  }
  return line;
}

/** The groups of the component list, in order, with their Chinese names (llms.txt and ui list use the same). A
    component's group is the `group` of its preview's dsCard (see groupOf). */
export const GROUPS: Record<string, string> = {
  Foundations: '基礎',
  Layout: '版面與外框',
  Actions: '按鈕與操作',
  Forms: '表單',
  Data: '數據呈現',
  Monitoring: '監控畫面',
  Code: '程式碼與架構圖',
  Text: '文字標記',
  Status: '狀態',
  Feedback: '回饋',
  Overlays: '浮層',
  Navigation: '導覽',
  Appearance: '外觀',
  Pages: '整頁元件',
};

/** The reading order for an agent: the core rules every page needs, then a topic file only when the page has that topic. */
export const GUIDES: [string, string][] = [
  ['guidelines', 'Core rules every page needs (read first): look, type, controls, layout, formats, copy, status, accessibility, checks'],
  ['layout', 'Page frames, navigation, search and first-use tours: when you lay out a frame yourself'],
  ['forms', 'Which input component to use and how to arrange a form'],
  ['data', 'Tables, result lists, file trees, KPIs and charts'],
  ['monitoring', 'Full-screen always-on monitoring screens (ConsoleLayout and its parts)'],
  ['code', 'Code-reading tools: code views, architecture graphs, project docs'],
  ['theme', 'Every token, theme and accent settings, the accent derivation, the Slidev teaching preset'],
  ['motion', 'Animation durations and effects, when you animate something yourself'],
];

/** A component's group, from the first line of its preview page (written from the dsCard export of <Name>.preview.tsx):
    <!-- @dsCard group="Data" height=400 -->. A module without a preview (a hook) names it in a comment line of its
    README: <!-- @dsCard group="Forms" -->. */
export const groupOf = (previewOrReadme: string) => /<!-- @dsCard group="([^"]+)"/.exec(previewOrReadme)?.[1] ?? 'Other';

/** The Markdown without its HTML comments (the @dsCard line of a hook's README, notes to maintainers); comments inside
    fenced code stay, they are part of an example. Blank lines left behind are collapsed. */
export function stripComments(md: string): string {
  let fenced = false;
  const kept: string[] = [];
  let open = false;
  for (const line of md.split('\n')) {
    if (!open && /^\s*(```|~~~)/.test(line)) fenced = !fenced;
    if (fenced) {
      kept.push(line);
      continue;
    }
    let rest = line;
    let text = '';
    while (rest) {
      if (open) {
        const close = rest.indexOf('-->');
        if (close < 0) break;
        rest = rest.slice(close + 3);
        open = false;
      } else {
        const start = rest.indexOf('<!--');
        if (start < 0) {
          text += rest;
          break;
        }
        text += rest.slice(0, start);
        rest = rest.slice(start + 4);
        open = true;
      }
    }
    // A line that held only a comment goes away whole.
    if (text.trim() || line.trim() === '') kept.push(text.trimEnd());
  }
  return kept
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trimEnd()
    .concat('\n');
}
