"""從 PokéAPI 的 data/v2/csv 資料夾產生網站使用的圖鑑。"""

import csv
import json
import sys
from pathlib import Path


TYPES = (
    None, "一般", "格鬥", "飛行", "毒", "地面", "岩石", "蟲", "幽靈", "鋼",
    "火", "水", "草", "電", "超能力", "冰", "龍", "惡", "妖精",
)


def read_table(folder, name):
    with (folder / f"{name}.csv").open(encoding="utf-8", newline="") as source:
        yield from csv.DictReader(source)


def build(folder):
    names = {
        row["pokemon_species_id"]: row["name"]
        for row in read_table(folder, "pokemon_species_names")
        if row["local_language_id"] == "4"
    }
    types = {}
    for row in read_table(folder, "pokemon_types"):
        types.setdefault(row["pokemon_id"], {})[row["slot"]] = TYPES[int(row["type_id"])]

    entries = []
    for row in read_table(folder, "pokemon"):
        if row["is_default"] != "1":
            continue

        slots = types[row["id"]]
        entries.append({
            "id": int(row["species_id"]),
            "name": names[row["species_id"]],
            "height": int(row["height"]) * 10,
            "weight": int(row["weight"]) / 10,
            "types": [slots[key] for key in sorted(slots)],
        })

    # 圖片依全國圖鑑編號排列，增加新物種時需一併更新圖檔。
    if [item["id"] for item in entries] != list(range(1, 1026)):
        raise ValueError("圖鑑資料與圖片編號不符")
    lines = [json.dumps(item, ensure_ascii=False, separators=(",", ":")) for item in entries]
    path = Path(__file__).resolve().parents[1] / "pokedex.js"
    path.write_text(
        "// 由 scripts/build-pokedex.py 產生，單位為公分與公斤。\n"
        "const pokedex = [\n  " + ",\n  ".join(lines) + "\n];\n",
        encoding="utf-8",
    )


if __name__ == "__main__":
    build(Path(sys.argv[1]))
