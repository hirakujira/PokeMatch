"use strict";

const byId = (id) => document.getElementById(id);
const form = byId("measurements");
const result = byId("result");
const fields = [byId("height"), byId("weight")];
const instructions = byId("instructions");
const headline = byId("headline");
const subtitle = byId("subtitle");
const originalTitle = headline.innerHTML;
const originalSubtitle = subtitle.textContent;
const copyLabel = byId("copy").querySelector("span");
const copyText = byId("copy-text");
const shareDialog = byId("share-dialog");
const shareStatus = byId("share-status");
const preview = byId("preview");
const download = byId("download");
const shareImage = byId("share-image");

const typeColors = {
  一般: "#e5e3dc", 格鬥: "#ffbda9", 飛行: "#d2deff", 毒: "#ecc8ff",
  地面: "#f5d3a6", 岩石: "#e6dcb5", 蟲: "#d7ee9d", 幽靈: "#d6c9f4",
  鋼: "#d8e5ec", 火: "#ffb79e", 水: "#abe0ff", 草: "#bceab0",
  電: "#ffe578", 超能力: "#ffc1d9", 冰: "#b8f4f5", 龍: "#c3c8ff",
  惡: "#d3c7be", 妖精: "#ffd4ef",
};

function openDialog(dialog) {
  if (typeof dialog.showModal === "function") {
    dialog.showModal();
    return;
  }
  dialog.classList.add("fallback");
  dialog.setAttribute("open", "");
  document.querySelector(".scene").inert = true;
  dialog.querySelector(".close").focus();
}

function closeDialog(dialog) {
  if (!dialog.classList.contains("fallback")) {
    dialog.close();
    return;
  }
  dialog.removeAttribute("open");
  document.querySelector(".scene").inert = false;
  dialog.dispatchEvent(new Event("close"));
  byId(dialog === instructions ? "help" : "share").focus();
}

byId("help").addEventListener("click", () => openDialog(instructions));
for (const dialog of [instructions, shareDialog]) {
  dialog.querySelector(".close").addEventListener("click", () => closeDialog(dialog));
  dialog.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && dialog.classList.contains("fallback")) closeDialog(dialog);
  });
  dialog.addEventListener("click", (event) => {
    if (event.target !== dialog) return;
    const { left, right, top, bottom } = dialog.getBoundingClientRect();
    if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) {
      closeDialog(dialog);
    }
  });
}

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
}

const defaults = randomMeasurements();
for (const input of fields) {
  // 只換掉尚未編輯的預設值，保留使用者在載入期間輸入的數字。
  input.defaultValue = defaults[input.id].toFixed(1);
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
  byId("share").onclick = () => openShare(pokemon, col, row);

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
});

byId("again").addEventListener("click", () => {
  headline.innerHTML = originalTitle;
  subtitle.textContent = originalSubtitle;
  result.hidden = true;
  form.hidden = false;
  byId("height").focus();
});

byId("copy").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(copyText.value);
    copyLabel.textContent = "已複製";
    copyText.hidden = true;
  } catch {
    copyText.hidden = false;
    copyText.select();
    copyLabel.textContent = "手動複製";
  }
});

