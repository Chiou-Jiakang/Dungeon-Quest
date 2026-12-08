# Dungeon Quest 開發歷程

## 2026-11-25

### M0-A：本機專案與環境建置

狀態：完成。

完成項目：

- 確認 Node.js v24.15.0。
- 確認 npm 11.12.1。
- 確認 Git 2.54.0.windows.1。
- 建立 C:/Projects/Dungeon-Quest。
- 使用 Vanilla JavaScript 建立 Vite 專案。
- 安裝基礎相依套件。
- 成功啟動 Vite 開發伺服器。
- 瀏覽器正常顯示預設網頁。
- 加入既有 VS Code 多根目錄工作區。

### M0-B1：Phaser 安裝與結構建立

狀態：完成。

完成項目：

- 安裝並固定 Phaser 4.2.1。
- 確認 Vite 8.3.8。
- 建立 src/scenes/。
- 建立 BootScene.js、MenuScene.js、DungeonScene.js。
- 建立 docs/ 與 tests/。
- npm audit 未發現已知套件漏洞。

技術決策：

- 採用 Phaser 作為 2D 遊戲引擎。
- 採用 JavaScript ES Module。
- 維持單人本機遊戲架構。
- 暫不導入後端與資料庫。

### M0-B2：遊戲初始化與場景管理

狀態：完成。

完成項目：

- 重建 index.html。
- 重建 src/main.js。
- 重建 src/style.css。
- 實作 BootScene。
- 實作 MenuScene。
- 實作 DungeonScene。
- 建立 START GAME 與 BACK TO MENU 互動。
- 建立二維陣列地下城測試地圖。
- 使用藍色方塊展示玩家位置。

驗收結果：

- 必要原始碼檔案：6/6 通過。
- JavaScript 語法檢查：4/4 通過。
- npm audit：0 vulnerabilities。
- Production Build：Exit code 0。
- 建置時間：452 ms。
- 正式建置產物正常產生。
- 瀏覽器操作依開發者回報正常。

已知問題：

- JavaScript 建置容量為 1,370.80 kB。
- gzip 估計容量為 358.41 kB。
- Vite 出現 chunk 超過 500 kB 的警告。
- PowerShell 擷取報告時出現部分亂碼。
- 像素化渲染使文字略有鋸齒。

處理決策：

- 建置容量警告暫不阻礙功能開發。
- M8 評估程式碼分割及效能改善。
- 後續驗收腳本改善文字編碼。
- M7 評估文字清晰度。

### M0-C：遊戲設計規格與開發文件

狀態：完成。

已進行工作：

- 建立七份 Markdown 文件。
- 撰寫初始 README 與 CHANGELOG。
- 撰寫遊戲設計規格。
- 建立系統架構及專案里程碑。
- 整理既有開發歷程及測試紀錄。

驗收與結案結果：

- 七份 Markdown 文件皆成功寫入。
- UTF-8 編碼及文件結構檢查：7/7 通過。
- README 文件連結檢查：6/6 通過。
- Git Ignore 設定檢查：2/2 通過。
- M0-C1 文件驗收合計：15/15 通過。
- M0-C2 示範檔案引用檢查通過。
- 六個未使用的 Vite 示範檔案已移至外部備份。
- 九個必要專案檔案均保留。
- 清理後 Production Build 成功，Exit code 0。
- 清理後建置時間：675 ms。
- 正式建置產物剩餘 HTML、CSS、JavaScript 三個檔案。
- 建置容量警告仍列入 M8 效能改善階段。
- 完成 M0-C3 文件同步。

備份資料夾：

    Dungeon-Quest-Backups/
    M0-C2-template-cleanup-20261125-131325-457

下一階段：M0-D GitHub Repository 建立。

### M0-D：GitHub Repository 建立

狀態：完成。

完成項目：

- 建立獨立的本機 Git Repository。
- 設定 main 為主要分支。
- 建立 GitHub 遠端 Repository。
- 設定 origin 遠端連線。
- 確認 node_modules 與 dist 排除規則。
- 確認 16 個初始待提交檔案。
- 遠端連線驗收：11/11 通過。

問題與修正：

