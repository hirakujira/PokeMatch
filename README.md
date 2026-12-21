# PokéMatch

用身高和體重，從全國圖鑑第 0001 到 1025 號的預設形態中找出最接近的一隻寶可夢。

直接開啟 [index.html](index.html) 即可使用，無須安裝套件或建置。也可以在本目錄執行 `python3 -m http.server 4173 --bind 127.0.0.1`，瀏覽 [本機網站](http://127.0.0.1:4173/)。

## 配對方式

每次載入頁面時，隨機預填的身高範圍為 120.0 至 200.0 cm，體重範圍為 35.0 至 110.0 kg。兩項都顯示一位小數，體重會隨身高調整。按「重新配對」會保留上一次的輸入。

輸入身高（0.1 到 2,000 cm）與體重（0.1 到 999.9 kg），兩項都接受一位小數。輸入或調整數值時，超過上限會自動停在該項的最大值。

程式分別計算身高、體重和輸入值的相對差距，將兩項平方相加後開根號，取距離最小的一隻。

如果有多隻寶可夢並列最接近，每次配對都會從中隨機選出一隻，機率相同。例如輸入 40 cm、6 kg，可能配對到皮卡丘、迷唇娃或貓鼬少。分享時會沿用這次的配對結果。網站在瀏覽器內計算，不儲存或上傳資料。

## 分享結果

分享網站連結時，預覽圖使用 [assets/og-image.png](assets/og-image.png)（1200 × 630）。若部署網址改變，請同步更新 `index.html` 的 `og:url`、`og:image` 和 `twitter:image`。

按「分享結果」可以預覽並下載 1080 × 1080 PNG，或複製文字。兩者都只包含寶可夢資料，不含使用者輸入的身高體重或差距。支援檔案分享的瀏覽器會額外顯示「分享圖片」，正式部署時請使用 HTTPS。

直接開啟 `index.html` 時，若瀏覽器限制匯出本機素材，圖卡會以精靈球代替寶可夢插圖。透過上方的本機網站或部署後的網址開啟即可使用完整插圖。

## 驗證與更新

- 在專案根目錄執行 `node --test`，檢查圖鑑完整性、所有精確配對、資料順序、輸入格式與差異顯示。
- [PokéAPI 的 CSV 資料夾](https://github.com/PokeAPI/pokeapi/tree/master/data/v2/csv) 提供 `pokemon.csv`、`pokemon_species_names.csv` 與 `pokemon_types.csv`。將這三個檔案放在同一目錄，再執行 `python3 scripts/build-pokedex.py /path/to/csv` 即可重建 `pokedex.js`。腳本只使用 Python 標準函式庫。
- [PokéAPI 圖片](https://github.com/PokeAPI/sprites/tree/d7b009d97244ac1454f6ef44ed808ad5b9f8edab/sprites/pokemon) 依編號從左到右，由上而下排入 `assets/pokedex.webp`。每格 96 × 96 像素，共 41 欄、25 列。首頁另載入第 25 和 133 號的 PNG。圖片權利說明見 [原始授權檔](assets/PokeAPI-sprites-LICENCE.txt)。
- GitHub 圖示來自 [Simple Icons](https://github.com/simple-icons/simple-icons/blob/develop/icons/github.svg)。
- 本機字型使用 [Fredoka](assets/fonts/Fredoka-OFL.txt) 和 [Chiron GoRound TC](assets/fonts/ChironGoRoundTC-OFL.txt) 的字元子集。兩張背景圖的生成設定見 [背景製作紀錄](assets/backgrounds.md)。

### 更新圓體字型

修改圖鑑、介面或分享圖文字後，可在獨立 Python 虛擬環境中安裝 `fonttools` 和 `brotli`，執行 `python3 scripts/build-font.py` 檢查缺字。這些工具只用於維護字型，部署網站時不需要安裝。

若有缺字，下載 [Chiron GoRound TC 可變字型原檔](https://github.com/google/fonts/blob/main/ofl/chirongoroundtc/ChironGoRoundTC%5Bwght%5D.ttf)，執行下方指令重建 `assets/fonts/ChironGoRoundTC.woff2`。腳本會保留網站使用的 600 至 900 字重，並在寫入前檢查字元是否齊全。

```bash
python3 scripts/build-font.py '/path/to/ChironGoRoundTC[wght].ttf'
```
