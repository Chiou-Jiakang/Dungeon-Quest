# Dungeon Quest 測試紀錄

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

以下各章節保留歷史驗收狀態，不代表最新結論。

## 1. 測試環境

- 作業系統：Windows。
- 開發環境：VS Code、PowerShell。
- 瀏覽器：Microsoft Edge。
- Node.js：24.15.0。
- npm：11.12.1。
- Phaser：4.2.1。
- Vite：8.3.8。
- 測試日期：2026-11-25。

## 2. M0-B2 終端機驗收

| ID | 測試項目 | 實際結果 |
| --- | --- | --- |
| M0-T01 | 專案位置 | PASS |
| M0-T02 | 開發工具版本 | PASS |
| M0-T03 | 相依套件安裝 | PASS |
| M0-T04 | package.json 配置 | PASS |
| M0-T05 | 必要原始碼檔案 | PASS，6/6 |
| M0-T06 | JavaScript 語法檢查 | PASS，4/4 |
| M0-T07 | npm audit | PASS，0 vulnerabilities |
| M0-T08 | Production Build | PASS，Exit code 0 |
| M0-T09 | 正式建置產物 | PASS |
| M0-T10 | 必要專案資料夾 | PASS，5/5 |

測試依據為 2026-11-25 12:53:45
所提供的 PowerShell 驗收報告。

## 3. 瀏覽器操作驗收

以下結果依開發者回報記錄，
並非自動化端對端測試。

| ID | 測試案例 | 結果 |
| --- | --- | --- |
| M0-U01 | 正式版本顯示主選單 | PASS |
| M0-U02 | START GAME 滑鼠移入效果 | PASS |
| M0-U03 | 進入地下城場景 | PASS |
| M0-U04 | 地圖及玩家正常顯示 | PASS |
| M0-U05 | 返回主選單 | PASS |
| M0-U06 | 重複切換場景三次 | PASS |
| M0-U07 | Console 無紅色執行錯誤 | PASS |

開發者回報上述操作均正常。

## 4. 建置結果

| 項目 | 實際結果 |
| --- | --- |
| Build Exit Code | 0 |
| Build Time | 452 ms |
| JavaScript | 1,370.80 kB |
| JavaScript gzip | 358.41 kB |
| HTML | 0.56 kB |
| CSS | 0.59 kB |

## 5. 已知警告

### M0-W01：JavaScript Chunk 容量

Vite 提示部分 chunk 超過 500 kB。

建置成功，不屬於阻礙性錯誤。
預計於 M8 評估載入效能與程式碼分割。

### M0-W02：PowerShell 輸出格式

部分 npm 輸出含字元編碼錯誤及 ANSI 控制字元。

NativeCommandError 紀錄來自建置警告，
本次實際 Build Exit Code 為 0。

後續報告將採用較穩定的文字輸出方式。

## 6. 驗收指令

```bash
node --check src/main.js
node --check src/scenes/BootScene.js
node --check src/scenes/MenuScene.js
node --check src/scenes/DungeonScene.js
npm audit
npm run build
npm run preview
```

## 7. 未來自動化測試

M0 階段尚未建立自動化功能測試。
自 M1-A 起已配置 npm test 指令並建立首批單元測試。

預計由 M1 開始建立 Node.js 單元測試，
後續加入：

- 地圖座標及邊界測試。
- 玩家移動及碰撞測試。
- A* 尋路正確性測試。
- FSM 狀態轉移測試。
- 回合及戰鬥規則測試。
- 背包及道具測試。
- 存檔完整性測試。
- 完整遊戲流程測試。

## 8. 測試原則

- 不以建置成功取代功能測試。
- 不將尚未執行的測試標示為 PASS。
- 記錄失敗案例與修正方式。
- 核心系統修改後執行回歸測試。
- 所有阻礙性錯誤須於正式發布前修正。

## 9. M0-C1 文件驗收

測試日期：2026-11-25 13:11:18。

| ID | 測試項目 | 結果 |
| --- | --- | --- |
| M0-DOC01 | 文件內容及 UTF-8 編碼 | PASS，7/7 |
| M0-DOC02 | README 文件連結 | PASS，6/6 |
| M0-DOC03 | Git Ignore 設定 | PASS，2/2 |

合計：15/15 通過，0 項失敗。

## 10. M0-C2 示範素材清理驗收

測試日期：2026-11-25 13:13:25。

| ID | 測試項目 | 結果 |
| --- | --- | --- |
| M0-CL01 | 示範檔案清單 | PASS，6/6 |
| M0-CL02 | 原始碼文字引用檢查 | PASS |
| M0-CL03 | 示範檔案備份及移動 | PASS，6/6 |
| M0-CL04 | 清理後檔案不存在 | PASS，6/6 |
| M0-CL05 | 必要專案檔案保留 | PASS，9/9 |
| M0-CL06 | Production Build | PASS，Exit code 0 |
| M0-CL07 | 建置產物 | PASS，3 個檔案 |

建置結果：

- Build Time：675 ms。
- JavaScript：1,370.80 kB。
- JavaScript gzip：358.41 kB。
- HTML：562 bytes。
- CSS：597 bytes。

已知的 JavaScript chunk 容量警告仍存在，
不影響本次建置成功。

