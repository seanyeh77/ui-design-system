# 維護設計系統

改這個 repo（元件、token、規則、工具）時讀這份；只是用設計系統做頁面時讀 [AGENTS.md](../AGENTS.md)。

## 結構

pnpm workspace。`pnpm install` 之後，`pnpm check` 依序 build、型別檢查、lint 和測試全部套件（本機平常只跑相關的測試，見「發布」）；CI 另外跑文件網站、每個預覽的 `ui check` 和畫面比對。CI 的工作平行：`unit`（build、型別、lint、其他套件和 jsdom 的測試）、`browser`（Chromium 的測試分 3 份）、`shots`（`ui check` 和截圖分 4 份），`check` 和 `pages` 彙整結果，是 main 必要的兩個檢查；Chromium 需要的系統套件快取在 Actions cache。

| 路徑 | 內容 |
| --- | --- |
| `packages/tokens/tokens.json` | 所有 token（淺色、深色）和 preset，`usage` 一律英文。`pnpm --filter @seanyeh77/tokens build` 產生 CSS、Tailwind 主題和型別。 |
| `packages/ui/src/components/<Name>/` | `<Name>.tsx`、`README.md`、`<Name>.preview.tsx`（範例：文件網站的 `/preview/<Name>.html`、畫面比對的頁面、Design System artifact 的卡片）、`<Name>.stories.tsx`（Storybook） |
| `packages/ui/previews/` | `pnpm build` 從每個 `<Name>.preview.tsx` 產生的獨立 HTML 頁面（`packages/ui/scripts/previews.ts`），不 commit、不發布；頁面載入 `bundle.js`，用 `window.React` 和 `window.UI` 執行，所以也測到 bundle |
| `packages/ui/src/components/<Name>/<Name>.css`、`packages/ui/src/styles/*.css` | 元件樣式，只用 token 變數：每個元件一個檔，加上共用檔（`base`、`field`、`chart`、`motion`、`table`、`utilities`、`touch`、`floating`、`focus`）。`packages/ui/src/styles.css` 依 cascade 順序列出每個檔，build 把它們合成 `dist/styles.css`（在 `@layer ui.components` 裡）並寫出 `dist/css/` 的分檔。新的 CSS 檔要加進這份清單（否則 `pnpm test` 失敗）。 |
| `packages/blocks/src/` | 頁面範本；根目錄的 `registry.json` 列出它們。文件網站的 shadcn registry（`/r/<name>.json`）和 `ui add` 用的 `packages/cli/dist/templates.json` 都在 build 時從這兩處產生 |
| `packages/eslint-plugin-ui`、`packages/cli` | lint 規則、`ui check`、`ui shots`、`ui docs`、`ui list`、`ui add` |
| `tests/visual/baseline.sha256` | 這個 commit 用的畫面基準圖是哪一版。圖不進 git（每次更新都會永久留在歷史裡），放在 GitHub release `visual-baselines` 的附件；`scripts/visual-baselines.sh pull` 下載到 `tests/visual/baseline/`：`<Name>-<390 或 1280>-<light 或 dark>.png` |
| `apps/docs` | Storybook；`pnpm site` 把整個文件網站建到 `site/`（含 `llms.txt` 和 `/md/`） |
| `docs/` | `guidelines.md`（核心規則）、主題檔、這份、`decisions.md`（決策紀錄，2026 年 11 月為止的在 `docs/archive/`）；`docs/maintaining/` 放元件的實作規格 |

## 元件

