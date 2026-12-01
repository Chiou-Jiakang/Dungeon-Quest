# Dungeon Quest 系統架構

## 1. 架構原則

本專案採用模組化 JavaScript 架構，
將場景呈現、遊戲規則、資料及系統職責分離。

核心遊戲規則應盡量保持獨立於 Phaser 渲染層，
以利後續使用 Node.js 進行自動化測試。

## 2. 技術分層

| 層級 | 職責 |
| --- | --- |
| Presentation | Phaser 場景、畫面及動畫 |
| Input | 鍵盤與滑鼠輸入 |
| Game Systems | 移動、回合、戰鬥、AI |
| Domain Entities | 玩家、敵人與道具狀態 |
| Data | 地圖、敵人及道具配置 |
| Persistence | 本機存檔與讀檔 |

目前已實作基本場景管理、地圖、角色、移動、輸入及 HUD，
A* 尋路核心及場景視覺化已實作；敵人、戰鬥及持久化系統將逐步建立。

## 3. 目前場景架構

```mermaid
flowchart TD
    A[index.html] --> B[main.js]
    B --> C[BootScene]
    C --> D[MenuScene]
    D -->|START GAME| E[DungeonScene]
    E -->|BACK TO MENU| D
```

## 4. 已實作模組

| 檔案 | 職責 |
| --- | --- |
| index.html | HTML 入口及遊戲容器 |
| src/main.js | Phaser Game 初始化 |
| src/style.css | 全域樣式與畫面配置 |
| src/scenes/BootScene.js | 遊戲啟動 |
| src/scenes/MenuScene.js | 主選單及互動 |
| src/scenes/DungeonScene.js | 地下城場景與關卡資料呈現 |
| src/data/levels.js | 不可變地圖及關卡配置 |
| tests/levels.test.js | 地圖資料單元測試 |
| src/systems/GridMap.js | 地圖座標、地形、通行、相鄰格及畫面座標轉換 |
| tests/grid-map.test.js | GridMap 單元測試 |
| src/entities/Player.js | 玩家資料、座標與生命值管理 |
| tests/player.test.js | Player 單元測試 |
| src/systems/MovementSystem.js | 格子移動與碰撞規則 |
| tests/movement-system.test.js | 移動規則與整合測試 |
| src/systems/InputSystem.js | 按鍵映射與輸入冷卻 |
| tests/input-system.test.js | 輸入規則與移動整合測試 |
| src/ui/PlayerHudState.js | 不可變角色狀態快照與狀態比較 |
| src/ui/PlayerHUD.js | 角色資訊與動態 HP 進度條 |
| tests/player-hud-state.test.js | HUD 狀態快照測試 |
| tests/player-hud.test.js | HUD 顯示與生命週期測試 |
| tests/m1-integration.test.js | M1 跨模組與場景整合回歸測試 |
| src/systems/PathfindingSystem.js | A* 最短路徑搜尋與優先佇列 |
| tests/pathfinding-system.test.js | 尋路單元測試與 BFS 最短路徑比對 |
| src/ui/PathPreview.js | 滑鼠目標選取、路徑呈現及更新控制 |
| tests/path-preview.test.js | 尋路預覽及場景整合回歸測試 |

## 5. 預計新增模組

| 模組 | 職責 |
| --- | --- |
| Enemy | 敵人狀態與行為 |
| Boss | 特殊敵人與階段行為 |
| EnemyAI | FSM 與行為決策 |
| TurnManager | 玩家與敵人的回合順序 |
| CombatSystem | 傷害、攻擊及死亡判定 |
| Inventory | 背包與裝備管理 |
| SaveManager | 存檔、讀檔及資料驗證 |
| GameOverScene | 失敗畫面 |
| VictoryScene | 勝利畫面 |

上述模組尚未實作，名稱及位置可依開發需要調整。

## 6. 預定資料流

```mermaid
flowchart TD
    A[Player Input] --> B[Action Validation]
    B -->|Valid| C[Game Systems]
    B -->|Invalid| D[Reject Action]
    C --> E[Game State]
    E --> F[Enemy AI]
    F --> G[Resolve Enemy Actions]
    G --> E
    E --> H[Phaser Rendering]
    E --> I[SaveManager]
```

此圖為目標架構，不代表目前已實作。

## 7. 資料管理

- 地圖以二維陣列表示地形。
- 角色位置使用整數格子座標。
- 遊戲資料與視覺物件分離。
- 敵人及道具數值集中管理。
- 存檔資料使用可序列化 JSON 結構。
- 遊戲規則不得完全依賴畫面座標。