本次清理後完成建置驗收，
未另外執行完整瀏覽器功能回歸測試。

## 11. M0-C3 文件同步

更新 README、CHANGELOG、PROJECT_PLAN、
DEVELOPMENT_LOG 與 TESTING。

本階段未修改遊戲核心程式碼。
M0-C 結案後，進入 M0-D GitHub Repository 建立。

## 12. M0-D Git Repository 驗收

測試日期：2026-11-25。

| ID | 測試項目 | 結果 |
| --- | --- | --- |
| M0-G01 | 本機 Repository 路徑 | PASS |
| M0-G02 | main 分支 | PASS |
| M0-G03 | origin 遠端配置 | PASS |
| M0-G04 | 遠端 Repository 可存取 | PASS |
| M0-G05 | 遠端 Repository 為空白 | PASS |
| M0-G06 | node_modules 排除 | PASS |
| M0-G07 | dist 排除 | PASS |
| M0-G08 | Git 作者名稱配置 | PASS |
| M0-G09 | Git 作者電子郵件配置 | PASS |
| M0-G10 | 初始待提交檔案數量 | PASS |
| M0-G11 | Staging Preview | PASS |

合計：11/11 通過，0 項失敗。

此階段尚未執行實際 Commit 與 Push，
遠端寫入權限及版本一致性將於 M0-E 驗證。

## 13. M0-E Git 最終驗收

測試日期：2026-11-25 13:32:20。

| ID | 測試項目 | 結果 |
| --- | --- | --- |
| M0-G12 | 初始 Commit | PASS |
| M0-G13 | 遠端 Push | PASS |
| M0-G14 | 本機與遠端 SHA 一致性 | PASS |
| M0-G15 | Working Tree 狀態 | PASS |
| M0-G16 | main 與 origin/main 追蹤關係 | PASS |
| M0-G17 | 追蹤檔案數量 | PASS，16/16 |
| M0-G18 | 相依套件及建置檔案排除 | PASS |

初始基準 Commit SHA：

    a7289f67971be011fcbb0789501f1b9ff8c54ad1

本機與遠端 SHA 完全一致。

驗收失敗項目：0。

## 14. M0 結案判定

M0-A 至 M0-E 的既定功能及技術驗收均已通過。

本階段尚未建立自動化遊戲功能測試。
此類測試將從 M1 開始逐步實作。

已知建置容量警告不阻礙目前開發。

結案文件的遠端同步結果須另行驗證。
下一階段為 M1 地圖與玩家移動。

## 15. M1-A 地圖資料模組驗收

測試日期：2026-11-25。

| ID | 測試項目 | 結果 |
| --- | --- | --- |
| M1-A01 | 地形類型 | PASS |
| M1-A02 | 地圖尺寸 | PASS |
| M1-A03 | 地形資料合法性 | PASS |
| M1-A04 | 地圖外圍封閉性 | PASS |
| M1-A05 | 玩家起始位置 | PASS |
| M1-A06 | 關卡配置及不可變性 | PASS |

自動化測試：6/6 通過。

測試失敗、取消、跳過：0。

瀏覽器回歸測試：7/7，依開發者操作回報。

Production Build：PASS，Exit code 0。

Git Diff Check：PASS。

目前已配置 npm test，使用 Node.js 內建測試框架。

Vite 容量與 Git 換行格式警告不影響本次驗收。

## 16. M1-B GridMap 地圖管理系統驗收

測試日期：2026-11-26 13:35:38。

| ID | 測試項目 | 結果 |
| --- | --- | --- |
| M1-B01 | GridMap 初始化 | PASS |
| M1-B02 | 非法地圖結構 | PASS |
| M1-B03 | 非法地形與尺寸 | PASS |
| M1-B04 | 非法格子尺寸及偏移 | PASS |
| M1-B05 | 防止外部修改地圖 | PASS |
| M1-B06 | 座標與邊界 | PASS |
| M1-B07 | 地形查詢 | PASS |
| M1-B08 | 牆壁與通行判斷 | PASS |
| M1-B09 | 排除不可通行相鄰格 | PASS |
| M1-B10 | 四方向順序與非法起點 | PASS |
| M1-B11 | 格子中心畫面座標 | PASS |
| M1-B12 | 預設偏移與非法座標 | PASS |

累計自動化測試：18/18 通過（M1-A 6 項 + M1-B 12 項）。
失敗、取消、跳過、todo：0；執行時間 156.3312 ms；Exit code 0。
必要檔案 6/6；語法檢查 5/5。

瀏覽器驗收：GridMap 初始化、11 x 7 地圖、48 px 格子、玩家起點 (1, 1)、相鄰格 (2, 1) 及 (1, 2)、主選單與地下城切換均正常；依截圖及開發者回報。
Console 仍存在 favicon.ico 404 與 AudioContext 警告，未記為已修復或零警告。
行動裝置模擬畫面置中問題待 M7 檢查。

正式建置：PASS，Exit code 0，819 ms；11 modules transformed。
JavaScript 1,372.92 kB，gzip 359.16 kB。
Vite chunk 容量警告仍存在，待 M8 優化。