- 初次 Git 初始化腳本因 PowerShell NativeCommandError 提前中止。
- 改用 git init -b main 完成初始化。
- 重新驗收後確認本機 Repository 正常。

遠端 Repository：

https://github.com/Chiou-Jiakang/Dungeon-Quest

下一階段：M0-E 初始 Commit、Push 與版本一致性驗收。

### M0-E：首次 Commit 與 Push

狀態：完成。

驗收日期：2026-11-25 13:32:20。

初始提交：

    a7289f67971be011fcbb0789501f1b9ff8c54ad1

Commit Message：

    chore: initialize Dungeon Quest project and documentation

完成項目：

- 首次 Git Commit 成功。
- 首次 Git Push 成功。
- 本機與遠端 Commit SHA 完全一致。
- main 正確追蹤 origin/main。
- Working Tree 為乾淨狀態。
- 16 個必要檔案已納入版本控制。
- node_modules 與 dist 未納入版本控制。
- Git 驗收失敗項目：0。

### M0 初始化總結

完成項目：

- 本機開發環境建置。
- Phaser 遊戲引擎初始化。
- 遊戲主選單及地下城原型。
- 場景切換及滑鼠互動。
- 七份專案開發文件。
- 未使用示範素材清理。
- GitHub Repository 建立。
- 初始版本控制及一致性驗收。

尚待後續處理：

- JavaScript chunk 容量警告：M8。
- 文字渲染清晰度：M7。
- 自動化功能測試：自 M1 開始建立。

目前版本維持 0.0.0 Development Build。

本次文件結案更新須另行 Commit 與 Push，
初始提交 SHA 僅代表已驗收的開發基準版本。

下一階段：

M1：地下城地圖、玩家移動及碰撞系統。

### M1-A：地下城地圖資料模組

日期：2026-11-25。

狀態：完成。

完成項目：

- 建立 src/data/levels.js。
- 將地圖資料從 DungeonScene 分離。
- 定義 FLOOR、WALL 地形類型。
- 建立 11 欄 x 7 列的第一層地下城。
- 設定玩家起始位置為 (1, 1)。
- 使用 Object.freeze 保護地圖與關卡配置。
- 建立 tests/levels.test.js。
- 新增 npm test 指令。

驗收結果：

- 必要檔案：4/4。
- JavaScript 語法檢查：3/3。
- 自動化測試：6/6。
- 瀏覽器回歸測試：7/7，依開發者操作回報。
- Production Build：Exit code 0。
- 建置時間：439 ms。
- JavaScript 建置容量：1,371.25 kB。
- Git Diff Check：PASS。

已知警告：

- Vite JavaScript chunk 容量警告。
- Git LF/CRLF 換行格式提醒。

下一階段：M1-B GridMap 地圖管理系統。

### M1-B：GridMap 地圖管理系統

日期：2026-11-26。
狀態：功能及技術驗收完成；M1-A、M1-B 集中 Git 提交與遠端驗收待執行。

完成項目：

- 建立 src/systems/GridMap.js 與 tests/grid-map.test.js。
- 支援地圖資料驗證、地形查詢、邊界及通行判斷、四方向相鄰格與畫面座標轉換。
- DungeonScene 已整合 GridMap，地圖及玩家起點正常呈現。
- 排除 GridMap.js 未寫入造成的 default export 錯誤；修復後累計 18 項測試全數通過。

驗收結果（2026-11-26 13:35:38）：

- 必要檔案 6/6、JavaScript 語法 5/5。
- M1-A 6/6、M1-B 12/12，累計 18/18，失敗、取消、跳過與 todo 均為 0。
- 瀏覽器初始化、地圖呈現、相鄰格與場景切換正常（截圖及開發者操作回報）。
- Production Build：Exit code 0；819 ms。
- JavaScript：1,372.92 kB；gzip：359.16 kB。
- Git Diff Check（既有追蹤檔案）：PASS；12 個預期變更檔案。
- main 分支及 M0 基準 fea5243dbeb35afeac4b393572b438e33681dc44 保留。

已知非阻礙性問題：favicon.ico 404、AudioContext 警告、行動裝置模擬畫面置中偏移、Vite chunk 容量警告及 Git LF/CRLF 提醒。