// 圖集每格都有不同寬度的透明留白，用可見範圍決定卡片上的顯示大小。
function drawPokemon(ctx, atlas, col, row) {
  const tile = document.createElement("canvas");
  tile.width = tile.height = 96;
  const sprite = tile.getContext("2d");
  sprite.drawImage(atlas, col * 96, row * 96, 96, 96, 0, 0, 96, 96);
  const pixels = sprite.getImageData(0, 0, 96, 96).data;
  let left = 96, top = 96, right = 0, bottom = 0;
  for (let y = 0; y < 96; y++) {
    for (let x = 0; x < 96; x++) {
      if (!pixels[(y * 96 + x) * 4 + 3]) continue;
      left = Math.min(left, x);
      top = Math.min(top, y);
      right = Math.max(right, x + 1);
      bottom = Math.max(bottom, y + 1);
    }
  }
  const width = right - left;
  const height = bottom - top;
  const scale = Math.min(640 / width, 440 / height);
  const baseline = 530 + height * scale / 2;
  ctx.fillStyle = "#1c304b42";
  ctx.beginPath();
  ctx.ellipse(540, 748, 200, 25, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(tile, left, top, width, height,
    540 - width * scale / 2, baseline - height * scale, width * scale, height * scale);
}

async function drawCardScene(ctx, col, row) {
  const meadow = new Image();
  meadow.src = "assets/meadow.webp";
  const sparkle = new Image();
  sparkle.src = "assets/sparkle.svg";
  const ball = document.querySelector(".brand img");
  const ruler = document.querySelector('label[for="height"] img');
  const scale = document.querySelector('label[for="weight"] img');
  const atlas = byId("portrait");
  await Promise.all([meadow, sparkle, ball, ruler, scale, atlas].map(image => image.decode()));

  // 分開縮放天空和草地，讓角色腳下的陰影落在草地上。
  const horizon = Math.round(meadow.height * 0.75);
  ctx.drawImage(meadow, 0, 0, meadow.width, horizon, 0, 0, 1080, 706);
  ctx.drawImage(meadow, 0, horizon, meadow.width, meadow.height - horizon, 0, 706, 1080, 374);
  ctx.fillStyle = "#dcf6ff33";
  ctx.fillRect(0, 0, 1080, 1080);
  ctx.drawImage(ball, 368, 49, 58, 58);
  ctx.drawImage(sparkle, 142, 166, 56, 64);
  ctx.drawImage(sparkle, 882, 166, 56, 64);
  drawPokemon(ctx, atlas, col, row);
  return { ruler, scale };
}

function drawSimpleScene(ctx, color) {
  const sky = ctx.createLinearGradient(0, 0, 0, 1080);
  sky.addColorStop(0, "#69c8ff");
  sky.addColorStop(1, "#e2fbff");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1080, 1080);
  ctx.strokeStyle = "#1c304b";
  ctx.lineWidth = 18;
  function circle(radius, fill, arc = 2 * Math.PI) {
    ctx.beginPath();
    ctx.arc(540, 523, radius, 0, arc);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.stroke();
  }
  circle(201, "#ff5559");
  circle(201, "white", Math.PI);
  circle(75, color);
  circle(39, "white");
}