Git 驗收：12 個預期變更檔案，既有追蹤檔案 Diff Check 通過。
新增檔案的 Staged Diff Check、Commit、Push 及遠端 SHA 一致性待結案驗收。
本次不包含玩家移動、碰撞或鍵盤操作測試。

## 17. M1-C Player 玩家角色模組驗收

測試日期：2026-11-26 14:32:41。

| ID | 測試項目 | 結果 |
| --- | --- | --- |
| M1-C01 | 預設角色屬性 | PASS |
| M1-C02 | 自訂角色屬性 | PASS |
| M1-C03 | 非法初始參數 | PASS |
| M1-C04 | 合法座標更新 | PASS |
| M1-C05 | 非法座標不改變狀態 | PASS |
| M1-C06 | 回傳座標與內部狀態分離 | PASS |
| M1-C07 | 傷害扣除生命值 | PASS |
| M1-C08 | 致命傷害與下限 | PASS |
| M1-C09 | 治療與生命值上限 | PASS |
| M1-C10 | 死亡後不可直接治療復活 | PASS |
| M1-C11 | 非法傷害及治療值 | PASS |
| M1-C12 | 零傷害及零治療 | PASS |
| M1-C13 | 公開屬性不可直接覆寫 | PASS |
| M1-C14 | 不同角色實例狀態獨立 | PASS |

累計測試 32/32（M1-A 6、M1-B 12、M1-C 14）；失敗、取消、跳過、todo 均為 0；133.4024 ms；Exit code 0。
必要檔案 8/8、語法 7/7、Player import 檢查均通過。

瀏覽器：11 x 7 地圖、玩家起點、初始 HUD 與 Console 八項角色屬性均符合截圖。返回主選單、重新進入及初始狀態確認由操作者手動驗收；文件同步腳本不自動檢測瀏覽器。
Console 有隱藏訊息，先前已知警告不標記為已修復。

正式建置：PASS；Exit code 0；805 ms；12 modules transformed。
JavaScript 1,374.49 kB，gzip 359.73 kB；chunk 容量警告仍存在。

Git：main，基準 ed4dcfe5b7df30f9bb34a06bc22678a8ae74a1cb，3 個預期變更；既有檔案 Diff Check 通過，新增檔案待 Staging 檢查。
不包含鍵盤移動、碰撞、動態 HUD 或戰鬥整合測試。

## 18. M1-D MovementSystem 移動與碰撞驗收

測試日期：2026-11-26 14:59:58。

| ID | 測試項目 | 結果 |
| --- | --- | --- |
| M1-D01 | 建構子要求 GridMap 實例 | PASS |
| M1-D02 | 拒絕非法 Player 實例 | PASS |
| M1-D03 | canMove 不修改角色狀態 | PASS |
| M1-D04 | 四方向單格移動 | PASS |
| M1-D05 | 牆壁碰撞保留座標 | PASS |
| M1-D06 | 四方向地圖邊界限制 | PASS |
| M1-D07 | 非法方向拒絕且不修改狀態 | PASS |
| M1-D08 | 死亡玩家禁止移動 | PASS |
| M1-D09 | 拒絕牆壁起點 | PASS |
| M1-D10 | 拒絕地圖外起點 | PASS |
| M1-D11 | 成功移動回傳正確資料 | PASS |
| M1-D12 | 移動原因常數穩定且不可變 | PASS |
| M1-D13 | 回傳座標不影響角色內部狀態 | PASS |
| M1-D14 | 連續移動使用更新後座標 | PASS |
| M1-D15 | 移動保留角色屬性與獨立狀態 | PASS |
| M1-D16 | Floor 01、GridMap 與 Player 整合 | PASS |

累計測試 48/48（M1-A 6、M1-B 12、M1-C 14、M1-D 16）；失敗、取消、跳過、todo 均為 0；95.1799 ms；Exit code 0。
必要檔案 10/10、語法 9/9、Player import 與 MovementSystem default export 檢查通過。
正式建置：PASS；Exit code 0；440 ms；12 modules transformed。JavaScript 1,374.49 kB，gzip 359.73 kB；chunk 容量警告仍存在。
MovementSystem 尚未接入 Phaser，建置結果不代表鍵盤輸入或畫面更新已驗收；本階段不包含瀏覽器移動測試。
Git：main，基準 620aaa4bc6d718611ab059912567a783e77d1e65，兩個預期新增檔案；既有檔案 Diff Check 通過，新增檔案待 Staging 檢查。

## 19. M1-E InputSystem 與場景整合驗收

正式終端機驗收日期：2026-11-30。

| ID | 測試項目 | 結果 |
| --- | --- | --- |
| M1-E01 | 預設及自訂冷卻時間 | PASS |
| M1-E02 | 拒絕非法冷卻值 | PASS |
| M1-E03 | WASD 方向映射 | PASS |
| M1-E04 | 方向鍵映射 | PASS |
| M1-E05 | 大小寫相容 | PASS |
| M1-E06 | 忽略不支援按鍵與非字串 | PASS |
| M1-E07 | 查詢不修改狀態且回傳獨立物件 | PASS |
| M1-E08 | 時間零首次有效輸入 | PASS |
| M1-E09 | 150 ms 邊界 | PASS |
| M1-E10 | 方向與別名共用冷卻 | PASS |
| M1-E11 | 無效按鍵不消耗或延長冷卻 | PASS |
| M1-E12 | 非法時間不改變狀態 | PASS |
| M1-E13 | reset 清除冷卻並保留設定 | PASS |
| M1-E14 | 輸入實例狀態獨立 | PASS |
| M1-E15 | 零冷卻及時間倒退 | PASS |
| M1-E16 | 輸入、移動、碰撞與角色整合 | PASS |