## 8. 遊戲引擎設定

- Phaser：4.2.1
- Vite：目前安裝 8.3.8
- 邏輯解析度：960 x 640
- 縮放模式：Scale.FIT
- 置中模式：CENTER_BOTH
- 像素渲染：啟用

## 9. 測試策略

- 核心演算法：單元測試。
- 系統協作：整合測試。
- 場景及介面：瀏覽器操作測試。
- 正式版本：Vite Build 與 Preview。

## 10. 技術限制

目前不包含後端伺服器或資料庫。

localStorage 僅提供本機瀏覽器存檔，
不保證跨裝置同步或防止使用者修改資料。

正式發布前應檢查遊戲資源容量、載入效能、
第三方資源授權及瀏覽器相容性。

## M1-B GridMap 實作補充

GridMap 不依賴 Phaser，接受關卡資料及畫面偏移量，驗證矩形地圖、地形、尺寸與偏移，並保存不可變地圖副本。

| 方法 | 行為 |
| --- | --- |
| isInBounds(x, y) | 檢查整數格子座標與邊界 |
| getTile(x, y) | 查詢地形，非法座標回傳 null |
| isWalkable(x, y) | 僅地板可通行 |
| isWall(x, y) | 判斷是否為牆壁 |
| getNeighbors(x, y) | 依上、右、下、左順序取得可通行相鄰格；非法或不可通行起點回傳空陣列 |
| toWorldPosition(x, y) | 轉換為格子中心的畫面座標；非法座標回傳 null |

DungeonScene 透過 GridMap 查詢地形並繪製地圖，驗證玩家起點並取得玩家畫面座標。
玩家狀態、移動與碰撞、鍵盤輸入及 A* 尋路仍屬後續開發範圍。

## M1-C Player 實作補充

Player 為不依賴 Phaser 的角色資料類別，以 private fields 與 getter 封裝狀態。

| 方法 | 行為 |
| --- | --- |
| constructor(options) | 初始化非負安全整數座標及屬性；maxHp、level 至少為 1，初始 HP 等於 maxHp |
| getPosition() | 回傳獨立座標物件 |
| setPosition(x, y) | 驗證座標格式後更新，回傳新座標 |
| isAlive() | HP 大於 0 為存活 |
| takeDamage(amount) | 扣除已計算傷害，最低為 0，回傳實際扣除量 |
| heal(amount) | 不超過 maxHp，死亡時不復活，回傳實際恢復量 |

DungeonScene 先以 GridMap 驗證關卡起點，再建立 Player，將格子座標轉為畫面座標並讀取 getter 顯示初始 HUD。每次進入場景建立新 Player。
座標邊界與牆壁碰撞由後續 MovementSystem 負責；鍵盤輸入、動態 HUD、戰鬥公式、升級及存檔尚未實作。

## M1-D MovementSystem 實作補充

MovementSystem 為獨立於 Phaser 與鍵盤事件的規則層，依賴 GridMap 與 Player。座標皆為格子座標而非畫面像素。

| 方法 | 行為 |
| --- | --- |
| constructor(gridMap) | 僅接受 GridMap 實例 |
| canMove(player, dx, dy) | 查詢合法性，回傳 boolean，不修改角色 |
| tryMove(player, dx, dy) | 合法時更新 Player 座標，回傳 moved、reason、from、to |
| #evaluate(player, dx, dy) | 集中驗證 Player、方向、存活、起點、邊界及通行性 |

MOVE_REASONS 為不可變常數：moved、invalid-direction、dead、invalid-origin、out-of-bounds、blocked。
只接受四方向單格位移，拒絕零位移、斜向、跳格及非整數方向。失敗時座標維持原值；非法 Player 實例拋出 TypeError。
M1-C 所描述的碰撞責任現已由 MovementSystem 實作；Phaser 鍵盤輸入與動態畫面同步仍待 M1-E、M1-F。

## M1-E InputSystem 與場景整合

InputSystem 為不依賴 Phaser 的輸入規則層；DungeonScene 負責原生 keydown 註冊、呼叫 MovementSystem 與更新畫面。

| 方法 | 行為 |
| --- | --- |
| constructor({ cooldownMs }) | 預設 150 ms，允許有限非負數值 |
| resolveDirection(key) | 不區分大小寫，回傳獨立 dx/dy 物件或 null |
| handleKey(key, now) | 有效且冷卻完成時回傳方向；無效或冷卻中回傳 null |
| reset() | 清除冷卻狀態 |
| cooldownMs | 唯讀冷卻設定 |

