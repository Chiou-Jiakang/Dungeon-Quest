# Dungeon Quest

Dungeon Quest 是一款單人 2D 俯視角、格子移動及回合制地下城 RPG。

本專案以 JavaScript 與 Phaser 實作遊戲規則，展示資料結構、A* 尋路演算法、有限狀態機、模組化架構、自動化測試及版本控制。

## 專案資訊

- 專案編號：Project 05
- 開發起始日期：2026-11-25
- 目前版本：1.0.0
- 正式版本：v1.0.0
- 開發狀態：v1.0.0 技術驗收完成；發布狀態見 GitHub Releases。

## 核心功能

- 三層地下城、格子移動及牆壁碰撞。
- A* 最短路徑演算法及滑鼠路徑預覽。
- 敵人 FSM、巡邏、追擊、攻擊與死亡狀態。
- 回合制戰鬥、傷害效果及戰鬥日誌。
- 角色經驗值、升級及動態 HUD。
- 12 格背包、道具堆疊、藥水、武器與防具。
- 寶箱、敵人掉落物、樓層切換與雙階段 Boss。
- 勝利、死亡及重新開始介面。
- LocalStorage 版本化樓層起點存檔與讀檔。
- 程式繪製美術、Web Audio 合成音效及靜音切換。

## 技術架構

| 技術 | 用途 |
| --- | --- |
| JavaScript ES Modules | 遊戲邏輯及模組管理 |
| Phaser 4.2.1 | 2D 遊戲引擎 |
| Vite | 開發伺服器及正式建置 |
| HTML / CSS | 網頁容器與樣式 |
| Node.js Test Runner | 單元及整合測試 |
| LocalStorage | 本機存檔 |
| Git / GitHub | 版本控制 |

## 安裝與啟動

    npm ci
    npm run dev

開啟終端機顯示的本機網址。

## 測試與正式建置

    npm test
    npm run build
    npm run preview

正式建置產物位於 dist/，不得以開發模式取代正式版本驗收。

## 操作方式

| 操作 | 功能 |
| --- | --- |
| NEW GAME | 開始新遊戲 |
| CONTINUE GAME | 載入樓層起點存檔 |
| CLEAR SAVE | 清除存檔 |
| WASD / 方向鍵 | 移動或攻擊相鄰敵人 |
| 滑鼠點擊地板 | 預覽最短路徑 |
| 1 | 使用藥水 |
| 2 | 裝備或卸下武器 |
| 3 | 裝備或卸下防具 |
| C | 拾取腳下的寶箱或掉落物 |
| E | 清除敵人後於出口進入下一層 |
| M | 開啟或關閉音效 |
| BACK TO MENU | 返回主選單 |

## 品質驗收

- 累計自動化測試：286/286 PASS。
- Production Build：PASS。
- M8-A 網站圖示及音效回歸測試：PASS。
- Edge 瀏覽器端對端驗收：12/12 PASS（含完整通關與存讀檔）。
- Vendor 分割及正式建置：PASS；兩份 npm audit 均為零已知漏洞。

自動化測試通過率不等於程式碼覆蓋率。

## 已知限制

- 存檔為樓層起點快照，不是每回合即時存檔。
- 玩家尋路預覽以地形為主，不代表敵人佔位後仍可直接通行。
- 手機完整操作及跨瀏覽器相容性尚未驗收。
- Vendor 仍可能超過 Vite chunk 警告門檻；實際音效聆聽未獨立驗證。

## 專案文件

- [版本變更紀錄](CHANGELOG.md)
- [遊戲設計規格](docs/GAME_DESIGN.md)
- [系統架構](docs/ARCHITECTURE.md)
- [開發計畫](docs/PROJECT_PLAN.md)
- [開發歷程](docs/DEVELOPMENT_LOG.md)
- [測試紀錄](docs/TESTING.md)

詳細歷史紀錄由開發日誌、變更紀錄及 Git 保存。

## 授權

本專案尚未指定正式開源授權。
美術、道具圖示及音效由專案程式自行繪製或合成。
第三方相依套件仍須遵循各自授權條款。


## M8 驗收證據

- [QA 驗收與重現說明](docs/qa/m8/README.md)
- [瀏覽器驗收報告](docs/qa/m8/browser-qa-result.json)
- [完整通關畫面](docs/qa/m8/victory.png)
- [第三方授權資訊](THIRD_PARTY_LICENSES.md)


## 正式版本與測試重現

    npm ci
    npm run build
    npm run build:qa
    npm run test:browser

瀏覽器測試需要 Microsoft Edge。
QA 輸出位於 .qa-results/。

- [Release Notes](docs/RELEASE_NOTES.md)
- [最終 QA 報告](docs/qa/m9/browser-qa-result.json)
- [GitHub Releases](https://github.com/Chiou-Jiakang/Dungeon-Quest/releases)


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