累計 64/64（A 6、B 12、C 14、D 16、E 16）；失敗、取消、跳過及 todo 均為 0。必要檔案 12/12、語法 11/11、四個場景 import、InputSystem default export 與 Production Build 均通過。Git 基準 b1ce017、main、三個預期變更；已追蹤檔案 diff check 通過，新檔案待暫存檢查。

瀏覽器證據：場景載入、InputSystem 初始化 150 ms、玩家合法位置 (4, 5) 與圖形一致、初始角色屬性正確。操作者回報測試通過，但未取得每項手動驗收的獨立紀錄；場景重入、快速交替鍵及長按等可於 M1-G 再次逐項回歸。單元測試與正式建置不取代實際瀏覽器事件測試。

## 20. M1-F PlayerHudState 與 PlayerHUD 驗收

測試日期：2026-11-30。

| ID | 測試項目 | 結果 |
| --- | --- | --- |
| M1-F01 | 預設角色狀態快照 | PASS |
| M1-F02 | 自訂角色屬性 | PASS |
| M1-F03 | 非法角色參數 | PASS |
| M1-F04 | 狀態快照不可變性 | PASS |
| M1-F05 | 玩家座標同步 | PASS |
| M1-F06 | 傷害及 HP 比例 | PASS |
| M1-F07 | HP 顏色門檻 | PASS |
| M1-F08 | 治療及 HP 上限 | PASS |
| M1-F09 | 死亡及禁止治療復活 | PASS |
| M1-F10 | 相同狀態比較 | PASS |
| M1-F11 | 所有 HUD 欄位比較 | PASS |
| M1-F12 | 角色狀態獨立性 | PASS |
| M1-F13 | 初始 HUD 欄位顯示 | PASS |
| M1-F14 | 血條左側定位 | PASS |
| M1-F15 | 略過相同狀態更新 | PASS |
| M1-F16 | 傷害及血條長度 | PASS |
| M1-F17 | 血條顏色及治療 | PASS |
| M1-F18 | 死亡狀態及血條隱藏 | PASS |
| M1-F19 | 自訂屬性與移動同步 | PASS |
| M1-F20 | HUD 實例獨立性 | PASS |
| M1-F21 | 非法輸入防護 | PASS |
| M1-F22 | HUD 銷毀及資源釋放 | PASS |

累計測試：86/86 PASS。

M1-A 6、M1-B 12、M1-C 14、M1-D 16、
M1-E 16、M1-F 22。

失敗、取消、跳過及 TODO：全部為 0。

正式建置：

- Build Exit Code：0。
- Build Time：504 ms。
- Modules Transformed：16。
- JavaScript：1,379.25 kB。
- Gzip：361.43 kB。
- 正式建置產物及開發模式提示排除：PASS。

完整技術驗收：

- 必要檔案及語法檢查：15/15。
- 預期變更範圍：5/5。
- 既有檔案 Diff Check：PASS。
- Failed Checks：0。

PlayerHUD 單元測試採用模擬 Phaser 顯示物件，
不等同實際瀏覽器端對端測試。

開發版及正式版瀏覽器驗收依截圖與開發者回報記錄。
正式版提示文字消失不單獨證明所有開發事件均已移除。
完整場景重入、快速輸入、長按及生命週期測試留待 M1-G。

Vite chunk 容量警告仍存在。
新增檔案的 Staged Diff Check 及 Git 遠端一致性待結案驗收。

## M1-G 完整功能與整合回歸驗收

測試日期：2026-11-30。

| ID | 測試項目 | 結果 |
| --- | --- | --- |
| M1-G01 | 全地圖四方向移動與碰撞 | PASS |
| M1-G02 | 可通行格子連通性 | PASS |
| M1-G03 | DungeonScene 初始化 | PASS |
| M1-G04 | 鍵盤、角色圖形與 HUD 同步 | PASS |
| M1-G05 | 撞牆及輸入冷卻 | PASS |
| M1-G06 | 快捷鍵及文字輸入防護 | PASS |
| M1-G07 | 長按與快速輸入 | PASS |
| M1-G08 | 開發模式傷害及治療 | PASS |
| M1-G09 | 死亡後移動與復活限制 | PASS |
| M1-G10 | 正式模式停用測試控制 | PASS |
| M1-G11 | 場景退出與重新進入 | PASS |
| M1-G12 | 場景銷毀與資源清理 | PASS |

累計自動化測試：98/98 PASS。

| 驗收項目 | 結果 |
| --- | --- |
| 既有回歸測試 | 86/86 |
| 新增整合測試 | 12/12 |
| Production Build | PASS |
| Production Output | PASS |
| Development Hint Exclusion | PASS |
| 技術驗收失敗 | 0 |

