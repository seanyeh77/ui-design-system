/* ---------- i18n and formats ----------
   Every built-in string is the zh-TW text passed through tr(); other languages come from UI.addMessages().
   Dates and numbers go through UI.format, which uses Intl for the current locale. The zh-TW rules are the
   ones the design system chose; other locales use their own conventions from Intl. */
interface I18nState {
  locale: string;
  currency: string;
  /** IANA time zone for dates and times (setTimeZone); undefined: the browser's. */
  timeZone?: string;
  messages: Record<string, Record<string, string>>;
}

export const I18N: I18nState = {
  locale: 'zh-TW',
  currency: 'TWD',
  messages: {
    en: {
      'Email 或帳號': 'Email or username',
      '{n} 個百分點': '{n} pts',
      上一頁: 'Previous page',
      上個月: 'Previous month',
      '上傳失敗，請再試一次。': 'Upload failed. Try again.',
      下一頁: 'Next page',
      下個月: 'Next month',
      主要導覽: 'Main navigation',
      主題: 'Theme',
      今天: 'Today',
      全選: 'Select all',
      全部: 'All',
      全部標為已讀: 'Mark all as read',
      '共 {n} 筆': '{n} items',
      分頁: 'Pagination',
      刪除: 'Delete',
      危險操作: 'Danger zone',
      取消選取: 'Clear selection',
      '可以直接輸入，例如 2026/11/14': 'Type a date, e.g. 2026/11/14',
      回上一頁: 'Go back',
      回首頁: 'Go home',
      密碼: 'Password',
      展開側邊欄: 'Expand sidebar',
      '已選 {n} 筆': '{n} selected',
      至少顯示一組資料: 'Keep at least one series shown',
      '第 {i} 項，共 {n} 項': 'item {i} of {n}',
      '，第 {l} 層': ', level {l}',
      '移動 {name}': 'Move {name}',
      拖曳把手: 'drag handle',
      '已拿起 {name}，': '{name} picked up, ',
      '已放下 {name}，': '{name} dropped, ',
      '已取消，{name} 回到原位': 'Cancelled, {name} is back in place',
      '。上下方向鍵移動，空白鍵放下，Esc 取消。': '. Up and down arrows move it, Space drops it, Escape cancels.',
      '已隱藏 {name}': '{name} hidden',
      '已顯示 {name}': '{name} shown',
      '左右方向鍵查看每一項的數值，Enter 開啟': 'Left and right arrows read each value; Enter opens it',
      '左右方向鍵查看每一個時間點的數值，Enter 開啟': 'Left and right arrows read each point; Enter opens it',
      '已選 {n} {unit}': '{n} selected',
      帳號: 'Username',
      強調色: 'Accent color',
      忘記密碼: 'Forgot password',
      找不到符合的選項: 'No matching options',
      '拖放檔案，或 ': 'Drop files here, or ',
      搜尋: 'Search',
      操作: 'Actions',
      收合側邊欄: 'Collapse sidebar',
      釘選側邊欄: 'Pin sidebar',
      取消釘選: 'Unpin sidebar',
      放棄: 'Discard',
      '放棄未儲存的變更？': 'Discard unsaved changes?',
      '{label}？': '{label}?',
      '{name} 上傳進度': 'Upload progress of {name}',
      左右方向鍵查看每一項的數值: 'Use the left and right arrow keys to read each value',
      左右方向鍵查看每一個時間點的數值: 'Use the left and right arrow keys to read each point',
      左右方向鍵移動播放頭: 'Use the left and right arrow keys to move the playhead',
      現在: 'Now',
      預測: 'Forecast',
      回到現在: 'Back to now',
      回放: 'Replay',
      停止回放: 'Stop replay',
      全螢幕: 'Full screen',
      離開全螢幕: 'Exit full screen',
      側欄: 'Side panel',
      更多表格操作: 'More table actions',
      還原預設: 'Restore defaults',
      已還原預設的欄位與欄寬: 'Columns and widths restored to defaults',
      套用的篩選: 'Applied filters',
      '移除篩選：{name}': 'Remove filter: {name}',
      '篩選，已套用 {n} 個條件': 'Filter, {n} conditions applied',
      '{name}：{value}': '{name}: {value}',
      時間控制: 'Time control',
      沒有事件: 'No events',
      人工: 'Manual',
      切換: 'Switch',
      告警: 'Alert',
      '{v}（{t}）': '{v} ({t})',
      這段時間沒有資料: 'No data for this period',
      沒有資料: 'No data',
      差: 'Difference',
      正常: 'Normal',
      '注意 {v}': 'Watch {v}',
      '上限 {v}': 'Limit {v}',
      放大: 'Zoom in',
      其他: 'Other',
      合計: 'Total',
      比例: 'Share',
      上漲: 'Up',
      下跌: 'Down',
      持平: 'Unchanged',
      '（上漲）': ' (up)',
      '（下跌）': ' (down)',
      縮小: 'Zoom out',
      重設視角: 'Reset view',
      次要: 'Secondary',
      '淡色＝次要區域': 'Faded: secondary zone',
      '+ − 縮放，方向鍵平移': '+ − zoom, arrow keys pan',
      '新增「{q}」': 'Add “{q}”',
      '日期格式不正確，請寫成 2026/11/14': 'Invalid date. Use 2026/11/14.',
      更多操作: 'More actions',
      更多: 'More',
      左右滑動: 'Scroll sideways',
      跳到主要內容: 'Skip to main content',
      說明: 'Explain',
      開啟導覽: 'Open navigation',
      顯示方式: 'View',
      顯示線上文字: 'Show line labels',
      線上文字: 'Line labels',
      圖: 'Diagram',
      清單: 'List',
      項目: 'Items',
      關係: 'Relations',
      已展開: 'Expanded',
      已收合: 'Collapsed',
      '已展開，{n} 個子項目': 'Expanded, {n} items',
      '顯示 {n} {unit}': 'Showing {n} {unit}',
      排序: 'Sort',
      '排序：{list}': 'Sort: {list}',
      由小到大: 'ascending',
      由大到小: 'descending',
      '依 {list} 排序': 'Sorted by {list}',
      '，再依 ': ', then by ',
      '、': ', ',
      已還原原本的順序: 'Back to the original order',
      '{name}，第 {n} 排序，{dir}': '{name}, sort level {n}, {dir}',
      '「{name}」第 {n} 排序；按 Alt＋上下方向鍵調整順序': '{name}, sort level {n}. Alt+Up or Down moves it',
      '「{name}」第 {n} 排序': '{name}, sort level {n}',
      '拖曳，或按 Alt＋上下方向鍵調整順序': 'Drag, or press Alt+Up or Alt+Down to reorder',
      '上移「{name}」': 'Move {name} up',
      '下移「{name}」': 'Move {name} down',
      '拖曳或按左右方向鍵調整；按一下依序加寬，按 Enter 還原': 'Drag or press Left and Right to resize; click to widen step by step, Enter to reset',
      '「{name}」欄寬 {n} px': '{name} column width {n} px',
      '已還原「{name}」欄寬': '{name} column width reset',
      '（改善）': ' (better)',
      '（變差）': ' (worse)',
      長條圖: 'Bar chart',
      折線圖: 'Line chart',
      時間點: 'Time',
      數值: 'Value',
      '數值（{unit}）': 'Value ({unit})',
      '{name}（{unit}）': '{name} ({unit})',
      '「{name}」的方向': 'Direction of {name}',
      '移除「{name}」排序': 'Remove the sort by {name}',
      '照資料原本的順序。': 'In the original order.',
      再依: 'Then by',
      排序依據: 'Sort by',
      再依哪一欄: 'Then by which column',
      依哪一欄排序: 'Sort by which column',
      '最多 {n} 層排序。': 'Up to {n} sort levels.',
      '找到 {n} 筆結果': '{n} results',
      '第 {a} 步，共 {b} 步': 'Step {a} of {b}',
      '說明 {name}': 'Explain {name}',
      程式碼: 'Code',
      '第 {n} 行': 'Line {n}',
      '第 {n} 層': 'Level {n}',
      第一行: 'First line',
      最後一行: 'Last line',
      '上 20 行': '20 lines up',
      '下 20 行': '20 lines down',
      上一段: 'Previous section',
      下一段: 'Next section',
      '上一行／下一行': 'Previous / next line',
      '上一個／下一個連結': 'Previous / next link',
      '上一個／下一個名詞': 'Previous / next term',
      '上一個／下一個連結或名詞': 'Previous / next link or term',
      回到這一行: 'Back to the line',
      開啟: 'Open',
      '{name}，第 {n} 行': '{name}, line {n}',
      '顯示 {n} 筆，另有 {m} 筆，請輸入更長的字': 'Showing {n}, {m} more: type more to narrow it down',
      '縮排 {n} 格': 'indented {n} spaces',
      '縮排 {n} 個 tab': 'indented {n} tabs',
      '縮排 {a} 個 tab、{b} 格': 'indented {a} tabs and {b} spaces',
      向右捲動: 'Scroll right',
      筆: 'rows',
      '1 筆': '1 row',
      // Separators: full-width in Chinese, ASCII and a space in English.
      '，': ', ',
      '：': ': ',
      '。': '. ',
      '來自 {from}，{label}': 'From {from}, {label}',
      '{from} 到 {to}，{what}': '{from} to {to}, {what}',
      到: 'to',
      '{label}（{inferred}）': '{label} ({inferred})',
      調整面板寬度: 'Resize the panel',
      調整架構圖高度: 'Resize the diagram height',
      '調整「{name}」欄寬': 'Resize the column {name}',
      放大表格: 'Enlarge the table',
      表格: 'Table',
      '{n} px': '{n} px',
      '主要區域 {a} px，面板 {b} px': 'Main area {a} px, panel {b} px',
      '面板 {n} px': 'Panel {n} px',
      '拖曳或按左右方向鍵調整；按一下切換預設寬度，按兩下或 Enter 還原':
        'Drag or press the left and right arrow keys to resize; click to step through preset widths; double-click or Enter to reset',
      '拖曳或按方向鍵調整；按一下切換預設大小，按兩下還原': 'Drag or press the arrow keys to resize; click to step through preset sizes; double-click to reset',
      '{label} {n} px': '{label} {n} px',
      '拖曳或按上下方向鍵調整；按一下切換預設高度，按 Enter 還原':
        'Drag or press the up and down arrow keys to resize; click to step through preset heights; Enter to reset',
      '架構圖高度 {n} px': 'Diagram height {n} px',
      外部: 'External',
      詳細: 'Details',
      '展開 {name}': 'Expand {name}',
      '收合 {name}': 'Collapse {name}',
      字: 'characters',
      'C 語言': 'C',
      程式語言: 'Language',
      全部頁面: 'All pages',
      '最近 30 天': 'Last 30 days',
      '最近 7 天': 'Last 7 days',
      期間: 'Period',
      未讀: 'Unread',
      本月: 'This month',
      沒有符合的資料: 'No matching data',
      沒有通知: 'No notifications',
      清除: 'Clear',
      清除搜尋: 'Clear search',
      登入: 'Sign in',
      發生錯誤: 'Something went wrong',
      '移除 {name}': 'Remove {name}',
      '已移除 {name}': 'Removed {name}',
      '清除{name}': 'Clear {name}',
      '已清除{name}': 'Cleared {name}',
      '第 {a} 至 {b} {unit}，共 {n} {unit}': '{a} to {b} of {n}',
      繼續編輯: 'Keep editing',
      '自訂強調色（色碼）': 'Custom accent color (hex)',
      '已達 {n} 字上限': 'Reached the {n}-character limit',
      '另外 {n} 個：{list}': '{n} more: {list}',
      關閉通知: 'Close notification',
      '色碼格式不正確，請輸入 # 加 6 碼，例如 #2457d6': 'Not a color code. Type # and 6 digits, e.g. #2457d6',
      '色碼格式不正確，例如 #2457d6': 'Invalid hex, e.g. #2457d6',
      設定分類: 'Settings sections',
      請輸入密碼: 'Enter your password',
      請輸入帳號: 'Enter your username',
      請選擇: 'Select',
      路徑: 'Breadcrumb',
      較上週: 'vs last week',
      載入中: 'Loading',
      '輸入 # 加 6 碼': 'Enter # and 6 digits',
      通知: 'Notifications',
      '通知，{n} 則未讀': 'Notifications, {n} unread',
      通知中心: 'Notifications',
      '通知中心，{n} 則未讀': 'Notifications, {n} unread',
      '選取第 {n} 筆': 'Select row {n}',
      選擇日期: 'Choose date',
      選擇期間: 'Choose period',
      選擇檔案: 'choose files',
      重試: 'Retry',
      開啟日曆: 'Open calendar',
      關閉: 'Close',
      '關閉後，剛才的修改不會保留。': 'If you close now, your changes will be lost.',
      關閉提示: 'Dismiss',
      鍵盤操作: 'Keyboard',
      顯示或關閉這份說明: 'Show or hide this list',
      // Workbench region names: the plain key is the standalone form (a label, the start of a sentence); 「句中::」
      // is the form inside a sentence, after 「the」. Proper names keep their capital there, common nouns do not.
      檔案總管: 'Explorer',
      右側欄: 'Side bar',
      下方面板: 'Panel',
      '句中::檔案總管': 'Explorer',
      '句中::右側欄': 'side bar',
      '句中::下方面板': 'panel',
      有新內容: 'New content',
      '更多分頁（{n} 個）': 'More tabs ({n})',
      '更多 {n}': '{n} more',
      位置不變: 'Same place',
      放開以排在這裡: 'Drop to place it here',
      '放開以移到{region}': 'Drop to move to the {region}',
      '把目前分頁移到{region}': 'Move this tab to the {region}',
      '收合{region}': 'Hide the {region}',
      '關閉{region}': 'Close the {region}',
      '{region}寬度': '{region} width',
      '{region}高度': '{region} height',
      面板高度: 'Panel height',
      面板分頁: 'Panel tabs',
      目前分頁往左移: 'Move this tab left',
      目前分頁往右移: 'Move this tab right',
      收起面板: 'Hide the panel',
      編輯器: 'Editor',
      開始: 'Start',
      'AI 說明': 'AI note',
      'AI 撰寫': 'AI-written',
      '（{v}）': ' ({v})',
      隱藏密碼: 'Hide password',
      顯示密碼: 'Show password',
      '（今天）': ' (today)',
      伺服器暫時無法回應: 'The server is not responding',
      找不到這個頁面: 'Page not found',
      沒有權限查看這個頁面: 'You do not have access to this page',
      '網址可能打錯了，或這個頁面已經移除。': 'The address may be wrong, or the page has been removed.',
      '這個問題已經記錄下來，請稍後重新整理再試。': 'The problem has been logged. Refresh the page later.',
      '請向管理員申請權限，或切換成有權限的帳號。': 'Ask an admin for access, or switch to an account that has it.',
      自動: 'Auto',
      淺色: 'Light',
      深色: 'Dark',
      藍: 'Blue',
      靛: 'Indigo',
      紫: 'Purple',
      桃紅: 'Pink',
      紅: 'Red',
      橘: 'Orange',
      綠: 'Green',
      青: 'Teal',
      草稿: 'Draft',
      進行中: 'In progress',
      審核中: 'In review',
      完成: 'Done',
      '{a} 至 {b}': '{a} to {b}',
      '{a} 以上': '{a} or more',
      '{b} 以下': '{b} or less',
      至: 'to',
      注意: 'Watch',
      超過上限: 'Over limit',
      上下方向鍵: 'Up and Down arrows',
      左右方向鍵: 'Left and Right arrows',
      失敗: 'Failed',
      已關閉: 'Closed',
      已暫停: 'Paused',
      在線: 'Online',
      '（在新分頁開啟）': ' (opens in a new tab)',
      '{lang} 程式碼': '{lang} code',
      檢視: 'Views',
      '{n} {unit}': '{n} {unit}',
      '{n} / {total} {unit}': '{n} / {total} {unit}',
      '{n} / {total}': '{n} / {total}',
      '{total} {unit}中的 {n} {unit}': '{n} of {total} {unit}',
      '{total} 中的 {n}': '{n} of {total}',
      欄位: 'Columns',
      顯示的欄位: 'Visible columns',
      清除篩選: 'Clear filters',
      清除全部: 'Clear all',
      篩選: 'Filter',
      最低: 'Min',
      最高: 'Max',
      '合計 {n} {unit}': 'Total: {n}',
      平均: 'Avg',
      '選取 {name}': 'Select {name}',
      '{n} 個新': '{n} new',
      '{n} 個檔案': '{n} files',
      '下載 {name}': 'Download {name}',
      '已選 {n} 個檔案': '{n} files selected',
      '共 {size}': '{size} total',
      清除選取: 'Clear selection',
      下載: 'Download',
      全部展開: 'Expand all',
      全部收合: 'Collapse all',
      這裡還沒有檔案: 'No files here yet',
      顯示全部: 'Show all',
      收合: 'Collapse',
      '清單::收合': 'Show less',
      依狀態篩選: 'Filter by status',
      展開: 'Expand',
      沒有項目: 'Nothing here',
      即時: 'Live',
      已過期: 'Stale',
      離線: 'Offline',
      切換專案: 'Switch project',
      '切換專案，目前是 {name}': 'Switch project, now {name}',
      推測: 'Inferred',
      '{n} 個項目': '{n} items',
      '1 個項目': '1 item',
      '{a} 個項目使用，共 {b} 次': 'Used {b} times by {a} items',
      共用項目: 'Shared',
      次數越多線越粗: 'Thicker lines mean more often',
      架構圖: 'Architecture',
      '{n} 次': '{n} uses',
      '1 次': '1 use',
      '使用 {n} 次': 'Used {n} times',
      編號的線: 'Numbered lines',
      '複製成 Markdown': 'Copy as Markdown',
      '快選::上個月': 'Last month',
      頁面: 'Page',
      設定: 'Setting',
      指令: 'Command',
      檔案: 'File',
      原始碼: 'Source',
      '顯示全部 {n} 行': 'Show all {n} lines',
      '只顯示第 {n} 行前後': 'Show only around line {n}',
      '無法載入 {name} 的子項目': 'Could not load the children of {name}',
      '找不到符合「{q}」的結果': 'No results for “{q}”',
      輸入名稱開始搜尋: 'Type a name to search',
      搜尋中: 'Searching',
      搜尋結果: 'Search results',
      最近開啟: 'Recently opened',
      選擇: 'Select',
      打開: 'Open',
      取消: 'Cancel',
      略過: 'Skip',
      上一步: 'Back',
      下一步: 'Next',
      建議修正: 'Suggested fix',
      複製修正: 'Copy fix',
      已複製: 'Copied',
      複製程式碼: 'Copy code',
      '原本：': 'Before: ',
      '改成：': 'After: ',
      關閉說明: 'Close explanation',
      '，有說明': ', has an explanation',
      '（說明）': ' (explain)',
      '搜尋（{k}）': 'Search ({k})',
      確定的關係: 'Confirmed',
      推測的關係: 'Inferred',
      專案宣告的關係: 'Declared by the project',
      宣告: 'Declared',
      外部項目: 'External',
    },
  },
};