下一階段：完成 M1-A、M1-B 集中 Commit、Push 及遠端 SHA 驗證，再開始 M1-C Player 角色模組。

### M1-C：Player 玩家角色模組

日期：2026-11-26。
前一階段 M1-A/B 已完成 Commit、Push 與遠端 SHA 驗收：ed4dcfe5b7df30f9bb34a06bc22678a8ae74a1cb。
本階段功能與技術驗收完成，Git 結案待執行。

- 建立 src/entities/Player.js，提供座標與角色屬性封裝、傷害、治療、存活判斷。
- 新增 tests/player.test.js 的 14 項測試。
- DungeonScene 整合 Player 並顯示 LV、HP、ATK、DEF、EXP、座標與存活狀態。
- 預設角色：LV 1、HP 100/100、ATK 10、DEF 5、EXP 0、起點 (1, 1)。
- 2026-11-26 14:32:41 驗收：必要檔案 8/8、語法 7/7、累計測試 32/32、Build Exit code 0（805 ms）。
- 瀏覽器畫面與 Console 初始化資料符合規格；場景返回與重新進入由操作者於文件同步前確認。
- 變更範圍為 3 個程式與測試檔案，既有檔案 Diff Check 通過。
- 已知非阻礙性問題延續 M1-B 紀錄，Vite chunk 容量警告仍存在；不視為已修復。

下一階段：完成 M1-C 文件同步、Git Staging、Commit、Push 與遠端 SHA 驗收，再開發 M1-D MovementSystem。

### M1-D：MovementSystem 移動與碰撞系統

日期：2026-11-26。
前一階段 M1-C 已完成 Commit、Push 與遠端 SHA 驗收：620aaa4bc6d718611ab059912567a783e77d1e65。
本階段核心規則與技術驗收完成，Git 結案待執行。

- 建立 src/systems/MovementSystem.js（2,264 bytes），實作四方向單格移動、牆壁及邊界限制、死亡及非法起點拒絕。
- 新增 tests/movement-system.test.js（7,089 bytes），包含 16 項測試及 Floor 01 實際關卡整合測試。
- 2026-11-26 14:59:58 驗收：必要檔案 10/10、語法 9/9、累計測試 48/48、Build Exit code 0（440 ms）。
- MovementSystem 尚未接入 Phaser，故本次不將瀏覽器鍵盤移動及畫面更新列為已完成。
- 變更範圍為兩個新增檔案；既有檔案 Diff Check 通過，新增檔案待 Staging 檢查。
- 已知非阻礙性問題延續前階段紀錄；Vite chunk 容量警告仍存在。

下一階段：完成 M1-D 文件、Git Staging、Commit、Push 與遠端 SHA 驗收，再進入 M1-E WASD 與方向鍵輸入。

### M1-E：InputSystem 鍵盤輸入與場景整合

開發：2026-11-26；恢復開發與終端機驗收：2026-11-30。
前一階段 M1-D 已完成 Git 結案，基準 b1ce01721bc0020d1491c97768d7b5ad6bf9d03f。

- 新增 src/systems/InputSystem.js 及 tests/input-system.test.js（16 項測試）。
- 修改 src/scenes/DungeonScene.js，整合鍵盤輸入、移動與碰撞規則、基本位置同步及場景退出監聽清理。
- 瀏覽器截圖已確認地圖、角色、InputSystem 初始化（150 ms）及玩家由 (1, 1) 移動至 (4, 5)，圖形與座標一致；操作者回報測試通過，個別手動案例沒有完整逐項紀錄。
- 2026-11-30 終端機驗收：64/64、Production Build、基準分支、三個預期變更及已追蹤檔案差異檢查通過；新增檔案待 Staging 檢查。
- 先前建置容量等已知事項仍留待後續確認；完整動態 HUD 屬於 M1-F。

本階段技術驗收完成，Git 結案待執行；下一階段為 M1-F。

## 2026-11-30：M1-F 畫面與遊戲狀態同步

前一階段 M1-E 已完成 Git Commit、Push 與遠端 SHA 一致性驗收。