Fail、Cancelled、Skipped、TODO 均為 0。

正式版本截圖確認玩家座標及 HUD 同步，
開發專用提示未顯示。

場景整合測試使用模擬 Phaser 環境，
不等同完整瀏覽器端對端測試。

Vite Bundle 容量警告仍列為後續優化事項。

## M1-H 最終回歸驗收

| 測試模組 | 通過數量 |
| --- | --- |
| M1-A 地圖資料 | 6/6 |
| M1-B GridMap | 12/12 |
| M1-C Player | 14/14 |
| M1-D MovementSystem | 16/16 |
| M1-E InputSystem | 16/16 |
| M1-F HUD | 22/22 |
| M1-G 整合回歸 | 12/12 |
| 合計 | 98/98 |

Fail、Cancelled、Skipped、TODO：全部為 0。

Production Build：PASS。
Production Output：PASS。
Development Hint Exclusion：PASS。

整合測試包含模擬 Phaser 場景及鍵盤事件。
測試通過率不等同程式碼覆蓋率，
亦不代表完整真實瀏覽器端對端驗收。

M1 既定技術驗收通過。
下一階段為 M2 尋路演算法開發。

## M2-A/B A* 尋路核心驗收

| ID | 測試項目 | 結果 |
| --- | --- | --- |
| M2-AB01 | 建構子參數防護 | PASS |
| M2-AB02 | Manhattan Distance | PASS |
| M2-AB03 | 非法啟發函數座標 | PASS |
| M2-AB04 | 起點等於終點 | PASS |
| M2-AB05 | 鄰接格尋路 | PASS |
| M2-AB06 | 水平最短路徑 | PASS |
| M2-AB07 | 垂直最短路徑 | PASS |
| M2-AB08 | 障礙物繞行 | PASS |
| M2-AB09 | 無路徑處理 | PASS |
| M2-AB10 | 牆壁端點 | PASS |
| M2-AB11 | 非法端點 | PASS |
| M2-AB12 | 禁止斜向移動 | PASS |
| M2-AB13 | 同成本路徑確定性 | PASS |
| M2-AB14 | 輸入與結果隔離 | PASS |
| M2-AB15 | 第一層全部 1,444 組起終點 BFS 比對 | PASS |
| M2-AB16 | 20 張固定種子地圖 BFS 比對 | PASS |

既有回歸測試：98/98。
新增尋路測試：16/16。
累計自動化測試：114/114 PASS。

Fail、Cancelled、Skipped、TODO：全部為 0。

本次完整測試時間：283.3659 ms。
Production Build：675 ms，PASS。
Production Output：PASS。

BFS 作為獨立最短距離參考實作，
驗證 A* 路徑的合法性與最短成本。

目前僅完成尋路核心的自動化驗收，
Phaser 場景及瀏覽器尋路視覺化測試留待 M2-C。

## M2-C/D 尋路視覺化與最終驗收

| ID | 測試項目 | 結果 |
| --- | --- | --- |
| M2-CD01 | 場景初始化與 77 格事件 | PASS |
| M2-CD02 | 目標選取及最短路徑呈現 | PASS |
| M2-CD03 | 切換目標與舊路徑清除 | PASS |
| M2-CD04 | 牆壁及非法座標防護 | PASS |
| M2-CD05 | 玩家移動、路徑及 HUD 同步 | PASS |
| M2-CD06 | 避免重複計算及重繪 | PASS |
| M2-CD07 | 抵達及離開目標 | PASS |
| M2-CD08 | 非主要滑鼠按鍵防護 | PASS |
| M2-CD09 | 死亡後尋路限制 | PASS |
| M2-CD10 | 場景重入及事件解除 | PASS |
| M2-CD11 | 銷毀與重複清理防護 | PASS |
| M2-CD12 | 無法抵達目標處理 | PASS |

### 累計測試總結

| 模組 | 通過數量 |
| --- | --- |
| M1 既有功能及整合測試 | 98/98 |
| M2-A/B A* 尋路核心 | 16/16 |
| M2-C/D 尋路視覺化 | 12/12 |
| 合計 | 126/126 |

Fail、Cancelled、Skipped、TODO：全部為 0。

Production Build：PASS。
Production Path Preview：PASS。
Development Hint Exclusion：PASS。

瀏覽器截圖確認阻擋目標提示及 HUD 同步。
其餘瀏覽器操作依操作者測試回報通過。

場景自動化測試使用模擬 Phaser 環境，
不等同完整真實瀏覽器端對端測試。

測試通過率不等同程式碼覆蓋率。

M2 既定驗收完成。

## M3-A/B/C 自動化驗收

