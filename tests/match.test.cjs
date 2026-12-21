const assert = require("node:assert/strict");
const test = require("node:test");
const vm = require("node:vm");
const fs = require("node:fs");
const path = require("node:path");

// 直接載入網頁使用的傳統腳本，保留從檔案開啟網站的能力。
const source = ["pokedex.js", "match.js"]
  .map(file => fs.readFileSync(path.join(__dirname, "..", file), "utf8"))
  .join("\n");
const { pokedex, randomMeasurements, capMeasurement, parseMeasurement, findClosest, comparison } = vm.runInNewContext(
  source + "\n({ pokedex, randomMeasurements, capMeasurement, parseMeasurement, findClosest, comparison })",
);

test("隨機範例可取到 120 至 200 cm、35 至 110 kg 的上下限", () => {
  const min = randomMeasurements(() => 0);
  const max = randomMeasurements(() => 1 - Number.EPSILON);
  assert.equal(min.height, 120);
  assert.equal(min.weight, 35);
  assert.equal(max.height, 200);
  assert.equal(max.weight, 110);
});

test("每種範例身高的體重上下限都在範圍內，兩項都能以一位小數輸入", () => {
  for (let i = 0; i <= 800; i++) {
    for (const fraction of [0, 1 - Number.EPSILON]) {
      const draws = [(i + 0.5) / 801, fraction];
      const { height, weight } = randomMeasurements(() => draws.shift());
      assert.equal(height, (1200 + i) / 10);
      assert.ok(weight >= 35 && weight <= 110);
      assert.ok(weight >= 19 * (height / 100) ** 2 && weight <= 28 * (height / 100) ** 2);
      assert.equal(parseMeasurement(height.toFixed(1), "height"), height);
      assert.equal(parseMeasurement(weight.toFixed(1), "weight"), weight);
    }
  }
});

test("全國圖鑑編號連續且每隻都有可用的資料", () => {
  assert.equal(pokedex.length, 1025);
  pokedex.forEach((entry, index) => {
    assert.equal(entry.id, index + 1);
    assert.ok(entry.height > 0 && entry.weight > 0);
    assert.ok(entry.name && entry.types.length && entry.types.every(Boolean));
  });
});

test("每組身高體重完全相同的寶可夢都有相同機會被選中", () => {
  const groups = new Map();
  for (const pokemon of pokedex) {
    const key = pokemon.height + "/" + pokemon.weight;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(pokemon);
  }
  for (const group of groups.values()) {
    const { height, weight } = group[0];
    for (const [i, pokemon] of group.entries()) {
      const draw = () => (i + 0.5) / group.length;
      assert.equal(findClosest(height, weight, pokedex, draw), pokemon);
    }
  }
});

test("身高體重不同但距離相同時，只在並列最接近的候選中隨機選擇", () => {
  const entries = [
    { id: 1, height: 120, weight: 50 },
    { id: 2, height: 180, weight: 50 },
    { id: 3, height: 150, weight: 45 },
    { id: 4, height: 165, weight: 50 },
  ];
  for (const order of [entries, [...entries].reverse()]) {
    const first = findClosest(150, 50, order, () => 0);
    const last = findClosest(150, 50, order, () => 1 - Number.EPSILON);
    assert.deepEqual([first.id, last.id].sort(), [3, 4]);
  }
});

test("兩個數值都參與配對，換單位不影響結果", () => {
  assert.equal(findClosest(170, 60, pokedex).name, "代歐奇希斯");
  assert.equal(findClosest(170, 90.5, pokedex).name, "噴火龍");
  assert.equal(findClosest(165, 55, pokedex, () => 0).id, 42);
  assert.equal(findClosest(165, 55, pokedex, () => 0.5).id, 73);
  const inMeters = pokedex.map(entry => ({ ...entry, height: entry.height / 100 }));
  assert.equal(findClosest(1.75, 70, inMeters).id, findClosest(175, 70, pokedex).id);
});

test("身高與體重分別以上限 2000 cm 與 999.9 kg 驗證", () => {
  assert.equal(parseMeasurement("1999.9", "height"), 1999.9);
  assert.equal(parseMeasurement("2000", "height"), 2000);
  assert.equal(parseMeasurement("2000.1", "height"), null);
  assert.equal(parseMeasurement("999.9", "weight"), 999.9);
  assert.equal(parseMeasurement("1000", "weight"), null);
  assert.equal(parseMeasurement("1000", "height"), 1000);
});

test("逐字輸入時保留小數點，輸入與貼上超限數值都停在上限", () => {
  const type = (text, field) => [...text].reduce((value, digit) => capMeasurement(value + digit, field), "");
  assert.equal(type("60.", "weight"), "60.");
  assert.equal(type("60.5", "weight"), "60.5");
  assert.equal(type("1000.5", "weight"), "999.9");
  assert.equal(type("2000.1", "height"), "2000");
  assert.equal(capMeasurement("１０００，１", "weight"), "999.9");
  assert.equal(capMeasurement("2300.5", "height"), "2000");
});

test("可接受正數、小數與全形輸入，拒絕空白、負數及無效格式", () => {
  for (const [text, value] of [[" １７０ ", 170], ["60.", 60], ["60.5", 60.5], ["６０，５", 60.5], [".5", 0.5], ["0.1", 0.1]]) {
    assert.equal(parseMeasurement(text, "weight"), value);
  }
  for (const text of ["", " ", "0", "-5", "1e2", "65kg", "1.22", "1..2", "10000", "NaN", "Infinity"]) {
    assert.equal(parseMeasurement(text, "weight"), null);
  }
});

test("差異說明區分方向與相等，並避免浮點尾數", () => {
  assert.equal(comparison(60.8, 60, "重", "輕", "kg"), "比你重 0.8 kg");
  assert.equal(comparison(160, 165, "高", "矮", "cm"), "比你矮 5 cm");
  assert.equal(comparison(40, 40, "高", "矮", "cm"), "和你一樣");
});
