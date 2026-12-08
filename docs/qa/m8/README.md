# M8 QA 驗收證據

驗收日期：2026-12-02

基準 Commit：ba8e70ffdfdbac6c63012370ece0dc51c42d8e2c

測試環境：Windows、Microsoft Edge 158.0.4370.45、Playwright。

- Node.js 回歸：286/286。
- Edge 端對端：12/12。
- JavaScript 頁面例外：0。
- 正式建置：PASS。
- Production / Full npm audit：0 vulnerabilities。
- 實際音效聆聽：未驗證。

## 證據

- browser-qa-result.json：完整瀏覽器測試結果。
- browser-qa.cjs：原始瀏覽器測試腳本。
- audit-production.json / audit-all.json：套件安全報告。
- production-floor01.png：正式版本啟動。
- victory.png：完整通關。
- game-over.png：死亡情境。
- phaser-LICENSE.txt / eventemitter3-LICENSE.txt：原始授權。

## 測試方式及限制

browser-qa.cjs 為原始 Windows QA 腳本，依賴外部 QA 資料夾、Playwright、Edge、dist 及含唯讀觀測介面的 dist-qa。

直接執行腳本不會自行產生 QA 建置，因此須先依既有 QA 建置流程準備環境。

正式版本不得包含 __DQ_QA_READ__。

死亡測試使用獨立低 HP 存檔；完整通關測試不使用生命值注入。

原始 regression.txt 保留於外部 QA 資料夾。

Regression SHA256：244B470C11BA561FC0E044F02A2AB08631E4E187D4660CF0339143E44B12049B

本次測試不代表全面安全稽核、跨瀏覽器相容性或實際音效聆聽驗證。


## v1.0.0
M9 已提供可重現的瀏覽器測試指令，詳見根目錄 README.md。
