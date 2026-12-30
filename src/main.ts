import { invoke } from "@tauri-apps/api/core";

interface Settings {
  channels: string[];
  autoCollect: boolean;
}

let settings: Settings = { channels: [], autoCollect: false };
let isEcoActive = false;
let isTwitchDrawerOpen = false;

// DOM Elements
const btnEco = document.getElementById("btn-eco") as HTMLButtonElement;
const btnTwitch = document.getElementById("btn-twitch") as HTMLButtonElement;
const twitchStatusBadge = document.getElementById("twitch-status-badge") as HTMLSpanElement;
const btnReloadAll = document.getElementById("btn-reload-all") as HTMLButtonElement;
const btnConfig = document.getElementById("btn-config") as HTMLButtonElement;
const settingsModal = document.getElementById("settings-modal") as HTMLDivElement;
const btnCloseModal = document.getElementById("btn-close-modal") as HTMLButtonElement;
const channelsInput = document.getElementById("channels") as HTMLTextAreaElement;
const autoCollectInput = document.getElementById("auto-collect") as HTMLInputElement;
const settingsError = document.getElementById("settings-error") as HTMLParagraphElement;
const btnSaveSettings = document.getElementById("btn-save-settings") as HTMLButtonElement;
const ecoPlaceholder = document.getElementById("eco-placeholder") as HTMLElement;

function renderEcoButton() {
  btnEco.querySelector(".status-dot")?.classList.toggle("green", !isEcoActive);
  btnEco.classList.toggle("active", isEcoActive);
  ecoPlaceholder.classList.toggle("hidden", !isEcoActive);
}

function renderTwitchBadge() {
  const place = isTwitchDrawerOpen ? "Visível" : "2º plano";
  const collect = settings.autoCollect ? "coleta ligada" : "coleta desligada";
  twitchStatusBadge.textContent = settings.channels.length ? `${place} · ${collect}` : "Sem canais";
}

// Eco Mode Toggle
btnEco?.addEventListener("click", async () => {
  isEcoActive = !isEcoActive;
  renderEcoButton();
  try {
    await invoke("toggle_eco_mode", { enabled: isEcoActive });
  } catch (err) {
    console.warn("Tauri invoke toggle_eco_mode error:", err);
    isEcoActive = !isEcoActive;
    renderEcoButton();
  }
});

// Twitch Drawer Toggle
btnTwitch?.addEventListener("click", async () => {
  isTwitchDrawerOpen = !isTwitchDrawerOpen;
  renderTwitchBadge();
  try {
    await invoke("toggle_twitch_drawer", { open: isTwitchDrawerOpen });
  } catch (err) {
    console.warn("Tauri invoke toggle_twitch_drawer error:", err);
    isTwitchDrawerOpen = !isTwitchDrawerOpen;
    renderTwitchBadge();
  }
});

// Reload All
btnReloadAll?.addEventListener("click", async () => {
  try {
    await invoke("reload_all_accounts");
  } catch (err) {
    console.warn("Tauri invoke reload_all_accounts error:", err);
  }
});

// Modal Management
// As webviews das contas são nativas e ficam por cima deste HTML: precisam ser escondidas enquanto o modal está aberto
async function openModal() {
  try {
    await invoke("set_overlay_open", { open: true });
  } catch (err) {
    console.warn("Tauri invoke set_overlay_open error:", err);
  }
  channelsInput.value = settings.channels.join("\n");
  autoCollectInput.checked = settings.autoCollect;
  settingsError.textContent = "";
  settingsModal.classList.remove("hidden");
  channelsInput.focus();
}

async function closeModal() {
  settingsModal.classList.add("hidden");
  try {
    await invoke("set_overlay_open", { open: false });
  } catch (err) {
    console.warn("Tauri invoke set_overlay_open error:", err);
  }
}

btnConfig?.addEventListener("click", openModal);
btnCloseModal?.addEventListener("click", closeModal);

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !settingsModal.classList.contains("hidden")) {
    void closeModal();
  }
});

btnSaveSettings?.addEventListener("click", async () => {
  try {
    settings = await invoke<Settings>("save_settings", {
      settings: { channels: channelsInput.value.split("\n"), autoCollect: autoCollectInput.checked },
    });
    renderTwitchBadge();
    await closeModal();
  } catch (err) {
    settingsError.textContent = String(err);
  }
});

async function init() {
  try {
    settings = await invoke<Settings>("get_settings");
  } catch (err) {
    console.warn("Tauri invoke get_settings error:", err);
  }
  renderTwitchBadge();
}

void init();