方向共用冷卻，即使碰撞也消耗一次有效輸入；無效按鍵不改變冷卻。預設時鐘為 performance.now()。場景忽略修飾鍵組合及可編輯元素內輸入；對有效方向鍵阻止預設捲動。成功移動後透過 GridMap 轉換像素座標，同步玩家方塊、標籤和 Position 文字；失敗時顯示阻擋原因。shutdown/destroy 事件負責移除 keydown 監聽並重設輸入狀態。上述為實作設計；完整動態屬性 HUD 留待 M1-F。

## M1-F PlayerHUD 與狀態同步

Player 為角色資料的唯一真實來源。HUD 不直接修改角色狀態。

| 模組或方法 | 職責 |
| --- | --- |
| capturePlayerHudState(player) | 擷取不可變角色狀態快照 |
| arePlayerHudStatesEqual(previous, current) | 比較 HUD 欄位是否變更 |
| PlayerHUD.render(player) | 更新角色資訊及 HP 進度條 |
| PlayerHUD.destroy() | 釋放 HUD 顯示物件，避免重複銷毀 |
| DungeonScene.syncPlayerPresentation() | 同步玩家圖形、標籤及 HUD |

資料流：

Player -> PlayerHudState -> PlayerHUD -> Phaser Rendering

HP 比例為 hp / maxHp。大於 50% 顯示健康色；
大於 25% 且不超過 50% 顯示警戒色；
25% 以下及零血量顯示危險狀態。

死亡時隱藏血條填色並顯示 DEAD。
狀態相同時略過重複 HUD 顯示更新。

DungeonScene 負責協調 GridMap、Player、MovementSystem、
InputSystem 與 PlayerHUD，並在場景退出時清理資源。

開發專用 K/H 操作受 import.meta.env.DEV 控制，
不屬於正式遊戲戰鬥機制。

## M1-G 整合測試架構

整合測試使用 Node.js Test Runner 與 EventEmitter，
搭配實際核心模組及模擬 Phaser 場景環境。

驗證模組：

- GridMap
- Player
- MovementSystem
- InputSystem
- PlayerHudState
- PlayerHUD
- DungeonScene

測試涵蓋全地圖移動、碰撞、輸入冷卻、狀態同步、
死亡限制、場景重入及資源清理。

測試不需要新增 npm 套件，也不修改正式遊戲邏輯。
模擬場景測試不等同真實瀏覽器端對端測試。

## M1-H 核心架構結案

M1 已建立後續尋路、敵人 AI 與戰鬥系統所需的基礎。

- GridMap：地圖、通行性及鄰接節點。
- Player：角色屬性與生命週期。
- MovementSystem：合法移動與碰撞。
- InputSystem：方向輸入與冷卻。
- PlayerHudState：唯讀狀態快照。
- PlayerHUD：遊戲狀態顯示。
- DungeonScene：場景與各模組協調。

M2 將建立獨立 A* 尋路模組，
使用 GridMap 的通行規則及鄰接節點。

尋路核心應與 Phaser 渲染分離，
以便獨立測試及供後續敵人 AI 使用。

## M2-A/B 尋路系統架構

PathfindingSystem 依賴 GridMap，
不依賴 Phaser 或畫面座標。

主要介面：

- new PathfindingSystem(grid)
- manhattanDistance(a, b)
- findPath(start, goal)

findPath 回傳包含起點及終點的新路徑陣列。
無合法路徑時回傳 null。

A* 評估公式：f(n) = g(n) + h(n)。

g 為實際移動成本，h 為 Manhattan Distance。

使用 Binary Min-Heap 管理候選節點，
優先比較 f、h 及插入順序。

最佳成本紀錄用於排除較差路徑及過期節點。
父節點鏈用於重建最短路徑。

目前限制：

- 四方向移動。
- 每次合法移動成本為 1。
- 不支援加權地形及動態敵人佔位。
- 尚未與 Phaser 場景整合。

## M2-C/D 尋路視覺化架構

PathPreview 負責協調 GridMap、Player、
PathfindingSystem 與既有地形顯示物件。

資料流：

滑鼠選取目標
-> GridMap 通行性驗證
-> PathfindingSystem.findPath
-> 路徑格子高亮及剩餘步數顯示。