- TypeScript strict、React 19（`ref` 是 prop），會浮起或鎖焦點的都用 Base UI。從 `src/index.ts` 匯出元件和它的型別。
- 每個 prop 一行 JSDoc（會變成 props 表格）；`scripts/check-jsdoc.ts` 在 `pnpm test` 檢查每個匯出的 `*Props`。寫錯就編譯不過的型別優於 README 的一句話；型別擋不住的加 `devWarn`，寫原因和修法（英文）。
- 新元件要有 `README.md`、`<Name>.preview.tsx` 和 story；有行為時加測試（`src/**/*.test.tsx`，Vitest 跑在真的 Chromium）。每個 story 也會在 jsdom 裡渲染、點擊和伺服器渲染（`src/components.jsdom.test.tsx`）：呼叫只有瀏覽器有的 API（`ResizeObserver`、Range 量測、canvas、`scrollIntoView`、pointer capture）前先檢查，不 polyfill 全域。
- 範例只寫一次，寫在 `<Name>.preview.tsx`：`export default function Preview()` 畫出範例，`export const dsCard = { group: 'Data', height: 400 };` 寫成一行（`bodyStyle: 'padding: 0'` 用在佔滿整頁的元件）。React 和 `../../index` 在頁面上換成 bundle 的全域變數，其他相對 import（例如 `./sample`）會打包進頁面。
- story 檔的 `Default` 直接畫 `<Preview />`，其他 story 只放預覽沒有的狀態；兩邊共用的資料從預覽檔 export。
- 分組：`group` 是 `ui list` 和 `llms.txt` 的分組，名稱在 `packages/cli/src/usage.ts` 的 `GROUPS`。沒有預覽的模組（hook）在 README 最後加一行 `<!-- @dsCard group="Forms" -->`。
- 依元件寬度改變版面時用 `internal/util` 的 `useWidth` 或 `watchSize`，不自己開 `ResizeObserver`（lint 會擋）：隱藏的元件寬度是 0，要沿用上次量到的。`src/hidden.test.tsx` 檢查隱藏再顯示的畫面不變，新的這類元件加一個 case。
- 可以拖曳的分隔線用 `internal/divider` 的 `useDivider`（拖曳、點一下換預設大小、按兩下還原、方向鍵、`role="separator"`），不自己呼叫 `setPointerCapture`（lint 會擋）：各元件不同的行為是它的選項。其他手勢（平移、捲動圖表、排序）在那一行寫 `eslint-disable-next-line` 和原因。
- `@media`、`@container` 裡的規則寫在同一個 selector 的一般規則後面，否則會被蓋掉（`pnpm test` 會擋）。
- 名稱和預設文字不限專案：不用某個專案的詞（不把「函式」「編譯器」寫成內建文字），專案用 props 傳自己的字。

## 文件

- 用繁體中文，技術名詞保留英文，每個數字帶單位。只寫現在的規則，不寫開發經過（「以前」「升級後」「原本」）；改法寫在 changeset。
- README 以 `## 用法` 開頭：一句話（是什麼、什麼時候用、不用時改用什麼）、最小範例、3 到 6 條最常寫錯的規則，細節放在後面的 `##`。第一句是 `llms.txt` 和 `ui list` 的摘要。README 保持在約 8 KB 以內，agent 用不到的實作規格放 `docs/maintaining/<Name>.md`。
- 規則放哪裡：單一元件的規則在它的 README；每一頁都需要的在 `docs/guidelines.md`；某一種頁面的在它的主題檔。每條規則只說一次，其他地方給連結。新的主題檔加進 `packages/cli/src/usage.ts` 的 `GUIDES`（`llms.txt` 和 `ui docs` 的閱讀順序）和 `apps/docs/scripts/pages.ts`。
- AGENTS.md 是做頁面的閱讀路徑（套件裡的 `docs/agents.md` 是它的複本），保持精簡（約 6 KB）。

## 畫面比對

- CI 對每個 `site/preview/*.html` 在 390 px 與 1280 px、淺色與深色截圖（`ui shots … --compare tests/visual/baseline --diff visual-diff`），和基準圖不同就失敗：顏色距離超過 0.1 的像素算不同，超過 0.02 % 的像素不同或尺寸改變就算有變化。job summary 列出變化的圖，`visual-diff` artifact 有 `<name>-diff.png`（紅色是差異）、`-expected.png`、`-actual.png`。
- 基準圖是用 Playwright 的 Chromium 畫的：`packages/ui` 和 `packages/cli` 把 `playwright` 釘在同一個確切版本（`shots.test.ts` 檢查），CI 依這個版本快取瀏覽器。升級 Playwright 時兩邊一起改，並重新產生基準圖。
- 改變是預期的，或新的預覽還沒有基準圖時：在分支上跑 **Update visual baselines** workflow（Actions → Update visual baselines → Run workflow）。它以 `baselines: true` 啟動一次 CI：測試照常跑，`ui check` 和截圖分成 4 份平行跑（`shots` job），截到的圖直接當成新的基準圖，由 `pages` job 以「更新畫面基準圖」commit 並推回分支；不再對那個 commit 另跑一次 CI（同一份程式剛截的圖，重截比對不會不同），`main` 沿用這次的結果（見「發布」）。跑之前先看 diff：它接受所有變化；不穩定的截圖（同一頁兩次截出來不同）不會被這一步抓到，`main` 之後的一般 CI 比對才會發現。不要 commit 自己電腦產生的基準圖：字型和 Chromium 版本畫出的字略有不同，CI 會失敗。本機在 `pnpm build && pnpm site && scripts/visual-baselines.sh pull` 之後用 `node packages/cli/dist/cli.js shots site/preview/<Name>.html --compare tests/visual/baseline --diff visual-diff` 看變化（只到本機和 CI 畫得一樣的程度）。

## 發布