基準版本：8fc79a51ced1895a30111e42a8b7426bb638f1e6。

完成項目：

- 新增 PlayerHudState、PlayerHUD 及兩份對應測試檔案。
- 將 HUD 從 DungeonScene 的角色文字顯示邏輯分離。
- 建立動態生命值進度條、角色屬性及存活狀態同步。
- 保留既有移動、碰撞、鍵盤控制及場景切換。
- 加入開發模式專用傷害及治療驗收按鍵。
- 修正測試程式碼誤貼入其他檔案的問題。
- 採用具備備份的 PowerShell 自動寫入流程。

技術驗收：

- PlayerHudState：12/12 PASS。
- PlayerHUD：10/10 PASS。
- 既有回歸測試：64/64 PASS。
- 累計自動化測試：86/86 PASS。
- 必要檔案與語法檢查：15/15 PASS。
- Production Build：Exit Code 0，504 ms。
- 正式 JavaScript：1,379.25 kB，gzip 361.43 kB。
- 五個預期程式及測試檔案變更，無其他變更。
- 開發模式提示排除及既有檔案 Diff Check 通過。

瀏覽器初始 HUD 與正式版本位置 (9, 2) 已由截圖確認；
其餘操作依開發者回報正常，並非自動化瀏覽器測試。

已知非阻礙性問題：

- Vite chunk 容量警告仍存在，留待 M8 評估。
- HUD 留白及行動裝置版面留待 M7 優化。
- 完整場景生命週期與鍵盤事件回歸留待 M1-G。

本階段技術驗收完成。文件同步後進行 Git Staging、
Commit、Push 與遠端 SHA 驗收。

下一階段：M1-G 完整功能與回歸測試。

## 2026-11-30：M1-G 完整功能與回歸測試

基準版本：ea8567ea5b0d63230bcff3044692996117414e6c。

完成項目：

- 審查既有核心程式及測試覆蓋範圍。
- 新增 tests/m1-integration.test.js。
- 新增 12 項跨模組整合測試。
- 驗證全部 38 個可通行格子及 152 種移動組合。
- 驗證場景初始化、輸入、碰撞及 HUD 同步。
- 驗證死亡限制、開發模式控制及生命週期清理。
- 保留原有核心程式及 86 項既有測試。

驗收結果：

- 既有測試：86/86 PASS。
- 新增整合測試：12/12 PASS。
- 累計自動化測試：98/98 PASS。
- Production Build：PASS。
- Production Output：PASS。
- Development Hint Exclusion：PASS。
- 技術驗收失敗：0。
- 整合測試檔案容量：12,821 bytes。

正式版截圖確認角色位於 (6, 1)，
HUD 座標與圖形一致，DEV 提示未顯示。

自動化場景測試使用模擬環境；
未將單張截圖視為完整瀏覽器端對端測試證據。

本階段未修改核心遊戲程式。
下一階段：M1-H 整體結案。

## M1-H：地下城地圖與玩家移動結案

基準版本：25add36523c5772df676bf0649c0689cc8470e0b。

完成 M1-A 至 M1-G 的整體回歸及文件驗收。

- 累計自動化測試：98/98 PASS。
- 新增整合測試：12/12 PASS。
- Production Build：PASS。
- Production Output：PASS。
- Development Hint Exclusion：PASS。
- 本階段不修改核心遊戲程式。
- 同步六份開發文件及里程碑狀態。

既有非阻礙性問題保留：

- JavaScript Bundle 容量警告。
- HUD 與行動裝置版面優化。
- 更完整的真實瀏覽器端對端測試。

M1 結案版本以 Git Commit、Push 及遠端 SHA
一致性驗收結果為準。

下一里程碑：M2 A* 尋路演算法。

## 2026-11-30：M2-A/B A* 尋路核心

基準版本：f217f6a36c6fa154e1bba298c199651a6b2fd865。

完成項目：

- 建立 PathfindingSystem.js。
- 建立 pathfinding-system.test.js。
- 自行實作 A*、Manhattan Distance 及 Binary Min-Heap。
- 完成路徑重建、障礙物迴避與非法端點處理。
- 使用 BFS 進行最短路徑獨立驗證。
- 改用 PowerShell 直接寫入，排除下載及檔案路徑問題。