玩家移動時以最新座標重新尋路。
使用起點及目標組成快取鍵，
避免相同狀態重複計算及重繪。

死亡時清除路徑；場景退出時解除滑鼠監聽。
Phaser 場景負責銷毀其顯示物件。

尋路核心不依賴 Phaser，
可於 M3 直接提供給敵人 AI 使用。

現行限制：

- 四方向及單位移動成本。
- 僅路徑預覽，不提供玩家自動移動。
- 尚未處理動態敵人佔位或加權地形。
- 真實瀏覽器端對端自動化仍待後續完善。

## M3-A/B/C 敵人 AI 架構

| 檔案 | 責任 |
| --- | --- |
| src/entities/Enemy.js | 敵人資料、生命值、巡邏路線及狀態 |
| src/systems/EnemyStateMachine.js | 有限狀態機與狀態轉移 |
| src/systems/EnemyAI.js | 地形驗證、偵測與巡邏決策 |
| tests/enemy-ai.test.js | 敵人及 FSM 測試 |

Enemy 持有獨立 FSM 與私有角色狀態。
EnemyAI 透過 GridMap 驗證位置及通行性。

tick(enemy, player) 回傳狀態、行動、原位置及新位置。

狀態優先順序：

DEAD -> ATTACK -> CHASE -> PATROL / IDLE。

敵人死亡為終止狀態。
預設偵測距離為 4 格，不包含視線遮蔽判斷。
循環巡邏路線須由合法的相鄰格子組成。

現行追擊僅回傳 chase-pending。
攻擊僅回傳 attack-ready，不造成傷害。
偏離巡邏路線的重新接入留待 M3-D。
多敵人佔位與場景整合留待 M3-D/E。

本階段不依賴 Phaser。

## M3-D/E/F 敵人追擊與回合架構

| 模組 | 責任 |
| --- | --- |
| PathfindingSystem | A* 與動態障礙物判斷 |
| EnemyAI | 巡邏、追擊、巡邏返回 |
| EnemyTurnSystem | 回合控制與角色佔位 |
| EnemyView | 敵人位置、狀態與 HP 顯示 |
| DungeonScene | 輸入、回合與畫面整合 |

資料流：

KeyboardEvent
-> InputSystem
-> EnemyTurnSystem.tryPlayerMove
-> MovementSystem
-> EnemyAI.tick
-> PathfindingSystem
-> PlayerHUD / EnemyView / PathPreview。

合法玩家移動觸發一個回合。
敵人依固定順序各執行一次 AI 決策。
非法移動不消耗回合。

A* 透過 isBlocked callback 排除動態障礙物。
敵人不得進入玩家或其他存活敵人的位置。
死亡敵人不再阻擋移動。

敵人狀態及 HP 顯示由 EnemyView 負責。
場景退出時釋放相關顯示資源。

本節取代 M3-A/B/C 的暫行 chase-pending
與 patrol-rejoin-pending 行為。

ATTACK 僅代表攻擊就緒。
戰鬥傷害及主動攻擊留待 M4。

玩家尋路預覽仍僅考慮靜態地形。

## M4-A/B/C 戰鬥核心架構

CombatSystem 負責傷害公式、相鄰距離驗證、
存活狀態檢查及傷害事件產生。

攻擊事件包含攻擊者、目標、原始傷害、
實際傷害、攻擊前後 HP 及死亡判定。

EnemyTurnSystem 負責玩家優先行動，
再由存活敵人依固定順序執行 AI。

玩家有效行動分為移動與碰撞式攻擊。
攻擊不改變玩家座標。

EnemyAI 保留移動與攻擊就緒決策；
EnemyTurnSystem 收到 attack-ready 時，
由 CombatSystem 結算實際傷害。

每個敵人同回合不得同時移動與攻擊。
玩家死亡後立即停止剩餘敵人行動。

DungeonScene 只負責畫面及輸入整合，
不自行計算傷害。

M3 無傷害的暫行行為由本階段取代。
完整戰鬥日誌、動畫、死亡介面與獎勵留待後續。

### M4-A/B/C 整合驗收

戰鬥核心、回合順序、傷害事件及畫面同步
已通過既定自動化與人工操作驗收。

完整戰鬥日誌、傷害動畫及死亡介面
留待 M4-D/E/F 完成。

## M4-D/E/F 戰鬥呈現架構

CombatSystem 維持傷害及死亡判定責任。
EnemyTurnSystem 維持回合順序及事件產生責任。