| ID | 測試內容 | 結果 |
| --- | --- | --- |
| M3-ABC01 | 預設敵人屬性 | PASS |
| M3-ABC02 | 自訂屬性與獨立狀態 | PASS |
| M3-ABC03 | 非法屬性防護 | PASS |
| M3-ABC04 | 屬性與資料隔離 | PASS |
| M3-ABC05 | 非法巡邏路線 | PASS |
| M3-ABC06 | 座標更新原子性 | PASS |
| M3-ABC07 | 傷害與治療邊界 | PASS |
| M3-ABC08 | 死亡終止狀態 | PASS |
| M3-ABC09 | FSM 初始狀態 | PASS |
| M3-ABC10 | 待機與巡邏切換 | PASS |
| M3-ABC11 | 偵測距離邊界 | PASS |
| M3-ABC12 | 攻擊與追擊切換 | PASS |
| M3-ABC13 | 失去目標後恢復巡邏 | PASS |
| M3-ABC14 | 不偵測死亡玩家 | PASS |
| M3-ABC15 | 非法 FSM 輸入及死亡限制 | PASS |
| M3-ABC16 | AI 相依物件防護 | PASS |
| M3-ABC17 | 循環巡邏與單格移動 | PASS |
| M3-ABC18 | 待機時維持座標 | PASS |
| M3-ABC19 | 追擊決策 | PASS |
| M3-ABC20 | 攻擊就緒不扣血 | PASS |
| M3-ABC21 | 失去玩家後恢復巡邏 | PASS |
| M3-ABC22 | 死亡敵人停止行動 | PASS |
| M3-ABC23 | 非法地形及角色重疊防護 | PASS |
| M3-ABC24 | 偏離巡邏路線與佔位處理 | PASS |

既有測試：126/126。
新增測試：24/24。
合計：150/150 PASS。

Fail、Cancelled、Skipped、TODO：全部為 0。

Production Build：PASS。
Production Path Preview：PASS。

本階段不包含敵人畫面與實際 A* 追擊，
因此敵人瀏覽器操作驗收留待 M3-D/E。

## M3-D/E/F 敵人與回合整合驗收

| ID | 測試內容 | 結果 |
| --- | --- | --- |
| M3-DE01 | A* 動態障礙物迴避 | PASS |
| M3-DE02 | 佔位終點與無路徑處理 | PASS |
| M3-DE03 | 敵人繞牆追擊 | PASS |
| M3-DE04 | 佔位走廊阻擋 | PASS |
| M3-DE05 | 相鄰停止且尚不扣血 | PASS |
| M3-DE06 | 巡邏佔位限制 | PASS |
| M3-DE07 | 返回最近可抵達巡邏格 | PASS |
| M3-DE08 | 非法初始佔位防護 | PASS |
| M3-DE09 | 合法移動觸發回合 | PASS |
| M3-DE10 | 非法移動不消耗回合 | PASS |
| M3-DE11 | 多敵人不得重疊 | PASS |
| M3-DE12 | 死亡角色移動限制 | PASS |
| M3-DE13 | 場景初始化及待機 | PASS |
| M3-DE14 | 鍵盤回合與畫面同步 | PASS |
| M3-DE15 | 場景追擊及角色碰撞 | PASS |
| M3-DE16 | 場景退出及回合重設 | PASS |
| M3-DE17 | 敵人 HP 與死亡呈現 | PASS |

| 測試分類 | 通過數量 |
| --- | --- |
| M1 | 98/98 |
| M2 | 28/28 |
| M3-A/B/C | 24/24 |
| M3-D/E | 17/17 |
| 合計 | 167/167 |

Fail、Cancelled、Skipped、TODO：全部為 0。

Production Build：PASS。
Production Enemy Integration：PASS。
Existing Path Preview：PASS。
Development Hint Exclusion：PASS。

M3-ABC19、21、24 已更新為實際追擊與返回行為。

瀏覽器截圖確認敵人生成、ATTACK 狀態、
玩家位置及敵人佔位阻擋。
其餘結案操作依操作者確認。

場景整合測試採模擬 Phaser 環境，
不等同完整瀏覽器端對端自動化測試。
測試通過率亦不等同程式碼覆蓋率。

M3 既定技術驗收完成。

## M4-A/B/C 戰鬥核心驗收

| ID | 測試內容 | 結果 |
| --- | --- | --- |
| M4-ABC01 | 普通攻擊傷害公式 | PASS |
| M4-ABC02 | 非法戰鬥屬性 | PASS |
| M4-ABC03 | 相鄰攻擊與事件資料 | PASS |
| M4-ABC04 | 致死傷害與死亡事件 | PASS |
| M4-ABC05 | 非法攻擊目標與距離 | PASS |
| M4-ABC06 | 碰撞式攻擊消耗單一回合 | PASS |
| M4-ABC07 | 死亡敵人不反擊及阻擋 | PASS |
| M4-ABC08 | 移動與攻擊不得同時發生 | PASS |
| M4-ABC09 | 無效移動不產生戰鬥回合 | PASS |
| M4-ABC10 | 多敵人固定攻擊順序 | PASS |
| M4-ABC11 | 玩家死亡中止剩餘行動 | PASS |
| M4-ABC12 | 死亡玩家無法攻擊 | PASS |
| M4-ABC13 | 鍵盤冷卻與攻擊同步 | PASS |
| M4-ABC14 | 敵人死亡畫面及格子釋放 | PASS |
| M4-ABC15 | 玩家死亡 HUD 與輸入限制 | PASS |

既有測試：167/167。
新增測試：15/15。
累計測試：182/182 PASS。

M3-DE10、M3-DE11、M3-DE15 已更新，
保留碰撞防護並反映新的戰鬥回合規則。

Production Build：PASS。
真實瀏覽器人工驗收：操作者確認 4/4 PASS。