本機技術驗收：

- 既有測試：98/98 PASS。
- 新增尋路測試：16/16 PASS。
- 累計測試：114/114 PASS。
- 第一層 1,444 組起終點驗證通過。
- 20 張固定種子地圖驗證通過。
- Production Build：675 ms，PASS。
- Production Output：PASS。
- Failed Checks：0。
- 預期程式及測試變更：2/2。

本階段不修改 M1 核心程式，
亦未新增 npm 相依套件。

Vite Bundle 容量警告仍存在。
目前 A* 尚未接入遊戲畫面。

下一階段：M2-C 尋路視覺化與場景整合。

## 2026-11-30：M2-C/D 尋路視覺化與結案

基準版本：00e4ac0f564bedfc9598416eada188452096db81。

完成項目：

- 建立 src/ui/PathPreview.js。
- 整合 DungeonScene 與 A* 尋路。
- 支援滑鼠選取、目標高亮及路徑動態更新。
- 支援阻擋目標、死亡限制及無路徑處理。
- 完成場景生命週期與事件解除。
- 建立 tests/path-preview.test.js。
- 保留 M2-A/B 尋路核心與既有測試。

本機技術驗收：

- 既有測試：114/114 PASS。
- 新增測試：12/12 PASS。
- 累計測試：126/126 PASS。
- Production Build：PASS。
- Production Path Preview：PASS。
- Development Hint Exclusion：PASS。
- 技術驗收失敗：0。

先前建置時間：442 ms。
JavaScript Bundle：1,382.37 kB。
Gzip：362.55 kB。

瀏覽器截圖確認牆壁選取阻擋提示、
玩家圖形與 HUD 座標 (3, 5) 一致。
其餘操作依操作者測試回報通過。

Vite Bundle 容量及 LF/CRLF 警告
仍為非阻礙性問題。

同步六份開發文件。
M2 正式結案以 Git 遠端 SHA 一致性為準。

下一里程碑：M3 敵人 AI 與 FSM。

## 2026-11-30：M3-A/B/C 敵人與 FSM

基準版本：098f88e2f68bad7c5860dee359a9949e95c48fc4。

完成 Enemy、EnemyStateMachine、EnemyAI。
實作敵人生命值、狀態轉移、待機、巡邏及玩家偵測。

技術驗收：

- 既有測試：126/126。
- 新增測試：24/24。
- 累計測試：150/150 PASS。
- Production Build：PASS。
- Production Path Preview：PASS。
- Development Hint Exclusion：PASS。

不修改既有玩家與尋路程式。
不新增 npm 相依套件。
尚未整合敵人圖形與實際 A* 追擊。

下一階段：M3-D/E。

## M3-D/E/F 敵人追擊與結案

日期：2026-11-30。

基準版本：
d48f5a06bd09f67b7ac775e330927e26ad7a64c5。

完成四份既有檔案修改及三份新檔案。
整合 A* 敵人追擊、巡邏返回、角色佔位、
回合控制及敵人畫面呈現。

- 既有測試：150/150。
- 新增測試：17/17。
- 累計測試：167/167 PASS。
- Production Build：PASS。
- Production Enemy Integration：PASS。
- Existing Path Preview：PASS。
- Development Hint Exclusion：PASS。

瀏覽器截圖確認：

玩家位置為 (9, 1)；
E1 位於 (8, 1)，E2 位於 (9, 2)。
兩隻敵人均顯示 ATTACK。
玩家 HP 為 100/100。
敵人佔位提示正常顯示。

待機回合、尋路預覽及場景重入
依操作者結案前確認。

同步六份開發文件。
Git Commit、Push 與遠端 SHA 一致性
作為 M3 正式結案條件。

下一階段：M4 回合制戰鬥。

## M4-A/B/C 戰鬥核心開發

日期：2026-12-01。

開發基準：368ef92ee771eeb4f89d05fd6116f8b9195add35。

新增 CombatSystem 與戰鬥測試。
修改回合系統、地下城場景及三項舊有行為測試。

完成傷害計算、碰撞式攻擊、敵人反擊、
回合順序、死亡中止與基本傷害提示。

