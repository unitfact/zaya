(() => {
  const DOWNLOADS_BASE = "/downloads/";

  const ASSETS = {
    mac: "Zaya-Speech-macOS-Apple-Silicon.dmg",
    windows: "Zaya-Speech-Windows-Setup.exe",
  };

  const ICONS = {
    mac: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.03 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.56-1.702"/></svg>',
    windows: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 4.2 10.7 3v8.4H2.5zm9.1-1.34L21.5 1.5v9.9h-9.9zM2.5 12.3h8.2V21l-8.2-1.2zm9.1 0h9.9v10.2l-9.9-1.4z"/></svg>',
    download: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12m0 0 4.5-4.5M12 15l-4.5-4.5M4 20h16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  };

  const LABELS = {
    mac: "Скачать для macOS",
    windows: "Скачать для Windows",
  };

  function detectOS() {
    const uaData = navigator.userAgentData;
    const platform = (uaData && uaData.platform) || navigator.platform || "";
    const ua = navigator.userAgent || "";

    if (/Android/i.test(ua)) return "other";
    if (/mac/i.test(platform) || /Macintosh|Mac OS X/i.test(ua)) return "mac";
    if (/win/i.test(platform) || /Windows/i.test(ua)) return "windows";
    return "other";
  }

  const os = detectOS();
  document.body.dataset.os = os;

  // Highlight the matching platform.
  const platformLink = document.querySelector(`.platform-link[data-platform="${os}"]`);
  if (platformLink) platformLink.classList.add("is-active");

  const detectedCard = document.querySelector(`.dl-card[data-os="${os}"]`);
  if (detectedCard) detectedCard.classList.add("is-detected");

  // Hero call-to-action follows the detected OS.
  const heroBtn = document.getElementById("hero-download");
  const heroLabel = document.getElementById("hero-label");
  const heroIcon = document.getElementById("hero-icon");
  if (heroBtn && heroLabel && heroIcon) {
    if (LABELS[os]) {
      heroLabel.textContent = LABELS[os];
      heroIcon.innerHTML = ICONS[os];
      heroBtn.href = DOWNLOADS_BASE + ASSETS[os];
      heroBtn.setAttribute("data-asset", ASSETS[os]);
    } else {
      heroLabel.textContent = "Выбрать платформу";
      heroBtn.href = "#download";
      heroIcon.innerHTML = ICONS.download;
    }
  }

  // Caption demo cycling.
  const caption = document.getElementById("demo-caption");
  const phrases = [
    { done: "Привет! Сейчас проверим, как работают субтитры", pending: " поверх всех окон" },
    { done: "No GPU, no cloud — everything runs", pending: " locally on your CPU" },
    { done: "Модель сама определяет язык и расставляет", pending: " знаки препинания" },
  ];
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (caption && !reduceMotion) {
    let index = 0;
    const render = (phrase) => {
      const pending = document.createElement("span");
      pending.className = "pending";
      pending.textContent = phrase.pending;
      caption.replaceChildren(document.createTextNode(phrase.done), pending);
    };
    setInterval(() => {
      index = (index + 1) % phrases.length;
      caption.classList.add("switching");
      setTimeout(() => {
        render(phrases[index]);
        caption.classList.remove("switching");
      }, 260);
    }, 5200);
  }

  function formatSize(bytes) {
    if (!bytes || bytes <= 0) return "";
    const mb = bytes / (1024 * 1024);
    if (mb >= 1024) return `${(mb / 1024).toFixed(1).replace(".", ",")} ГБ`;
    return `${Math.round(mb)} МБ`;
  }

  function formatDate(iso) {
    if (!iso) return "";
    try {
      return new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "short", year: "numeric" }).format(new Date(iso));
    } catch {
      return "";
    }
  }

  const versionEl = document.getElementById("version-text");
  const statusText = document.getElementById("release-text");
  const statusDot = document.getElementById("release-dot");

  function setStatus(text, state) {
    if (statusText) statusText.textContent = text;
    if (statusDot) {
      statusDot.classList.remove("ok", "warn");
      if (state) statusDot.classList.add(state);
    }
  }

  function applyManifest(manifest) {
    const files = Array.isArray(manifest.files) ? manifest.files : [];
    const byName = new Map(files.map((f) => [f.name, f]));
    const version = manifest.version ? `v${manifest.version}` : manifest.tag || "";
    const built = formatDate(manifest.built_at);

    if (version && versionEl) versionEl.textContent = version;
    if (version) {
      setStatus(built ? `Актуальная версия: ${version} · ${built}` : `Актуальная версия: ${version}`, "ok");
    }

    document.querySelectorAll("[data-asset]").forEach((link) => {
      const name = link.getAttribute("data-asset");
      const file = byName.get(name);
      if (!file) return;
      link.href = DOWNLOADS_BASE + encodeURIComponent(name);
      const sizeEl = link.querySelector("[data-size]");
      if (sizeEl) sizeEl.textContent = formatSize(file.size);
    });
  }

  async function loadManifest() {
    try {
      const res = await fetch(`${DOWNLOADS_BASE}manifest.json`, { cache: "no-store" });
      if (!res.ok) throw new Error(`manifest: ${res.status}`);
      const manifest = await res.json();
      if (!manifest || typeof manifest !== "object") throw new Error("bad manifest");
      applyManifest(manifest);
    } catch {
      setStatus("Скачать последнюю версию", "");
    }
  }

  loadManifest();
})();
