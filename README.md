# Dungeon Quest

Dungeon Quest 是一款以 JavaScript、Phaser 與 Vite 開發的
單人 2D 地下城角色扮演遊戲（Dungeon RPG）。

本專案以遊戲開發為實作情境，學習資料結構、A* 尋路演算法、
有限狀態機、回合制戰鬥及模組化軟體架構。

## 專案資訊

- 專案編號：Project 05
- 開發起始日期：2026-11-25
- 目前版本：0.0.0（Development Build）
- 正式發布目標：v1.0.0
- 開發狀態：M0 至 M2 完成；M3-A/B/C 敵人與 FSM 核心完成，下一階段為 M3-D/E
- 開發模式：單人獨立開發
- 遊戲類型：2D 俯視角地下城 RPG

## 已完成功能

- Phaser 遊戲引擎初始化。
- 遊戲主選單。
- START GAME 按鈕及滑鼠互動效果。
- BootScene、MenuScene、DungeonScene 場景管理。
- 獨立且不可變的二維陣列地下城地圖資料模組。
- Node.js 自動化單元測試。
- GridMap 地圖管理系統：座標邊界、地形查詢、通行判斷、四方向相鄰格與畫面座標轉換。
- 新增 Player 玩家角色模組與初始狀態顯示：座標、HP、攻擊力、防禦力、等級、經驗值與存活狀態。
- MovementSystem 格子移動與碰撞規則，支援四方向單格移動、牆壁與邊界判斷。
- InputSystem 已接入 DungeonScene：WASD／方向鍵控制，150 ms 共用冷卻，合法移動後更新玩家圖形與座標。
- 地圖、角色、移動、HUD、A* 尋路、敵人及 FSM 累計 150 項自動化測試通過。
- 玩家位置的圖形化展示。
- 地下城與主選單雙向切換。
- Vite 正式版本建置。

目前具備角色移動、碰撞、動態 HUD、A* 尋路視覺化及獨立敵人 FSM 核心；敵人場景整合、戰鬥與存檔尚未完成。

## 預計開發功能

- 敵人 AI 與有限狀態機。
- 回合制戰鬥。
- 角色經驗值及等級成長。
- 背包、道具與裝備。
- 地下城樓層切換。
- Boss 戰及勝負判定。
- 本機存檔與讀檔。
- 自動化測試及正式版本發布。

## 技術架構

| 技術 | 用途 |
| --- | --- |
| JavaScript | 遊戲邏輯與系統開發 |
| HTML5 | 網頁與遊戲容器 |
| CSS3 | 網頁及畫面配置 |
| Phaser 4.2.1 | 2D 遊戲引擎 |
| Vite 8.3.8 | 開發伺服器及正式建置 |
| Node.js 24.15.0 | 開發與測試環境 |
| npm | 相依套件管理 |
| Git / GitHub | 版本控制及開發紀錄 |
| VS Code | 主要開發環境 |

## 安裝及啟動

取得專案原始碼後，進入專案根目錄並執行：

```bash
npm ci
npm run dev
```

使用瀏覽器開啟終端機顯示的網址。

預設開發網址為 http://localhost:5173/ 。

## 正式版本建置

```bash
npm run build
npm run preview
```

正式建置產物位於 dist/ 資料夾。

## 目前操作方式

- START GAME：進入地下城測試場景。
- BACK TO MENU：返回遊戲主選單。

玩家可使用 WASD 或方向鍵移動，並以滑鼠點擊地圖格子預覽最短路徑；攻擊與道具操作尚未實作。

## 專案文件

- [版本變更紀錄](CHANGELOG.md)
- [遊戲設計規格](docs/GAME_DESIGN.md)
- [系統架構](docs/ARCHITECTURE.md)
- [開發計畫](docs/PROJECT_PLAN.md)
- [開發歷程](docs/DEVELOPMENT_LOG.md)
- [測試紀錄](docs/TESTING.md)

## 開發原則

採用階段式開發、模組化設計及可追溯的版本控制。

每個里程碑必須完成對應功能、測試及文件更新，
再進行 Git Commit 與 Push。

## 授權

目前尚未指定正式開源授權。
第三方美術、音效與程式資源須遵守各自的授權條款。

## M1-E 鍵盤操作（現行）

