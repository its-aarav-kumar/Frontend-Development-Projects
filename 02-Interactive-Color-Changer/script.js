const DEFAULT = "#7657F6";
let current = DEFAULT;
let history = [];

const $ = (id) => document.getElementById(id);
const preview = $("preview");

function toast(message) {
  $("toast").textContent = message;
  $("toast").classList.add("show");
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => {
    $("toast").classList.remove("show");
  }, 1800);
}

function validHex(value) {
  return /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(value);
}

function normalize(value) {
  value = value.toUpperCase();

  if (value.length === 4) {
    return "#" + [...value.slice(1)]
      .map((character) => character + character)
      .join("");
  }

  return value;
}

function brightnessColor(hex, amount) {
  const h = normalize(hex).slice(1);
  const rgb = [0, 2, 4].map((index) =>
    Math.min(
      255,
      Math.round(parseInt(h.slice(index, index + 2), 16) * amount / 100)
    )
  );

  return `rgb(${rgb.join(",")})`;
}

function renderHistory() {
  $("historyList").innerHTML = "";

  if (!history.length) {
    $("historyList").textContent = "Your selected colors will appear here.";
    return;
  }

  history.forEach((hex) => {
    const button = document.createElement("button");
    button.className = "history-chip";
    button.innerHTML = `<i style="background:${hex}"></i>${hex}`;
    button.addEventListener("click", () => setColor(hex, "Recent Color"));
    $("historyList").append(button);
  });
}

function setColor(value, name = "Custom Color", save = true) {
  if (!validHex(value)) {
    toast("Please enter a valid HEX code.");
    return;
  }

  current = normalize(value);
  preview.style.background = brightnessColor(current, +$("brightness").value);
  $("picker").value = current;
  $("hexInput").value = current;
  $("hex").textContent = current;
  $("colorName").textContent = name;
  $("brightnessValue").textContent = $("brightness").value + "%";

  document.querySelectorAll(".palettes button").forEach((button) => {
    button.classList.toggle(
      "selected",
      button.dataset.color.toUpperCase() === current
    );
  });

  if (save) {
    history = [
      current,
      ...history.filter((hex) => hex !== current)
    ].slice(0, 8);
    renderHistory();
  }
}

$("picker").addEventListener("input", (event) => {
  setColor(event.target.value);
});

$("hexInput").addEventListener("change", (event) => {
  setColor(event.target.value.trim());
});

$("hexInput").addEventListener("keydown", (event) => {
  if (event.key === "Enter") {
    setColor(event.target.value.trim());
  }
});

$("palettes").addEventListener("click", (event) => {
  const button = event.target.closest("button[data-color]");

  if (button) {
    setColor(button.dataset.color, button.dataset.name);
  }
});

$("random").addEventListener("click", () => {
  const randomHex = "#" + Math.floor(Math.random() * 16777215)
    .toString(16)
    .padStart(6, "0");
  setColor(randomHex, "Surprise Color");
});

$("brightness").addEventListener("input", () => {
  setColor(current, $("colorName").textContent, false);
});

$("reset").addEventListener("click", () => {
  $("brightness").value = 100;
  setColor(DEFAULT, "Electric Violet");
  toast("Colors reset!");
});

$("copy").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(current);
    toast(current + " copied!");
  } catch {
    $("hexInput").select();
    document.execCommand("copy");
    toast("Color code copied!");
  }
});

$("clear").addEventListener("click", () => {
  history = [];
  renderHistory();
  toast("History cleared");
});

$("theme").addEventListener("click", (event) => {
  document.body.classList.toggle("dark");
  event.currentTarget.textContent =
    document.body.classList.contains("dark") ? "☀" : "☾";
});

setColor(DEFAULT, "Electric Violet");