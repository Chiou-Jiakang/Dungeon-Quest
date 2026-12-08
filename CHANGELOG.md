# Changelog

本文件記錄 Dungeon Quest 的重要功能變更。

版本編號原則參考 Semantic Versioning，
並採用 Added、Changed、Fixed、Removed 等分類。

## [1.0.0] - 2026-12-08

### M8-B/C/D

- 新增 Edge 端對端驗收，共 12 項案例。
- 完成完整通關、存讀檔及勝敗流程驗收。
- 新增 Vite vendor 分割及第三方授權輸出。
- 完成兩份 npm audit 安全掃描。
- 保存 QA 測試程式、報告及驗收截圖。
- 同步七份專案文件。
- 保留實際音效聆聽與大型 vendor 等已知限制。


最後更新：2026-12-02

### Added

- M2-C：新增 PathPreview 尋路視覺化模組。
- 支援滑鼠目標選取、路徑高亮及剩餘步數顯示。
- 玩家移動後重新計算最短路徑。
- 新增 12 項尋路場景整合測試。

- M2-A/B：新增 PathfindingSystem 獨立 A* 尋路模組。
- 新增 Manhattan Distance、Binary Min-Heap 及路徑重建。
- 新增 16 項尋路測試，包括 BFS 最短路徑比對。

- M1-F：新增 PlayerHudState 狀態快照及 PlayerHUD 顯示模組。
- 新增動態 HP 進度條、角色屬性、座標及存活狀態同步。
- 新增開發模式專用傷害與治療測試按鍵。
- 新增 22 項 HUD 自動化測試，累計 86/86 通過。

- M1-A：建立獨立的 levels.js 關卡資料模組。
- 定義地形類型、關卡尺寸及玩家起始位置。
- 使用 Object.freeze 保護基礎地圖資料。
- 導入 Node.js 內建自動化測試。
- 新增 npm test 指令及六項地圖資料測試。
- M1-B：建立 GridMap 地圖管理系統與不可變地圖副本。
- 整合 GridMap 至 DungeonScene，統一地形查詢與畫面座標轉換。
- 新增 12 項 GridMap 單元測試，累計 18/18 通過。
- M1-C：新增 Player 角色類別，支援座標管理、生命值、傷害、治療及死亡判斷。
- DungeonScene 整合 Player 與初始角色資訊顯示。
- 新增 14 項 Player 單元測試；累計 32/32 通過。
- M1-D：新增 MovementSystem，驗證單格移動、牆壁、邊界、死亡與非法起點；失敗時保留原座標。
- 新增 16 項移動與碰撞測試（含 Floor 01 整合）；累計 48/48 通過。鍵盤與畫面更新尚未接入。
- M1-E：新增 InputSystem 與 DungeonScene 鍵盤事件整合，支援 WASD／方向鍵、150 ms 冷卻與場景退出清理。
- 新增 16 項輸入及整合測試；累計 64/64 通過。成功移動同步玩家圖形、標籤及座標。

- 建立 Vanilla JavaScript 與 Vite 專案。
- 安裝並固定 Phaser 4.2.1。
- 建立 BootScene、MenuScene、DungeonScene。
- 建立暗色奇幻風格遊戲主選單。
- 加入 START GAME 與 BACK TO MENU 按鈕。
- 加入按鈕 Hover Effect。
- 建立二維陣列地下城測試地圖。
- 加入玩家位置的藍色方塊展示。
- 建立專案文件及測試資料夾。
- 建立七份基礎專案文件。

### Changed

- 將 Vite 預設網頁替換為 Dungeon Quest。
- 重建 HTML 遊戲容器與全域 CSS。
- 設定 960 x 640 遊戲邏輯解析度。
- 採用 Phaser Scale.FIT 等比例縮放。

### Verified

- M2-C/D：新增測試 12/12，累計測試 126/126。
- 正式建置、尋路模組納入及 DEV 提示排除檢查通過。
- 瀏覽器操作依操作者回報通過。
- M2 尋路演算法里程碑完成。