點擊 START GAME 進入地下城，使用 W／↑、A／←、S／↓、D／→ 控制四方向單格移動。所有方向共用 150 ms 輸入冷卻；牆壁及邊界不可通行。BACK TO MENU 返回主選單。重新進入時建立新玩家；目前已整合動態 HUD，但尚未提供存檔功能。

## M1-F 動態 HUD 與角色狀態同步

- 新增 PlayerHudState 與 PlayerHUD 獨立模組。
- 即時顯示 LV、HP、ATK、DEF、EXP、玩家座標及存活狀態。
- HP 進度條依生命值比例更新，支援健康、警戒及危險三種顏色。
- 角色死亡後顯示 DEAD，正常治療不會使角色復活。
- 場景退出時清除 HUD 與鍵盤監聽。
- 開發模式提供 K 扣除 25 HP、H 恢復 25 HP 的驗收操作。
- 正式版本不提供上述開發專用操作。
- 累計自動化測試：86/86 PASS。
- 正式建置：PASS，Exit Code 0。

開發專用按鍵僅供功能驗收，不代表戰鬥系統已完成。

## M1-G 完整功能與整合回歸測試

- 新增 12 項跨模組整合測試。
- 驗證全地圖 38 個可通行格子及 152 種移動方向組合。
- 驗證玩家、地圖、輸入、碰撞及 HUD 同步。
- 驗證死亡限制、場景重入及事件清理。
- 累計自動化測試：98/98 PASS。
- Production Build 與正式建置產物檢查：PASS。
- M1-G 完成後進入 M1-H 整體結案。

場景自動化測試採用模擬 Phaser 環境。

## M1 里程碑完成總結

M1-A 至 M1-H 已完成既定開發及技術驗收。

- 地下城地圖與 GridMap。
- Player 角色狀態管理。
- MovementSystem 四方向移動與碰撞。
- InputSystem 鍵盤控制。
- PlayerHudState 與 PlayerHUD。
- 跨模組整合及回歸測試。
- 累計自動化測試：98/98 PASS。
- Production Build：PASS。

目前為可操作的地下城探索原型，
尚未完成敵人 AI、尋路、戰鬥或存檔。

下一里程碑：M2 A* 尋路演算法。

## M2-A/B A* 尋路演算法

- 自行實作 A* PathfindingSystem。
- 使用 Manhattan Distance 估計剩餘移動成本。
- 使用 Binary Min-Heap 管理優先佇列。
- 支援最短路徑重建與障礙物迴避。
- 正確處理非法座標、牆壁及無路徑情況。
- 採四方向移動及單位移動成本。
- 使用 BFS 獨立驗證最短路徑。
- 第一層全部 1,444 組起終點驗證通過。
- 20 張固定種子測試地圖驗證通過。
- 累計自動化測試：114/114 PASS。
- Production Build：PASS。

目前尋路核心獨立於 Phaser 場景，
下一階段將進行 M2-C 尋路視覺化。

## M2-C/D 尋路視覺化與里程碑結案

- 新增 PathPreview 尋路預覽控制器。
- 點擊可通行格子顯示最短路徑及剩餘步數。
- 綠色代表路徑，金色代表目標。
- 玩家移動後同步更新尋路結果。
- 點擊牆壁時清除路徑並顯示阻擋提示。
- 支援死亡限制、無路徑處理及場景事件清理。
- 目前僅提供路徑預覽，不執行自動移動。
- 累計自動化測試：126/126 PASS。
- Production Build：PASS。
- 瀏覽器操作：依操作者回報通過。

M2-A 至 M2-D 已完成既定技術驗收。

下一里程碑：M3 敵人 AI 與 FSM。

## M3-A/B/C 敵人角色與 FSM 核心

- 新增 Enemy、EnemyStateMachine 與 EnemyAI。
- 支援敵人座標、HP、攻擊力及防禦力。
- 支援 IDLE、PATROL、CHASE、ATTACK、DEAD。
- 支援四方向循環巡邏。
- 使用 Manhattan Distance 偵測玩家。
- 預設偵測距離為 4 格。
- 敵人死亡後禁止移動與復活。
- 新增 24 項自動化測試。
- 累計自動化測試：150/150 PASS。
- Production Build：PASS。

目前尚未接入 Phaser 場景。
CHASE 與 ATTACK 僅為追擊及攻擊決策。
實際追擊與場景整合留待 M3-D/E；
傷害結算留待 M4。
