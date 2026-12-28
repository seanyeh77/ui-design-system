# SystemDiagram

## 用法

設備與管線的系統圖：由上到下幾排設備，中間是送水和回水的管線，最下面是它們供應的區域。看各區在建築裡的位置用 FloorPlan 或 ZoneMap；程式的架構和呼叫關係用 LayerGraph。

```tsx
<SystemDiagram
  label="空調系統圖"
  rows={[
    [
      { id: 'ct1', name: '冷卻水塔 1', kind: '開放式' },
      { id: 'ct2', name: '冷卻水塔 2', kind: '開放式' },
    ],
    [{ id: 'ch1', name: '冰水主機', kind: '離心式' }],
  ]}
  loops={[
    { id: 'cooling', name: '冷卻水', supply: { name: '冷卻水送水' }, return: { name: '冷卻水回水' } },
    { id: 'chilled', name: '冰水', supply: { name: '冰水送水' }, return: { name: '冰水回水' } },
  ]}
  zones={[
    { id: 'z1', name: '展覽廳', value: 23.4, unit: '°C' },
    { id: 'z2', name: '控制室', value: 28.9, unit: '°C', tone: 'danger', state: '超過上限' },
  ]}
  zonesLabel="風機盤管"
  min={20}
  max={30}
  value={selected}
  onChange={setSelected}
/>
```

- 每排設備配一條水路：`loops[0]` 在第 1 排和第 2 排之間，最後一條接到區域。`supply` 往下流，`return` 往上流。
- `id` 在設備、水路、區域之間不能重複：`value` 和 `onChange(id, kind)` 用同一組。通常點了就在右側開 Drawer 看細節，把 `value` 設成開著的那一項，關閉時設回 `null`。
- 管線上不寫字也不寫數字，名稱在圖例，數值放在 Drawer。
- 沒有細節可看的設備、水路、區域加 `selectable: false`：不是按鈕，水路也沒有圓點。
- 區域的欄位和 ZoneMap 的 `Zone` 相同（`tone`、`state`、`forecast`、`fill`、`value: null` 是沒有資料），沒有 `area` 和 `detail`。
- 放在 `Card` 裡：交叉處的空隙是 `surface` 色，放在別的底色上會看到一小段白線。

## 細節

- 管線 3 px，交叉處上面那條的兩側各空 3 px，箭頭貼著水流進去的方塊。滑過、鍵盤聚焦或選取一條水路時，兩條管線變成 5 px、圓點填滿。
- 圓點 16 px，每條水路兩個（送水、回水各一個），不隨設備台數增加。
- 兩排之間整塊都可以點，高 88 px。鍵盤的順序由上到下：設備、水路、下一排設備、水路、區域。螢幕閱讀器念「冷卻水，冷卻水塔 1、冷卻水塔 2 到 冰水主機」。
- 顏色：`supply.color`、`return.color` 給 token 名稱（`'chart-3'`）或對底色 3:1 以上的顏色。預設接到區域的送水是 `chart-1`，設備之間的送水是 `chart-2`，回水都是 `line-strong`。
- 設備方塊寬 74 至 160 px，每排同寬、置中。設備和區域的名稱最多兩行，更長時截斷，滑過或用鍵盤移到時顯示全名。一排放不下時，最後一格是「另 N 台」，點開列出其餘設備；裡面有需要注意的設備時，前面有警示圖示。
- 設備的 `tone`（`warning`、`danger`）是 4 px 外框，加一行警示圖示和 `state`（預設「注意」「危險」）。
- 區域格子每格至少寬 104 px，整塊最高 360 px，超過時在裡面捲動。
- `fill`：放在 ConsoleLayout 的主視覺卡片或其他固定高度的直排容器裡，撐滿高度。空間多時管線拉長（72 至 160 px），不夠時區域在裡面捲動，至少留一列。圖本身有最小高度（兩排設備、有圖例時約 420 px）：容器可能更矮時，讓容器捲動（`overflow-y: auto`），或用 `legend={false}` 省下約 32 px。
- `legend={false}` 不顯示圖例；這時頁面要在別的地方說明管線的顏色。