- 改到已發布的套件就加 changeset（`pnpm changeset`）；不需要發布的改動加空的（`pnpm changeset --empty`）。
- 同一批改動一起發布：每次有畫面變更的發布固定要約 9 分鐘（CI 約 4 分，npm 開始提供下載約 4 到 5 分），同一批回饋做完再一起發一版，不要一個請求發一版。
- 發布不開 PR：同一個 commit 裡跑 `pnpm version-packages`，也就是 `changeset version`（升版、寫 CHANGELOG、刪掉 changeset）之後 `scripts/pin-version.ts` 把 AGENTS.md 和 README.md 釘住的版本（`/dist/<version>/`、jsDelivr 的 `@<version>`）改成新版本；`pnpm lint` 檢查兩者一致。
- 推之前在本機跑 `pnpm build`、`pnpm typecheck`、`pnpm lint`，以及改到的元件自己的測試和新加的測試（在 `packages/ui` 跑 `npx vitest run src/components/<Name>`）；全部測試在 CI 跑（約 2.5 分鐘），本機不重跑。改到很多元件都用的共用程式時用 `pnpm test:changed`（`scripts/test-changed.ts`，只跑和 `origin/main` 相比有關的測試），要跑全部時用 `pnpm check`。
- 視覺變更：改到 CSS（元件的 `.css`、`packages/ui/src/styles/`）、元件畫出的 markup（`packages/ui/src/components/<Name>/` 裡的 `.tsx`、`.ts`，不含 story 和測試）、`<Name>.preview.tsx` 或 token 和字型（`packages/tokens/`）；`packages/ui/src` 的共用程式、`packages/ui/scripts/previews.ts`、`scripts/site.ts`、`ui shots` 的程式和相依套件也算（會影響所有預覽）。README、文件、測試、story、lint 規則、`ui check` 和 CI 設定不算。`pnpm changed:visual` 列出改到的視覺檔案和可能改變的預覽。
  - 視覺變更：`git push -f origin <branch>:ci-shots`，在 `ci-shots` 跑 Update visual baselines（見「畫面比對」），那一次 CI 通過（包含 commit 基準圖）、看過變化的圖後，把 `main` 快轉到 `ci-shots`。
  - 其他改動：直接 push `main`。判斷錯了只會讓 `main` 的 CI 畫面比對失敗，Release 不會跑。
- `main` 的 CI 沿用同一個 commit 在 `ci-shots` 的結果：push `main` 時，`reuse` job 找到同一個 SHA 在其他分支成功的 CI（`check` 和 `pages` 都成功）就跳過這兩個 job，「更新畫面基準圖」commit（只改 `tests/visual/baseline.sha256`、作者是 github-actions[bot]、只有一個 parent）找的是 parent 的 baselines 那次 CI，條件是它的 `pages` 確實 commit 了基準圖。整個 workflow 約 1 分鐘內以 `success` 結束，Release 和 Docs site 照常開始；找不到、失敗或被取消的都不算，照舊完整跑。若 branch protection 把 `check`、`pages` 設為必要檢查，被跳過的 job 對必要檢查算通過。
- Release（`publish.yml`）和 Docs site（`pages.yml`）都在 `main` 的 push 跑完 CI 且成功後才開始（`workflow_run`），用的是 CI 測過的那個 commit；CI 失敗時兩者都不跑。Docs site 也可以在 Actions 手動執行，重建目前的 `main`。
- Release 沒有找到 changeset 時跑 `pnpm release`：發布 npm 上還沒有的版本，經由 trusted publishing（每個套件在 npmjs.com 把這個 repo 的 `publish.yml` 設為 Trusted Publisher，不用 token），並推送 git tag。之後等到每個發布的套件都能從 npm 下載（tarball 回 200，最多 20 分鐘；ui 和 tokens 通常要 4 分鐘左右。npm 會把 404 快取約 5 分鐘，所以每次檢查都帶不同的 query；自己用 `curl` 查時也要帶，否則會讓下載更晚開始），有一個下載不到就失敗並列出：ui 依賴同版本的 tokens，tokens 還下載不到時，安裝這個版本一律失敗。
- 保底：`main` 上還有 changeset（沒跑 `pnpm version-packages`）時，Release 開或更新「Version packages」PR，裡面跑同一個 `pnpm run version-packages`。這個 PR 由 workflow token 推送，GitHub 不會自動對它跑 CI，所以 Release 用 `workflow_dispatch` 在 `changeset-release/main` 上啟動 CI，結果掛在 PR 的 commit 上。合併後照上一條發布。
- commit 不加 Claude 的 co-author 或 Claude-Session trailer。

## 設計決策

- 新的設計決策由 SeanYeh 決定：他從每個選項都有 live demo 的 option lab 裡挑。提出選項，不自己改 token、規則或元件行為。
- 只記錄使用者確認過的：規則寫進上面說的檔案，每次 lab 決定的原話寫進 `docs/decisions.md`。
- 自己選的預設值一定要標出來：寫在 `docs/decisions.md` 的「AI 定的細節（待確認）」，不論是哪個 agent 選的；SeanYeh 把細節交給 agent 時，連同他的原話記下來。不另外做索引：要列出待確認的項目時搜尋這個標題。