- M2-A/B：尋路測試 16/16，累計自動化測試 114/114。
- 第一層 1,444 組起終點及 20 張固定種子地圖驗證通過。
- Production Build 與正式建置產物檢查通過。
- 尋路核心尚未接入 Phaser 遊戲場景。

- M1-H：完成 M1 整體技術與文件驗收。
- 最終自動化回歸測試 98/98 通過。
- Production Build 及正式建置產物檢查通過。
- M1 地圖與玩家移動里程碑完成。

- M1-G：新增 12 項跨模組整合回歸測試。
- 累計 98/98 自動化測試通過，失敗 0。
- 正式建置、建置產物及 DEV 提示排除檢查通過。

- M1-F：必要檔案及語法檢查 15/15，累計測試 86/86，失敗 0。
- Production Build 成功，Exit Code 0，建置時間 504 ms。
- 開發模式提示已從正式建置產物排除。
- 瀏覽器操作依截圖及開發者回報正常。

- 必要原始碼檔案檢查：6/6 通過。
- JavaScript 語法檢查：4/4 通過。
- npm audit：0 vulnerabilities。
- Production Build：成功，Exit code 0。
- 正式建置產物存在。
- 瀏覽器操作：依開發者回報正常。

- 本機 Git Repository 初始化完成。
- 建立 GitHub 遠端 Repository。
- 設定 main 分支及 origin 遠端連線。
- Git 排除規則及遠端驗收：11/11 通過。
- 完成首次正式 Git Commit 與 Push。
- 本機與遠端 Commit SHA 一致。
- 確認 16 個必要檔案納入版本控制。
- 完成 M0 專案初始化功能及驗收。

### Removed

- 移除未使用的 Vite 預設計數器程式。
- 移除未使用的 Vite 預設圖片及 SVG 素材。
- 六個示範檔案均移至專案外部備份。
- 清理後重新建置成功，Exit code 0。

### Known Issues

- 瀏覽器 favicon.ico 404：缺少網站圖示，預計 M7 處理。
- AudioContext 自動播放限制警告：音訊功能開發時驗證。
- 行動裝置模擬畫面有置中偏移現象，預計 M7 檢查。
- Windows Git LF/CRLF 換行提醒不阻礙本次提交。

- JavaScript 建置檔案超過 500 kB 警告門檻。
- 部分 PowerShell 報告含編碼及 ANSI 色彩控制字元。
- 像素化渲染使文字略有鋸齒。

目前尚未發布正式版本。

## M3-A/B/C 敵人 AI 核心

### Added

- Enemy 敵人角色資料模組。
- EnemyStateMachine 有限狀態機。
- EnemyAI 待機、巡邏及玩家偵測。
- 24 項敵人及 FSM 自動化測試。

### Verified

- 新增測試：24/24 PASS。
- 累計測試：150/150 PASS。
- Production Build：PASS。
- 尚未接入 Phaser 場景。

## M3-D/E/F 敵人追擊與里程碑結案

### Added

- EnemyTurnSystem 回合與角色佔位管理。
- EnemyView 敵人圖形、狀態及 HP 顯示。
- 第一層兩隻 Goblin 與巡邏配置。
- 17 項敵人移動與場景整合測試。

### Changed

- PathfindingSystem 支援動態障礙物。
- EnemyAI 支援實際 A* 追擊與巡邏返回。
- DungeonScene 整合敵人回合及畫面。
- 更新三項舊有暫行 AI 行為測試。

### Verified

- 累計測試：167/167 PASS。
- 正式建置與敵人整合：PASS。
- 既有尋路預覽保留。
- 瀏覽器敵人碰撞及 ATTACK 狀態確認正常。

### Known limitations

- 尚未實作戰鬥傷害。
- 玩家路徑預覽尚未納入敵人佔位。
- 完整真實瀏覽器自動化留待 M8。