async function makeShareCard(pokemon, col, row) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1080;
  const ctx = canvas.getContext("2d");
  await document.fonts.ready;
  let icons;
  try {
    icons = await drawCardScene(ctx, col, row);
  } catch (error) {
    if (error.name !== "SecurityError" && error.name !== "EncodingError") throw error;
    // 部分瀏覽器不允許匯出 file:// 素材，重設畫布後改用純圖形。
    canvas.width = 1080;
    drawSimpleScene(ctx, typeColors[pokemon.types[0]]);
  }
  const ink = "#1c304b";
  const family = getComputedStyle(document.body).fontFamily;
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";

  function text(label, x, y, size, weight = 700, fill = ink, align = "center") {
    ctx.font = `${weight} ${size}px ${family}`;
    ctx.textAlign = align;
    ctx.fillStyle = fill;
    ctx.fillText(label, x, y);
  }

  function panel(x, y, width, height, radius, color, outline = false) {
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, width, height, radius);
    else ctx.rect(x, y, width, height);
    ctx.fillStyle = color;
    ctx.fill();
    if (outline) {
      ctx.strokeStyle = ink;
      ctx.lineWidth = 7;
      ctx.stroke();
    }
  }

  text("PokéMatch", icons ? 574 : 540, 80, 54);
  ctx.font = `900 88px ${family}`;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 16;
  ctx.strokeText("我最像的寶可夢", 540, 206);
  ctx.strokeText("我最像的寶可夢", 540, 199);
  text("我最像的", 408, 199, 88, 900, "white");
  text("寶可夢", 716, 199, 88, 900, "#ffda3f");

  panel(65, 814, 950, 204, 42, ink);
  panel(65, 801, 950, 204, 42, "#fffefa", true);
  text("No. " + String(pokemon.id).padStart(4, "0"), 111, 861, 33, 600, "#536c88", "left");
  let x = 273;
  for (const type of pokemon.types) {
    const width = 32 + type.length * 27;
    panel(x, 837, width, 46, 23, typeColors[type]);
    text(type, x + width / 2, 862, 27, 800);
    x += width + 10;
  }
  text(pokemon.name, 107, 940, 66, 900, ink, "left");
  ctx.fillStyle = "#c9dbe9";
  ctx.fillRect(518, 837, 4, 132);

  function stat(icon, label, value, unit, center) {
    if (icon) ctx.drawImage(icon, center - 60, 840, 40, 40);
    text(label, icon ? center + 25 : center, 863, 34, 800);
    text(value + " " + unit, center, 937, 49, 600);
  }
  stat(icons?.ruler, "身高", pokemon.height, "cm", 648);
  stat(icons?.scale, "體重", pokemon.weight, "kg", 884);
  return new Promise((resolve, reject) => {
    canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error("無法產生圖片")), "image/png");
  });
}

let shareFile;
let currentCard;

function clearShareCard() {
  currentCard = null;
  shareFile = null;
  byId("image-tools").hidden = true;
  preview.hidden = true;
  if (download.hasAttribute("href")) URL.revokeObjectURL(download.href);
  download.removeAttribute("href");
  preview.removeAttribute("src");
}

async function openShare(pokemon, col, row) {
  clearShareCard();
  copyLabel.textContent = "複製文字結果";
  copyText.hidden = true;
  shareStatus.textContent = "正在產生圖片…";
  shareDialog.setAttribute("aria-busy", "true");
  preview.hidden = false;
  byId("image-tools").hidden = false;
  openDialog(shareDialog);
  const card = makeShareCard(pokemon, col, row);
  currentCard = card;
  try {
    const blob = await card;
    if (currentCard !== card) return;
    const filename = `PokeMatch-${String(pokemon.id).padStart(4, "0")}.png`;
    shareFile = new File([blob], filename, { type: "image/png" });
    preview.src = download.href = URL.createObjectURL(blob);
    download.download = filename;
    preview.alt = `我最像的寶可夢是${pokemon.name}，身高 ${pokemon.height} cm，體重 ${pokemon.weight} kg`;
    shareImage.hidden = !(navigator.share && navigator.canShare?.({ files: [shareFile] }));
    download.classList.toggle("primary", shareImage.hidden);
    download.classList.toggle("secondary", !shareImage.hidden);
    shareStatus.textContent = "圖片只顯示寶可夢的資料。";
  } catch {
    if (currentCard !== card) return;
    preview.hidden = true;
    byId("image-tools").hidden = true;
    shareStatus.textContent = "圖片產生失敗，請稍後再試或複製文字結果。";
  } finally {
    if (currentCard === card) shareDialog.removeAttribute("aria-busy");
  }
}

// 預先產生檔案，讓分享選單能在使用者點擊時立即開啟。
shareImage.addEventListener("click", async () => {
  const file = shareFile;
  try {
    await navigator.share({ files: [file] });
  } catch (error) {
    if (error.name !== "AbortError" && shareFile === file) {
      shareStatus.textContent = "無法開啟分享選單，請下載圖片後分享。";
    }
  }
});

shareDialog.addEventListener("close", () => {
  // 原生 close 事件可能在下次開啟後才送達，此時不能清除新圖卡。
  if (!shareDialog.hasAttribute("open")) clearShareCard();
});
