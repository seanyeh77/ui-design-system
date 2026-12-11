# CodeEditor

## 用法

讓讀者寫程式、改程式的編輯器（CodeMirror 6），用在作業與評測的程式碼送出頁、線上練習；只給人看的程式碼用 CodeView。

```tsx
<CodeEditor
  label="程式碼"
  fileName="main.c"
  value={code}
  onChange={setCode}
  language={language}
  onLanguageChange={setLanguage}
  languages={['c', 'cpp', 'py']}
  resetValue={starter}
  errors={[{ line: 6, message: '缺少「;」' }]}
  actions={<Button variant="primary">送出</Button>}
/>
```

- `label` 一定要給：程式碼區的名稱（「程式碼」或檔名）。
- 編譯錯誤由頁面給 `errors`（`line` 從 1 起算，`column` 可省略）：整行淡紅底、訊息寫在行尾，狀態列的「1 個錯誤」移到第一個錯誤。不畫波浪底線。
- 頁面自己的按鈕（「送出」「執行」）放 `actions`，在上方列最右邊；「重設」「複製」由元件畫。
- 底色和語法顏色和 CodeView 一樣，跟著頁面主題；要深黑或純白時給 `codeTheme="contrast"`，或在 `<html>` 加 `data-code-theme="contrast"` 讓整頁的程式碼一起換。
- 鍵盤：Tab 縮排 4 格，Shift Tab 減少縮排；**先按 Esc 再按 Tab** 離開編輯器（CodeMirror 的標準做法），頁面的操作說明要寫出來。

## 外觀

- 外框裡上方一列 44 px：檔名（等寬、粗體）、語言選單（`languages` 有 2 個以上時；否則不顯示）、右邊「重設」「複製」和 `actions`。手機上放不下時換行。
- 程式碼：Geist Mono 13 px、行高 22 px，有行號，游標所在行淡色底；太長的行自動換行，不橫向捲動。
- 下方狀態列 28 px：「第 6 行，第 18 欄」、語言、右邊錯誤數（紅字粗體，是按鈕）。沒有錯誤時不顯示錯誤數。
- 高度：`height`（數字是 px，也可以是 CSS 長度）固定高度，程式碼在裡面捲動；不給時跟著程式碼變高，至少 10 行。

## 值與語言

- `value` 加 `onChange`（受控），或 `defaultValue`（不受控）。`onChange` 每次編輯都收到整份程式碼；頁面改 `value` 時編輯器跟著換，不會再呼叫 `onChange`，Ctrl Z 也不會復原到頁面給的值之前。
- 語言是 `c`、`cpp`、`py`、`js`、`plain`：`language` 加 `onLanguageChange`，或 `defaultLanguage`。沒給時用 `languages` 的第一個，再沒有就看 `fileName` 的副檔名（`.c`、`.h` 是 C；`.cpp`、`.cc`、`.hpp` 是 C++；`.py`；`.js`）。
- 「重設」：有 `resetValue` 或 `onReset` 時出現。按下後程式碼換回 `resetValue`（可以用 Ctrl Z 復原），再呼叫 `onReset`。`readOnly` 時不顯示。
- `readOnly`：可以選取、複製，不能改；語言選單停用。
- `ref` 的 `goTo(line, column?)` 把游標移到某一行並捲過去，例如頁面自己的錯誤清單點一筆時。

## 錯誤

- 錯誤照行號標示，讀者改程式後仍標在同一個行號，直到頁面給新的 `errors`（重新編譯後）。
- 同一行有好幾個錯誤時，訊息依序以「；」接在行尾。訊息裡反引號中的文字顯示成程式碼。
- 行號超出程式碼範圍的錯誤不顯示，開發時 console 會警告。

## 載入

- CodeMirror 在元件第一次出現時才載入；載入前（以及伺服器渲染、jsdom 測試裡）同一個外框先顯示一樣的行號、顏色和錯誤標示的唯讀文字，載入後換成編輯器，版面不跳動。
- 用 bundler 時是另一個 chunk。用 `bundle.js` 的頁面會從 `bundle.js` 所在的資料夾載入 `codemirror.js`（約 560 KB，gzip 約 190 KB）：自己架設檔案時兩個放在一起。
- CodeMirror 的樣式寫進 `document.adoptedStyleSheets`，不加 `<style>`：CSP 只允許自己的樣式表（`style-src 'self'`）的頁面不用 nonce。不支援 `adoptedStyleSheets` 的瀏覽器（Safari 16.4 以前）才改用 `<style>`。
