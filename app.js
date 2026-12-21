"use strict";

const byId = (id) => document.getElementById(id);
const form = byId("measurements");
const result = byId("result");
const fields = [byId("height"), byId("weight")];
const instructions = byId("instructions");
const sound = byId("sound");
const headline = byId("headline");
const subtitle = byId("subtitle");
const originalTitle = headline.innerHTML;
const originalSubtitle = subtitle.textContent;
const copyLabel = byId("copy").querySelector("span");
const copyText = byId("copy-text");

const typeColors = {
  一般: "#e5e3dc", 格鬥: "#ffbda9", 飛行: "#d2deff", 毒: "#ecc8ff",
  地面: "#f5d3a6", 岩石: "#e6dcb5", 蟲: "#d7ee9d", 幽靈: "#d6c9f4",
  鋼: "#d8e5ec", 火: "#ffb79e", 水: "#abe0ff", 草: "#bceab0",
  電: "#ffe578", 超能力: "#ffc1d9", 冰: "#b8f4f5", 龍: "#c3c8ff",
  惡: "#d3c7be", 妖精: "#ffd4ef",
};

let audio;
function play(...notes) {
  if (sound.ariaPressed !== "true") return;
  audio ??= new AudioContext();
  if (audio.state === "suspended") audio.resume();
  notes.forEach((frequency, i) => {
    const oscillator = audio.createOscillator();
    const volume = audio.createGain();
    const start = audio.currentTime + i * 0.09;
    oscillator.type = "square";
    oscillator.frequency.value = frequency;
    volume.gain.setValueAtTime(0.035, start);
    volume.gain.exponentialRampToValueAtTime(0.001, start + 0.16);
    oscillator.connect(volume).connect(audio.destination);
    oscillator.start(start);
    oscillator.stop(start + 0.16);
  });
}

sound.hidden = !window.AudioContext;
sound.addEventListener("click", () => {
  const enable = sound.ariaPressed !== "true";
  sound.ariaPressed = String(enable);
  sound.title = enable ? "關閉音效" : "開啟音效";
  play(523, 784);
});

byId("help").addEventListener("click", () => instructions.showModal());
instructions.querySelector(".close").addEventListener("click", () => instructions.close());
instructions.addEventListener("click", (event) => {
  if (event.target !== instructions) return;
  const { left, right, top, bottom } = instructions.getBoundingClientRect();
  if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) {
    instructions.close();
  }
});

function updateField(input) {
  const capped = capMeasurement(input.value, input.id);
  if (capped !== input.value) input.value = capped;
  input.style.width = Math.min(7, input.value.length + 0.35) + "ch";
  input.removeAttribute("aria-invalid");
  byId(input.id + "-error").textContent = "";
}

function stepValue(input, amount) {
  const current = parseMeasurement(input.value, input.id) ?? Number(input.defaultValue);
  const next = Math.min(maxValues[input.id], Math.max(minValue, current + amount));
  input.value = String(Math.round(next * 10) / 10);
  updateField(input);
  play(amount > 0 ? 587 : 440);
}

for (const input of fields) {
  updateField(input);
  input.addEventListener("input", () => updateField(input));
  input.addEventListener("focus", () => input.select());
  input.parentElement.addEventListener("click", (event) => {
    if (event.target !== input) input.focus();
  });
  input.addEventListener("keydown", (event) => {
    if (event.key === "ArrowUp" || event.key === "ArrowDown") {
      event.preventDefault();
      stepValue(input, event.key === "ArrowUp" ? 1 : -1);
    } else if (input.id === "height" && event.key === "Enter" && !event.isComposing) {
      event.preventDefault();
      byId("weight").focus();
    }
  });
  for (const button of input.closest(".field").querySelectorAll(".step")) {
    button.addEventListener("click", () => stepValue(input, Number(button.dataset.step)));
  }
}

function readField(input) {
  const value = parseMeasurement(input.value, input.id);
  if (value === null) {
    input.setAttribute("aria-invalid", "true");
    byId(input.id + "-error").textContent = input.value.trim()
      ? `請輸入 ${minValue} 到 ${maxValues[input.id]} 之間的數字，最多一位小數。`
      : "請輸入" + input.labels[0].textContent + "。";
  } else {
    input.value = String(value);
    updateField(input);
  }
  return value;
}

function showResult(pokemon, height, weight) {
  const { id, name, types } = pokemon;
  const number = String(id).padStart(4, "0");
  byId("number").textContent = "No. " + number;
  byId("name").textContent = name;
  byId("types").replaceChildren(...types.map((type) => {
    const tag = document.createElement("span");
    tag.textContent = type;
    tag.style.backgroundColor = typeColors[type];
    return tag;
  }));

  // 圖集每列 41 隻，每次移動一個圖框的寬度或高度。
  const col = (id - 1) % 41;
  const row = Math.floor((id - 1) / 41);
  byId("portrait").style.left = -col * 100 + "%";
  byId("portrait").style.top = -row * 100 + "%";

  byId("match-height").textContent = pokemon.height;
  byId("match-weight").textContent = pokemon.weight;
  byId("height-diff").textContent = comparison(pokemon.height, height, "高", "矮", "cm");
  byId("weight-diff").textContent = comparison(pokemon.weight, weight, "重", "輕", "kg");

  copyText.value = `我最像的寶可夢是 No. ${number} ${name}！牠的身高是 ${pokemon.height} cm，體重是 ${pokemon.weight} kg。\nPokéMatch`;
  headline.textContent = "配對成功！";
  subtitle.textContent = `身高 ${height} cm、體重 ${weight} kg 的你最像…`;
  form.hidden = true;
  result.hidden = false;
  byId("name").focus();
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const [height, weight] = fields.map(readField);
  if (height === null || weight === null) {
    form.querySelector('[aria-invalid="true"]').focus();
    return;
  }
  showResult(findClosest(height, weight, pokedex), height, weight);
  play(523, 659, 784, 1047);
});

byId("again").addEventListener("click", () => {
  headline.innerHTML = originalTitle;
  subtitle.textContent = originalSubtitle;
  result.hidden = true;
  copyText.hidden = true;
  copyLabel.textContent = "複製結果";
  form.hidden = false;
  byId("height").focus();
  play(659, 523);
});

byId("copy").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(copyText.value);
    copyLabel.textContent = "已複製";
    copyText.hidden = true;
    play(784);
  } catch {
    copyText.hidden = false;
    copyText.select();
    copyLabel.textContent = "手動複製";
  }
});
