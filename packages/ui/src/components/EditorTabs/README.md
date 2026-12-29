# EditorTabs

## 用法

像 VS Code 的編輯器分頁列：開著的檔案或終端機，可以關閉、拖曳換位置，作用中的分頁和下方內容連成一塊。同一頁裡固定的幾個檢視用 Tabs；要整頁的檔案總管、側欄和面板用 Workbench。

```tsx
<EditorTabs
  label="終端機"
  items={terms.map((t) => ({ id: t.id, label: t.name, icon: 'terminal-window', closable: terms.length > 1 }))}
  value={open}
  onChange={(id, { keyboard }) => {
    setOpen(id);
    if (!keyboard) focusTerminal(id);
  }}
  onClose={closeTerminal}
  onMove={(id, beforeId) => moveTerminal(id, beforeId)}
  idPrefix="term"
  add={<IconButton variant="quiet" icon="plus" label="新增終端機" onClick={newTerminal} />}
/>
<div role="tabpanel" id={`term-panel-${open}`} aria-labelledby={`term-tab-${open}`}>…</div>
```

- 分頁列直接放在內容上面，中間不留空隙、不加線。內容的底色不是 `surface` 時用 `ground` 給同一個顏色（token 名稱或顏色）。
- `onChange` 的 `keyboard` 是 `true` 時（左右鍵、Home、End），焦點要留在分頁上；`false` 時（點一下、Enter、空白鍵，也包含點已經開著的分頁）可以把焦點移進內容。
- `onClose` 由頁面移除那一項，關的是開著的分頁時也要換 `value`。不能關的加 `closable: false`，例如只剩一個時。
- 給 `onMove` 才能拖曳：把 `id` 放到 `beforeId` 前面，`null` 是最後。放在原位不會呼叫。
- 多排分頁用同一個 `group` 就能互相拖；`id` 在這幾排之間不能重複，`onMove` 是在放下的那一排呼叫，由頁面從原本那排移除。
- `add` 和 `actions` 放 `variant="quiet"` 的 IconButton。

## 拖到外面的區域

`onDragStart(id)` 時顯示頁面自己的放置區（例如「放到右邊分割」），由那個區域處理瀏覽器的 `dragover`（要呼叫 `preventDefault()`）和 `drop`，拖的是哪一個用 `onDragStart` 記下的 `id`。`onDragEnd` 在放下或取消之後呼叫一次，用來收起放置區；分頁移到另一排、原本那排消失時也會呼叫。

## 細節

- 整排高 36 px，底色比內容深一級（深色主題的內容是純黑，所以是亮一級）。作用中的分頁上緣圓角，底部兩側是 8 px 的反向圓角，沒有色線和底線。
- 其他分頁的字是 `ink-muted`，彼此之間有短的直線，作用中的分頁兩旁沒有。
- × 在作用中、滑過和鍵盤聚焦時顯示。觸控螢幕上整排高 48 px，× 一律顯示、寬 48 px。
- `live={false}`：頁面上有好幾排、現在用的是另一排時，作用中的分頁文字也用 `ink-muted`。
- 名稱最寬 160 px，超過時截斷，滑過或聚焦時用提示顯示全名。
- 分頁太多時左右捲動（滑鼠滾輪也可以），有更多分頁的一側淡出；作用中的分頁自動捲進畫面，「+」和右側按鈕不跟著捲。
- 鍵盤：左右鍵、Home、End 切換，Delete 關閉，Shift 加左右鍵移動位置。滑鼠中鍵也能關閉。關閉後，原本在分頁上的焦點移到作用中的分頁。
- 拖曳用瀏覽器內建的拖放；放下的位置有 2 px 強調色直線。觸控螢幕能不能拖要看瀏覽器（長按後拖），所以重要的移動另外給按鈕或選單。
- 螢幕閱讀器：分頁裡不能有按鈕，所以 × 對它隱藏，整排後面另有「關閉 main.c」按鈕，關閉作用中的分頁。
- `idPrefix`：分頁的 id 是 `<idPrefix>-tab-<id>`，內容（`role="tabpanel"`）的 id 要是 `<idPrefix>-panel-<id>`。