- 既有測試：167/167。
- 新增測試：15/15。
- 累計測試：182/182 PASS。
- Production Build：PASS。

真實瀏覽器驗收：操作者確認 4/4 PASS。
下一批將完善戰鬥日誌、動畫與死亡介面。

### M4-A/B/C 正式結案驗收

- 集中戰鬥測試：32/32 PASS。
- 累計自動化測試：182/182 PASS。
- Production Build：PASS。
- Production Combat Integration：PASS。
- Existing Path Preview：PASS。
- Development Hint Exclusion：PASS。
- 瀏覽器人工驗收：4/4 PASS（操作者確認）。
- 玩家畫面確認：HP 86/100，Position (9, 1)。
- 擊殺敵人後，敵人顯示及佔位正常解除。
- 六份文件同步更新。
- 下一階段：M4-D/E/F。

Git 提交與遠端一致性為正式結案條件。

## M4-D/E/F 戰鬥呈現與死亡介面

日期：2026-12-01。

開發基準：a2ee942c3685743a7f4742560a13ebd02ea804cb。

新增 CombatPresentation。
整合傷害事件、五筆戰鬥日誌、
浮動傷害、受傷提示、死亡畫面及重新開始。

既有戰鬥傷害公式及敵人 AI 保持不變。

- 既有測試：182/182。
- 新增測試：12/12。
- 累計自動化測試：194/194 PASS。
- Production Build：PASS。

M4-D/E/F 瀏覽器驗收：操作者確認 8/8 PASS（正式版 4/4、開發版死亡及重啟 4/4）。

### M4 里程碑最終驗收

- M4-A 至 M4-F：6/6 完成。
- 既有測試：182/182 PASS。
- 新增戰鬥呈現測試：12/12 PASS。
- 累計自動化測試：194/194 PASS。
- Production Build：PASS。
- 本批瀏覽器驗收：操作者確認 8/8 PASS。
- 六份專案文件同步更新。

下一里程碑：M5 角色成長與背包系統。

Git 提交及遠端 SHA 一致性為正式結案條件。

## M5-A/B/C 角色成長實作

日期：2026-12-01。

開發基準：7aa58b836fc6bce7d0bef836ff83a251c161af41。

完成角色經驗值、擊殺獎勵及升級屬性成長。
沿用既有 HUD、戰鬥日誌及死亡重啟機制。

- 既有測試：194/194。
- 新增測試：12/12。
- 累計自動化測試：206/206 PASS。
- Production Build：PASS。

M5-A/B/C 瀏覽器驗收：操作者確認 6/6 PASS。

### M5-A/B/C 正式結案

- 既有自動化測試：194/194 PASS。
- 新增角色成長測試：12/12 PASS。
- 累計自動化測試：206/206 PASS。
- Production Build：PASS。
- 瀏覽器人工驗收：操作者確認 6/6 PASS。
- 六份專案文件同步。
- M5 子階段：3/6 完成。

下一階段：M5-D/E/F。
Git 提交及遠端 SHA 一致性為正式結案條件。

## M5-D/E/F 背包與裝備實作

開發基準：097fb3b048968110829f2a9d1c811efd217f180b。

完成背包、道具堆疊、藥水、裝備、有效屬性、
回合控制與 Phaser 背包介面。

- 既有測試：206/206。
- 新增測試：18/18。
- 累計自動化測試：224/224 PASS。
- Production Build：PASS。

M5-D/E/F 瀏覽器驗收：精簡 Smoke Test 3/3 PASS；其餘人工操作留待 M8。

## M5 正式驗收

- M5-A/B/C 角色成長已結案。
- M5-D/E/F 背包與裝備技術驗收通過。
- 既有測試：206/206 PASS。
- 新增測試：18/18 PASS。
- 累計測試：224/224 PASS。
- Production Build：PASS。
- 裝備與有效屬性：瀏覽器 PASS。
- 藥水消耗與敵人回合：瀏覽器 PASS。
- 重新開始及狀態重設：瀏覽器 PASS。
- 精簡瀏覽器驗收：3/3 PASS。