## M4-A/B/C 回合制戰鬥核心

### Added

- CombatSystem 與普通攻擊傷害計算。
- 結構化戰鬥事件及死亡判定。
- 玩家碰撞式攻擊與敵人反擊。
- 15 項戰鬥及場景整合測試。

### Changed

- EnemyTurnSystem 統一移動與攻擊回合。
- DungeonScene 顯示即時傷害結果。
- 更新三項 M3 暫行碰撞行為測試。

### Verified

- 累計自動化測試：182/182 PASS。
- Production Build：PASS。
- 瀏覽器人工驗收：操作者確認 4/4 PASS。

## M4-D/E/F 戰鬥呈現

### Added

- CombatPresentation 戰鬥呈現模組。
- 戰鬥事件日誌、浮動傷害及受傷提示。
- GAME OVER 與 RESTART RUN。
- 12 項戰鬥呈現及生命週期測試。

### Verified

- 自動化測試：194/194 PASS。
- Production Build：PASS。

M4-D/E/F 瀏覽器驗收：操作者確認 8/8 PASS（正式版 4/4、開發版死亡及重啟 4/4）。

M4 完成既定功能與驗收，下一階段為 M5。

## M5-A/B/C 角色成長

### Added

- Player.gainExperience 經驗值及升級功能。
- 每次擊殺的 EXP 獎勵。
- 等級提升、屬性成長及生命值恢復。
- 戰鬥獎勵與升級畫面提示。
- 12 項角色成長相關測試。

### Verified

- 自動化測試：206/206 PASS。
- Production Build：PASS。

M5-A/B/C 瀏覽器驗收：操作者確認 6/6 PASS。

### M5-A/B/C Final Verification

- 自動化測試：206/206 PASS。
- 瀏覽器人工驗收：6/6 PASS。
- 正式版建置：PASS。
- 角色成長子階段完成。

## M5-D/E/F Inventory and Equipment

### Added

- Item database and inventory capacity.
- Stackable consumables and atomic inventory updates.
- Health potion, sword and armor.
- Effective equipment stats.
- Inventory panel and keyboard controls.
- 18 new inventory and integration tests.

### Verified

- Automated tests: 224/224 PASS.
- Production Build: PASS.

M5-D/E/F 瀏覽器驗收：精簡 Smoke Test 3/3 PASS；其餘人工操作留待 M8。

### M5 Final Verification

- Character progression and inventory completed.
- Automated tests: 224/224 PASS.
- Production Build: PASS.
- Inventory browser smoke tests: 3/3 PASS.
- M5 milestones: 6/6 completed.
- Next milestone: M6 Dungeon Floors and Boss.

## M6-A/B Dungeon Floors

- Added immutable dungeon floor configurations.
- Added floor two and stronger enemies.
- Added gated floor transition with E.
- Preserved the player instance across floors.
- Added 10 automated tests.
- Total tests: 234/234 PASS.
- Production Build: PASS.
- Browser smoke verification: OPERATOR CONFIRMED 3/3 PASS.

## M6-C/D/E/F Dungeon Completion

- Added floor three and Dungeon Guardian.
- Added chests, deterministic enemy loot and collection.
- Added two boss phases and phase-dependent attack damage.
- Added victory conditions and restart flow.
- Updated floor and scene regression assertions.
- Added 14 automated system and scene integration tests.
- Browser verification: partial smoke test; remaining cases deferred to M8.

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

## M8-A 品質改善（2026-12-02）

### Fixed

- 靜音時取消尚未完成的音效播放。
- 新增自製 SVG 網站圖示。

### Documentation

- 重整 README 與系統架構。
- 更新遊戲設計規格為現行實作數值。
- 保留歷史紀錄，區分歷史狀態與現行狀態。

### Verified

- 286/286 自動化測試通過。
- Production Build 通過。
- 真實瀏覽器完整驗收仍待完成。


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