場景整合測試仍採模擬 Phaser 環境。

### M4-A/B/C 瀏覽器人工驗收

| 測試內容 | 結果 |
| --- | --- |
| 玩家碰撞式攻擊 | PASS |
| 敵人反擊與玩家 HP 更新 | PASS |
| 敵人死亡與格子釋放 | PASS |
| 場景重入與角色狀態重設 | PASS |

上述結果由操作者確認。
自動化場景測試不等同真實瀏覽器 E2E 測試。
累計測試通過率不代表程式碼覆蓋率。

## M4-D/E/F 戰鬥呈現驗收

| ID | 測試內容 | 結果 |
| --- | --- | --- |
| M4-DEF01 | 日誌及呈現初始化 | PASS |
| M4-DEF02 | 傷害事件順序與資料隔離 | PASS |
| M4-DEF03 | 非法移動及輸入冷卻 | PASS |
| M4-DEF04 | 日誌容量限制 | PASS |
| M4-DEF05 | 傷害數字座標 | PASS |
| M4-DEF06 | 浮動傷害及受傷提示 | PASS |
| M4-DEF07 | 特效到期及回合隔離 | PASS |
| M4-DEF08 | 擊殺日誌及反擊限制 | PASS |
| M4-DEF09 | 戰鬥死亡介面 | PASS |
| M4-DEF10 | 開發模式死亡介面 | PASS |
| M4-DEF11 | 場景重啟及監聽重設 | PASS |
| M4-DEF12 | 特效及日誌清理 | PASS |

既有測試：182/182。
新增測試：12/12。
累計自動化測試：194/194 PASS。

Production Build：PASS。

場景測試採模擬 Phaser 環境，
仍須真實瀏覽器驗收。

M4-D/E/F 瀏覽器驗收：操作者確認 8/8 PASS（正式版 4/4、開發版死亡及重啟 4/4）。

### M4-D/E/F 最終瀏覽器驗收

| 測試內容 | 結果 |
| --- | --- |
| 戰鬥日誌配置 | PASS |
| 浮動傷害與受傷提示 | PASS |
| 日誌更新與特效到期 | PASS |
| 場景重入與狀態重設 | PASS |
| 死亡介面 | PASS |
| 死亡後行動限制 | PASS |
| 重新開始 | PASS |
| 玩家、敵人及日誌重設 | PASS |

以上八項由操作者確認。
前四項於正式版驗收，後四項於開發版驗收。

累計自動化測試：194/194 PASS。

測試通過率不等同程式碼覆蓋率。
模擬場景測試不等同真實瀏覽器 E2E。

## M5-A/B/C 角色成長驗收

| ID | 測試內容 | 結果 |
| --- | --- | --- |
| M5-ABC01 | 經驗值累積 | PASS |
| M5-ABC02 | 等級提升與屬性成長 | PASS |
| M5-ABC03 | 多重升級與剩餘經驗值 | PASS |
| M5-ABC04 | 零經驗值不修改狀態 | PASS |
| M5-ABC05 | 非法經驗值驗證 | PASS |
| M5-ABC06 | 死亡玩家無法升級復活 | PASS |
| M5-ABC07 | 安全整數與溢位保護 | PASS |
| M5-ABC08 | 無效及非致死行動不發獎勵 | PASS |
| M5-ABC09 | 擊殺獎勵只發放一次 | PASS |
| M5-ABC10 | 多次擊殺及回合控制 | PASS |
| M5-ABC11 | 經驗值與 HUD 同步 | PASS |
| M5-ABC12 | 升級呈現及重啟重設 | PASS |

既有測試：194/194。
新增測試：12/12。
累計自動化測試：206/206 PASS。

Production Build：PASS。

M5-A/B/C 瀏覽器驗收：操作者確認 6/6 PASS。

### M5-A/B/C 最終瀏覽器驗收

| 測試內容 | 結果 |
| --- | --- |
| 初始角色屬性 | PASS |
| 第一隻敵人擊殺獎勵 | PASS |
| 第二隻敵人擊殺及升級 | PASS |
| 升級後生命值及屬性 | PASS |
| 經驗值及升級提示 | PASS |
| 重新進入場景後狀態重設 | PASS |

上述六項由操作者確認。

累計自動化測試：206/206 PASS。
Production Build：PASS。

測試通過率不等同程式碼覆蓋率。
模擬場景測試不等同真實瀏覽器 E2E。

## M5-D/E/F 背包與裝備驗收

| ID | 測試內容 | 結果 |
| --- | --- | --- |
| M5-DEF01 | 道具資料不可變 | PASS |
| M5-DEF02 | 背包容量驗證 | PASS |
| M5-DEF03 | 道具堆疊 | PASS |
| M5-DEF04 | 裝備不可堆疊 | PASS |
| M5-DEF05 | 滿背包原子化新增 | PASS |
| M5-DEF06 | 跨堆疊移除 | PASS |
| M5-DEF07 | 非法道具與數量 | PASS |
| M5-DEF08 | 背包快照隔離 | PASS |
| M5-DEF09 | 藥水恢復及消耗 | PASS |
| M5-DEF10 | 滿血及死亡限制 | PASS |
| M5-DEF11 | 裝備及升級屬性 | PASS |
| M5-DEF12 | 滿背包卸裝限制 | PASS |
| M5-DEF13 | 數值溢位防護 | PASS |
| M5-DEF14 | 道具使用回合 | PASS |
| M5-DEF15 | 裝備與戰鬥計算 | PASS |
| M5-DEF16 | 背包及 HUD 同步 | PASS |
| M5-DEF17 | 鍵盤重複及死亡限制 | PASS |
| M5-DEF18 | 滑鼠按鈕及場景清理 | PASS |

