# Slider

## 用法

滑桿：拖曳選一個大概的數字（大小、音量、透明度），改了馬上看到結果。要填準確的數字用 `TextField`，只有幾個選項用 `SegmentedControl`。

```tsx
<Slider label="縮圖大小" value={size} onChange={setSize} onCommit={save} unit="%" />
```

- `onChange` 在拖曳中連續呼叫，用來更新畫面；儲存放在 `onCommit`，放開或按鍵後呼叫一次。
- 範圍用 `min`、`max`（預設 0 到 100），間隔用 `step`（預設 1）。
- 數字後面的單位用 `unit`（數字和單位之間有空格）；要換算時用 `format={(v) => …}`，螢幕閱讀器也讀這段文字。
- 目前的數字固定顯示在標籤右邊；`hideLabel` 時顯示在滑桿右邊。

## 細節

- 填色的末端一直在滑塊的中心，兩者都沒有動畫，拖曳時不會分開。最小值和最大值時滑塊不超出線的兩端。
- 線高 6 px，滑塊 20 px；可以按的範圍高 32 px，觸控螢幕是 48 px。
- 鍵盤：方向鍵移動一格，Shift 加方向鍵和 Page Up、Page Down 移動 10，Home、End 到兩端。
- 底層是 Base UI 的 Slider；給 `name` 時數字隨表單送出。