function msgsFor(loc: string): Record<string, string> | null {
  return I18N.messages[loc] || I18N.messages[loc.split('-')[0]] || null;
}

/** Translates a built-in zh-TW string into the current locale; {name} placeholders take vars. A key may start with a
 *  context and 「::」 ('快選::上個月'): only the text after it is shown in zh-TW. */
export function tr(key: string, vars?: Record<string, string | number>): string {
  // zh-TW (and zh-Hant) is the source text; other Chinese locales (zh-CN) use the messages an app adds for them.
  const m = isZhTW() ? null : msgsFor(I18N.locale);
  // A context before 「::」 tells apart one word with two meanings ('快選::上個月' is Last month, '上個月' Previous
  // month); zh-TW shows the text after it, and a locale without the context key uses the plain one.
  const at = key.indexOf('::');
  const text = at >= 0 ? key.slice(at + 2) : key;
  const out = m?.[key] ?? (at >= 0 ? m?.[text] : undefined) ?? text;
  return vars ? out.replace(/\{(\w+)\}/g, (a, k: string) => (vars[k] !== undefined ? String(vars[k]) : a)) : out;
}

/** A count's unit: a function gets the count (for plurals, 「1 row」「2 rows」); a string goes through tr(), and for 1
 *  the message 「1 <unit>」 is used when the locale has one (「1 筆」 → 「1 row」), without the number. */