M5 子階段：6/6。
下一階段：M6。
Git 提交及遠端同步為正式結案條件。

## M6-A/B 多樓層地下城實作

開發基準：5eb3f43bfaa50f7af13b34a89dec5f1f42480d1a。

完成第二層地圖、出口規則、敵人配置、
場景切換與玩家狀態延續。

既有測試：224/224。
新增測試：10/10。
累計測試：234/234 PASS。
Production Build：PASS。
瀏覽器精簡驗收：操作者確認 3/3 PASS。

M6-A/B 既定驗收完成。
下一階段為寶箱、敵人獎勵及 Boss 系統。

## M6-C/D/E/F 合併開發

基準版本：c3b681972ec39a953fe220aa58c76a985db59d40。

完成寶箱、掉落物、第三層地下城、
Boss 雙階段戰鬥及勝利畫面。

Boss 初始 HP 100，ATK 15，DEF 5。
第二階段 ATK 增加 4。

既有測試基準：234 項。
本批新增測試：14 項。
瀏覽器驗收：待確認。
Git 結案：待確認。

### M6-C/D/E/F 技術驗收

- 既有回歸測試：234/234 PASS。
- 新增測試：14/14 PASS。
- 累計自動化測試：248/248 PASS。
- 修正 Boss 標籤測試的文字前綴比對問題。
- Production Build：PASS。
- 瀏覽器精簡驗收：部分確認，其餘列入 M8。
- Git Commit / Push：納入本次正式結案。

## M6 最終里程碑紀錄

- M6-A 至 M6-F 開發及技術結案完成。
- 累計自動化測試：248/248 PASS。
- Production Build：先前驗收通過。
- 瀏覽器實測確認第三層、Boss 戰鬥、背包及死亡畫面。
- Boss 第二階段、VICTORY、重新開始與尚未獨立確認的拾取流程，保留至 M8 人工驗收。
- 本次為技術結案，未宣稱全部人工操作案例通過。
- 下一階段：M7 UI/UX 與遊戲存檔。

## M7-A/B 角色快照與存檔核心

- Player.toSaveData / fromSaveData 保留基礎屬性及角色狀態。
- Inventory.fromSlots 保留背包格順序與物品堆疊。
- SaveSystem 採 version 1 的樓層起點 Checkpoint。
- 驗證存檔版本、樓層、生命值、經驗值及裝備資料。
- 支援損壞存檔及儲存空間存取錯誤處理。
- 存檔讀寫使用可注入的 Storage 介面。
- 新增 12 項存檔核心測試。
- 累計自動化測試：260/260 PASS。
- Production Build：PASS。
- 真實瀏覽器 LocalStorage 與主選單整合留待 M7-C。
- 尚不支援樓層中途完整世界狀態存檔。

## M7-C/D 存檔整合與主選單優化

- 新增 NEW GAME、CONTINUE GAME、CLEAR SAVE。
- 覆寫與刪除既有存檔須再次確認。
- 進入樓層起點時自動建立 LocalStorage Checkpoint。
- 讀檔保留角色屬性、裝備及背包，不重複發放初始道具。
- 死亡保留樓層起點存檔；重新開始則建立新冒險。
- 勝利後清除本次已成功建立或載入的存檔。
- 儲存空間不可用時仍允許遊玩。
- 主選單提供完整鍵盤操作指引。
- 新增 12 項場景及存檔整合測試。
- 累計自動化測試：272/272 PASS。
- Production Build：PASS。
- 真實瀏覽器存讀檔驗收：待確認。
- 尚不支援樓層中途完整世界狀態及跨分頁存檔協調。
- M7-E/F 美術、音效與完整結案尚未完成。

## M7-E/F 美術、音效及技術結案