DungeonScene 將 combatEvents 傳入
CombatPresentation，再同步 HUD 與敵人畫面。

CombatPresentation 只讀取角色資料，
不直接修改 HP、位置、傷害或回合狀態。

日誌最多保留五筆事件。
特效最多保留十二組。
以場景 delta 更新及清除短暫畫面資源，
不另外建立瀏覽器計時器。

玩家死亡後，Game Over 介面只建立一次。
重新開始透過 Phaser Scene restart，
由 DungeonScene.create 重建玩家與敵人。

場景退出時執行可重複呼叫的資源清理。
既有靜態地形尋路預覽暫時保留。

M4-D/E/F 瀏覽器驗收：操作者確認 8/8 PASS（正式版 4/4、開發版死亡及重啟 4/4）。

M4 架構驗收完成。角色成長與背包模組留待 M5。

## M5-A/B/C 角色成長架構

Player 持有等級、EXP、基礎攻擊、防禦及 HP。
gainExperience 負責經驗值與等級狀態轉移。

升級所需經驗值使用等差數列。
透過二分搜尋計算可提升的等級數量。
使用 BigInt 進行中間運算，再驗證安全整數。

EnemyTurnSystem 只在玩家擊殺存活敵人時發放獎勵。
獎勵在剩餘敵人行動前結算。
不改變既有攻擊傷害公式及回合順序。

DungeonScene 消費 progression 結果。
PlayerHUD 維持既有狀態快照與更新方式。

背包、消耗道具與裝備留待後續。
角色成長數值為初始遊戲平衡設定。

M5-A/B/C 瀏覽器驗收：操作者確認 6/6 PASS。

### 角色成長階段結論

M5-A/B/C 已完成既定技術及操作驗收。

Player 維持角色屬性的唯一資料來源。
EnemyTurnSystem 負責有效擊殺獎勵。
DungeonScene 與 PlayerHUD 負責畫面同步。

下一階段新增背包及裝備模組。
既有經驗值、戰鬥及場景生命週期機制應予保留。

## M5-D/E/F 背包架構

items.js 集中管理不可變道具定義。

Inventory 負責容量、堆疊、數量驗證及原子化新增與移除。

Player 持有獨立背包及裝備欄位。
基礎角色屬性與裝備加成分離。
attack、defense getter 回傳實際有效屬性。

EnemyTurnSystem 統一結算成功的道具行動及敵人回合。
失敗行動不消耗回合。
鍵盤道具操作忽略長按重複事件。

InventoryView 負責背包與裝備呈現。
DungeonScene 負責輸入、狀態同步與資源清理。

目前每個裝備欄位僅有一種裝備。
道具取得、樓層間狀態延續及存檔留待後續。

M5-D/E/F 瀏覽器驗收：精簡 Smoke Test 3/3 PASS；其餘人工操作留待 M8。

### M5 架構驗收結論

Player 持有角色狀態、背包及裝備。
Inventory 管理道具數量、容量及堆疊。
EnemyTurnSystem 統一處理有效行動及敵人回合。
InventoryView 與 PlayerHUD 負責呈現即時狀態。

已完成 M5 既定功能與精簡操作驗收。
跨樓層角色狀態延續留待 M6 實作。

## M6-A/B 樓層架構

dungeonFloors.js 管理樓層、出口與敵人配置。

GridMap 及尋路模組維持原有地形規格。
DungeonScene 透過一次性 pendingFloor 交接資料，
使用場景重啟切換樓層。

跨樓層沿用 Player 物件以保留角色與背包狀態。
每一新樓層建立新的敵人、回合及呈現系統。
重新開始遊戲則重設所有玩家狀態。
目前回合計數及戰鬥日誌不跨樓層延續。

M6-A/B 樓層架構已通過自動化及精簡瀏覽器驗收。

## M6-C/D/E/F 關卡與通關架構

FloorLoot 管理當前樓層的寶箱及敵人掉落物。
拾取採背包原子新增規則，不消耗回合。
背包已滿時保留地面獎勵。
同一敵人的擊殺事件僅建立一次獎勵。

bossRules.js 定義首領識別、階段與有效攻擊力。
CombatSystem 保留既有傷害公式並套用首領階段加成。
DungeonScene 管理通關判定及終局輸入限制。
CombatPresentation 共用勝利及失敗畫面的生命週期。

進入下一層後不保留前一層未領取的物品。
目前不支援返回前一層。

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