既有測試：206/206。
新增測試：18/18。
累計自動化測試：224/224 PASS。
Production Build：PASS。

M5-D/E/F 瀏覽器驗收：精簡 Smoke Test 3/3 PASS；其餘人工操作留待 M8。

## M5-D/E/F 最終精簡瀏覽器驗收

| 測試內容 | 結果 |
| --- | --- |
| 武器、防具、背包及 HUD 屬性同步 | PASS |
| 藥水恢復、庫存扣除及敵人回合 | PASS |
| 重新開始後角色、背包及裝備重設 | PASS |

精簡瀏覽器驗收：3/3 PASS。
依據操作者確認與實際遊戲截圖。

其餘完整人工操作案例留待 M8 集中驗收，
不視為已完成的獨立瀏覽器測試。

累計自動化測試：224/224 PASS。
Production Build：PASS。

測試通過率不等同程式碼覆蓋率。
模擬場景測試不等同真實瀏覽器 E2E。

## M6-A/B 樓層驗收

| ID | 測試內容 | 結果 |
| --- | --- | --- |
| M6-AB01 | 關卡資料與不可變性 | PASS |
| M6-AB02 | 地圖及路徑可達性 | PASS |
| M6-AB03 | 敵人配置及回合驗證 | PASS |
| M6-AB04 | 出口及敵人清除條件 | PASS |
| M6-AB05 | 死亡與未完成樓層限制 | PASS |
| M6-AB06 | 初始樓層及出口呈現 | PASS |
| M6-AB07 | 無效出口不消耗回合 | PASS |
| M6-AB08 | 跨樓層玩家狀態延續 | PASS |
| M6-AB09 | 重複切換防護 | PASS |
| M6-AB10 | 新遊戲狀態重設 | PASS |

既有測試：224/224。
新增測試：10/10。
累計自動化測試：234/234 PASS。
Production Build：PASS。
瀏覽器精簡驗收：操作者確認 3/3 PASS。

### M6-A/B 瀏覽器精簡驗收

- 擊敗第一層敵人：PASS。
- 出口及第二層切換：PASS。
- 玩家狀態延續：PASS。

結果依操作者回報記錄，非自動瀏覽器測試。

## M6-C/D/E/F 驗收規格

- CDEF01：樓層及寶箱地形。
- CDEF02：寶箱一次性領取。
- CDEF03：滿背包保留獎勵。
- CDEF04：敵人擊殺獎勵去重。
- CDEF05：拾取位置及存活限制。
- CDEF06：Boss 階段及傷害變化。
- CDEF07：一般敵人與死亡規則。
- CDEF08：最終勝利判定。
- CDEF09：寶箱輸入及回合規則。
- CDEF10：敵人掉落與實際場景拾取。
- CDEF11：第三層切換及玩家狀態。
- CDEF12：Boss 實際戰鬥階段。
- CDEF13：勝利輸入鎖定及重啟。
- CDEF14：最終樓層死亡優先判定。

M6-AB01、AB03、AB05、AB09 的部分斷言
已依新增第三層後的正式規格更新。

瀏覽器驗收：待確認。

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

## M8-A 品質驗收（2026-12-02）

| 測試項目 | 結果 |
| --- | --- |
| 既有 285 項自動化測試 | PASS |
| M8-A01 靜音取消已排程音符 | PASS |
| 完整回歸 | 286/286 PASS |
| Production Build | PASS |
| 正式產物 SVG favicon | PASS |
| 真實瀏覽器完整通關 | PENDING |
| 重新整理及存檔恢復 | PENDING |
| 真實音效播放 | PENDING |
| 相依套件安全及容量評估 | PENDING |

依本次 Node.js Test Runner 與正式建置結果紀錄。
模擬音訊測試不等同實際音訊聆聽驗收。


## M8-B 瀏覽器端對端驗收明細

| ID | 測試項目 | 結果 |
| --- | --- | --- |
| E2E01 | Production startup and new game | PASS |
| E2E02 | Starter state and HUD | PASS |
| E2E03 | Path preview and wall collision | PASS |
| E2E04 | Mouse and keyboard equipment controls | PASS |
| E2E05 | Mute and native audio scheduling | PASS |
| E2E06 | Chest rewards and potion use | PASS |
| E2E07 | Floor one combat and transition | PASS |
| E2E08 | Reload and checkpoint recovery | PASS |
| E2E09 | Floor two combat and transition | PASS |
| E2E10 | Boss phases and victory | PASS |
| E2E11 | Victory clears save and restart resets run | PASS |
| E2E12 | Death, corrupt save rejection and clearing | PASS |

驗收證據位於 docs/qa/m8/。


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
