# PokéMatch

用身高和體重，從全國圖鑑第 0001 到 1025 號的預設形態中找出最接近的一隻寶可夢。

直接開啟 [index.html](index.html) 即可使用，無須安裝套件或建置。也可以在本目錄執行 `python3 -m http.server 4173 --bind 127.0.0.1`，瀏覽 [本機網站](http://127.0.0.1:4173/)。

## 配對方式

輸入身高（0.1 到 2,000 cm）與體重（0.1 到 999.9 kg），兩項都接受一位小數。輸入或調整數值時，超過上限會自動停在該項的最大值。

程式分別計算身高、體重和輸入值的相對差距，將兩項平方相加後開根號，取距離最小的一隻。

身高體重相同或配對距離相同時，只取全國圖鑑編號最小的一隻。例如輸入 40 cm、6 kg 會得到第 0025 號皮卡丘。網站在瀏覽器內計算，不儲存或上傳資料。複製結果只會包含配對到的寶可夢資料。

## 驗證與更新

- 在專案根目錄執行 `node --test`，檢查圖鑑完整性、所有精確配對、資料順序、輸入格式與差異顯示。
- [PokéAPI 的 CSV 資料夾](https://github.com/PokeAPI/pokeapi/tree/master/data/v2/csv) 提供 `pokemon.csv`、`pokemon_species_names.csv` 與 `pokemon_types.csv`。將這三個檔案放在同一目錄，再執行 `python3 scripts/build-pokedex.py /path/to/csv` 即可重建 `pokedex.js`。腳本只使用 Python 標準函式庫。
- [PokéAPI 圖片](https://github.com/PokeAPI/sprites/tree/d7b009d97244ac1454f6ef44ed808ad5b9f8edab/sprites/pokemon) 依編號從左到右，由上而下排入 `assets/pokedex.webp`。每格 96 × 96 像素，共 41 欄、25 列。首頁另載入第 25 和 133 號的 PNG。圖片權利說明見 [原始授權檔](assets/PokeAPI-sprites-LICENCE.txt)。
- 本機字型使用 [Fredoka](assets/fonts/Fredoka-OFL.txt) 和 [Chiron GoRound TC](assets/fonts/ChironGoRoundTC-OFL.txt) 的字元子集。兩張背景圖的生成設定見 [背景製作紀錄](assets/backgrounds.md)。
