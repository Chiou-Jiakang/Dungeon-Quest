# Dungeon Quest v1.0.0

First Stable Desktop Web MVP

## 主要功能

- 三層地下城與格子移動。
- A* 最短路徑演算法及路徑預覽。
- 敵人 AI、FSM、巡邏與追擊。
- 回合制戰鬥及戰鬥日誌。
- 角色升級、經驗值及動態 HUD。
- 背包、藥水、武器及防具。
- 寶箱、掉落物及雙階段 Boss。
- 勝利、死亡與重新開始。
- LocalStorage 樓層起點存檔。
- 程式繪製美術及 Web Audio 音效。

## 技術架構

JavaScript、Phaser、Vite、Node.js、Playwright、LocalStorage。

## 品質驗收

- Node.js：286/286 PASS。
- Edge E2E：12/12 PASS。
- Production Build：PASS。
- npm audit：0 known vulnerabilities。

## 啟動方式

    npm ci
    npm run dev

## 正式建置

    npm run build
    npm run preview

## 已知限制

- 存檔為樓層起點快照。
- 路徑預覽不完全反映敵人即時佔位。
- Vendor 容量警告可能仍存在。
- 實際音效聆聽及跨瀏覽器相容性未全面驗證。
- 本版本為桌面單人網頁 MVP。
- 不包含後端、多人連線及雲端存檔。

專案尚未指定正式開源授權。
第三方套件適用各自授權條款。
