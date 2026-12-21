"""依網站和圖鑑的實際用字重建圓體子集，未指定來源檔時只檢查涵蓋範圍。"""

import argparse
from io import BytesIO
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont


ROOT = Path(__file__).resolve().parents[1]
FONTS = ROOT / "assets" / "fonts"
OUTPUT = FONTS / "ChironGoRoundTC.woff2"


def website_characters():
    # 分享圖和驗證訊息的文字也會出現在 JavaScript 中。
    characters = set()
    for path in ROOT.iterdir():
        if path.suffix not in {".html", ".js", ".css"} or not path.is_file():
            continue
        for line in path.read_text(encoding="utf-8").splitlines():
            if not line.lstrip().startswith(("//", "/*", "<!--")):
                characters.update(ord(c) for c in line if not c.isspace())
    return characters


def build(source, characters):
    font = TTFont(source, recalcTimestamp=False)
    subsetter = subset.Subsetter(options=subset.Options(hinting=False))
    subsetter.populate(unicodes=characters)
    subsetter.subset(font)
    # 與 styles.css 的 @font-face 字重範圍一致。
    instantiateVariableFont(font, {"wght": (600, 900)}, inplace=True)
    font.flavor = "woff2"
    buffer = BytesIO()
    font.save(buffer)
    return buffer.getvalue()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path, nargs="?", help="Chiron GoRound TC 可變字型檔")
    args = parser.parse_args()
    characters = website_characters()
    # 依網頁的字型優先順序，略過已由 Fredoka 提供的英數及標點。
    required = characters.difference(TTFont(FONTS / "Fredoka.woff2").getBestCmap())
    data = build(args.source, required) if args.source else OUTPUT.read_bytes()
    missing = required.difference(TTFont(BytesIO(data)).getBestCmap())
    if missing:
        raise SystemExit("缺少字元：" + "".join(map(chr, sorted(missing))))
    if args.source:
        OUTPUT.write_bytes(data)
    print(f"網站所需的 {len(characters)} 個字元均已收錄，圓體子集涵蓋 {len(required)} 個。")
