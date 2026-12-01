# CommandPalette

## 用法

一個搜尋找全部：頁面、設定、指令、檔案，以及專案自己的種類。任何頁面按 Ctrl K（Mac 是 Cmd K）都能打開；入口是 TopBar 的搜尋框（`onSearch`）。

```tsx
const [open, setOpen] = React.useState(false);

<TopBar title="專案" onSearch={() => setOpen(true)} />
<CommandPalette
  open={open}
  onOpenChange={setOpen}
  placeholder="搜尋頁面、專案、設定"
  kinds={{ 專案: 'folder' }}
  items={[
    { id: 'p1', kind: '專案', label: 'api-gateway', detail: '最後部署 `v2.4.1`' },
    { id: 's1', kind: 'setting', label: '通知', detail: '部署失敗時寄 Email' },
  ]}
  onSelect={(item) => go(item.id)}
/>
```

- 所有種類混在一起，名稱開頭符合的排前面；專案自己的種類用 `kinds` 指定圖示。
- 名稱是程式碼（函式、路徑、變數）時給 `code: true`；說明裡的程式碼用反引號包起來。
- 資料要從伺服器搜尋時給 `filter: false`，在 `onQueryChange` 裡更新 `items`，等待時給 `loading`。
- 找不到時的提示用 `noResultsText`，不要插入一筆假的項目。
- `open` 和 `onOpenChange(open, reason)` 控制開關（`reason` 是 `'hotkey'`、`'select'`、`'escape'`…）；不給 `open` 時它自己管，Ctrl K 一樣能打開。

## 細節

- 入口：電腦上是 TopBar 的填色搜尋框，手機上（小於 600 px）TopBar 自動換成搜尋圖示。兩者都把 `onSearch` 接到打開面板。
- 樣子：畫面中間浮起的面板，電腦寬 640 px，從視窗高度 12% 的位置開始，最高延伸到視窗底部留 24 px（1440 x 900 時 768 px）；手機上也置中浮起，左右各留 12 px，在頂部列下方，高度最多 55% 螢幕，留位置給鍵盤。
- 結果：所有種類混在一起，名稱開頭符合的排前面，再來是名稱中間符合，最後是說明或關鍵字符合；同分照資料原本的順序。最多顯示 50 筆。
- 每一筆：左邊是種類圖示，名稱（符合的字粗體），下面是次要文字的說明，最多兩行，第三行起用「…」截斷，所以重點可以放在句子後半。螢幕閱讀器先讀種類再讀名稱，例如「環境變數 APP_SHM」。名稱是程式碼（函式、路徑、變數）時給 `code: true`，改用 Geist Mono；說明裡的程式碼用反引號包起來。
- 種類圖示：內建 `kind: 'page'`（頁面，`file-text`）、`'setting'`（設定，`gear`）、`'command'`（指令，`command`）、`'file'`（檔案，`file-code`），名稱跟著語系翻譯；舊的中文名稱（`'頁面'` 等）還能用，開發時會警告。專案自己的種類用 `kinds` 指定（例如 `{ 函式: 'brackets-curly', 環境變數: 'terminal-window' }`），或每筆的 `icon`。`items` 的型別可以加自己的欄位，`onSelect` 收到的是同一個型別。
- 還沒輸入時顯示 `recent`（「最近開啟」）；沒有就顯示提示。找不到時寫「找不到符合「x」的結果」；`noResultsText` 可以換成自己的提示（例如還能怎麼找），`{q}` 是輸入的文字，也可以傳函式。提示不是一筆結果，不會念成「找到 1 筆結果」，也不要為了加提示而插入一筆假的項目。
- 鍵盤：↑ ↓ 選擇，Enter 打開，Esc 或「取消」關閉；面板底部寫這三個按鍵，觸控裝置不顯示。關閉後 focus 回到原本的位置。
- 資料要從伺服器搜尋時給 `filter: false`，在 `onQueryChange` 裡更新 `items`，等待時給 `loading`。

## 無障礙

- 關閉（Esc 或選了結果）後，焦點回到打開它的元素；選了結果而換頁、原本的元素不在了，焦點移到新頁的標題（`focusMain()`）。app 自己換頁時也可以呼叫 `focusMain()`。
- 打字停下後，live region 念出「找到 6 筆結果」或「找不到符合…」。每次輸入新的文字、每次 `loading` 結束都會再念一次，結果數和上次一樣也會念。
- `loading` 時：還沒有結果寫「搜尋中」；已經列出一些結果、還在找更多時，清單下方多一行「搜尋中」，看畫面或讀頁面文字的都知道清單還不是最後的結果。
- 有結果時清單下方一行筆數：「共 30 筆」。呼叫端把結果截斷時，用 `total` 傳截斷前的數量，這行改成「顯示 30 筆，另有 17 筆，請輸入更長的字」，螢幕閱讀器也念這一句。
