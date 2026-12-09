import { Application } from "pixi.js";
import { registerSW } from "virtual:pwa-register";
import { ACHIEVEMENTS, newlyEarned } from "./game/achievements";
import { CLASSES, PLAYER_LIVES, STEP } from "./game/config";
import { dailyChallenges, dailySeed, dayKey, prevDayKey } from "./game/daily";
import { loadGroundDecals } from "./game/decals";
import { loadGroundTextures } from "./game/groundTexture";
import { Game, MatchResult } from "./game/game";
import { Input } from "./game/input";
import { mapById, MAPS } from "./game/maps";
import { Music } from "./game/music";
import { mapUnlocked, nextUnlock, pointsForPlacement } from "./game/progress";
import { DEFAULT_SAVE, loadSave, persistSave, SaveData, upgradeSave } from "./game/save";
import { Sound } from "./game/sound";
import { SKINS, skinSpec, UNLOCKS, unlocked, xpForMatch } from "./game/unlocks";
import { mountMenuBackdrop, removeMenuBackdrop, setMenuBackdrop } from "./ui/menuBackdrop";
import { initPlates } from "./ui/plates";

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
}

const ORDINALS = ["1st", "2nd", "3rd", "4th", "5th", "6th", "7th", "8th"];

async function boot(): Promise<void> {
  registerSW({ immediate: true });
  // Before the first wait, so the menu background starts loading with the page.
  mountMenuBackdrop();

  // Pixi draws its text once into a texture, so the font of the HUD must be ready before the first match draws it. menu.css imports these weights.
  try {
    await Promise.all([document.fonts.load('800 28px "Saira Condensed"'), document.fonts.load('600 16px "Saira Condensed"')]);
  } catch {}

  const app = new Application();
  await app.init({
    resizeTo: window,
    // Matches --edge in index.html, so any gap reads as screen edge, not a green border.
    background: 0x1c160f,
    antialias: true,
    resolution: Math.min(window.devicePixelRatio || 1, 2),
    autoDensity: true,
  });
  document.getElementById("app")!.appendChild(app.canvas);
  // Ground art loads before the first match. A missing or broken file draws nothing. In dev, ?decals=<sheet> and ?grass=<option or tile> load another sheet or grain for every map, and the value "none" draws the maps without them.
  {
    const q = import.meta.env.DEV ? new URLSearchParams(location.search) : null;
    await Promise.all([loadGroundDecals(MAPS, q?.get("decals")), loadGroundTextures(MAPS, q?.get("grass"))]);
  }

  const save: SaveData = await loadSave();
  const sound = new Sound();
  const music = new Music(sound);
  /** Clamp a persisted level to the 0..10 slider steps (guards old saves + hand-edited imports). */
  const clampStep = (v: unknown) => Math.min(10, Math.max(0, Math.round(typeof v === "number" && Number.isFinite(v) ? v : 10)));
  save.soundVolume = clampStep(save.soundVolume);
  save.musicVolume = clampStep(save.musicVolume);
  // Master mute wins over both channel toggles; clearing it restores them.
  const applyAudioPrefs = () => {
    sound.setVolume(save.soundVolume / 10);
    sound.enabled = save.sound && !save.muted;
    if (!sound.enabled) sound.stopAmbient();
    music.setVolume(save.musicVolume / 10);
    music.setEnabled(save.music && !save.muted);
  };
  sound.setVolume(save.soundVolume / 10);
  sound.enabled = save.sound && !save.muted;
  music.setVolume(save.musicVolume / 10);
  music.enabled = save.music && !save.muted;
  const input = new Input(document.body, () => {
    sound.unlock();
    music.resume();
  });

  const $ = (id: string) => document.getElementById(id)!;

  // The stone plates of the menus. In dev, ?font=<name> and ?title=<name> load another menu font or title font, from the lists in ui/fonts.ts.
  initPlates();
  if (import.meta.env.DEV) {
    const q = new URLSearchParams(location.search);
    if (q.has("font") || q.has("title")) void import("./ui/fonts").then(({ applyFonts }) => applyFonts(q.get("font"), q.get("title")));
  }
  const home = $("home");
  const results = $("results");
  const pauseOverlay = $("pause");
  const locker = $("locker");
  const statsPanel = $("stats");
  const dailyPanel = $("daily");
  const mapSelect = $("mapselect");
  const helpPanel = $("help");
  const settingsPanel = $("settings");
  const pauseBtn = $("pause-btn") as HTMLButtonElement;
  const isOpen = (el: HTMLElement) => !el.classList.contains("hidden");

  sound.popStyle = unlocked(save.popStyle, save.xp) ? save.popStyle : "";

  // Settings toggles + stepped volume sliders.
  const soundToggle = $("toggle-sound") as HTMLInputElement;
  const musicToggle = $("toggle-music") as HTMLInputElement;
  const shakeToggle = $("toggle-shake") as HTMLInputElement;
  const soundSlider = $("slider-sound") as HTMLInputElement;
  const musicSlider = $("slider-music") as HTMLInputElement;
  const soundVolLabel = $("sound-vol-label");
  const musicVolLabel = $("music-vol-label");
  const soundSliderRow = $("sound-slider-row");
  const musicSliderRow = $("music-slider-row");
  const renderSliders = () => {
    soundSlider.value = String(save.soundVolume);
    musicSlider.value = String(save.musicVolume);
    soundVolLabel.textContent = String(save.soundVolume);
    musicVolLabel.textContent = String(save.musicVolume);
    soundSlider.style.setProperty("--val", String(save.soundVolume));
    musicSlider.style.setProperty("--val", String(save.musicVolume));
    soundSlider.disabled = !save.sound;
    musicSlider.disabled = !save.music;
    soundSliderRow.classList.toggle("disabled", !save.sound);
    musicSliderRow.classList.toggle("disabled", !save.music);
  };
  soundToggle.checked = save.sound;
  musicToggle.checked = save.music;
  shakeToggle.checked = save.shake;
  renderSliders();
  soundToggle.addEventListener("change", () => {
    save.sound = soundToggle.checked;
    applyAudioPrefs();
    renderSliders();
    persistSave(save);
  });
  musicToggle.addEventListener("change", () => {
    save.music = musicToggle.checked;
    applyAudioPrefs();
    renderSliders();
    persistSave(save);
  });
  // `input` for live loudness, `change` to persist + preview the step.
  soundSlider.addEventListener("input", () => {
    save.soundVolume = clampStep(Number(soundSlider.value));
    soundVolLabel.textContent = String(save.soundVolume);
    soundSlider.style.setProperty("--val", String(save.soundVolume));
    applyAudioPrefs();
  });
  soundSlider.addEventListener("change", () => {
    save.soundVolume = clampStep(Number(soundSlider.value));
    renderSliders();
    applyAudioPrefs();
    persistSave(save);
    if (sound.enabled) sound.pop(2, 1);
  });
  musicSlider.addEventListener("input", () => {
    save.musicVolume = clampStep(Number(musicSlider.value));
    musicVolLabel.textContent = String(save.musicVolume);
    musicSlider.style.setProperty("--val", String(save.musicVolume));
    applyAudioPrefs();
  });
  musicSlider.addEventListener("change", () => {
    save.musicVolume = clampStep(Number(musicSlider.value));
    renderSliders();
    applyAudioPrefs();
    persistSave(save);
  });

  // Home-screen quick mute.
  const muteBtn = $("mute") as HTMLButtonElement;
  const renderMute = () => {
    muteBtn.setAttribute("aria-pressed", String(save.muted));
    muteBtn.setAttribute("aria-label", save.muted ? "Unmute all audio" : "Mute all audio");
  };
  renderMute();
  muteBtn.addEventListener("click", () => {
    save.muted = !save.muted;
    applyAudioPrefs();
    renderMute();
    persistSave(save);
  });
  shakeToggle.addEventListener("change", () => {
    save.shake = shakeToggle.checked;
    persistSave(save);
  });

  // Deferred PWA install prompt — offered on results after the 2nd match (PRD §4.1).
  let installEvent: BeforeInstallPromptEvent | null = null;
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    installEvent = e as BeforeInstallPromptEvent;
  });
  $("install").addEventListener("click", () => {
    if (installEvent) {
      void installEvent.prompt();
      installEvent = null;
    }
    ($("install") as HTMLButtonElement).hidden = true;
  });

  // The map plate of the home screen: the chosen map, its number in a ring, and how far the player is toward the next map unlock.
  const currentMap = () => {
    if (!mapUnlocked(mapById(save.map), save.progress)) save.map = "junkyard";
    return mapById(save.map);
  };
  /** Words for the next unlock, such as "7 / 10 to Boardwalk Dump". `unit` goes after the numbers. */
  const nextText = (unit = "") => {
    const next = nextUnlock(save.progress);
    return next.map ? `<b>${next.have} / ${next.need}</b>${unit} to ${next.map.name}` : "Every map unlocked";
  };
  const renderHome = () => {
    const map = currentMap();
    const ring = $("home-ring");
    ring.textContent = String(MAPS.indexOf(map) + 1);
    ring.style.setProperty("--progress", String(nextUnlock(save.progress).fraction));
    $("home-map-name").textContent = map.name;
    $("home-map-desc").textContent = map.desc;
    $("home-map-next").innerHTML = nextText();
    $("map-plate").setAttribute("aria-label", `${map.name}. ${$("home-map-next").textContent}. Choose another map`);
  };
  renderHome();

  const updateXp = () => {
    $("xp-locker").textContent = `⭐ ${save.xp.toLocaleString()} XP`;
  };
  updateXp();

  // Map picker: one plate per map. Tapping an open map chooses it and goes back home.
  const renderMaps = () => {
    const holder = $("maps");
    const current = currentMap();
    const next = nextUnlock(save.progress);
    holder.innerHTML = "";
    MAPS.forEach((m, i) => {
      const open = mapUnlocked(m, save.progress);
      const card = document.createElement("button");
      card.type = "button";
      card.className = "map-card plate";
      card.dataset.tone = "soot";
      card.disabled = !open;
      card.setAttribute("aria-pressed", String(m === current));
      const ring = open ? String(i + 1) : `<svg aria-hidden="true"><use href="#i-lock" /></svg>`;
      const fill = open ? 1 : m === next.map ? next.fraction : 0;
      const line = open ? m.desc : `${m.unlockAt - save.progress} more map points to unlock`;
      card.innerHTML = `<span class="ring" style="--progress: ${fill}">${ring}</span><span><span class="mn">${m.name}</span><span class="md">${line}</span></span>`;
      if (open) {
        card.addEventListener("click", () => {
          save.map = m.id;
          persistSave(save);
          renderHome();
          closePanel(mapSelect);
        });
      }
      holder.appendChild(card);
    });
    $("mapselect-next").innerHTML = nextText(" map points");
    initPlates(holder);
  };

  // Locker
  const SWATCH: Record<string, string> = {
    compost: "🍃",
    glitter: "✨",
    lava: "🔥",
    snowball: "❄️",
    slime: "💚",
    sparkle: "🌟",
    bubble: "🫧",
  };
  const DEFAULT_CARDS = [
    { id: "", kind: "skin" as const, name: "Mud", desc: "The original dirt", xp: 0 },
    { id: "", kind: "trail" as const, name: "No Trail", desc: "A clean getaway", xp: 0 },
    { id: "", kind: "sound" as const, name: "Classic Pops", desc: "The original crunch", xp: 0 },
  ];
  const equippedId = (kind: string) => (kind === "skin" ? save.skin : kind === "trail" ? save.trail : save.popStyle);

  const renderLocker = () => {
    const grid = $("locker-grid");
    grid.innerHTML = "";
    for (const u of [...DEFAULT_CARDS, ...UNLOCKS]) {
      const isLocked = save.xp < u.xp;
      const isEquipped = !isLocked && equippedId(u.kind) === u.id;
      const card = document.createElement("button");
      card.type = "button";
      card.className = "unlock-card plate";
      card.dataset.tone = "soot";
      card.dataset.relief = "shadows";
      card.disabled = isLocked;
      card.setAttribute("aria-pressed", String(isEquipped));
      const skin = u.kind === "skin" ? SKINS[u.id] : null;
      const swatchBg = skin ? `#${skin.base.toString(16).padStart(6, "0")}` : "rgba(0,0,0,0.35)";
      card.innerHTML = `<div class="swatch" style="background:${swatchBg}">${SWATCH[u.id] ?? ""}</div>` + `<div class="kind">${u.kind}</div><div class="n">${u.name}</div>` + `<div class="d">${u.desc}</div>` + `<div class="s">${isLocked ? `🔒 ${u.xp.toLocaleString()} XP` : isEquipped ? "✔ Equipped" : "Tap to equip"}</div>`;
      if (!isLocked && !isEquipped) {
        card.addEventListener("click", () => {
          if (u.kind === "skin") save.skin = u.id;
          else if (u.kind === "trail") save.trail = u.id;
          else {
            save.popStyle = u.id;
            sound.popStyle = u.id;
          }
          persistSave(save);
          renderLocker();
        });
      }
      grid.appendChild(card);
    }
    initPlates(grid);
  };

  // Stats
  /** One small soot card of a stat grid. */
  const statCard = ([k, v]: string[]) => `<div class="stat-card plate" data-tone="soot" data-relief="shadows"><div class="k">${k}</div><div class="v">${v}</div></div>`;
  const renderStats = () => {
    const rows = [
      ["Matches played", String(save.matchesPlayed)],
      ["Maps unlocked", `${MAPS.filter((m) => mapUnlocked(m, save.progress)).length} / ${MAPS.length}`],
      ["Best score", save.bestScore.toLocaleString()],
      ["Total XP", save.xp.toLocaleString()],
      ["Trash eaten", save.statTrash.toLocaleString()],
      ["Blobs eaten", String(save.statBlobsEaten)],
      ["Times eaten", String(save.statTimesEaten)],
      ["Zones cleaned", String(save.statZones)],
      ["Best combo", save.statBestCombo >= 2 ? `×${save.statBestCombo}` : "—"],
      ["Biggest blob", CLASSES[save.statBiggestClass - 1].name],
    ];
    $("stats-grid").innerHTML = rows.map(statCard).join("");

    $("achievements").innerHTML = ACHIEVEMENTS.map((a) => {
      const earned = save.achievementsUnlocked.includes(a.id);
      return `<div class="ach-card plate" data-tone="soot" data-relief="shadows" data-accent="gold"${earned ? ' data-edge="lit"' : ""}>` + `<div class="i">${a.icon}</div><div class="n">${a.name}</div><div class="d">${a.desc}</div>` + `</div>`;
    }).join("");
    initPlates(statsPanel);
  };

  // Daily run
  const renderDaily = () => {
    const today = dayKey();
    if (save.dailyDate !== today) {
      save.dailyDate = today;
      save.dailyBestScore = 0;
      save.dailyDoneIds = [];
      persistSave(save);
    }
    $("daily-date").textContent = today;
    $("daily-streak").textContent = `🔥 ${save.dailyStreak} day${save.dailyStreak === 1 ? "" : "s"} streak`;
    $("daily-best").textContent = save.dailyBestScore > 0 ? `Best today: ${save.dailyBestScore}` : "No run yet today";
    $("daily-challenges").innerHTML = dailyChallenges(today)
      .map((c) => {
        const done = save.dailyDoneIds.includes(c.id);
        return `<div class="challenge plate" data-tone="soot" data-relief="shadows"${done ? ' data-edge="lit"' : ""}><span class="c-check">${done ? "✔" : "○"}</span> ${c.desc}</div>`;
      })
      .join("");
    initPlates(dailyPanel);
  };

  const openPanel = (el: HTMLElement) => {
    home.classList.add("hidden");
    el.classList.remove("hidden");
  };
  const closePanel = (el: HTMLElement) => {
    el.classList.add("hidden");
    home.classList.remove("hidden");
  };

  // menu.css shows the More button only on a short screen, where the row it opens is hidden until then.
  const moreBtn = $("more");
  const setMoreOpen = (open: boolean) => {
    $("more-row").classList.toggle("open", open);
    moreBtn.setAttribute("aria-expanded", String(open));
  };
  moreBtn.addEventListener("click", () => setMoreOpen(moreBtn.getAttribute("aria-expanded") !== "true"));

  $("open-help").addEventListener("click", () => openPanel(helpPanel));
  $("help-back").addEventListener("click", () => closePanel(helpPanel));
  $("open-settings").addEventListener("click", () => openPanel(settingsPanel));
  $("settings-back").addEventListener("click", () => closePanel(settingsPanel));
  $("open-locker").addEventListener("click", () => {
    renderLocker();
    openPanel(locker);
  });
  $("locker-back").addEventListener("click", () => closePanel(locker));
  $("open-stats").addEventListener("click", () => {
    renderStats();
    openPanel(statsPanel);
  });
  $("stats-back").addEventListener("click", () => closePanel(statsPanel));
  $("open-daily").addEventListener("click", () => {
    renderDaily();
    openPanel(dailyPanel);
  });
  $("daily-back").addEventListener("click", () => closePanel(dailyPanel));

  // Save export / import
  $("export-save").addEventListener("click", () => {
    const file = new Blob([JSON.stringify(save, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(file);
    const a = document.createElement("a");
    a.href = url;
    a.download = "trashlands-save.json";
    a.click();
    URL.revokeObjectURL(url);
  });
  $("import-save").addEventListener("click", () => ($("import-file") as HTMLInputElement).click());
  $("import-file").addEventListener("change", async () => {
    const input = $("import-file") as HTMLInputElement;
    const file = input.files?.[0];
    input.value = "";
    if (!file) return;
    try {
      const parsed: unknown = JSON.parse(await file.text());
      if (typeof parsed !== "object" || !parsed) throw new Error("not an object");
      if (!window.confirm("Replace the save on this device with the imported one?")) return;
      // Copy only known fields with matching types — never trust the file shape.
      const src = parsed as Record<string, unknown>;
      for (const key of Object.keys(DEFAULT_SAVE) as (keyof SaveData)[]) {
        if (typeof src[key] === typeof DEFAULT_SAVE[key]) {
          (save as unknown as Record<string, unknown>)[key] = src[key];
        }
      }
      upgradeSave(save, src);
      persistSave(save);
      sound.popStyle = unlocked(save.popStyle, save.xp) ? save.popStyle : "";
      save.soundVolume = clampStep(save.soundVolume);
      save.musicVolume = clampStep(save.musicVolume);
      applyAudioPrefs();
      renderMute();
      soundToggle.checked = save.sound;
      musicToggle.checked = save.music;
      shakeToggle.checked = save.shake;
      renderSliders();
      renderHome();
      updateXp();
      renderStats();
    } catch {
      window.alert("That file doesn't look like a Trashlands save.");
    }
  });

  let game: Game | null = null;

  const setPauseUi = (paused: boolean) => {
    pauseOverlay.classList.toggle("hidden", !paused);
    pauseBtn.style.display = game?.pausable && !paused ? "flex" : "none";
    // Zen sessions can be wrapped up early from the pause menu.
    ($("finish") as HTMLButtonElement).hidden = !zenMode;
    music.setDucked(paused);
  };

  // Fullscreen on touch devices; must run inside a user-gesture handler. In-browser iPhone Safari has no element fullscreen API, so there we surface the install hint instead.
  const isStandalone = () => window.matchMedia("(display-mode: standalone), (display-mode: fullscreen)").matches || (navigator as unknown as { standalone?: boolean }).standalone === true;
  const tryFullscreen = () => {
    if (!window.matchMedia("(pointer: coarse)").matches) return;
    if (isStandalone() || document.fullscreenElement) return;
    const el = document.documentElement as HTMLElement & {
      webkitRequestFullscreen?: () => Promise<void>;
    };
    const req = el.requestFullscreen?.bind(el) ?? el.webkitRequestFullscreen?.bind(el);
    void req?.()?.catch(() => {});
  };
  const isIphoneBrowser = /iP(hone|od)/.test(navigator.userAgent) && !isStandalone();
  ($("ios-hint") as HTMLElement).hidden = !isIphoneBrowser;

  // Zen, daily, or match — remembered so "Restart"/"Play Again" repeat the same mode (M5, M10).
  let zenMode = false;
  let dailyMode = false;

  const hideOverlays = () => {
    for (const el of [home, results, pauseOverlay, locker, statsPanel, dailyPanel, mapSelect, helpPanel, settingsPanel]) {
      el.classList.add("hidden");
    }
  };

  const openMapSelect = () => {
    renderMaps();
    openPanel(mapSelect);
  };

  const startMatch = (zen: boolean, mapId?: string) => {
    zenMode = zen;
    dailyMode = false;
    tryFullscreen();
    hideOverlays();
    setMenuBackdrop(false);
    game?.destroy();
    game = new Game(app, input, sound, {
      seed: (Math.random() * 0x7fffffff) >>> 0,
      shakeEnabled: save.shake,
      skin: skinSpec(save.skin, save.xp),
      trail: unlocked(save.trail, save.xp) ? save.trail : "",
      map: mapId ? mapById(mapId) : currentMap(),
      zen,
      onEnd: showResults,
    });
    game.play();
    setPauseUi(false);
    music.play("game");
  };

  // Fixed per-day seed on the canonical map, so everyone shares today's layout and retries reuse it.
  const startDaily = () => {
    zenMode = false;
    dailyMode = true;
    tryFullscreen();
    hideOverlays();
    setMenuBackdrop(false);
    game?.destroy();
    game = new Game(app, input, sound, {
      seed: dailySeed(dayKey()),
      shakeEnabled: save.shake,
      skin: skinSpec(save.skin, save.xp),
      trail: unlocked(save.trail, save.xp) ? save.trail : "",
      map: mapById("junkyard"),
      zen: false,
      onEnd: showResults,
    });
    game.play();
    setPauseUi(false);
    music.play("game");
  };

  const quitToMenu = () => {
    game?.destroy();
    game = null;
    dailyMode = false;
    // Results sits after home in the DOM, so leaving it visible paints over the menu.
    hideOverlays();
    pauseBtn.style.display = "none";
    renderHome();
    setMoreOpen(false);
    music.setDucked(false);
    music.play("main");
    setMenuBackdrop(true);
    home.classList.remove("hidden");
  };

  const showResults = (r: MatchResult) => {
    pauseBtn.style.display = "none";
    music.setDucked(false);
    music.play("main");
    save.matchesPlayed++;

    // Zen doesn't touch map points or the best score; a timed match does, whatever the place.
    const prevBest = save.bestScore;
    const prevProgress = save.progress;
    const gainedPoints = r.zen ? 0 : pointsForPlacement(r.placement);
    if (!r.zen) {
      save.bestScore = Math.max(save.bestScore, r.score);
      save.progress += gainedPoints;
    }
    // A map that this match unlocked becomes the chosen map, so the home screen shows it.
    const newMaps = MAPS.filter((m) => !mapUnlocked(m, prevProgress) && mapUnlocked(m, save.progress));
    if (newMaps.length > 0) save.map = newMaps[newMaps.length - 1].id;

    // XP + lifetime stats (M3). Zen earns at half rate.
    const gainedXp = r.zen ? Math.max(5, Math.round(r.score / 16) + r.zonesCleaned * 10) : xpForMatch(r);
    const prevXp = save.xp;
    save.xp += gainedXp;
    save.statTrash += r.trashEaten;
    save.statBlobsEaten += r.kills;
    save.statTimesEaten += PLAYER_LIVES - r.livesLeft;
    save.statZones += r.zonesCleaned;
    save.statBestCombo = Math.max(save.statBestCombo, r.bestCombo);
    save.statBiggestClass = Math.max(save.statBiggestClass, r.biggestClass);

    // Daily challenge bookkeeping (M10) — same seed all day, so retries make sense.
    let dailyBonusXp = 0;
    let dailyAllDone = false;
    if (dailyMode) {
      const today = dayKey();
      if (save.dailyDate !== today) {
        save.dailyDate = today;
        save.dailyBestScore = 0;
        save.dailyDoneIds = [];
      }
      save.dailyBestScore = Math.max(save.dailyBestScore, r.score);
      const challenges = dailyChallenges(today);
      for (const c of challenges) {
        if (!save.dailyDoneIds.includes(c.id) && c.check(r)) {
          save.dailyDoneIds.push(c.id);
          dailyBonusXp += 50;
        }
      }
      dailyAllDone = challenges.every((c) => save.dailyDoneIds.includes(c.id));
      const yesterday = prevDayKey(today);
      if (save.dailyLastStreakDate !== today) {
        save.dailyStreak = save.dailyLastStreakDate === yesterday ? save.dailyStreak + 1 : 1;
        save.dailyLastStreakDate = today;
      }
      save.xp += dailyBonusXp;
    }

    // Achievements (M11) — evaluated last so they see this match's stat updates.
    const earned = newlyEarned(save);
    for (const a of earned) save.achievementsUnlocked.push(a.id);

    persistSave(save);
    updateXp();

    $("results-xp").textContent = `⭐ +${gainedXp + dailyBonusXp} XP`;
    const dailyLine = $("results-daily");
    dailyLine.hidden = !dailyMode;
    if (dailyMode) {
      dailyLine.textContent = dailyAllDone ? `🗓️ Daily complete! 🔥 ${save.dailyStreak}-day streak` : `🗓️ Daily run · 🔥 ${save.dailyStreak}-day streak · best today ${save.dailyBestScore}`;
    }

    const achBanner = $("results-achievement");
    achBanner.hidden = earned.length === 0;
    if (earned.length > 0) {
      achBanner.textContent = `🏆 Achievement: ${earned.map((a) => `${a.icon} ${a.name}`).join(" + ")}`;
    }
    const fresh = UNLOCKS.filter((u) => u.xp > prevXp && u.xp <= save.xp);
    const banner = $("results-unlock");
    banner.hidden = fresh.length === 0;
    if (fresh.length > 0) {
      banner.textContent = `🎉 New unlock: ${fresh.map((u) => u.name).join(" + ")} — check the Locker!`;
    }

    // The title is stone text, which repeats its words in data-text.
    const setTitle = (text: string) => {
      const title = $("results-title");
      title.textContent = text;
      title.dataset.text = text;
    };
    const mins = Math.floor(r.duration / 60);
    const secs = String(r.duration % 60).padStart(2, "0");
    if (r.zen) {
      setTitle(r.cleanedPct >= 100 ? "Sparkling clean!" : "Zen session");
      $("results-sub").textContent = `${r.cleanedPct}% cleaned in ${mins}:${secs}`;
    } else {
      // Placement always shows here; the stat grid no longer carries it.
      setTitle(r.livesLeft === 0 ? `Out of lives · ${ORDINALS[r.placement - 1]}` : `${ORDINALS[r.placement - 1]} place`);
      $("results-sub").textContent = r.score > prevBest && r.score > 0 ? `Score: ${r.score} — new best!` : `Score: ${r.score} · Best: ${save.bestScore}`;
    }

    // Six cards either way; zen swaps the competitive rows for session ones.
    const stats = [
      ["Biggest thing eaten", r.biggestLabel || "…nothing?"],
      ...(r.zen
        ? [
            ["Time", `${mins}:${secs}`],
            ["Score", String(r.score)],
          ]
        : [
            ["Blobs consumed", String(r.kills)],
            ["Best combo", r.bestCombo >= 2 ? `×${r.bestCombo}` : "—"],
          ]),
      ["Zones you cleaned", String(r.zonesCleaned)],
      ["Map cleaned", `${r.cleanedPct}%`],
      ...(r.zen ? [["Best combo", r.bestCombo >= 2 ? `×${r.bestCombo}` : "—"]] : [["Lives remaining", String(r.livesLeft)]]),
    ];
    $("results-stats").innerHTML = stats.map(statCard).join("");

    // Map progress is for timed matches only; zen hides it. The ring fills from where it stood before the match.
    const mapBanner = $("results-map");
    mapBanner.hidden = newMaps.length === 0;
    mapBanner.textContent = `New map unlocked: ${newMaps.map((m) => m.name).join(" + ")}!`;
    const progressPlate = $("results-progress");
    progressPlate.hidden = r.zen;
    if (!r.zen) {
      const before = nextUnlock(prevProgress);
      const after = nextUnlock(save.progress);
      const ring = $("results-ring");
      const unlocked = newMaps[newMaps.length - 1];
      $("results-points").textContent = `+${gainedPoints} map points`;
      $("results-next").innerHTML = nextText();
      // After an unlock the ring shows the new map and fills up. Otherwise it fills toward the next map.
      ring.textContent = String(unlocked ? MAPS.indexOf(unlocked) + 1 : after.number);
      ring.style.setProperty("--progress", String(unlocked ? 0 : before.fraction));
      window.setTimeout(() => ring.style.setProperty("--progress", String(unlocked ? 1 : after.fraction)), 450);
    }

    ($("install") as HTMLButtonElement).hidden = !(installEvent && save.matchesPlayed >= 2 && !save.installDismissed);

    initPlates(results);
    results.classList.remove("hidden");
  };

  const togglePause = () => {
    if (!game?.pausable) return;
    if (game.paused) {
      game.resume();
      setPauseUi(false);
    } else {
      game.pause();
      setPauseUi(true);
    }
  };

  $("play").addEventListener("click", () => startMatch(false));
  $("zen").addEventListener("click", () => startMatch(true));
  $("map-plate").addEventListener("click", openMapSelect);
  $("mapselect-back").addEventListener("click", () => closePanel(mapSelect));
  $("daily-play").addEventListener("click", startDaily);
  $("again").addEventListener("click", () => (dailyMode ? startDaily() : startMatch(zenMode)));
  $("menu").addEventListener("click", quitToMenu);
  pauseBtn.addEventListener("click", togglePause);
  $("resume").addEventListener("click", togglePause);
  $("restart").addEventListener("click", () => (dailyMode ? startDaily() : startMatch(zenMode)));
  $("quit").addEventListener("click", quitToMenu);
  $("finish").addEventListener("click", () => {
    pauseOverlay.classList.add("hidden");
    game?.resume();
    game?.finish();
  });

  const subPanels = [locker, statsPanel, dailyPanel, mapSelect, helpPanel, settingsPanel];

  window.addEventListener("keydown", (e) => {
    if (e.repeat) return;
    if (e.code === "Escape") {
      const open = subPanels.find(isOpen);
      if (open) closePanel(open);
      else togglePause();
      return;
    }
    if (e.code !== "Enter" && e.code !== "Space") return;
    // In a sub-panel, Enter and Space do nothing.
    if (subPanels.some(isOpen)) return;
    if (isOpen(pauseOverlay)) togglePause();
    // From results, repeat the last mode; from home, play a timed match on the chosen map.
    else if (isOpen(results)) dailyMode ? startDaily() : startMatch(zenMode);
    else if (isOpen(home)) startMatch(false);
  });

  // Auto-pause when the tab goes to the background mid-match.
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && game?.pausable && !game.paused) {
      game.pause();
      setPauseUi(true);
    }
    // Don't keep serenading a backgrounded tab.
    music.setDucked(document.hidden || (game?.paused ?? false));
  });

  // Dev capture URL: ?map=<id>&seed=<n>&t=<seconds> opens that map with a fixed seed, plays t seconds on autopilot, then holds still, so two loads of one URL draw the same frame. Adding &bench=<frames> then plays that many more frames back to back, without waiting for the display, and shows what one frame costs.
  const devCapture = (q: URLSearchParams) => {
    // Without `t` or `bench`, the address is a play address, handled below.
    if (!q.has("map") || !(q.has("t") || q.has("bench"))) return;
    sound.enabled = false;
    music.enabled = false;
    hideOverlays();
    removeMenuBackdrop();
    game = new Game(app, input, sound, {
      seed: Number(q.get("seed") ?? 1),
      // Shake jitter is unseeded.
      shakeEnabled: false,
      skin: skinSpec("", 0),
      trail: "",
      map: mapById(q.get("map")!),
      zen: false,
      autopilot: true,
      onEnd: () => {},
    });
    game.play();
    game.advance(Math.round(Number(q.get("t") ?? 30) / STEP));

    const frames = Number(q.get("bench") ?? 0);
    if (frames > 0) {
      const gl = (app.renderer as { gl?: WebGL2RenderingContext }).gl;
      const pixel = new Uint8Array(4);
      const frame = () => {
        game?.advance(1);
        app.render();
        // Reading a pixel back waits for the GPU to finish the frame, so GPU time counts too.
        gl?.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
      };
      // Shader compiles and texture uploads land in the first frames, so they stay out of the sample.
      for (let i = 0; i < 30; i++) frame();
      const start = performance.now();
      let last = start;
      let worst = 0;
      for (let i = 0; i < frames; i++) {
        frame();
        const now = performance.now();
        worst = Math.max(worst, now - last);
        last = now;
      }
      const result = { frames, avgMs: +((last - start) / frames).toFixed(2), worstMs: +worst.toFixed(2) };
      (window as unknown as Record<string, unknown>).__bench = result;
      const out = document.createElement("div");
      out.id = "bench";
      out.style.cssText = "position:fixed;left:8px;bottom:8px;z-index:99;padding:4px 8px;background:#000c;color:#fff;font:12px monospace";
      out.textContent = `bench: ${result.avgMs} ms avg, ${result.worstMs} ms worst, ${frames} frames`;
      document.body.appendChild(out);
    }

    // Set once the held frame is drawn, for a capture tool to wait on.
    app.render();
    document.documentElement.dataset.capture = "ready";
  };
  if (import.meta.env.DEV) devCapture(new URLSearchParams(location.search));

  // Dev play URL: ?map=<id> with no `t` starts a normal match on that map at once, with you as the player, also when the map is still locked. `play=<id>` does the same. Adding &zen=1 gives a match with no clock and no rivals, which suits a long look at a map.
  const devPlay = import.meta.env.DEV ? new URLSearchParams(location.search) : null;
  const playMap = devPlay?.get("play") ?? (devPlay?.has("t") || devPlay?.has("bench") ? null : devPlay?.get("map"));
  if (playMap) startMatch(devPlay!.has("zen"), playMap);
  // Menu bed starts here; autoplay policy usually defers it to the first tap.
  else music.play("main");

  // Debug handles (harmless in prod; stripped when we add a build flag later).
  (window as unknown as Record<string, unknown>).__app = app;
  (window as unknown as Record<string, unknown>).__game = () => game;
  (window as unknown as Record<string, unknown>).__music = music;
}

void boot();