- 使用程式繪製石磚、牆壁細節及角色裝飾。
- 玩家、敵人及 Boss 保留原本的遊戲狀態辨識方式。
- 背包增加自行繪製的像素道具圖示。
- 地圖裝飾與尋路預覽底色分離。
- Web Audio 合成攻擊、受傷、交戰、道具、拾取、升級、勝利及死亡音效。
- M 鍵切換音效，不消耗遊戲回合。
- 靜音設定於同一次網頁工作階段延續，不寫入遊戲存檔。
- 音效採延遲初始化；音訊不可用時仍可正常遊玩。
- 場景結束時清理音訊資源及新增角色裝飾。
- 美術及音效由專案程式自行繪製與合成，未引入第三方素材檔案。
- 未新增 npm 套件。
- 新增自動化測試：13/13 PASS。
- 累計自動化測試：285/285 PASS。
- Production Build：PASS。
- M7-A 至 M7-F 技術開發完成。
- M7-C/D 截圖已確認第二層存檔提示及死亡畫面；完整重新整理讀檔流程仍需獨立人工驗收。
- M7-E/F 實際瀏覽器美術及音效驗收仍待確認。
- M5、M6、M7 尚未確認的人工案例集中至 M8。
- Vite JavaScript 容量警告留待 M8 評估。
- 下一階段：M8 測試與品質改善。

## 2026-12-02 — M8-A 品質修正及文件整頓

開發基準：d04bc046cdeef51e8e14421697b62084b6c38973

### 實作與設計決策

- 靜音時取消已排程音符，避免舊音效於解除靜音後重現。
- 新增自製 favicon，不增加外部素材依賴。
- 不修改戰鬥數值、存檔格式及關卡設計。
- 重整七份文件，保留歷史及原始 Git 紀錄。

### 技術驗收

- 既有測試基準：285 項。
- 新增音效回歸測試：1 項。
- 完整回歸：286/286 PASS。
- Production Build：PASS。

### 尚待處理

- 完整通關、存讀檔及剩餘瀏覽器驗收。
- 真實音效播放確認。
- 建置容量、安全及相依套件授權評估。
- M9 版本發布。

本紀錄不將未執行的驗收標示為通過。


## M8 最終技術驗收（2026-12-02）

- Node.js 自動化回歸：286/286 PASS。
- Microsoft Edge 端對端驗收：12/12 PASS。
- 合計驗收案例：298/298 PASS。
- 瀏覽器頁面例外錯誤：0。
- 正式建置及 QA 觀測介面排除：PASS。
- Production / Full npm audit：0 個已知相依套件漏洞。
- JavaScript 正式建置總容量：1416088 bytes。
- 遊戲程式與第三方 vendor 已分割。
- 第三方授權資訊及 QA 證據已保存。

完整通關在具備唯讀觀測介面的 QA 建置執行；未修改的正式建置已驗證啟動及新遊戲。死亡情境使用獨立低 HP 測試存檔。

音效開關與 Web Audio 排程已通過；實際喇叭聆聽、完整遊戲平衡、手機操作及跨瀏覽器相容性未全面驗證。

Vendor 容量仍可能觸發 Vite 警告。LocalStorage 不提供防竄改保證。自動化測試通過率不等於程式碼覆蓋率或全面安全稽核。

下一階段：M9 v1.0.0 正式發布。

### 結案決策

- 不再擴張 v1.0.0 遊戲功能範圍。
- 保留各階段歷史紀錄及 Git 開發歷程。
- QA 建置與正式建置隔離。
- 七份文件與驗收證據集中納入 M8-D 提交。
- Git 同步結果以實際 Commit、Push 及 SHA 比對為準。


## v1.0.0 最終技術驗收（2026-12-08）

- Node.js 自動化測試：286/286 PASS。
- Edge 端對端測試：12/12 PASS。
- 合計驗收案例：298/298 PASS。
- Production Build：PASS。
- QA Build：PASS。
- Production / Full npm audit：0 個已知相依套件漏洞。
- 正式 JavaScript 建置容量：1416088 bytes。
- 正式版本不包含 QA 觀測介面。
- 最終驗收證據：docs/qa/m9/。
- 原始回歸報告位於 .qa-results/regression.txt。
- Regression SHA256：E4E79775C70946919CB52385841AA1A6DBC01F3F704AEF41C7D224D726480B4B。

完整通關於 QA 建置驗證；正式建置已驗證啟動及新遊戲。
實際音效聆聽、手機與跨瀏覽器相容性未全面驗證。
大型 vendor chunk 警告仍可能存在。
正式發布狀態以 GitHub Releases 為準。
