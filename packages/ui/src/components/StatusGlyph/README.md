# StatusGlyph

## 用法

在一般文字裡放警示、漲跌、完成的小圖示，取代特殊字元 ⚠ ▲ ▼ ✓（規則見 guidelines「不用特殊字元」）。和元件內部用的是同一組圖示和尺寸：表格的一格、一行說明裡用它，看起來和 Meter、Change、ProgressBar 一致。整段狀態用 Badge；一個帶正負號的數字用 Change。

```js
h('span', null, h(UI.StatusGlyph, { kind: 'warning' }), '注意');
h('span', null, h(UI.StatusGlyph, { kind: 'up' }), '+1.85 %');
h('span', null, '完成 ', h(UI.StatusGlyph, { kind: 'done' }));
```

- 只是圖示（`aria-hidden`）：旁邊一定寫字（「注意」「上漲」「完成」），顏色和大小跟著周圍的文字。
- `kind`：`'warning'`（Phosphor `warning`，1 em，右邊留 0.25 em）、`'up'`／`'down'`（實心 caret，0.75 em）、`'done'`（`check`，1 em）。
- 尺寸和樣式在版本之間保持一致；不要自己用 `.ui-glyph-*` class，用這個元件。
