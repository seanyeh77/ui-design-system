# SideNav

## 用法

Dashboard 類頁面的左側導覽，可以收合。AppShell 已經內建（側邊欄、平板抽屜、手機分頁列都由它處理），通常不必單獨使用。

```tsx
<SideNav
  sections={[
    {
      items: [
        { id: 'home', label: '總覽', icon: 'house' },
        { id: 'projects', label: '專案', icon: 'folder' },
      ],
    },
  ]}
  value={page}
  onChange={setPage}
  brand={{ name: '專案中心', href: '/' }}
  account={{ name: '王小明', role: '助教', items: [{ label: '帳號', icon: 'user' }, { label: '登出', icon: 'sign-out', onSelect: logout }] }}
/>
```

- 品牌傳 `{ mark, name, href }`；只有文字時用第一個字放在強調色方塊裡當 logo。
- 選中：整列灰底（比滑過深一點），圖示換實心。收合時滑過或用 Tab 移到圖示，右邊出現頁面名稱。
- 子頁面給 `children`（一層）：父項目右邊有箭頭，點了打開或收起。側邊欄收合時，打開的子清單一起收起；再展開時，原本打開的跟著打開。
- 帳號 `account`：側邊欄底部一塊，圓形頭像（名字第一個字，或給 `avatar` 圖片）、名稱、角色，點了往上打開選單（帳號、切換角色、登出）；收合時只剩頭像，滑過或 Tab 移到時右邊出現名稱。AppShell 給 `account` 時，桌面的側邊欄和平板、手機的導覽抽屜都有。帳號不放進頂部列的「更多」。
- 一組頁面需要名稱時給 `title`（`{ title: '管理', items: […] }`，2 到 6 個字）；沒給時和上一組之間是一條線。收合時名稱換成一條線，平板抽屜和手機的「更多」裡照樣寫出名稱。
- 有子項目的父項目：收合時點了直接進第一個子頁面，頁面內再切換其他子頁面（例如用 Tabs）。
- 收合照受控慣例：`collapsed` 加 `onCollapsedChange(collapsed)`，給了才有收合按鈕。

## 細節

- 寬度：展開 208 px（`sidebar-width`），收合 63 px（`sidebar-collapsed`），底色 `surface-chrome`，右邊一條 `line`。收合時圖示、logo 和頭像都在正中間，位置和展開時一樣。
- 由上到下：品牌（logo 加名稱，見下方「品牌」）、選單項目、收合按鈕。品牌和收合按鈕固定大小；項目太多時，中間的選單自己捲動。
- 項目高度 40 px，滑過灰底（`surface-sub`），組與組之間用分隔線；有名稱的組寫 12 px 灰字，那一列 36 px，收合時一樣高，項目不會上下移動。
- 文字 `ink`，圖示和箭頭 `ink-muted`。選中：整列灰底（`ink` 混 9 % 到 `surface`，比滑過的 `surface-sub` 深一點），圖示換實心、變 `ink`。
- 子清單：排在一條直線（`line`）右邊，直線對齊父項目圖示的中心，名稱對齊父項目的名稱。箭頭收起時朝右、打開時朝下。預設打開；收起時，選中的子項目標在父項目上。
- 動畫：側邊欄的寬度、子清單的高度、名稱的淡入淡出和箭頭同時進行，300 ms（`--dur-toggle`、`--ease-glide`）；設定減少動態時直接切換。
- `storageKey`：把收起了哪些子清單記在 localStorage 的這個名稱；AppShell 用 `ui-nav-closed`。沒給時只記到離開頁面。
- 收合按鈕在左下角，只有圖示、沒有文字。收合後只剩圖示，滑過顯示名稱提示。
- `overlay`：側邊欄只是暫時疊在內容上（AppShell 的圖示列被滑鼠或焦點展開時），按鈕不論寬度都是「展開側邊欄」，按了呼叫 `onCollapsedChange(false)`，讓側邊欄固定在內容旁邊。單獨使用 SideNav 時不需要。
- 收合按鈕滑過或 focus 時，右側出現 Tooltip 寫出動作名稱；Focus 時有 2 px `focus` 外框。
- `label` 是導覽的 `aria-label`，預設「主要導覽」。

## 品牌（brand）

側邊欄最上方的產品名稱。傳 `{ mark, name, href }`：

```tsx
<AppShell brand={{ mark: <img src="/logo.svg" alt="" width={24} height={24} />, name: 'app', href: '/' }} …>
```

- 收合（63 px）：只顯示 `mark`，名稱藏起來。仍是回首頁的連結，Tab 可以停，`aria-label` 是完整的 `name`。
- 展開（208 px）：`mark` 加 `name`。名稱跟著側邊欄展開淡入（300 ms，和變寬同一條曲線，晚 80 ms 開始），收回時 100 ms 淡出。
- `mark` 的位置在每個狀態都一樣：中心對齊下面項目的圖示（離左邊 31 px），展開時不移動。`mark` 最大 24 × 24 px。
- 只傳文字（`brand="專案中心"`）或沒給 `mark`：用名稱的第一個字放在 24 px 的強調色方塊裡當 `mark`（「專」）。沒有 `href` 時不是連結，螢幕閱讀器念完整名稱。
- `onClick` 可以代替 `href`（例如 app 自己切換頁面）。
- 傳一個元素（`brand={<a href="/">…</a>}`）時元件分不出哪部分是 logo，收合時整塊藏起來；開發模式會提醒改用 `{ mark, name, href }`。
- 平板抽屜和手機的「更多」導覽不受影響。