export type CountUnit = string | ((n: number) => string);
export function unitFor(unit: CountUnit | undefined, n: number): string {
  if (!unit) return '';
  if (typeof unit === 'function') return unit(n);
  if (n === 1) {
    const one = tr('1 ' + unit);
    if (one !== '1 ' + unit) return one.replace(/^1\s*/, '');
  }
  return tr(unit);
}

const localeListeners = new Set<() => void>();

/** Calls f after every change of locale or currency (setLocale) and of messages (addMessages); returns the unsubscribe.
 *  useLocale() is built on it. */
export function subscribeLocale(f: () => void): () => void {
  localeListeners.add(f);
  return () => {
    localeListeners.delete(f);
  };
}

/** Switches the interface language and, optionally, the currency used by format.money. Components that read the
 *  locale with useLocale() (and their children) render again. */
export function setLocale(locale: string, opts?: { currency?: string }): void {
  const next = locale || 'zh-TW';
  const changed = next !== I18N.locale || (!!opts?.currency && opts.currency !== I18N.currency);
  I18N.locale = next;
  if (opts?.currency) I18N.currency = opts.currency;
  if (typeof document !== 'undefined') document.documentElement.setAttribute('lang', I18N.locale);
  if (changed) emitLocale();
}

/** The time zone of every date and time the system shows (format, DataTable, DatePicker, RelativeTime…), e.g.
 *  'Asia/Taipei', so a transaction shows the same day in any browser. Call it once at startup, before the first render,
 *  like setLocale. Without it (or with undefined), the browser's time zone. */
export function setTimeZone(timeZone: string | undefined): void {
  if (timeZone) {
    try {
      new Intl.DateTimeFormat('en-US', { timeZone });
    } catch {
      throw new RangeError(`setTimeZone: "${timeZone}" is not a time zone. Pass an IANA name, e.g. 'Asia/Taipei'.`);
    }
  }
  const changed = timeZone !== I18N.timeZone;
  I18N.timeZone = timeZone || undefined;
  if (changed) emitLocale();
}

/** Tells the subscribers that the locale changed (LocaleProvider, after it set the locale while rendering). */
export function emitLocale(): void {
  localeListeners.forEach((f) => f());
}

/** Adds or overrides translations for a locale. Keys are the zh-TW strings. */
export function addMessages(locale: string, dict: Record<string, string>): void {
  I18N.messages[locale] = { ...I18N.messages[locale], ...dict };
  emitLocale();
}

export const isZhTW = (): boolean => /^zh-(TW|Hant)/i.test(I18N.locale);
