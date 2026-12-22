---
'@seanyeh77/ui': minor
---

移除所有已棄用的 prop、型別和匯出。用到下面名稱的頁面要改寫，其他用法和畫面不變；讀者存在瀏覽器裡的選擇照舊讀得到。

| 元件 | 移除的名稱 | 改寫成 |
| --- | --- | --- |
| （匯出） | `consoleZoom` | 不用改寫：ConsoleLayout 自己縮放；頁面要自己的縮放時自己計算 |
| AppShell | `breadcrumb` | 頁面內容最上方放 `<Breadcrumb items={…} />` |
| AppShell | `defaultPinned` | `defaultExpanded` |
| TopBar | `breadcrumb` | 頁面內容最上方放 `<Breadcrumb items={…} />` |
| SideNav | `onToggle` | `onCollapsedChange={(collapsed) => …}` |
| SideNav | `pinned`、`onPinnedChange`、`onPin` | 刪掉；收合用 `collapsed` 和 `onCollapsedChange` |
| SegmentedControl | `items`（`{ id, label, icon }`） | `options`（`{ value, label, icon }`），現在必填 |
| SegmentedControl | 型別 `SegmentedItem` | `SegmentedOption` |
| SettingsLayout | `toast` | 儲存後呼叫 `toast('已儲存', { id: 'saved' })`；AppShell 以外的頁面放一個 `<Toaster />` |
| DataTable | `filter` | `filters={[…]}` |
| DataTable | `widthKey` | `storageKey`（同一個名稱就沿用存過的欄寬和欄位） |
| TreeList | `selectedId` | `value` |
| TreeList | `onSelect(node)` | `onChange(id, node)` |
| TreeList | `selected` | `values` |
| TreeList | `onSelectChange` | `onValuesChange` |
| ZoneMap | `selectedId` | `value` |
| ZoneMap | `onSelect(zone)` | `onChange(id, zone)` |
| Dialog | `onClose` | `onOpenChange={(open) => !open && close()}`；`modal={false}` 的 `onClose` 不變 |
| Dialog | `titleId` | 刪掉，id 自動產生 |
| Drawer | `onClose` | `onOpenChange={(open) => !open && close()}` |
| Tour | `onClose(reason)` | `onOpenChange(open, reason)`；用 `useTour` 時傳 `tour.onOpenChange` |
| NotificationBell | `onOpen` | `onSelect` |
| Workbench | `id` | `storageKey`（同一個名稱就沿用存過的版面） |
| Calendar | `focus` | `month`（跟著值換頁）或 `defaultMonth`（只決定一開始的月份） |
| Select | `aria-label` | `label`，不想顯示時加 `hideLabel` |
| Tag | `variant="forecast"` | `icon="trend-up" tone="info"` |
| Tag | `variant="demo"` | `icon="info"` |
| Tag | `variant="plain"` | 刪掉 |
| Badge | `variant` | 刪掉 |
| LayerGraph | `selected` | `value` |
| LayerGraph | `onSelect` | `onChange` |
| LayerGraph | `sizeLabel` | `labels.size` |
| LayerGraph | `countLabel` | `labels.count` |
| LayerGraph | `externalLabel` | `labels.external` |
| LayerGraph | `sharedLabel` | `labels.shared` |
| LayerGraph | `sharedMeta` | `labels.sharedMeta` |
| LayerGraph | `useLabel` | `labels.use` |
| LayerGraph | `inferredLabel` | `labels.inferred` |
| LayerGraph | `inferredText` | `labels.inferredText` |
| LayerGraph | `declaredLabel` | `labels.declared` |
| LayerGraph | `declaredLegend` | `labels.declaredLegend` |
| LayerGraph | `declaredText` | `labels.declaredText` |
| LayerGraph | `listLabels`（`{ nodes, edges }`） | `labels.listNodes`、`labels.listEdges` |
| LayerGraph | `heightKey`、`scrollKey` | `storageKey` |
