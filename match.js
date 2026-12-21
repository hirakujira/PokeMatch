const minValue = 0.1;
const maxValues = { height: 2000, weight: 999.9 };

function randomMeasurements(random = Math.random) {
  // 以 0.1 為單位抽樣，讓上下限都能出現。
  const example = (min, max) => {
    const first = Math.ceil(min * 10);
    const last = Math.floor(max * 10);
    return (first + Math.floor(random() * (last - first + 1))) / 10;
  };
  const height = example(120, 200);
  // 讓範例體重隨身高調整，避免把最矮和最重的數值配在一起。
  const metersSquared = (height / 100) ** 2;
  const weight = example(Math.max(35, 19 * metersSquared), Math.min(110, 28 * metersSquared));
  return { height, weight };
}

function normalizeMeasurement(value) {
  return value.normalize("NFKC").trim().replace(",", ".");
}

function capMeasurement(value, field) {
  const max = maxValues[field];
  const text = normalizeMeasurement(value);
  // 逐字輸入 1000.5 時，1000 已變成 999.9，接著的「.5」也要擋下。
  if (/^[\d.]+$/.test(text) && (Number(text) > max || text.startsWith(String(max)))) {
    return String(max);
  }
  return value;
}

function parseMeasurement(value, field) {
  const text = normalizeMeasurement(value);
  if (!/^(?:\d+(?:\.\d?)?|\.\d)$/.test(text)) return null;

  const number = Number(text);
  return number >= minValue && number <= maxValues[field] ? number : null;
}

function findClosest(height, weight, entries) {
  let bestDistance = Infinity;
  let closest;

  for (const pokemon of entries) {
    // 兩項各自除以輸入值，讓相同百分比的差距具有相同權重。
    const distance = Math.hypot(
      (pokemon.height - height) / height,
      (pokemon.weight - weight) / weight,
    );

    // 同分時保留全國圖鑑編號最小的一隻，不依賴資料排列順序。
    const tied = Math.abs(distance - bestDistance) < 1e-12;
    if (!closest || (tied ? pokemon.id < closest.id : distance < bestDistance)) {
      bestDistance = distance;
      closest = pokemon;
    }
  }
  return closest;
}

function comparison(actual, input, taller, shorter, unit) {
  const difference = Math.round((actual - input) * 10) / 10;
  if (difference === 0) return "和你一樣";
  return `比你${difference > 0 ? taller : shorter} ${Math.abs(difference)} ${unit}`;
}
