// ============================================================================
// 1. РЕЕСТР АССЕТОВ (легко заменить любую геометрическую фигуру на свой PNG)
// Просто укажите путь к файлу вместо null, например: ship_stinger: "stinger.png"
// ============================================================================
const SPRITES_CONFIG = {
  background: "assets/background.png",
  bullet: "assets/bullet.png",
  enemy_bullet: "assets/bullet_enemy.png",

  // Корабли игрока (PNG должен смотреть носом ВВЕРХ)
  ship_scout: "assets/ships/ship_scout.png",
  ship_stinger: "assets/ships/ship_stinger.png",
  ship_titan: "assets/ships/ship_titan.png",

  // Аватарки в HUD
  avatar_scout: "assets/ui/avatar_scout.png",

  // Враги
  enemy_basic: "assets/enemies/enemy_basic.png",
  enemy_fast: "assets/enemies/enemy_fast.png",
  enemy_tank: "assets/enemies/enemy_tank.png",
  enemy_shooter: "assets/enemies/enemy_shooter.png",
  enemy_kamikaze: "assets/enemies/enemy_kamikaze.png",
  enemy_comet: "assets/enemies/enemy_comet.png",

  // Боссы
  boss_overlord: "assets/bosses/boss_overlord.png",
  boss_destroyer: "assets/bosses/boss_destroyer.png",
  boss_mirage: "assets/bosses/boss_mirage.png",

  // Дропы и монеты (прозрачные PNG класть в assets/drops/)
  coin: "assets/drops/coin.png",
  drop_heal: "assets/drops/drop_heal.png",
  drop_overdrive: "assets/drops/drop_overdrive.png",
  drop_shield: "assets/drops/drop_shield.png"
};

const LOADED_IMAGES = {};
for (const [key, src] of Object.entries(SPRITES_CONFIG)) {
  if (src) {
    const img = new Image();
    img.src = src;
    LOADED_IMAGES[key] = img;
  }
}

function hasSprite(key) {
  const img = LOADED_IMAGES[key];
  return Boolean(img && img.complete && img.naturalWidth > 0);
}

// ============================================================================
// 1.5. РЕЕСТР ЗВУКОВ (водяной всплеск + перламутровое мерцание + пиксель-нотка)
// Чтобы вставить свой звук, просто укажи путь вместо null, например: shoot: "sfx_shoot.mp3"
// Пока стоит null — играет встроенный процедурный синтезатор Web Audio.
// ============================================================================
const SFX_FILES = {
  shoot: null,        // Выстрел корабля (тихая пиксель-капля)
  hit: null,          // Попадание / лопнувший пузырёк
  pickup_star: null,  // Сбор звезды-амброзии (перламутровый перелив)
  pickup_buff: null,  // Сбор аптечки / щита / ускорения
  splash_bar: null,   // Большой SPLASH!-всплеск по верхней полосе (-5/8 HP)
  shift_dash: null,   // Двойной тап — гидро-рывок (шифт)
  nitro_start: null,  // Зажатие нитро-тяги
  slot_tick: null,    // Щелчок барабана слотов
  slot_ultra: null,   // Выпадение ULTRA X / SPLASH в слотах
  boss_spawn: null,   // Появление босса
  boss_clone: null    // Раздвоение 3-го босса MIRAGE
};

const LOADED_SFX = {};
for (const [key, src] of Object.entries(SFX_FILES)) {
  if (src) {
    const a = new Audio(src);
    a.preload = "auto";
    LOADED_SFX[key] = a;
  }
}

let sfxCtx = null;
let sfxMuted = false;
const sfxLastPlayed = {};

function getSfxContext() {
  if (!sfxCtx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) sfxCtx = new AC();
  }
  if (sfxCtx && sfxCtx.state === "suspended") {
    sfxCtx.resume().catch(() => {});
  }
  return sfxCtx;
}

function playSfx(key) {
  if (sfxMuted) return;
  const now = performance.now();
  const minGap = key === "shoot" ? 95 : key === "hit" ? 55 : key === "slot_tick" ? 45 : 30;
  if (now - (sfxLastPlayed[key] || 0) < minGap) return;
  sfxLastPlayed[key] = now;

  // 1) Если пользователь подложил свой аудиофайл в SFX_FILES — играем его
  const custom = LOADED_SFX[key];
  if (custom) {
    try {
      const clone = custom.cloneNode();
      clone.volume = key === "shoot" ? 0.5 : 0.9;
      clone.play().catch(() => {});
    } catch (_) {}
    return;
  }

  // 2) Встроенный синтезатор: водяные капли + перламутровый перелив + 8-бит кристалл
  const ac = getSfxContext();
  if (!ac) return;
  const t0 = ac.currentTime;

  const tone = (freqStart, freqEnd, dur, type = "sine", vol = 0.08, delay = 0) => {
    dur *= 1.8;                     // звуки заметно протяжнее
    delay *= 1.2;
    vol = Math.min(0.3, vol * 1.9); // и гораздо громче
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, t0 + delay);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), t0 + delay + dur);
    }
    gain.gain.setValueAtTime(0.0001, t0 + delay);
    gain.gain.linearRampToValueAtTime(vol, t0 + delay + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + delay + dur);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(t0 + delay);
    osc.stop(t0 + delay + dur + 0.01);
  };

  if (key === "shoot") {
    // Мягкая пиксель-капля
    tone(520, 880, 0.045, "triangle", 0.032, 0);
  } else if (key === "hit") {
    // Лопнувший водяной пузырёк
    tone(260, 590, 0.055, "sine", 0.045, 0);
  } else if (key === "pickup_star") {
    // Перламутровое мерцание (два хрустальных колокольчика + капля)
    tone(587, 880, 0.09, "sine", 0.07, 0);
    tone(880, 1318, 0.13, "triangle", 0.065, 0.045);
    tone(1318, 1760, 0.15, "sine", 0.05, 0.09);
  } else if (key === "pickup_buff") {
    tone(440, 660, 0.1, "triangle", 0.075, 0);
    tone(660, 990, 0.14, "sine", 0.07, 0.06);
  } else if (key === "shift_dash") {
    // Гидро-рывок: упругий всплеск воды вперёд + пиксельный свист
    tone(190, 640, 0.14, "sine", 0.11, 0);
    tone(640, 320, 0.16, "triangle", 0.07, 0.06);
    tone(980, 1480, 0.11, "sine", 0.045, 0.04);
  } else if (key === "nitro_start") {
    // Включение кислотно-голубого нитро
    tone(240, 520, 0.18, "sawtooth", 0.045, 0);
    tone(520, 1040, 0.22, "triangle", 0.06, 0.05);
  } else if (key === "splash_bar") {
    // Глубокий водный всплеск + перламутровый аккорд по всему экрану
    tone(110, 420, 0.28, "sine", 0.14, 0);
    tone(420, 160, 0.38, "triangle", 0.11, 0.12);
    const chord = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    chord.forEach((f, idx) => tone(f, f * 1.06, 0.32, "sine", 0.055, 0.05 + idx * 0.045));
  } else if (key === "slot_tick") {
    tone(740, 920, 0.035, "square", 0.025, 0);
  } else if (key === "slot_ultra") {
    const notes = [587.33, 739.99, 880, 1174.66, 1479.98];
    notes.forEach((f, idx) => tone(f, f * 1.12, 0.22, "triangle", 0.07, idx * 0.055));
  } else if (key === "boss_spawn") {
    tone(165, 92, 0.35, "sawtooth", 0.09, 0);
    tone(220, 110, 0.4, "triangle", 0.08, 0.12);
  } else if (key === "boss_clone") {
    // Зеркально-водное раздвоение босса MIRAGE
    tone(330, 660, 0.16, "sine", 0.09, 0);
    tone(495, 990, 0.18, "triangle", 0.08, 0.06);
    tone(660, 1320, 0.2, "sine", 0.07, 0.12);
  }
}

// ============================================================================
// 2. КОНФИГУРАЦИЯ КОРАБЛЕЙ И КАТАЛОГ ПРОКАЧКИ (12 ОРУДИЙ + 5 БАФФОВ)
// ============================================================================
const PHI = 1.6180339887; // Золотое сечение
const ENEMY_SPEED_MULT = 1.13; // Враги на ~1/3 быстрее базового темпа
const BASE_TEMPO = 0.92; // Базовый темп игры за 1 кадр 60 Гц: движение, снаряды, частицы
let TEMPO = BASE_TEMPO; // Темп текущего кадра = BASE_TEMPO * dtScale (одинаков на любой герцовке)
let frameDt = 1; // Масштаб текущего кадра для покадровых таймеров и жизни эффектов

const SHIPS = [
  {
    id: "scout",
    name: "SCOUT MK-I",
    role: "CLASS: AGILITY",
    spriteKey: "ship_scout",
    avatarSprite: "avatar_scout",
    startWeapon: "blaster",
    price: 0,
    agi: 93,
    str: 45,
    int: 54,
    maxHp: 99,
    damage: 1.0,
    fireCooldown: 252,
    moveSpeed: 0.015,
    armor: 0.06,
    baseCrit: 0.06,
    baseXpMult: 1.0,
    baseMagnet: 1.0
  },
  {
    id: "titan",
    name: "TITAN AEGIS",
    role: "CLASS: STRENGTH",
    spriteKey: "ship_titan",
    startWeapon: "orbitals",
    price: 333,
    agi: 54,
    str: 99,
    int: 45,
    maxHp: 180,
    damage: 1.62,
    fireCooldown: 369,
    moveSpeed: 0.013,
    armor: 0.27,
    baseCrit: 0.0,
    baseXpMult: 1.0,
    baseMagnet: 1.0
  },
  {
    id: "stinger",
    name: "NEXUS X-9",
    role: "CLASS: INTELLECT",
    spriteKey: "ship_stinger",
    startWeapon: "vortex",
    price: 888,
    agi: 63,
    str: 54,
    int: 99,
    maxHp: 108,
    damage: 1.26,
    fireCooldown: 288,
    moveSpeed: 0.013,
    armor: 0.12,
    baseCrit: 0.18,
    baseXpMult: 1.27,
    baseMagnet: 1.44
  }
];

const ATTR_META = {
  agi: { icon: "»", label: "AGILITY", cssClass: "attr-agi", color: "#2dd4bf" },
  str: { icon: "⚔", label: "STRENGTH", cssClass: "attr-str", color: "#f87171" },
  int: { icon: "◈", label: "INTELLECT", cssClass: "attr-int", color: "#c084fc" },
  gen: { icon: "✧", label: "GENERAL", cssClass: "attr-gen", color: "#e2e8f0" }
};

// Каталог: 17 оружий + 3 классовых атрибута (Сила/Ловкость/Интеллект) + 4 общие пассивки + 3 мгновенных бустера
const UPGRADE_CATALOG = [
  // --- АКТИВНОЕ ОРУЖИЕ (17 видов) ---
  {
    id: "blaster",
    kind: "weapon",
    attr: "agi",
    name: "Авто-бластер",
    icon: "✦",
    color: "#38bdf8",
    newDesc: "Урон 1.0 • Авто-выстрел",
    upgradeDesc: "+8% к скорости атаки"
  },
  {
    id: "orbitals",
    kind: "weapon",
    attr: "str",
    name: "Орбитальные сферы",
    icon: "❂",
    color: "#a855f7",
    newDesc: "Урон 0.9 • Ближний бой",
    upgradeDesc: "+1 сфера"
  },
  {
    id: "rear_cannon",
    kind: "weapon",
    attr: "agi",
    name: "Кормовой лазер",
    icon: "«",
    color: "#f97316",
    newDesc: "Урон 1.5 • Выстрел назад",
    upgradeDesc: "+1 пробитие"
  },
  {
    id: "missiles",
    kind: "weapon",
    attr: "str",
    name: "Крылатая ракета",
    icon: "▲",
    color: "#ef4444",
    newDesc: "Урон 1.9 • Автонаведение",
    upgradeDesc: "+12 радиус взрыва"
  },
  {
    id: "nova",
    kind: "weapon",
    attr: "int",
    name: "Сверхновая",
    icon: "✺",
    color: "#fde047",
    newDesc: "Урон 1.1 • Круговой залп",
    upgradeDesc: "+2 снаряда по кругу"
  },
  {
    id: "lightning",
    kind: "weapon",
    attr: "int",
    name: "Цепная молния",
    icon: "⚡",
    color: "#60a5fa",
    newDesc: "Урон 1.4 • Цепной ток",
    upgradeDesc: "+1 цепной разряд"
  },
  {
    id: "mines",
    kind: "weapon",
    attr: "str",
    name: "Космо-мины",
    icon: "◉",
    color: "#fb923c",
    newDesc: "Урон 2.6 • Контактный взрыв",
    upgradeDesc: "+12 радиус мины"
  },
  {
    id: "shockwave",
    kind: "weapon",
    attr: "str",
    name: "Силовая волна",
    icon: "◎",
    color: "#2dd4bf",
    newDesc: "Урон 1.3 • Отталкивание",
    upgradeDesc: "+22 радиус волны"
  },
  {
    id: "shotgun",
    kind: "weapon",
    attr: "str",
    name: "Дробовик",
    icon: "⋮",
    color: "#f43f5e",
    newDesc: "Урон 0.8 • Ближний веер",
    upgradeDesc: "+1 снаряд в залпе"
  },
  {
    id: "railgun",
    kind: "weapon",
    attr: "int",
    name: "Рельсотрон",
    icon: "━",
    color: "#e879f9",
    newDesc: "Урон 3.2 • Сквозной луч",
    upgradeDesc: "+10% к скорости атаки"
  },
  {
    id: "plasma_trail",
    kind: "weapon",
    attr: "str",
    name: "Плазменный след",
    icon: "≈",
    color: "#4ade80",
    newDesc: "Урон 0.5 • Огненный след",
    upgradeDesc: "+15% длительность зон"
  },
  {
    id: "orbital_strike",
    kind: "weapon",
    attr: "int",
    name: "Орбитальный удар",
    icon: "☄",
    color: "#facc15",
    newDesc: "Урон 2.5 • Удар по области",
    upgradeDesc: "+12 радиус удара"
  },
  {
    id: "boomerang",
    kind: "weapon",
    attr: "agi",
    name: "Фазовый бумеранг",
    icon: "❖",
    color: "#22d3ee",
    newDesc: "Урон 1.4 • Возвратный клинок",
    upgradeDesc: "+28 дальность клинка"
  },
  {
    id: "cryo_pulse",
    kind: "weapon",
    attr: "int",
    name: "Крио-импульс",
    icon: "❄",
    color: "#67e8f9",
    newDesc: "Урон 1.1 • Заморозка 50%",
    upgradeDesc: "+24 радиус холода"
  },
  {
    id: "vortex",
    kind: "weapon",
    attr: "int",
    name: "Грави-вихрь",
    icon: "۞",
    color: "#c084fc",
    newDesc: "Урон 0.3 • Стяжка врагов",
    upgradeDesc: "+18 радиус стяжки"
  },
  {
    id: "laser_turret",
    kind: "weapon",
    attr: "agi",
    name: "Авто-турель",
    icon: "⬡",
    color: "#34d399",
    newDesc: "Урон 0.9 • Автономный дрон",
    upgradeDesc: "+10% к скорости атаки"
  },
  {
    id: "ricochet",
    kind: "weapon",
    attr: "agi",
    name: "Рикошет-диск",
    icon: "⟡",
    color: "#f472b6",
    newDesc: "Урон 1.2 • Отскок по целям",
    upgradeDesc: "+1 отскок диска"
  },

  // --- КЛАССОВЫЕ АТРИБУТЫ (3 шт.): дотавская связка статов + классовое оружие.
  // В слоте показывают только иконку и «UPGRADE»; суть — в тултипе паузы (statDesc) ---
  {
    id: "buff_str",
    kind: "buff",
    attr: "str",
    name: "Сила",
    icon: "⚔",
    color: "#f87171",
    newDesc: "+6% HP • +3% броня • +12% урон STR-оружий",
    upgradeDesc: "UPGRADE",
    statDesc: "+6% HP • +3% броня • +12% урон STR-оружий"
  },
  {
    id: "buff_agi",
    kind: "buff",
    attr: "agi",
    name: "Ловкость",
    icon: "»",
    color: "#2dd4bf",
    newDesc: "+5% скорость • +10% урон AGI-оружий • +4% уворот",
    upgradeDesc: "UPGRADE",
    statDesc: "+5% скорость • +10% урон AGI-оружий • +4% уворот"
  },
  {
    id: "buff_int",
    kind: "buff",
    attr: "int",
    name: "Интеллект",
    icon: "◈",
    color: "#c084fc",
    newDesc: "+12% урон INT-оружий • +15% заряд SPLASH • +12% опыт",
    upgradeDesc: "UPGRADE",
    statDesc: "+12% урон INT-оружий • +15% заряд SPLASH • +12% опыт"
  },
  // --- ОБЩИЕ ПАССИВКИ (4 шт., для любого корабля) ---
  {
    id: "boost_crit",
    kind: "boost",
    attr: "gen",
    name: "Крит-заряд",
    icon: "✵",
    color: "#f87171",
    newDesc: "CRIT STORM: 60% критов x2 на 4с",
    upgradeDesc: "CRIT STORM: 60% критов x2 на 4с"
  },
  {
    id: "buff_vamp",
    kind: "buff",
    attr: "gen",
    name: "Вампиризм",
    icon: "♥",
    color: "#f43f5e",
    newDesc: "+0.5% лечения от наносимого урона",
    upgradeDesc: "+0.5% к вампиризму"
  },
  {
    id: "buff_nitro",
    kind: "buff",
    attr: "gen",
    name: "Нитро-бак",
    icon: "⚗",
    color: "#a3e635",
    newDesc: "+12% запас нитро, +8% заряд",
    upgradeDesc: "+12% запас нитро, +8% заряд"
  },
  {
    id: "buff_shift",
    kind: "buff",
    attr: "gen",
    name: "Фазовый шифт",
    icon: "»»",
    color: "#38bdf8",
    newDesc: "Открывает ШИФТ: двойной тап — рывок вперёд (КД 5с)",
    upgradeDesc: "-КД шифта до 0.5с, +6% длина рывка"
  },
  // --- МГНОВЕННЫЕ БУСТЕРЫ (как дропы с поля боя, выпадают в слотах) ---
  {
    id: "boost_heal",
    kind: "boost",
    attr: "gen",
    name: "Аптечка",
    icon: "✚",
    color: "#4ade80",
    newDesc: "Мгновенно +20 HP",
    upgradeDesc: "Мгновенно +20 HP"
  },
  {
    id: "boost_shield",
    kind: "boost",
    attr: "gen",
    name: "Энергощит",
    icon: "⛨",
    color: "#60a5fa",
    newDesc: "Щит на 4 секунды",
    upgradeDesc: "Щит на 4 секунды"
  },
  {
    id: "boost_haste",
    kind: "boost",
    attr: "gen",
    name: "Турбо-темп",
    icon: "»",
    color: "#38bdf8",
    newDesc: "OVERDRIVE: +60% темп атаки на 4с",
    upgradeDesc: "OVERDRIVE: +60% темп атаки на 4с"
  }
];

// PNG-иконки улучшений из assets/ui/icons/ (замена файла = замена иконки в игре)
const ATTR_ICON_FILES = { agi: "attr_agi", str: "attr_str", int: "attr_int", gen: "attr_gen" };
function upgradeIconFile(id) {
  const map = {
    buff_str: "attr_str", buff_agi: "attr_agi", buff_int: "attr_int",
    buff_vamp: "passive_vamp", buff_nitro: "passive_nitro", buff_shift: "passive_shift",
    boost_crit: "passive_crit",
    boost_heal: "boost_heal", boost_shield: "boost_shield", boost_haste: "boost_haste"
  };
  return map[id] || ("weapon_" + id);
}
const ICON_IMAGES = {};
function registerIconFile(file) {
  if (!file || ICON_IMAGES[file]) return;
  const img = new Image();
  img.src = "assets/ui/icons/" + file + ".png";
  ICON_IMAGES[file] = img;
}
for (const u of UPGRADE_CATALOG) registerIconFile(upgradeIconFile(u.id));
for (const f of Object.values(ATTR_ICON_FILES)) registerIconFile(f);
function hasIconFile(file) {
  const img = file && ICON_IMAGES[file];
  return Boolean(img && img.complete && img.naturalWidth > 0);
}
// Ставит DOM-элементу PNG-иконку фоном; файла нет -> старый текстовый глиф
function setElIcon(el, file, glyph, color, boxSize) {
  if (!el) return;
  if (hasIconFile(file)) {
    el.textContent = "";
    el.style.backgroundImage = "url('assets/ui/icons/" + file + ".png')";
    el.style.backgroundSize = "contain";
    el.style.backgroundRepeat = "no-repeat";
    el.style.backgroundPosition = "center";
    el.style.backgroundColor = "transparent";
    el.style.border = "none";
    el.style.boxShadow = "none";
    el.style.imageRendering = "pixelated";
    if (boxSize) { el.style.width = boxSize + "px"; el.style.height = boxSize + "px"; el.style.display = "inline-block"; }
  } else {
    el.style.backgroundImage = "";
    el.style.backgroundColor = "";
    el.style.border = "";
    el.style.boxShadow = "";
    el.style.width = "";
    el.style.height = "";
    el.style.display = "";
    el.textContent = glyph;
    if (color) el.style.color = color;
  }
}

// ============================================================================
// 3. МЕТА-ПРОГРЕССИЯ И СОХРАНЕНИЯ (localStorage)
// ============================================================================
const SAVE_KEY = "badass_robotic_save_v1";

let saveData = {
  highScore: 0,
  coins: 0,
  unlockedShips: ["scout"],
  selectedShip: "scout"
};

function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (typeof parsed.highScore === "number") saveData.highScore = parsed.highScore;
      if (typeof parsed.coins === "number") saveData.coins = parsed.coins;
      if (Array.isArray(parsed.unlockedShips) && parsed.unlockedShips.length > 0) {
        saveData.unlockedShips = parsed.unlockedShips;
      }
      if (typeof parsed.selectedShip === "string") saveData.selectedShip = parsed.selectedShip;
    }
  } catch (e) {
    console.warn("Не удалось прочитать сохранение:", e);
  }
}

function saveProgress() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(saveData));
  } catch (e) {
    console.warn("Не удалось записать сохранение:", e);
  }
}

// ============================================================================
// 4. DOM-ЭЛЕМЕНТЫ И ГЛОБАЛЬНОЕ СОСТОЯНИЕ ИГРЫ
// ============================================================================
const gameContainer = document.getElementById("gameContainer");
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
const shipPreviewCanvas = document.getElementById("shipPreviewCanvas");
const previewCtx = shipPreviewCanvas ? shipPreviewCanvas.getContext("2d") : null;
const pauseShipCanvas = document.getElementById("pauseShipCanvas");
const pauseShipCtx = pauseShipCanvas ? pauseShipCanvas.getContext("2d") : null;

const bootOverlay = document.getElementById("bootOverlay");
const bootLaserFill = document.getElementById("bootLaserFill");
const menuOverlay = document.getElementById("menuOverlay");
const gameOverOverlay = document.getElementById("gameOverOverlay");
const levelUpOverlay = document.getElementById("levelUpOverlay");
const shopOverlay = document.getElementById("shopOverlay");
const pauseOverlay = document.getElementById("pauseOverlay");
const bgMusic = document.getElementById("bgMusic");
const musicToggle = document.getElementById("musicToggle");
const musicToggleImg = document.getElementById("musicToggleImg");

// Музыкальный плеер: список треков + выбор в паузе
const MUSIC_TRACKS = [
  { id: "classic", name: "CLASSIC", file: "music.mp3" },
  { id: "trap", name: "TRAP 01", file: "trap_01.mp3" }
];
let currentTrackIndex = 0;
let musicUserEnabled = false;

const GAME_WIDTH = 1080;
const GAME_HEIGHT = 1920;

let gameStarted = false;
let gameOver = false;
let isLevelUpPaused = false;

let pixelArtMode = false;
function devTogglePixelArt() {
  pixelArtMode = !pixelArtMode;
  applyPixelArtResolution();
  renderDevPanel();
}

function applyPixelArtResolution() {
  const c = document.getElementById("gameCanvas");
  if (!c) return;
  if (pixelArtMode) {
    c.width = 270;
    c.height = 480;
    c.style.width = "1080px";
    c.style.height = "1920px";
    c.style.imageRendering = "pixelated";
  } else {
    c.width = 1080;
    c.height = 1920;
    c.style.width = "1080px";
    c.style.height = "1920px";
    c.style.imageRendering = "auto";
  }
}

let isPaused = false;
let pauseStartTime = 0;
let pendingLevelUps = 0;
let currentChoices = [];

// Состояние 3-барабанного слот-автомата улучшений (DMW)
let sessionSlotSpins = 0;
let sessionRevives = 0;
let slotState = {
  trigger: "levelup", // "levelup" или "kill"
  spinning: false,
  spinStart: 0,
  stopTimes: [0, 0, 0],
  stopped: [false, false, false],
  finalItems: [null, null, null],
  displayItems: [null, null, null],
  outcome: "none", // "ultra" | "pair" | "miss"
  rewardItem: null,
  resolvedAt: 0,
  autoCloseAt: 0
};

let previewShipIndex = 0;

let score = 0;
let runCoins = 0;
// Каскадное комбо Фибоначчи, звёзды забега, маркеры клика и Призовая Комета
let comboStreak = 0;
let comboExpireAt = 0;
let comboMult = 1;
let runStarsClaimed = 0;
let moveClickMarkers = [];
let nextCometAt = 0;
let nextWaveAt = 0;
let waveSpawnLeft = 0;
let lastWaveTick = 0;
// FLOW DIRECTOR — скрытая «режиссура» удержания (аналог path proximity в Candy Crush):
// игра отслеживает пульс забега и аккуратно подкручивает шансы слотов, дропов и волн
let lastDamageTime = 0;
let drySpins = 0;
let clutchPending = false;
let lastClutchTime = -99999;
let lastHarderTarget = -1;
let nextRunBoostUntil = 0;
let lastRunNearMiss = false;
let reviveNearMiss = false;
let runElapsedMs = 0;       // Чистое боевое время забега (для плавного старта первые 90 сек и Path Proximity)
let recentKillTimestamps = [];
let recentDamageEvents = [];
let pendingSplashStrike = false;
let graceUntil = 0;         // Подушка эйфории после ULTRA/SPLASH (Candy Crush sawtooth)
let splashBarStartScore = 0;// От какого счёта копится текущий заряд верхней перламутровой поло
let splashChargeExtra = 0;  // Бонусный заряд полосы за массовые убийства (3+ подряд)сы
let splashBarSpan = 220;     // Сколько очков нужно для полного заряда полосы SPLASH!
let screenShakeUntil = 0;   // Таймер медленной встряски экрана от SPLASH!
let screenShakeAmp = 0;
// Механика ШИФТА (двойной тап) и НИТРО (тап + второй тап с удержанием)
let shiftReadyAt = 0;
let shiftDashVx = 0;
let shiftDashVy = 0;
let shiftDashTimer = 0;
let shipThrust = 0;        // Плавная альфа огней турбин: 0 в покое -> 1 при движении
let nitroFuel = 750;        // Текущий запас нитро в мс (база 0.75 сек)
let nitroActive = false;
let lastTapAt = 0;
let lastTapX = 0;
let lastTapY = 0;
const COMBO_TIERS = [
  { kills: 55, mult: 13 },
  { kills: 34, mult: 8 },
  { kills: 21, mult: 5 },
  { kills: 13, mult: 3 },
  { kills: 5, mult: 2 }
];
const RUN_STAR_MILESTONES = [
  { score: 144, bonus: 13 },
  { score: 377, bonus: 21 },
  { score: 610, bonus: 34 }
];
// Ступени шкалы SPLASH по позициям звёзд: 1-я (~24%) = BUMP-волна (только толчок),
// 2-я (~62%) = SPLASH-удар по всей карте, полная шкала = BUMP SPLASH! (толчок + урон)
const BUMP_STAGE_RATIO = RUN_STAR_MILESTONES[0].score / RUN_STAR_MILESTONES[RUN_STAR_MILESTONES.length - 1].score;
const MID_SPLASH_RATIO = RUN_STAR_MILESTONES[1].score / RUN_STAR_MILESTONES[RUN_STAR_MILESTONES.length - 1].score;

// Многослойный параллакс: пул из 160 пиксельных звёзд разной глубины
const DEEP_SPACE_STARS = [];
for (let i = 0; i < 160; i++) {
  const layer = i < 90 ? 0 : i < 135 ? 1 : 2; // 0 = самый дальний/тусклый, 1 = средний, 2 = яркий
  DEEP_SPACE_STARS.push({
    x: Math.random() * GAME_WIDTH,
    y: Math.random() * GAME_HEIGHT,
    size: layer === 0 ? (Math.random() < 0.6 ? 2 : 3) : layer === 1 ? (Math.random() < 0.5 ? 3 : 4) : (Math.random() < 0.5 ? 4 : 6),
    layer: layer,
    speedMult: layer === 0 ? 0.12 : layer === 1 ? 0.35 : 0.82,
    color: layer === 0 ? (Math.random() < 0.5 ? "#1e293b" : "#334155") : layer === 1 ? (Math.random() < 0.5 ? "#475569" : "#64748b") : (Math.random() < 0.33 ? "#38bdf8" : Math.random() < 0.5 ? "#c084fc" : "#fef08a"),
    flickerSpeed: 0.001 + Math.random() * 0.004,
    flickerPhase: Math.random() * Math.PI * 2
  });
}

let bgOffsetX = 0;
let bgOffsetY = 0;
let bgVelX = 0;
let bgVelY = 0;
let playerLevel = 1;
let playerXp = 0;
let xpToNext = calcXpForNextLevel(1);
let upgradeBanner = { text: "", timer: 0 };

let player = {
  x: GAME_WIDTH / 2,
  y: GAME_HEIGHT / 2,
  vx: 0,
  vy: 0,
  targetX: GAME_WIDTH / 2,
  targetY: GAME_HEIGHT / 2,
  size: 32,
  angle: 0,
  speed: 0.018,
  hp: 100,
  maxHp: 100,
  damage: 1,
  fireCooldown: 340,
  armor: 0,
  shipId: "scout",
  invulnUntil: 0,
  overdriveUntil: 0,
  critUntil: 0,
  shieldUntil: 0,
  // Множители от пассивных баффов и уровни открытого оружия
  dmgMult: 1.0,
  hasteMult: 1.0,
  magnetMult: 1.0,
  critChance: 0.0,
  lifesteal: 0.0,
  lifestealPool: 0.0,
  xpMult: 1.0,
  coinBonus: 0.0,
  weapons: { blaster: 1 },
  buffs: {}
};

// Таймеры перезарядки каждого вида оружия
let weaponTimers = {};

// Игровые сущности
let bullets = [];
let missiles = [];
let mines = [];
let plasmaZones = [];
let boomerangs = [];
let vortexes = [];
let turrets = [];
let ricochets = [];
let activeBeams = []; // Молнии, рельсотрон, орбитальные удары, силовые волны, крио-волны
let enemyBullets = [];
let enemies = [];
let drops = [];
let particles = [];
let floatingTexts = [];

let activeBoss = null;

// Скриптовое расписание волн забега (растянутые волны, первый босс на 6-7 минуте)
const STAGE_WAVES = [
  { id: 1, name: "WAVE 1: PATROL", endSec: 105, types: ["basic"], interval: 1850, maxCount: 12, swarmChance: 0 },
  { id: 2, name: "WAVE 2: INTERCEPTORS", endSec: 195, types: ["basic", "fast"], interval: 1500, maxCount: 18, swarmChance: 0.10 },
  { id: 3, name: "WAVE 3: SWARM OUTBREAK", endSec: 285, types: ["basic", "fast", "swarm"], interval: 1250, maxCount: 26, swarmChance: 0.22 },
  { id: 4, name: "WAVE 4: VOLATILE FRONT", endSec: 375, types: ["basic", "kamikaze", "swarm"], interval: 1100, maxCount: 32, swarmChance: 0.18 },
  { id: "boss_1", name: "BOSS 1: OVERLORD", endSec: 495, isBoss: true, bossType: "overlord" },
  { id: 5, name: "WAVE 5: HEAVY CANNONS", endSec: 585, types: ["basic", "shooter", "tank"], interval: 1100, maxCount: 36, swarmChance: 0.14 },
  { id: 6, name: "WAVE 6: ASSAULT MATRIX", endSec: 675, types: ["tank", "kamikaze", "swarm", "fast"], interval: 950, maxCount: 42, swarmChance: 0.24 },
  { id: "boss_2", name: "BOSS 2: DESTROYER", endSec: 795, isBoss: true, bossType: "destroyer" },
  { id: 7, name: "WAVE 7: GOLIATH RUN", endSec: 885, types: ["goliath", "shooter", "tank", "swarm"], interval: 900, maxCount: 46, swarmChance: 0.26 },
  { id: 8, name: "WAVE 8: APOCALYPSE", endSec: 990, types: ["goliath", "kamikaze", "fast", "shooter", "swarm"], interval: 800, maxCount: 52, swarmChance: 0.30 },
  { id: "boss_3", name: "FINAL BOSS: MIRAGE", endSec: 1250, isBoss: true, bossType: "mirage" }
];

let currentWaveIndex = 0;
let lastAnnouncedWaveIndex = -1;

function getCurrentWaveInfo(elapsedMs) {
  const sec = Math.max(0, Math.floor((elapsedMs || 0) / 1000));
  for (let i = 0; i < STAGE_WAVES.length; i++) {
    const w = STAGE_WAVES[i];
    if (sec < w.endSec || i === STAGE_WAVES.length - 1) {
      const remSec = Math.max(0, w.endSec - sec);
      const isNextBoss = Boolean(!w.isBoss && STAGE_WAVES[i + 1] && STAGE_WAVES[i + 1].isBoss);
      return {
        wave: w || STAGE_WAVES[0],
        index: i,
        remSec: remSec,
        isNextBoss: isNextBoss,
        bossIncoming: isNextBoss && remSec <= 10
      };
    }
  }
  return {
    wave: STAGE_WAVES[STAGE_WAVES.length - 1] || { id: 1, name: "PATROL", endSec: 105, types: ["basic"] },
    index: STAGE_WAVES.length - 1,
    remSec: 0,
    isNextBoss: false,
    bossIncoming: false
  };
}

let nextBossScore = 2600; // Босс 1: выход на 6-7 минуте (или при наборе 2600 очков)
let nextBossTimeMs = 375000; // 375 сек = 6 минут 15 секунд
let bossCounter = 0;

let lastSpawnTime = 0;
let previewAngle = -Math.PI / 2;

// ============================================================================
// 5. ГЕОМЕТРИЧЕСКАЯ ОТРИСОВКА СПРАЙТОВ-ЗАГЛУШЕК
// ============================================================================
function drawRegularPolygon(c, x, y, radius, sides, rotation = 0) {
  c.beginPath();
  for (let i = 0; i < sides; i++) {
    const a = rotation + (i * Math.PI * 2) / sides;
    const px = x + Math.cos(a) * radius;
    const py = y + Math.sin(a) * radius;
    if (i === 0) c.moveTo(px, py);
    else c.lineTo(px, py);
  }
  c.closePath();
}

const OUTLINE_CANVAS_CACHE = {};

function drawImageWithSolidOutline(c, img, key, size, outlineColor, thickness = 3) {
  let maskCanvas = OUTLINE_CANVAS_CACHE[`${key}_${ outlineColor }`];
  if (!maskCanvas && typeof document.createElement === "function") {
    const off = document.createElement("canvas");
    off.width = 128;
    off.height = 128;
    const octx = off.getContext("2d");
    if (octx && typeof octx.drawImage === "function") {
      octx.drawImage(img, 0, 0, 128, 128);
      octx.globalCompositeOperation = "source-in";
      octx.fillStyle = outlineColor;
      octx.fillRect(0, 0, 128, 128);
      maskCanvas = off;
      OUTLINE_CANVAS_CACHE[`${key}_${ outlineColor }`] = maskCanvas;
    }
  }
  if (maskCanvas) {
    const dirs = [
      [-thickness, 0], [thickness, 0], [0, -thickness], [0, thickness],
      [-thickness * 0.7, -thickness * 0.7], [thickness * 0.7, -thickness * 0.7],
      [-thickness * 0.7, thickness * 0.7], [thickness * 0.7, thickness * 0.7]
    ];
    for (const [dx, dy] of dirs) {
      c.drawImage(maskCanvas, -size + dx, -size + dy, size * 2, size * 2);
    }
  }
  c.drawImage(img, -size, -size, size * 2, size * 2);
}

// Нижняя доля PNG корабля = огни турбин: скрыта в покое, проявляется при тяге
const SHIP_FLAME_ZONE = { scout: 0.27, titan: 0.23, stinger: 0.20 };

function drawShipSprite(c, shipId, size, thrust = 1) {
  size *= 1.25; // Визуальный масштаб корабля (+25%), хитбокс player.size не меняется
  c.save();
  c.shadowBlur = 0;

  const spriteKey = `ship_${shipId}`;
  if (hasSprite(spriteKey)) {
    // PNG кораблей рисуются носом вверх -> доворачиваем на +90° по курсу полёта
    c.rotate(Math.PI / 2);
    c.imageSmoothingEnabled = false;
    const img = LOADED_IMAGES[spriteKey];
    const flameH = Math.round(img.height * (SHIP_FLAME_ZONE[shipId] || 0.22));
    const bodyH = img.height - flameH;
    const sc = (size * 2) / img.height;
    c.drawImage(img, 0, 0, img.width, bodyH, -size, -size, img.width * sc, bodyH * sc);
    if (thrust > 0.01) {
      c.globalAlpha = Math.min(1, thrust);
      c.drawImage(img, 0, bodyH, img.width, flameH, -size, -size + bodyH * sc, img.width * sc, flameH * sc);
    }
    c.restore();
    return;
  }

  if (shipId === "stinger") {
    c.fillStyle = "#0ea5e9";
    c.strokeStyle = "#ffffff";
    c.lineWidth = 3.5;
    c.beginPath();
    c.moveTo(size * 1.15, 0);
    c.lineTo(-size * 0.9, -size * 0.95);
    c.lineTo(-size * 0.45, 0);
    c.lineTo(-size * 0.9, size * 0.95);
    c.closePath();
    c.fill();
    c.stroke();

    c.fillStyle = "#c084fc";
    c.beginPath();
    c.moveTo(size * 0.45, 0);
    c.lineTo(-size * 0.25, -size * 0.28);
    c.lineTo(-size * 0.25, size * 0.28);
    c.closePath();
    c.fill();
  } else if (shipId === "titan") {
    c.fillStyle = "#d97706";
    c.strokeStyle = "#ffffff";
    c.lineWidth = 4;
    drawRegularPolygon(c, 0, 0, size * 1.05, 6, 0);
    c.fill();
    c.stroke();

    c.fillStyle = "#f59e0b";
    drawRegularPolygon(c, 0, 0, size * 0.62, 6, Math.PI / 6);
    c.fill();

    c.fillStyle = "#fef08a";
    c.fillRect(size * 0.35, -size * 0.22, size * 0.75, size * 0.44);
  } else {
    c.fillStyle = "#3b82f6";
    c.strokeStyle = "#ffffff";
    c.lineWidth = 3.5;
    drawRegularPolygon(c, 0, 0, size, 3, Math.PI);
    c.fill();
    c.stroke();
  }
  c.restore();
}

function drawEnemySprite(c, enemy, now) {
  const key = enemy.isBoss ? `boss_${enemy.bossType}` : `enemy_${enemy.type}`;
  if (hasSprite(key)) {
    if (enemy.isBossClone) {
      c.globalAlpha = 0.52 + 0.22 * Math.sin((now || 0) * 0.012);
    }
    c.imageSmoothingEnabled = false;
    drawImageWithSolidOutline(c, LOADED_IMAGES[key], key, enemy.size, "#ff2a4b", 2.5);
    c.globalAlpha = 1;
    if (enemy.type === "basic" && enemy.eyeAngry) {
      c.fillStyle = "rgba(239, 68, 68, 0.42)";
      c.beginPath();
      c.arc(0, 0, enemy.size * 0.72, 0, Math.PI * 2);
      c.fill();
    }
    if (enemy.enraged) {
      c.fillStyle = "rgba(220, 38, 38, 0.38)";
      c.beginPath();
      c.arc(0, 0, enemy.size * 0.78, 0, Math.PI * 2);
      c.fill();
    }
    return;
  }

  const s = enemy.size;
  // «Глазастые» обычные враги: тёмное тело + большой глаз.
  // У агро-особей (aggroEye) зрачок краснеет — они ускоряются в большом радиусе.
  if (enemy.type === "swarm") {
    c.fillStyle = "#a855f7";
    c.strokeStyle = "#e9d5ff";
    c.lineWidth = 2;
    c.beginPath();
    c.arc(0, 0, s, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.fillStyle = "#facc15";
    c.beginPath();
    c.arc(s * 0.35, -s * 0.1, s * 0.3, 0, Math.PI * 2);
    c.fill();
    return;
  }
  if (enemy.type === "goliath") {
    c.fillStyle = "#831843";
    c.strokeStyle = "#f43f5e";
    c.lineWidth = 4;
    drawRegularPolygon(c, 0, 0, s, 8, Math.PI / 8);
    c.fill();
    c.stroke();
    c.fillStyle = "#fda4af";
    c.beginPath();
    c.arc(0, 0, s * 0.45, 0, Math.PI * 2);
    c.fill();
    return;
  }
  if (enemy.type === "basic") {
    c.fillStyle = "#14532d";
    c.strokeStyle = enemy.eyeAngry ? "#ef4444" : "#86efac";
    c.lineWidth = 3;
    c.beginPath();
    c.arc(0, 0, s, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    c.fillStyle = "#f8fafc";
    c.beginPath();
    c.arc(0, -s * 0.05, s * 0.42, 0, Math.PI * 2);
    c.fill();

    const pupilR = enemy.eyeAngry ? s * 0.27 : s * 0.2;
    c.fillStyle = enemy.eyeAngry ? "#dc2626" : "#0f172a";
    c.beginPath();
    c.arc(0, -s * 0.05, pupilR, 0, Math.PI * 2);
    c.fill();
    if (enemy.eyeAngry) {
      c.strokeStyle = "rgba(239, 68, 68, 0.9)";
      c.lineWidth = 2.5;
      c.beginPath();
      c.arc(0, -s * 0.05, pupilR + 5, 0, Math.PI * 2);
      c.stroke();
    }
    return;
  }

  if (enemy.type === "comet") {
    // Перламутровая призовая звезда с мягким сиянием
    c.save();
    c.shadowColor = "#f472b6";
    c.shadowBlur = 22;
    drawPuffyPearlStar(c, 0, 0, s, now);
    c.restore();
    return;
  }

  if (enemy.isBoss || enemy.isBossClone) {
    if (enemy.isBossClone) {
      c.globalAlpha = 0.52 + 0.22 * Math.sin((now || 0) * 0.012);
    }
    if (enemy.bossType === "overlord") {
      c.fillStyle = "#7f1d1d";
      c.strokeStyle = "#ff2a4b";
      c.lineWidth = 4.5;
      drawRegularPolygon(c, 0, 0, s, 6, 0);
      c.fill();
      c.stroke();

      c.fillStyle = "#dc2626";
      drawRegularPolygon(c, 0, 0, s * 0.65, 6, now * 0.002);
      c.fill();

      c.fillStyle = "#fde047";
      c.beginPath();
      c.arc(0, 0, s * 0.24, 0, Math.PI * 2);
      c.fill();
    } else if (enemy.bossType === "mirage") {
      // 3-й босс MIRAGE (и его клоны): бирюзово-перламутровая зеркальная призма
      c.strokeStyle = "#67e8f9";
      c.lineWidth = 4;
      drawRegularPolygon(c, 0, 0, s * 0.98, 5, (now || 0) * 0.0022);
      c.stroke();

      c.fillStyle = enemy.isBossClone ? "rgba(13, 148, 136, 0.65)" : "#0f766e";
      c.strokeStyle = "#f472b6";
      c.lineWidth = 4;
      drawRegularPolygon(c, 0, 0, s * 0.78, 5, -(now || 0) * 0.003);
      c.fill();
      c.stroke();

      c.fillStyle = "#a5f3fc";
      drawRegularPolygon(c, 0, 0, s * 0.36, 3, (now || 0) * 0.005);
      c.fill();
    } else {
      c.strokeStyle = "#e879f9";
      c.lineWidth = 5;
      c.beginPath();
      c.arc(0, 0, s * 0.95, 0, Math.PI * 2);
      c.stroke();

      c.fillStyle = "#4c1d95";
      c.strokeStyle = "#f0abfc";
      c.lineWidth = 4;
      drawRegularPolygon(c, 0, 0, s * 0.82, 8, -now * 0.0025);
      c.fill();
      c.stroke();

      c.fillStyle = "#c084fc";
      drawRegularPolygon(c, 0, 0, s * 0.42, 4, now * 0.004);
      c.fill();
    }
    return;
  }

  // Насыщенные враги с яркими цветными контурами (красный, жёлтый, оранжевый, пурпурный)
  switch (enemy.type) {
    case "fast":
      c.fillStyle = "#ca8a04";
      c.strokeStyle = "#fde047";
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(s * 1.15, 0);
      c.lineTo(0, -s * 0.7);
      c.lineTo(-s * 0.9, 0);
      c.lineTo(0, s * 0.7);
      c.closePath();
      c.fill();
      c.stroke();
      break;

    case "tank":
      c.fillStyle = "#991b1b";
      c.strokeStyle = "#ff2a4b";
      c.lineWidth = 4;
      drawRegularPolygon(c, 0, 0, s, 8, Math.PI / 8);
      c.fill();
      c.stroke();
      c.fillStyle = "#5f1111";
      drawRegularPolygon(c, 0, 0, s * 0.58, 8, Math.PI / 8);
      c.fill();
      break;

    case "shooter":
      c.fillStyle = "#6b21a8";
      c.strokeStyle = "#e879f9";
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(s, 0);
      c.lineTo(-s * 0.85, -s * 0.9);
      c.lineTo(-s * 0.5, 0);
      c.lineTo(-s * 0.85, s * 0.9);
      c.closePath();
      c.fill();
      c.stroke();

      c.fillStyle = "#ff2a4b";
      c.beginPath();
      c.arc(s * 0.2, 0, s * 0.25, 0, Math.PI * 2);
      c.fill();
      break;

    case "kamikaze": {
      const pulse = 1 + Math.sin(now * 0.014) * 0.12;
      c.fillStyle = enemy.enraged ? "#dc2626" : "#c2410c";
      c.strokeStyle = "#fde047";
      c.lineWidth = 3;
      drawRegularPolygon(c, 0, 0, s * pulse, 5, now * 0.005);
      c.fill();
      c.stroke();

      c.fillStyle = "#fef08a";
      c.beginPath();
      c.arc(0, 0, s * 0.3, 0, Math.PI * 2);
      c.fill();
      break;
    }

    default:
      c.fillStyle = "#15803d";
      c.strokeStyle = "#ff2a4b";
      c.lineWidth = 3;
      c.beginPath();
      c.arc(0, 0, s, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      break;
  }
}

// ============================================================================
// 6. МЕНЮ И ВЫБОР КОРАБЛЯ (АНГАР)
// ============================================================================
function updateMenuUI() {
  const ship = SHIPS[previewShipIndex];
  const isUnlocked = saveData.unlockedShips.includes(ship.id);
  const isSelected = saveData.selectedShip === ship.id;

  document.getElementById("menuBestScore").textContent = saveData.highScore;
  document.getElementById("menuCoins").textContent = saveData.coins;
  document.getElementById("shopCoins").textContent = saveData.coins;

  document.getElementById("shipName").textContent = ship.name;
  document.getElementById("shipRole").textContent = ship.role;

  const hpPct = Math.min(100, (ship.maxHp / 200) * 100);
  const agiPct = ship.agi || 50;
  const strPct = ship.str || 50;
  const intPct = ship.int || 50;
  const armPct = Math.min(100, (ship.armor / 0.35) * 100);

  document.getElementById("statSpdBar").style.width = `${agiPct}%`;
  document.getElementById("statSpdVal").textContent = `${agiPct}`;

  document.getElementById("statDmgBar").style.width = `${strPct}%`;
  document.getElementById("statDmgVal").textContent = `${strPct}`;

  document.getElementById("statRateBar").style.width = `${intPct}%`;
  document.getElementById("statRateVal").textContent = `${intPct}`;

  document.getElementById("statHpBar").style.width = `${hpPct}%`;
  document.getElementById("statHpVal").textContent = `${ship.maxHp}`;

  document.getElementById("statArmBar").style.width = `${armPct}%`;
  document.getElementById("statArmVal").textContent = `${Math.round(ship.armor * 100)}%`;

  // Подсказка: что реально даёт каждый атрибут (класс корабля подсвечен)
  const attrLegend = document.getElementById("shipAttrLegend");
  if (attrLegend) {
    const mainAttr = ship.agi >= ship.str && ship.agi >= ship.int ? "agi" : ship.str >= ship.int ? "str" : "int";
    const texts = { agi: "speed · agi-dmg · dodge", str: "hp · armor · str-dmg", int: "int-dmg · splash · xp" };
    attrLegend.innerHTML = ["agi", "str", "int"].map(a =>
      `<span class="${a === mainAttr ? "hl" : ""}"><b>${a.toUpperCase()}</b> ${texts[a]}</span>`
    ).join("");
  }

  const actionBtn = document.getElementById("shipActionBtn");
  actionBtn.className = "ship-action-btn";
  if (isSelected) {
    actionBtn.classList.add("selected");
    actionBtn.textContent = "SELECTED";
  } else if (isUnlocked) {
    actionBtn.classList.add("select");
    actionBtn.textContent = "SELECT";
  } else if (saveData.coins >= ship.price) {
    actionBtn.classList.add("buy");
    actionBtn.textContent = `BUY FOR ${ship.price} COINS`;
  } else {
    actionBtn.classList.add("locked");
    actionBtn.textContent = `NEED ${ship.price} COINS`;
  }
  // Иконки звука в меню/паузе всегда показывают реальное состояние
  updateAudioToggleIcons();
}

function renderShipPreview() {
  if (!previewCtx || gameStarted || shopOverlay.classList.contains("hidden")) return;
  previewCtx.imageSmoothingEnabled = false;
  previewCtx.clearRect(0, 0, 220, 220);
  const ship = SHIPS[previewShipIndex];
  previewAngle += 0.015;
  previewCtx.save();
  previewCtx.translate(110, 110);
  previewCtx.rotate(previewAngle);
  drawShipSprite(previewCtx, ship.id, 52);
  previewCtx.restore();
}

function cycleShip(dir) {
  previewShipIndex = (previewShipIndex + dir + SHIPS.length) % SHIPS.length;
  updateMenuUI();
}

function handleShipAction() {
  const ship = SHIPS[previewShipIndex];
  if (saveData.unlockedShips.includes(ship.id)) {
    saveData.selectedShip = ship.id;
    saveProgress();
    updateMenuUI();
    return;
  }
  if (saveData.coins >= ship.price) {
    saveData.coins -= ship.price;
    saveData.unlockedShips.push(ship.id);
    saveData.selectedShip = ship.id;
    saveProgress();
    updateMenuUI();
  }
}

function openShop() {
  const idx = SHIPS.findIndex(s => s.id === saveData.selectedShip);
  if (idx >= 0) previewShipIndex = idx;
  updateMenuUI();
  shopOverlay.classList.remove("hidden");
}

function closeShop() {
  shopOverlay.classList.add("hidden");
  updateMenuUI();
}

function showPauseSkillTooltip(item, lvl) {
  const tipEl = document.getElementById("pauseSkillTooltip");
  const titleEl = document.getElementById("tooltipTitle");
  const kindEl = document.getElementById("tooltipKind");
  const descEl = document.getElementById("tooltipDesc");
  if (!tipEl || !item) return;

  const attrInfo = ATTR_META[item.attr] || ATTR_META.agi;
  if (titleEl) {
    titleEl.textContent = item.name;
    titleEl.style.color = item.color;
  }
  if (kindEl) {
    kindEl.textContent = `${attrInfo.icon} ${attrInfo.label} • LV.${lvl}`;
    kindEl.style.color = attrInfo.color;
  }
  if (descEl) {
    descEl.textContent = item.statDesc || item.upgradeDesc;
  }
  tipEl.style.borderColor = item.color;
  tipEl.classList.remove("hidden");
}

function hidePauseSkillTooltip() {
  const tipEl = document.getElementById("pauseSkillTooltip");
  if (tipEl) tipEl.classList.add("hidden");
}

function renderPauseCyberCard() {
  const ship = SHIPS.find(s => s.id === player.shipId) || SHIPS[0];
  const shipNameEl = document.getElementById("pauseShipName");
  const lvlEl = document.getElementById("pausePilotLvl");
  const hpEl = document.getElementById("pauseStatHp");
  const dmgEl = document.getElementById("pauseStatDmg");
  const hasteEl = document.getElementById("pauseStatHaste");
  const armorEl = document.getElementById("pauseStatArmor");
  const skillsListEl = document.getElementById("pauseSkillsList");

  if (shipNameEl) shipNameEl.textContent = ship.name;
  if (lvlEl) lvlEl.textContent = `LVL ${playerLevel}`;
  if (hpEl) hpEl.textContent = `${Math.max(0, Math.ceil(player.hp))}/${player.maxHp}`;
  if (dmgEl) dmgEl.textContent = `x${(player.damage * player.dmgMult).toFixed(2)}`;
  if (hasteEl) hasteEl.textContent = `${Math.round(player.hasteMult * 100)}%`;
  if (armorEl) armorEl.textContent = `${Math.round(player.armor * 100)}%`;
  updateAudioToggleIcons();

  if (pauseShipCtx) {
    pauseShipCtx.clearRect(0, 0, 130, 130);
    pauseShipCtx.save();
    pauseShipCtx.translate(65, 65);
    pauseShipCtx.rotate(-Math.PI / 2);
    drawShipSprite(pauseShipCtx, ship.id, 38);
    pauseShipCtx.restore();
  }

  hidePauseSkillTooltip();

  if (skillsListEl) {
    skillsListEl.innerHTML = "";
    for (const item of UPGRADE_CATALOG) {
      const lvl = getUpgradeCurrentLevel(item.id);
      if (lvl > 0) {
        const chip = document.createElement("div");
        chip.className = "cyber-skill-chip";
        chip.style.borderColor = item.color;
        const attrInfo = ATTR_META[item.attr] || ATTR_META.agi;
        const chipKindEl = document.createElement("span");
        chipKindEl.className = "chip-kind";
        chipKindEl.style.color = attrInfo.color;
        setElIcon(chipKindEl, ATTR_ICON_FILES[item.attr], attrInfo.icon, null, 16);
        const chipIconEl = document.createElement("span");
        chipIconEl.style.color = item.color;
        setElIcon(chipIconEl, upgradeIconFile(item.id), item.icon, item.color, 20);
        const chipLvlEl = document.createElement("span");
        chipLvlEl.className = "chip-lvl";
        chipLvlEl.textContent = "Lv." + lvl;
        chip.append(chipKindEl, chipIconEl, chipLvlEl);
        chip.addEventListener("mouseenter", () => showPauseSkillTooltip(item, lvl));
        chip.addEventListener("mouseleave", () => hidePauseSkillTooltip());
        chip.addEventListener("touchstart", e => {
          e.stopPropagation();
          showPauseSkillTooltip(item, lvl);
        }, { passive: true });
        chip.addEventListener("click", () => showPauseSkillTooltip(item, lvl));
        skillsListEl.appendChild(chip);
      }
    }
  }
}

function openPause() {
  if (!gameStarted || gameOver || isLevelUpPaused || isPaused) return;
  isPaused = true;
  isPointerDown = false;
  player.targetX = player.x;
  player.targetY = player.y;
  pauseStartTime = performance.now();
  renderPauseCyberCard();
  pauseOverlay.classList.remove("hidden");
}

// Время в паузе не «тикает»: сдвигаем все игровые таймеры на длительность паузы,
// иначе оружие и враги стреляли бы сразу после резюма/закрытия слотов
function shiftGameTimers(pausedFor) {
  if (pausedFor <= 0) return;
  if (player.invulnUntil > pauseStartTime) player.invulnUntil += pausedFor;
  if (player.overdriveUntil > pauseStartTime) player.overdriveUntil += pausedFor;
  if (player.shieldUntil > pauseStartTime) player.shieldUntil += pausedFor;
  if (player.critUntil > pauseStartTime) player.critUntil += pausedFor;
  if (miniSlot && miniSlot.active) {
    for (let i = 0; i < 3; i++) {
      if (miniSlot.stopTimes[i] > pauseStartTime) miniSlot.stopTimes[i] += pausedFor;
    }
    if (miniSlot.hideAt > pauseStartTime) miniSlot.hideAt += pausedFor;
    if (miniSlot.killAt > pauseStartTime) miniSlot.killAt += pausedFor;
  }
  lastSpawnTime += pausedFor;
  for (const k in weaponTimers) weaponTimers[k] += pausedFor;
  for (const e of enemies) {
    if (e.lastShot) e.lastShot += pausedFor;
    if (e.lastOrbHit) e.lastOrbHit += pausedFor;
    if (e.lastActionTime) e.lastActionTime += pausedFor;
  }
  if (shiftReadyAt > pauseStartTime) shiftReadyAt += pausedFor;
  if (comboExpireAt > pauseStartTime) comboExpireAt += pausedFor;
  if (graceUntil > pauseStartTime) graceUntil += pausedFor;
  if (screenShakeUntil > pauseStartTime) screenShakeUntil += pausedFor;
  if (nextCometAt > 0) nextCometAt += pausedFor;
  if (nextWaveAt > 0) nextWaveAt += pausedFor;
  if (lastWaveTick > 0) lastWaveTick += pausedFor;
}

function resumeGame() {
  if (!isPaused) return;
  const pausedFor = Math.max(0, performance.now() - pauseStartTime);
  shiftGameTimers(pausedFor);
  isPointerDown = false;
  player.targetX = player.x;
  player.targetY = player.y;
  isPaused = false;
  closeDevPanel();
  pauseOverlay.classList.add("hidden");
}

function quitToMenu() {
  isPaused = false;
  closeDevPanel();
  pauseOverlay.classList.add("hidden");
  goHome();
}

// ============================================================================
// РЕЖИМ РАЗРАБОТЧИКА (временно): любой скин корабля + любые улучшения из паузы
// ============================================================================
function openDevPanel() {
  renderDevPanel();
  const ov = document.getElementById("devOverlay");
  if (ov) ov.classList.remove("hidden");
}

function closeDevPanel() {
  const ov = document.getElementById("devOverlay");
  if (ov) ov.classList.add("hidden");
}

function devSelectShip(id) {
  // Применяем статы и стартовое оружие корабля, не трогая сохранённый выбор в сейве
  const prevSaved = saveData.selectedShip;
  saveData.selectedShip = id;
  applySelectedShipStats();
  saveData.selectedShip = prevSaved;
  renderDevPanel();
  renderPauseCyberCard();
}

function devRemoveUpgrade(item) {
  const lvl = getUpgradeCurrentLevel(item.id);
  if (lvl <= 0) return;

  if (item.kind === "weapon") {
    delete player.weapons[item.id];
    delete weaponTimers[item.id];
  } else {
    delete player.buffs[item.id];
    // Аккуратно откатываем статы, накопленные этой пассивкой
    if (item.id === "buff_str" || item.id === "buff_agi" || item.id === "buff_int") {
      applyClassAttributeBuffs();
    } else if (item.id === "buff_vamp") {
      player.lifesteal = Math.max(0, (player.lifesteal || 0) - 0.005 * lvl);
    } else if (item.id === "buff_nitro") {
      player.nitroMaxFuel = Math.max(750, Math.round((player.nitroMaxFuel || 750) / Math.pow(1.12, lvl)));
      player.nitroRechargeMult = Math.max(1.0, (player.nitroRechargeMult || 1.0) - 0.08 * lvl);
      nitroFuel = Math.min(nitroFuel, player.nitroMaxFuel);
    } else if (item.id === "buff_shift") {
      player.shiftCooldownMs = getShiftCooldownForLevel(player.buffs.buff_shift || 0);
      player.shiftDistanceMult = Math.max(1.0, (player.shiftDistanceMult || 1.0) - 0.06 * lvl);
    }
  }
}

function devToggleUpgrade(id) {
  const item = UPGRADE_CATALOG.find(u => u.id === id);
  if (!item) return;
  if (getUpgradeCurrentLevel(item.id) > 0) {
    devRemoveUpgrade(item);
  } else {
    applyUpgradeItem(item, 1);
  }
  renderDevPanel();
  renderPauseCyberCard();
}

function devAddCoins() {
  saveData.coins += 333;
  saveProgress();
  updateMenuUI();
  renderPauseCyberCard();
  playSfx("pickup_star");
}

function devSpawnBoss(targetIndex) {
  // targetIndex: 1 = OVERLORD, 2 = DESTROYER, 3 = MIRAGE
  activeBoss = null;
  for (let i = enemies.length - 1; i >= 0; i--) {
    if (enemies[i].isBoss || enemies[i].isBossClone) {
      enemies.splice(i, 1);
    }
  }
  const targetLevels = targetIndex === 1 ? 6 : targetIndex === 2 ? 11 : 16;
  const targetScores = targetIndex === 1 ? 377 : targetIndex === 2 ? 610 : 987;
  score = Math.max(score, targetScores);
  nextBossScore = score;
  bossCounter = targetIndex - 1;

  while (playerLevel < targetLevels) {
    playerLevel++;
    const unmaxed = UPGRADE_CATALOG.filter(u => u.kind !== "boost" && getUpgradeCurrentLevel(u.id) < 6);
    if (unmaxed.length > 0) {
      const pick = unmaxed[Math.floor(Math.random() * unmaxed.length)];
      applyUpgradeItem(pick, 1);
    }
  }
  playerXp = 0;
  xpToNext = calcXpForNextLevel(playerLevel);
  player.hp = player.maxHp;

  spawnBoss();
  closeDevPanel();
  resumeGame();
}

function renderDevPanel() {
  const pBtn = document.getElementById("devPixelArtBtn");
  if (pBtn) {
    pBtn.textContent = pixelArtMode ? "PIXEL ART (270x480): ON" : "PIXEL ART (270x480): OFF";
    pBtn.style.borderColor = pixelArtMode ? "#4ade80" : "#64748b";
    pBtn.style.color = pixelArtMode ? "#4ade80" : "#cbd5e1";
  }
  const shipList = document.getElementById("devShipList");
  if (shipList) {
    shipList.innerHTML = "";
    for (const ship of SHIPS) {
      const b = document.createElement("button");
      b.className = "dev-ship-btn" + (player.shipId === ship.id ? " active" : "");
      b.textContent = ship.name;
      b.addEventListener("click", () => devSelectShip(ship.id));
      shipList.appendChild(b);
    }
  }

  const grid = document.getElementById("devUpgradeGrid");
  if (grid) {
    grid.innerHTML = "";
    for (const item of UPGRADE_CATALOG) {
      const lvl = getUpgradeCurrentLevel(item.id);
      const attrInfo = ATTR_META[item.attr] || ATTR_META.agi;
      const b = document.createElement("button");
      b.className = "dev-chip" + (lvl > 0 ? " owned" : "");
      b.style.borderColor = item.color;
      b.innerHTML = `<span class="dev-chip-attr" style="color:${attrInfo.color}">${attrInfo.icon}</span>` +
        `<span class="dev-chip-icon" style="color:${item.color}">${item.icon}</span>` +
        `<span class="dev-chip-name">${item.name}</span>` +
        `<span class="dev-chip-lvl">${lvl > 0 ? `Lv.${lvl} ✕` : "Lv.0"}</span>`;
      b.addEventListener("click", () => devToggleUpgrade(item.id));
      grid.appendChild(b);
    }
  }
}

// ============================================================================
// 7. СИСТЕМА УРОВНЕЙ И 3-БАРАБАННЫЙ СЛОТ-АВТОМАТ (DMW / ULTRA X / SPLASH!)
// ============================================================================

function calcXpForNextLevel(lvl) {
  // Плавная взвешенная прогрессия RPG:
  // Lv.1 -> 2: 9 XP (~8-9 убийств)
  // Lv.2 -> 3: 20 XP
  // Lv.3 -> 4: 38 XP
  // Lv.4 -> 5: 64 XP
  // Lv.5 -> 6: 100 XP
  return Math.round(8 + (lvl - 1) * 11 + Math.pow(lvl, 2.05) * 3.8);
}

function getUpgradeCurrentLevel(id) {
  return player.weapons[id] || player.buffs[id] || 0;
}

function getSlotSpinCost() {
  // Прогрессия через число Фибоначчи 13 и триаду 3
  return 13 + sessionSlotSpins * 13 + sessionSlotSpins * sessionSlotSpins * 3;
}

function addPlayerXp(amount, allowModalOpen = true) {
  if (gameOver) return;
  playerXp += amount * 1.25 * (player.xpMult || 1.0);
  while (playerXp >= xpToNext) {
    playerXp -= xpToNext;
    playerLevel++;
    xpToNext = calcXpForNextLevel(playerLevel);
    pendingLevelUps++;
  }
  if (allowModalOpen && pendingLevelUps > 0 && !isLevelUpPaused) {
    openLevelUpModal("levelup");
  }
}

// Единая точка «режиссёра» (Candy Crush Path Proximity + Sawtooth DDA):
// считает пульс забега (HP, давление, близость к цели, отставание от темпа, подушку эйфории)
function getDirectorMods(now) {
  const hpRatio = player.maxHp > 0 ? player.hp / player.maxHp : 0;
  let enemiesNear = 0;
  let totalEnemies = 0;
  for (const e of enemies) {
    if (e.isBoss || e.type === "comet") continue;
    totalEnemies++;
    if (Math.hypot(e.x - player.x, e.y - player.y) < 380) enemiesNear++;
  }
  if (activeBoss) totalEnemies += 4;

  // Ближайшая цель забега: следующая звезда, следующий босс, заряд SPLASH-полосы или личный рекорд
  let goalTarget = Infinity;
  if (runStarsClaimed < RUN_STAR_MILESTONES.length) {
    goalTarget = RUN_STAR_MILESTONES[runStarsClaimed].score;
  }
  const splashTargetScore = splashBarStartScore + Math.max(1, splashBarSpan / Math.max(0.25, player.splashChargeMult || 1)) - splashChargeExtra;
  if (splashTargetScore > score) goalTarget = Math.min(goalTarget, splashTargetScore);
  if (!activeBoss && nextBossScore > score) goalTarget = Math.min(goalTarget, nextBossScore);
  if (saveData.highScore > score) goalTarget = Math.min(goalTarget, saveData.highScore);
  const goalGap = goalTarget === Infinity ? Infinity : goalTarget - score;
  const nearGoal = goalGap > 0 && goalGap <= Math.max(24, goalTarget * 0.14);

  // Path Proximity по времени: ожидаемый темп набора очков против реального
  const expectedScore = (runElapsedMs / 1000) * 1.4;
  const behindPace = runElapsedMs > 35000 && score < expectedScore * 0.72;
  const inGrace = now < graceUntil;

  return {
    hpRatio,
    enemiesNear,
    totalEnemies,
    goalTarget,
    goalGap,
    nearGoal,
    behindPace,
    inGrace,
    drowning: hpRatio <= 0.32 && (enemiesNear >= 4 || totalEnemies >= 14),
    lowHp: hpRatio <= 0.48,
    bored: !inGrace && hpRatio >= 0.85 && now - lastDamageTime > 15000 && score >= 140
  };
}

// Окно всплеска урона: массовые каскады (сплэш/молнии/нова) повышают шанс мини-слота
function trackDamageEvent(amt) {
  recentDamageEvents.push({ t: performance.now(), amt });
  if (recentDamageEvents.length > 320) recentDamageEvents.splice(0, recentDamageEvents.length - 320);
}
function getBurstDamage(now, windowMs = 2500) {
  recentDamageEvents = recentDamageEvents.filter(e => now - e.t <= windowMs);
  let sum = 0;
  for (const e of recentDamageEvents) sum += e.amt;
  return sum;
}

function maybeTriggerKillSlot(isBoss = false) {
  if (gameOver || isLevelUpPaused || isPaused || pendingLevelUps > 0) return;
  if (miniSlot.active) return;
  const now = performance.now();
  recentKillTimestamps.push(now);
  // Храним убийства за последние 1.35 сек для отслеживания серий (3x / 5x)
  recentKillTimestamps = recentKillTimestamps.filter(t => now - t <= 1350);
  const streak = recentKillTimestamps.length;

  // Массовые убийства (3+ за 1.35 сек) заметно ускоряют зарядку SPLASH-полосы
  if (streak >= 3) {
    splashChargeExtra += 0.9 + streak * 0.25;
  }

  let chance = 0;
  if (isBoss) {
    chance = 0.45;
  } else if (streak >= 5) {
    chance = 0.11;
  } else if (streak >= 3) {
    chance = 0.06;
  } else {
    chance = 0.035; // Одиночные убийства — базовый капающий шанс
  }

  // Всплеск урона: выносишь много HP за короткое окно — слот подъезжает чаще.
  // Эталон = HP среднего врага текущего тира (тот же скейлинг, что при спавне)
  const diffMultRef = 1 + (score / 110) + Math.pow(score / 340, PHI * 0.95);
  const refHp = Math.max(2, 2 * diffMultRef);
  const burstRatio = getBurstDamage(now, 2500) / refHp;
  if (burstRatio >= 3) chance += 0.12;
  else if (burstRatio >= 2) chance += 0.07;
  else if (burstRatio >= 1.3) chance += 0.035;

  // Режиссёр: «чудо на последнем издыхании», подталкивание при отставании/у цели, бонус отыгрыша
  const mods = getDirectorMods(now);
  const clutch = !isBoss && mods.drowning && now - lastClutchTime > 42000;
  if (clutch) chance = Math.max(chance, 0.58);
  if (mods.nearGoal && mods.lowHp) chance *= 1.5;
  if (mods.behindPace) chance *= 1.35;
  if (now < nextRunBoostUntil) chance *= 1.8;

  if (Math.random() < chance) {
    recentKillTimestamps = [];
  recentDamageEvents = [];
    if (clutch) {
      clutchPending = true; // Следующая крутка этого слота — спасительная
      lastClutchTime = now;
    }
    triggerCombatMiniSlot();
  }
}

function makeCardInstance(baseItem, allowLockedUpgrade = true) {
  if (!baseItem) return null;
  if (baseItem.kind === "boost") {
    return { ...baseItem, isUpgradeCard: false, isLocked: false };
  }
  if (baseItem.kind === "buff") {
    // Пассивки: повторное выпадение — это upgrade (классовые показывают «UPGRADE» всегда)
    return { ...baseItem, isUpgradeCard: (player.buffs[baseItem.id] || 0) > 0, isLocked: false };
  }
  const hasWeapon = (player.weapons[baseItem.id] || 0) > 0;
  // Оружие: первый раз — карточка с описанием; повторно — та же иконка, но «UPGRADE!»
  return { ...baseItem, isUpgradeCard: hasWeapon, isLocked: false };
}

function rollSlotReelsOutcome(trigger, isPaidReroll = false) {
  // Классика жанра (Vampire Survivors): максимум 6 активных видов оружия за забег —
  // когда билд собран, барабаны прокачивают именно его и пассивки, а не всё подряд
  const ownedWeaponCount = Object.keys(player.weapons).filter(id => (player.weapons[id] || 0) > 0).length;
  const weaponsFull = ownedWeaponCount >= 6;
  const pool = UPGRADE_CATALOG.filter(u =>
    !(weaponsFull && u.kind === "weapon" && !(player.weapons[u.id] > 0)) &&
    !(u.id === "buff_shift" && (player.buffs.buff_shift || 0) >= 6)
  );
  // Слоты от убийств (НЕ лвлапные): выпадают только бустеры и общие пассивки
  const KILL_SLOT_POOL = ["boost_heal", "boost_shield", "boost_haste", "boost_crit", "buff_nitro"];
  const rollPool = trigger === "levelup" ? pool : pool.filter(u => KILL_SLOT_POOL.includes(u.id));
  const pickRandom = (excludeIds = []) => {
    const filtered = rollPool.filter(u => !excludeIds.includes(u.id));
    return filtered[Math.floor(Math.random() * filtered.length)] || rollPool[0];
  };

  // Режиссёр: сухая серия круток без ULTRA/SPLASH мягко растит шанс чуда (pity-таймер)
  const clutch = clutchPending && (trigger === "kill" || isPaidReroll);
  if (clutch) clutchPending = false;
  const pityBoost = Math.min(0.34, Math.max(0, drySpins - 4) * 0.055);

  const roll = Math.random();
  let ultraChance = 0.16;
  let pairChance = 0.52;
  if (isPaidReroll) {
    ultraChance = 0.24;
    pairChance = 0.56;
  } else if (trigger === "kill") {
    ultraChance = 0.14;
    pairChance = 0.46;
  }
  if (clutch) {
    ultraChance = 0.62; // Спасительный слот: ULTRA почти гарантирован
    pairChance = 0.30;
  } else {
    ultraChance = Math.min(0.85, ultraChance + pityBoost);
  }

  // Генерируем 3 цифры (1..9) для левых верхних кружков
  const dRoll = Math.random();
  let digits;
  let tripleDigitChance = 0.16 + (clutch ? 0.44 : pityBoost * 0.6);
  if (dRoll < tripleDigitChance) {
    const d = 1 + Math.floor(Math.random() * 9);
    digits = [d, d, d];
  } else if (dRoll < tripleDigitChance + 0.32) {
    const d1 = 1 + Math.floor(Math.random() * 9);
    let d2 = 1 + Math.floor(Math.random() * 9);
    if (d2 === d1) d2 = (d1 % 9) + 1;
    digits = [d1, d1, d1];
    digits[Math.floor(Math.random() * 3)] = d2;
  } else {
    const d1 = 1 + Math.floor(Math.random() * 9);
    const d2 = (d1 % 9) + 1;
    const d3 = ((d1 + 1) % 9) + 1;
    digits = [d1, d2, d3];
  }

  if (trigger === "levelup") {
    // Дота-билд: каждый левелап гарантированно предлагает атрибут. Атрибут класса корабля
    // весит 50% — классовая линия читается, но гибрид (сила на ловкаче) остаётся возможным
    const ATTR_IDS = ["buff_str", "buff_agi", "buff_int"];
    const shipDef = SHIPS.find(sh => sh.id === player.shipId) || SHIPS[0];
    const classAttr = shipDef.agi >= shipDef.str && shipDef.agi >= shipDef.int ? "agi" : shipDef.str >= shipDef.int ? "str" : "int";
    const attrId = Math.random() < 0.5 ? "buff_" + classAttr : ATTR_IDS[Math.floor(Math.random() * 3)];
    const a = makeCardInstance(rollPool.find(u => u.id === attrId) || UPGRADE_CATALOG.find(u => u.id === attrId), true);
    const b = makeCardInstance(pickRandom([a.id]), true);
    // Гарантируем, чтобы хотя бы одна карточка всегда была доступна для выбора
    const c = makeCardInstance(pickRandom([a.id, b.id]), !(a.isLocked && b.isLocked));
    // Атрибут ложится в случайную позицию — не всегда крайний слева
    const items = [a, b, c];
    const attrSlot = Math.floor(Math.random() * 3);
    items[0] = items[attrSlot];
    items[attrSlot] = a;
    return { items, digits, outcome: "manual", rewardItem: null };
  }

  if (roll < ultraChance) {
    // При спасительной крутке предпочитаем карточки зачистки экрана и выживания
    const CLUTCH_POOL = ["boost_heal", "boost_shield", "boost_crit", "buff_nitro", "buff_vamp"];
    const narrowed = clutch ? rollPool.filter(u => CLUTCH_POOL.includes(u.id)) : rollPool;
    const base = narrowed.length ? narrowed[Math.floor(Math.random() * narrowed.length)] : pickRandom();
    const win = makeCardInstance(base, true);
    return { items: [win, win, win], digits, outcome: "ultra", rewardItem: win };
  }
  if (roll < ultraChance + pairChance) {
    const win = makeCardInstance(pickRandom(), true);
    const other = makeCardInstance(pickRandom([win.id]), true);
    const oddIdx = Math.floor(Math.random() * 3);
    const items = [win, win, win];
    items[oddIdx] = other;
    return { items, digits, outcome: "pair", rewardItem: win };
  }

  const a = makeCardInstance(pickRandom(), true);
  const b = makeCardInstance(pickRandom([a.id]), true);
  const c = makeCardInstance(pickRandom([a.id, b.id]), true);
  return { items: [a, b, c], digits, outcome: "miss", rewardItem: null };
}

const SPIN_PALETTE = ["#facc15", "#e879f9", "#38bdf8", "#4ade80", "#fb923c", "#f43f5e"];

function setSlotColumnColor(index, colorHex, isPearl = false, isSelectable = false, isLocked = false) {
  const colEl = document.getElementById(`dmwCol${index}`);
  if (!colEl) return;
  colEl.classList.toggle("ultra-pearl", Boolean(isPearl));
  colEl.classList.toggle("selectable", Boolean(isSelectable && !isLocked));
  colEl.classList.toggle("locked-card", Boolean(isLocked));
  if (colorHex) {
    colEl.style.setProperty("--col-accent", colorHex);
  }
}

function updateSlotReelDOM(index, item, digit, extraClass = "", badgeClass = "") {
  const reelEl = document.getElementById(`slotReel${index}`);
  const iconEl = document.getElementById(`slotIcon${index}`);
  const nameEl = document.getElementById(`slotName${index}`);
  const descEl = document.getElementById(`slotDesc${index}`);
  const tagEl = document.getElementById(`slotTag${index}`);
  const kindEl = document.getElementById(`slotKind${index}`);
  if (!reelEl || !item) return;

  reelEl.className = `slot-reel ${extraClass}`.trim();
  if (iconEl) {
    setElIcon(iconEl, upgradeIconFile(item.id), item.icon, item.color);
    iconEl.style.color = item.isLocked ? "#64748b" : item.color;
  }
  if (nameEl) {
    nameEl.textContent = item.name;
  }
  if (descEl) {
    // Без лишних слов типа «НОВОЕ ОРУЖИЕ» или «НЕТ ОРУЖИЯ»:
    // Если выпало само оружие -> краткая подпись урона и сути (newDesc)
    // Если выпало улучшение -> краткий бонус (+1 сфера и т.д.)
    descEl.textContent = item.isUpgradeCard ? "UPGRADE!" : item.newDesc;
  }
  if (tagEl) {
    tagEl.className = `dmw-side-badge ${badgeClass}`.trim();
    tagEl.textContent = `${digit !== undefined ? digit : 7}`;
  }
  if (kindEl) {
    const attrInfo = ATTR_META[item.attr] || ATTR_META.agi;
    kindEl.className = `dmw-kind-badge ${attrInfo.cssClass}`;
    setElIcon(kindEl, ATTR_ICON_FILES[item.attr], attrInfo.icon);
    kindEl.title = attrInfo.label;
  }
}

function updateSlotLeverUI() {
  const coinsEl = document.getElementById("slotCoinsVal");
  const leverBtn = document.getElementById("slotLeverBtn");
  const costEl = document.getElementById("slotSpinCost");
  const cost = getSlotSpinCost();

  if (coinsEl) coinsEl.textContent = saveData.coins;
  if (costEl) costEl.textContent = `${cost}`;
  if (!leverBtn) return;

  if (slotState.trigger !== "levelup") {
    leverBtn.classList.add("hidden");
  } else {
    leverBtn.classList.remove("hidden");
    leverBtn.disabled = slotState.spinning || saveData.coins < cost;
  }
}


function skipSlotSpin() {
  if (!isLevelUpPaused || !slotState.spinning) return;
  const now = performance.now();
  slotState.stopTimes = [now, now, now];
  slotState.stopped = [true, true, true];
  for (let i = 0; i < 3; i++) {
    slotState.displayItems[i] = slotState.finalItems[i];
    slotState.displayDigits[i] = slotState.finalDigits[i];
  }
  resolveSlotSpinOutcome(now);
}

function startSlotSpin(isPaidReroll = false) {
  const skipBtn = document.getElementById("slotSkipBtn");
  if (skipBtn) skipBtn.style.display = "inline-flex";
  const now = performance.now();
  const rolled = rollSlotReelsOutcome(slotState.trigger, isPaidReroll);
  const isCalmLvlUp = slotState.trigger === "levelup";

  const t1 = Math.floor((1150 + Math.floor(Math.random() * 550)) / BASE_TEMPO);
  const t2 = t1 + Math.floor((550 + Math.floor(Math.random() * 650)) / BASE_TEMPO);
  const t3 = Math.max(Math.floor(2250 / BASE_TEMPO), t2 + Math.floor((650 + Math.floor(Math.random() * 850)) / BASE_TEMPO));

  const centerLast = Math.random() < 0.55;
  const stopTimes = centerLast
    ? [now + t1, now + t3, now + t2]
    : [now + t1, now + t2, now + t3];

  slotState.spinning = true;
  slotState.spinStart = now;
  slotState.stopTimes = stopTimes;
  slotState.stopped = [false, false, false];
  slotState.finalItems = rolled.items;
  slotState.finalDigits = rolled.digits;
  slotState.displayItems = [
    UPGRADE_CATALOG[Math.floor(Math.random() * UPGRADE_CATALOG.length)],
    UPGRADE_CATALOG[Math.floor(Math.random() * UPGRADE_CATALOG.length)],
    UPGRADE_CATALOG[Math.floor(Math.random() * UPGRADE_CATALOG.length)]
  ];
  slotState.displayDigits = [1 + (now % 9), 1 + ((now + 3) % 9), 1 + ((now + 6) % 9)];
  slotState.outcome = rolled.outcome;
  slotState.rewardItem = rolled.rewardItem;
  slotState.resolvedAt = 0;
  slotState.autoCloseAt = 0;

  const modalEl = document.getElementById("slotModal");
  if (modalEl) {
    modalEl.classList.remove("ultra-x-glow");
    modalEl.classList.toggle("lvlup-calm-mode", isCalmLvlUp);
  }

  const badgeEl = document.getElementById("levelUpBadge");
  if (badgeEl) {
    badgeEl.textContent = `LVL ${playerLevel}`;
  }

  const contBtn = document.getElementById("slotContinueBtn");
  if (contBtn) contBtn.classList.add("hidden");

  for (let i = 0; i < 3; i++) {
    const colColor = isCalmLvlUp ? "#64748b" : SPIN_PALETTE[i % SPIN_PALETTE.length];
    setSlotColumnColor(i, colColor, false, false, false);
    updateSlotReelDOM(i, slotState.displayItems[i], slotState.displayDigits[i], "spinning", "");
  }
  updateSlotLeverUI();
}

function openLevelUpModal(trigger = "levelup") {
  isLevelUpPaused = true;
  isPointerDown = false;
  player.targetX = player.x;
  player.targetY = player.y;
  pauseStartTime = performance.now();
  slotState.trigger = trigger;

  if (levelUpOverlay) {
    levelUpOverlay.classList.remove("hidden");
  }

  try {
    startSlotSpin(false);
  } catch (err) {
    console.error("LEVELUP_SPIN_RECOVERED:", err);
  }
}

function triggerSplashSuperStrike() {
  // SPLASH!-удар уничтожает всех обычных врагов на карте в течение 2.5–3 секунд (каскадом по мере волны),
  // оставляет весь их лут, но НЕ начисляет за них опыт (XP)
  for (let i = 0; i < enemies.length; i++) {
    const e = enemies[i];
    const dist = Math.hypot(e.x - player.x, e.y - player.y);
    // Таймер гибели от 18 до 155 кадров (~0.3с — 2.6с), чтобы насладиться каскадной зачисткой
    e.splashDoomTimer = Math.max(12, Math.min(155, Math.round(18 + (dist / 950) * 135 + Math.random() * 18)));
  }
  activeBeams.push({
    kind: "splash",
    x: player.x,
    y: player.y,
    maxR: 1350,
    life: 165,
    maxLife: 165
  });
  addFloatingText(player.x, player.y - 60, "SPLASH! X3", "#67e8f9");
}

// КД шифта по уровням: Lv.1 = 5.0с, затем шагами 1000/900/800/700/600/500 мс
// до Lv.7 (MAX) = 0.5с: 5.0 → 4.0 → 3.1 → 2.3 → 1.6 → 1.0 → 0.5
function getShiftCooldownForLevel(lvl) {
  if (lvl <= 0) return 5000;
  const red = (lvl - 1) * 1000 - Math.floor((lvl - 1) * (lvl - 2) / 2) * 100;
  return Math.max(500, 5000 - red);
}

// Классовые атрибуты пересчитываются от базовых статов корабля (дотавская связка):
// Сила -> HP/броня/урон сфер, Ловкость -> скорость/урон бластера/уворот,
// Интеллект -> урон вихря/скорость SPLASH-полосы/опыт
function applyClassAttributeBuffs() {
  const str = player.buffs.buff_str || 0;
  const agi = player.buffs.buff_agi || 0;
  const int = player.buffs.buff_int || 0;
  const prevMax = player.maxHp;
  player.maxHp = Math.round((player.baseMaxHp || player.maxHp) * (1 + 0.06 * str));
  if (player.maxHp > prevMax) player.hp = Math.min(player.maxHp, player.hp + (player.maxHp - prevMax));
  player.hp = Math.min(player.hp, player.maxHp);
  player.armor = Math.min(0.6, (player.baseArmor || 0) + 0.03 * str);
  player.speed = (player.baseSpeed || player.speed) * (1 + 0.05 * agi);
  player.dodgeChance = Math.min(0.4, 0.04 * agi);
  // Атрибут усиливает ВСЁ оружие своего класса — бонус не мёртв, если конкретного оружия нет
  player.attrDmgMult = { str: 1 + 0.12 * str, agi: 1 + 0.10 * agi, int: 1 + 0.12 * int };
  player.splashChargeMult = 1 + 0.15 * int;
  player.xpMult = (player.baseXpMult || 1.0) + 0.12 * int;
}

function applyUpgradeItem(item, levelsToGain = 1) {
  if (!item) return;
  for (let step = 0; step < levelsToGain; step++) {
    if (item.kind === "boost") {
      // Бустеры — мгновенный одноразовый эффект, уровень не хранится
      const bNow = performance.now();
      if (item.id === "boost_heal") {
        player.hp = Math.min(player.maxHp, player.hp + 20);
        addFloatingText(player.x, player.y - 30, "+20 HP", "#4ade80");
      } else if (item.id === "boost_shield") {
        player.shieldUntil = Math.max(bNow, player.shieldUntil || 0) + 4000;
        addFloatingText(player.x, player.y - 30, "ENERGY SHIELD!", "#60a5fa");
      } else if (item.id === "boost_haste") {
        player.overdriveUntil = Math.max(bNow, player.overdriveUntil || 0) + 4000;
        addFloatingText(player.x, player.y - 30, "OVERDRIVE!", "#38bdf8");
      } else if (item.id === "boost_crit") {
        player.critUntil = Math.max(bNow, player.critUntil || 0) + 4000;
        addFloatingText(player.x, player.y - 30, "CRIT STORM!", "#f87171");
      }
      playSfx("pickup_buff");
      continue;
    }
    if (item.kind === "weapon") {
      const prev = player.weapons[item.id] || 0;
      if (prev === 0) {
        player.weapons[item.id] = 1;
        weaponTimers[item.id] = 0;
      } else if (item.isUpgradeCard) {
        player.weapons[item.id] = prev + 1;
      } else {
        // Повторный выбор карточки самого оружия просто добавляет немного к урону
        player.dmgMult += 0.14;
      }
    } else {
      const prev = player.buffs[item.id] || 0;
      player.buffs[item.id] = prev + 1;

      if (item.id === "buff_str" || item.id === "buff_agi" || item.id === "buff_int") {
        applyClassAttributeBuffs();
      } else if (item.id === "buff_vamp") {
        // Вампиризм: крошечное лечение от всего наносимого урона, качается медленно
        player.lifesteal = (player.lifesteal || 0) + 0.005;
      } else if (item.id === "buff_nitro") {
        // Медленная прогрессия нитро: +12% к баку и +8% к скорости восстановления
        player.nitroMaxFuel = Math.round((player.nitroMaxFuel || 750) * 1.12);
        player.nitroRechargeMult = (player.nitroRechargeMult || 1.0) + 0.08;
        nitroFuel = Math.min(player.nitroMaxFuel, nitroFuel + 180);
      } else if (item.id === "buff_shift") {
        // Шифт открывается этой карточкой: Lv.1 = КД 5.0с, Lv.7 = 0.5с
        player.shiftCooldownMs = getShiftCooldownForLevel(prev + 1);
        player.shiftDistanceMult = (player.shiftDistanceMult || 1.0) + 0.06;
      }
    }
  }

  const newLvl = getUpgradeCurrentLevel(item.id);
  const prefix = levelsToGain > 1 ? "⚡ ULTRA X // " : "";
  const lvlSuffix = item.kind === "boost" ? "!" : ` LV.${newLvl}!`;
  upgradeBanner = { text: `${prefix}${item.name.toUpperCase()}${lvlSuffix}`, timer: 190 };
}

function resolveSlotSpinOutcome(now) {
  const skipBtn = document.getElementById("slotSkipBtn");
  if (skipBtn) skipBtn.style.display = "none";
  slotState.spinning = false;
  slotState.resolvedAt = now;
  // «Мимо» закрывается само быстро, пара/ультра — чуть дольше: не рвём темп боя кликом
  slotState.autoCloseAt = slotState.outcome === "manual" ? 0 : now + (slotState.outcome === "miss" ? 1400 : 2300);

  const modalEl = document.getElementById("slotModal");
  const badgeEl = document.getElementById("levelUpBadge");
  const contBtn = document.getElementById("slotContinueBtn");
  const item = slotState.rewardItem;
  const digits = slotState.finalDigits || [7, 3, 5];

  // Проверяем комбо цифр (2 одинаковые = +XP, 3 одинаковые = +XP и SPLASH! супер-удар)
  const d0 = digits[0], d1 = digits[1], d2 = digits[2];
  const isDigitTriple = d0 === d1 && d1 === d2;
  const isDigitPair = !isDigitTriple && (d0 === d1 || d1 === d2 || d0 === d2);
  const matchedDigit = d0 === d1 ? d0 : d1 === d2 ? d1 : d0 === d2 ? d0 : -1;

  if (isDigitTriple) {
    addPlayerXp(3.5, false);
    pendingSplashStrike = true;
  } else if (isDigitPair) {
    addPlayerXp(1.6, false);
  }

  // Pity-таймер: ULTRA или тройные цифры сбрасывают «засуху», промахи её наращивают
  if (slotState.outcome === "ultra" || isDigitTriple) {
    drySpins = 0;
    graceUntil = now + 6500; // Подушка эйфории Candy Crush: 6.5 сек после чуда спавн мягче
    playSfx("slot_ultra");
  } else {
    drySpins++;
  }

  const getBadgeComboClass = (idx) => {
    if (isDigitTriple) return "badge-combo-3";
    if (isDigitPair && digits[idx] === matchedDigit) return "badge-combo-2";
    return "";
  };

  // На LVL UP спокойный дизайн и ручной выбор любой доступной карточки (серые недоступны)
  if (slotState.trigger === "levelup") {
    if (badgeEl) {
      badgeEl.textContent = isDigitTriple ? `SPLASH! X3 • LVL ${playerLevel}` : `LVL ${playerLevel}`;
    }
    for (let i = 0; i < 3; i++) {
      const slotItem = slotState.finalItems[i];
      const locked = Boolean(slotItem.isLocked);
      setSlotColumnColor(i, locked ? "#475569" : slotItem.color, false, !locked, locked);
      updateSlotReelDOM(i, slotItem, digits[i], locked ? "dimmed" : "", getBadgeComboClass(i));
    }
    if (contBtn) contBtn.classList.add("hidden");
    updateSlotLeverUI();
    return;
  }

  // Для случайных окон от убийств (trigger === "kill"): если выпало улучшение отсутствующего оружия — оно серое и не срабатывает
  const itemLocked = Boolean(item && item.isLocked);
  if (slotState.outcome === "ultra" && item && !itemLocked) {
    applyUpgradeItem(item, 2);
    if (modalEl) modalEl.classList.add("ultra-x-glow");
    if (badgeEl) badgeEl.textContent = isDigitTriple ? "ULTRA X + SPLASH!" : "ULTRA X!";
    for (let i = 0; i < 3; i++) {
      setSlotColumnColor(i, item.color, true, false, false);
      updateSlotReelDOM(i, slotState.finalItems[i], digits[i], "ultra-matched", getBadgeComboClass(i));
    }
  } else if (slotState.outcome === "pair" && item && !itemLocked) {
    applyUpgradeItem(item, 1);
    if (badgeEl) badgeEl.textContent = isDigitTriple ? "SPLASH! + BOOST" : "BOOST!";
    for (let i = 0; i < 3; i++) {
      const isMatch = slotState.finalItems[i].id === item.id;
      const locked = Boolean(slotState.finalItems[i].isLocked);
      setSlotColumnColor(i, isMatch ? item.color : "#475569", false, false, locked);
      updateSlotReelDOM(i, slotState.finalItems[i], digits[i], isMatch ? "matched" : "dimmed", getBadgeComboClass(i));
    }
  } else {
    if (badgeEl) {
      badgeEl.textContent = isDigitTriple ? "SPLASH! X3" : isDigitPair ? "+XP" : `LVL ${playerLevel}`;
    }
    for (let i = 0; i < 3; i++) {
      const locked = Boolean(slotState.finalItems[i].isLocked);
      setSlotColumnColor(i, "#475569", false, false, locked);
      updateSlotReelDOM(i, slotState.finalItems[i], digits[i], "dimmed", getBadgeComboClass(i));
    }
  }

  if (contBtn) contBtn.classList.remove("hidden");
  updateSlotLeverUI();
}

// ============================================================================
// БОЕВОЙ МИНИ-СЛОТ (kill-слоты): крутится в реальном времени вверху справа,
// НЕ останавливая игру. Промах — сереет и уезжает; выигрыш — оставляет одну иконку.
// ============================================================================
let miniSlot = {
  active: false,
  spinning: false,
  slideOut: false,
  stopTimes: [0, 0, 0],
  stopped: [false, false, false],
  finalItems: [null, null, null],
  finalDigits: [1, 1, 1],
  outcome: "miss",
  rewardItem: null,
  hideAt: 0,
  killAt: 0
};

const MINI_KILL_IDS = ["boost_heal", "boost_shield", "boost_haste", "boost_crit", "buff_nitro"];
let miniCyclePoolCache = null;
function getMiniCyclePool() {
  if (!miniCyclePoolCache) {
    miniCyclePoolCache = UPGRADE_CATALOG.filter(u => MINI_KILL_IDS.includes(u.id));
  }
  return miniCyclePoolCache;
}

function updateMiniReelDOM(i, item, digit) {
  const col = document.getElementById("miniCol" + i);
  const dEl = document.getElementById("miniDigit" + i);
  const iEl = document.getElementById("miniIcon" + i);
  const nEl = document.getElementById("miniName" + i);
  if (!col || !item) return;
  if (dEl) dEl.textContent = digit;
  setElIcon(iEl, upgradeIconFile(item.id), item.icon, item.color, 44);
  if (nEl) nEl.textContent = item.name;
  col.style.setProperty("--mc", item.color || "#38e0ff");
}

function triggerCombatMiniSlot() {
  if (miniSlot.active || gameOver) return;
  const rolled = rollSlotReelsOutcome("kill", false);
  const now = performance.now();
  miniSlot.active = true;
  miniSlot.spinning = true;
  miniSlot.slideOut = false;
  // Вращение длится от 4 до 6 секунд (каскадная остановка: ~4.0с, ~4.8с, ~5.6с)
  const t1 = 3800 + Math.floor(Math.random() * 500);
  const t2 = t1 + 750 + Math.floor(Math.random() * 400);
  const t3 = t2 + 800 + Math.floor(Math.random() * 450);
  miniSlot.stopTimes = [now + t1, now + t2, now + t3];
  miniSlot.stopped = [false, false, false];
  miniSlot.finalItems = rolled.items;
  miniSlot.finalDigits = rolled.digits;
  miniSlot.outcome = rolled.outcome;
  miniSlot.rewardItem = rolled.rewardItem;
  miniSlot.hideAt = 0;
  miniSlot.killAt = 0;

  const el = document.getElementById("combatMiniSlot");
  if (!el) return;
  el.classList.remove("mini-slot-hidden", "mini-miss");
  const reelsRow = document.getElementById("miniReelsRow");
  const winBox = document.getElementById("miniSlotWin");
  if (reelsRow) reelsRow.classList.remove("hidden");
  if (winBox) winBox.classList.add("hidden");

  const pool = getMiniCyclePool();
  for (let i = 0; i < 3; i++) {
    updateMiniReelDOM(i, pool[Math.floor(Math.random() * pool.length)], 1 + Math.floor(Math.random() * 9));
  }
  playSfx("slot_tick");
}

function resolveMiniSlotOutcome(now) {
  miniSlot.spinning = false;
  const item = miniSlot.rewardItem;
  const digits = miniSlot.finalDigits;
  const d0 = digits[0], d1 = digits[1], d2 = digits[2];
  const isDigitTriple = d0 === d1 && d1 === d2;
  const isDigitPair = !isDigitTriple && (d0 === d1 || d1 === d2 || d0 === d2);

  // Цифры: пара = +XP и +заряд сплэш-шкалы; тройная (ULTRA X) = +XP и SPLASH-удар
  // 2-й звезды по всей карте (форс-вызов, не тратит накопленный заряд шкалы)
  if (isDigitTriple) {
    addPlayerXp(3.5, false);
    triggerMidSplash(now, true);
  } else if (isDigitPair) {
    addPlayerXp(1.6, false);
    splashChargeExtra += 12;
  }

  // Pity-таймер и подушка эйфории — та же механика режиссёра
  if (miniSlot.outcome === "ultra" || isDigitTriple) {
    drySpins = 0;
    graceUntil = now + 6500;
    playSfx("slot_ultra");
  } else {
    drySpins++;
  }

  const itemWin = (miniSlot.outcome === "ultra" || miniSlot.outcome === "pair") && item;
  const digitOnlyWin = !itemWin && (isDigitTriple || isDigitPair);
  const el = document.getElementById("combatMiniSlot");

  if (!itemWin && !digitOnlyWin) {
    // Чистый промах: виджет сереет, короткая пауза на осознание — и уезжает
    if (el) el.classList.add("mini-miss");
    miniSlot.hideAt = now + 950;
    return;
  }

  // Выигрыш: барабаны схлопываются, остаётся одна иконка выпавшего
  const reelsRow = document.getElementById("miniReelsRow");
  const winBox = document.getElementById("miniSlotWin");
  const winIcon = document.getElementById("miniWinIcon");
  const winName = document.getElementById("miniWinName");
  const winSub = document.getElementById("miniWinSub");

  if (itemWin) {
    const lvls = miniSlot.outcome === "ultra" ? 2 : 1;
    applyUpgradeItem(item, lvls);
    setElIcon(winIcon, upgradeIconFile(item.id), item.icon, item.color, 64);
    if (winName) winName.textContent = item.name;
    if (winSub) {
      winSub.textContent = miniSlot.outcome === "ultra" ? "ULTRA X2!" : (item.kind === "boost" ? item.newDesc : "+1 уровень");
    }
  } else {
    // Совпали только цифры (предметной комбинации нет)
    if (winIcon) { winIcon.textContent = isDigitTriple ? "✺" : "✦"; winIcon.style.color = "#fde047"; }
    if (winName) winName.textContent = isDigitTriple ? "SPLASH!" : "+XP";
    if (winSub) winSub.textContent = isDigitTriple ? "супер-удар заряжен" : "немного опыта";
  }
  if (reelsRow) reelsRow.classList.add("hidden");
  if (winBox) winBox.classList.remove("hidden");
  miniSlot.hideAt = now + 2600; // Держим результат дольше для сочности!
}

function updateCombatMiniSlot(now) {
  if (!miniSlot.active) return;
  const el = document.getElementById("combatMiniSlot");
  if (!el) { miniSlot.active = false; return; }

  if (miniSlot.spinning) {
    let allStopped = true;
    const pool = getMiniCyclePool();
    for (let i = 0; i < 3; i++) {
      if (!miniSlot.stopped[i]) {
        if (now >= miniSlot.stopTimes[i]) {
          miniSlot.stopped[i] = true;
          updateMiniReelDOM(i, miniSlot.finalItems[i], miniSlot.finalDigits[i]);
          playSfx("slot_tick");
        } else {
          allStopped = false;
          // Быстрое мелькание предметов и цифр во время крутки
          const stepMs = 90;
          if (Math.floor(now / stepMs) !== Math.floor((now - 16) / stepMs)) {
            updateMiniReelDOM(i, pool[Math.floor(Math.random() * pool.length)], 1 + Math.floor(Math.random() * 9));
          }
        }
      }
    }
    if (allStopped) resolveMiniSlotOutcome(now);
    return;
  }

  // Исход показан: ждём момента ухода, затем полное скрытие после анимации сдвига
  if (miniSlot.hideAt && now >= miniSlot.hideAt && !miniSlot.slideOut) {
    miniSlot.slideOut = true;
    el.classList.add("mini-slot-hidden");
    miniSlot.killAt = now + 460;
  }
  if (miniSlot.killAt && now >= miniSlot.killAt) {
    miniSlot.active = false;
    miniSlot.slideOut = false;
    miniSlot.killAt = 0;
    miniSlot.hideAt = 0;
  }
}

function updateSlotMachine(now) {
  // Авто-закрытие не-выборных исходов (мимо/пара/ультра)
  if (isLevelUpPaused && !slotState.spinning && slotState.autoCloseAt && now >= slotState.autoCloseAt) {
    slotState.autoCloseAt = 0;
    closeSlotModal();
    return;
  }
  if (!isLevelUpPaused || !slotState.spinning) return;
  const isCalmLvlUp = slotState.trigger === "levelup";

  let allStopped = true;
  for (let i = 0; i < 3; i++) {
    if (!slotState.stopped[i]) {
      if (now >= slotState.stopTimes[i]) {
        slotState.stopped[i] = true;
        const fin = slotState.finalItems[i];
        slotState.displayItems[i] = fin;
        slotState.displayDigits[i] = slotState.finalDigits[i];
        setSlotColumnColor(i, fin.isLocked ? "#475569" : fin.color, false, false, Boolean(fin.isLocked));
        updateSlotReelDOM(i, fin, slotState.finalDigits[i], fin.isLocked ? "dimmed" : "", "");
      } else {
        allStopped = false;
        const timeLeft = slotState.stopTimes[i] - now;
        const stepMs = timeLeft < 680 ? 170 : timeLeft < 1430 ? 120 : 80;
        if (Math.floor(now / stepMs) !== Math.floor((now - 16) / stepMs)) {
          const rnd = UPGRADE_CATALOG[Math.floor(Math.random() * UPGRADE_CATALOG.length)];
          const rndDigit = 1 + Math.floor(Math.random() * 9);
          slotState.displayItems[i] = rnd;
          slotState.displayDigits[i] = rndDigit;
          const colorIdx = (Math.floor(now / stepMs) + i * 2) % SPIN_PALETTE.length;
          setSlotColumnColor(i, isCalmLvlUp ? "#64748b" : SPIN_PALETTE[colorIdx], false, false, false);
          updateSlotReelDOM(i, rnd, rndDigit, "spinning", "");
          if (i === 1) playSfx("slot_tick");
        }
      }
    }
  }
  if (allStopped) {
    resolveSlotSpinOutcome(now);
  }
}

function pullSlotLever() {
  if (!isLevelUpPaused || slotState.spinning || slotState.trigger !== "levelup") return;
  const cost = getSlotSpinCost();
  if (saveData.coins < cost) return;

  saveData.coins -= cost;
  sessionSlotSpins++;
  saveProgress();

  const leverBtn = document.getElementById("slotLeverBtn");
  if (leverBtn) {
    leverBtn.classList.add("pulled");
    setTimeout(() => leverBtn.classList.remove("pulled"), 260);
  }

  startSlotSpin(true);
}

function closeSlotModal() {
  if (!isLevelUpPaused) return;
  if (slotState.spinning) return;

  const now = performance.now();
  const pausedFor = Math.max(0, now - pauseStartTime);
  shiftGameTimers(pausedFor);

  if (slotState.trigger === "levelup") {
    pendingLevelUps = Math.max(0, pendingLevelUps - 1);
  }

  if (pendingSplashStrike) {
    pendingSplashStrike = false;
    triggerSplashSuperStrike();
  }

  if (pendingLevelUps > 0) {
    openLevelUpModal("levelup");
  } else {
    isPointerDown = false;
    player.targetX = player.x;
    player.targetY = player.y;
    isLevelUpPaused = false;
    if (levelUpOverlay) levelUpOverlay.classList.add("hidden");
  }
}

// Выбор одной из 3 карточек кликом при LVL UP (серую недоступную выбрать нельзя)
function selectUpgradeChoice(index) {
  if (!isLevelUpPaused || slotState.spinning) return;
  if (slotState.trigger === "levelup") {
    let chosen = slotState.finalItems[index];
    if (!chosen || chosen.isLocked) return;
    applyUpgradeItem(chosen, 1);
    closeSlotModal();
  }
}

// ============================================================================
// 8. БОЕВАЯ ЛОГИКА: 12 ВИДОВ АТАК И СПАВН ВРАГОВ / БОССОВ
// ============================================================================
function getRandomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function normalizeAngleDiff(diff) {
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

function findNearestEnemy(fromX = player.x, fromY = player.y, excludeSet = null) {
  let nearest = null;
  let bestDist = Infinity;
  for (let i = 0; i < enemies.length; i++) {
    const e = enemies[i];
    if (excludeSet && excludeSet.has(e)) continue;
    const d = Math.hypot(e.x - fromX, e.y - fromY);
    if (d < bestDist) {
      bestDist = d;
      nearest = e;
    }
  }
  return nearest;
}

function findHighestHpEnemy() {
  let best = null;
  let bestScore = -1;
  for (let i = 0; i < enemies.length; i++) {
    const e = enemies[i];
    const weight = (e.isBoss ? 10000 : 0) + e.health;
    if (weight > bestScore) {
      bestScore = weight;
      best = e;
    }
  }
  return best;
}

function addFloatingText(x, y, text, color = "#ffffff", size = 30) {
  floatingTexts.push({ x, y, text, color, life: 90, maxLife: 90, size });
}

function spawnParticles(x, y, color, count = 10) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const spd = 2 + Math.random() * 5;
    particles.push({
      x,
      y,
      vx: Math.cos(a) * spd,
      vy: Math.sin(a) * spd,
      size: 4 + Math.random() * 5,
      color,
      life: 24 + Math.floor(Math.random() * 14)
    });
  }
  // Жёсткий потолок: при массовых зачистках не плодим тысячи частиц
  if (particles.length > 220) particles.splice(0, particles.length - 220);
}

// Вампиризм: копит крошечные доли лечения от урона и выдаёт целые HP,
// когда накопится >= 1 — маленький, но заметный на длинной дистанции регресс
function applyLifestealHeal(amount) {
  const rate = player.lifesteal || 0;
  if (rate <= 0 || amount <= 0 || player.hp >= player.maxHp) return;
  player.lifestealPool = Math.min(50, (player.lifestealPool || 0) + amount * rate);
  const heal = Math.floor(player.lifestealPool);
  if (heal > 0) {
    player.lifestealPool -= heal;
    player.hp = Math.min(player.maxHp, player.hp + heal);
  }
}

function dealDamageToEnemy(enemy, dmg, hitColor = "#fde047", attr = null) {
  let finalDmg = dmg;
  if (attr && player.attrDmgMult) finalDmg *= player.attrDmgMult[attr] || 1;
  // Криты существуют только пока горит окно CRIT STORM — шанс высокий (60%)
  const critActive = performance.now() < (player.critUntil || 0);
  const isCrit = critActive && Math.random() < 0.6;
  if (isCrit) {
    finalDmg *= 2.0;
    hitColor = "#f87171";
  }
  enemy.health -= finalDmg;
  trackDamageEvent(finalDmg);
  if (isCrit) {
    addFloatingText(enemy.x, enemy.y - 30, "" + Math.round(finalDmg), "#ef4444", 38);
  }
  applyLifestealHeal(finalDmg);
  spawnParticles(enemy.x, enemy.y, hitColor, 3);
  playSfx("hit");
}

function getComboMult() {
  for (const t of COMBO_TIERS) {
    if (comboStreak >= t.kills) return t.mult;
  }
  return 1;
}

function getSplashBarRatio() {
  const effSpan = Math.max(1, splashBarSpan / Math.max(0.25, player.splashChargeMult || 1));
  return Math.min(1, Math.max(0, (score - splashBarStartScore + splashChargeExtra) / effSpan));
}

function triggerMidSplash(now = performance.now(), force = false) {
  const ratio = getSplashBarRatio();
  if (!force && (ratio < MID_SPLASH_RATIO || ratio >= 1)) return false;
  if (!force) {
    splashBarStartScore = score;
    splashChargeExtra = 0;
  }

  playSfx("splash_bar");
  screenShakeUntil = now + 1150; // Медленная гидро-встряска экрана ~1.15 сек
  screenShakeAmp = 14;
  graceUntil = Math.max(graceUntil, now + 5500);

  activeBeams.push({
    kind: "splash",
    x: player.x,
    y: player.y,
    maxR: 1350,
    life: 110,
    maxLife: 110
  });
  addFloatingText(player.x, player.y - 75, "SPLASH! -5/8 HP", "#67e8f9");

  // Отнимаем ровно 5/8 максимального HP у всех врагов на экране
  for (let i = 0; i < enemies.length; i++) {
    const e = enemies[i];
    if (e.type === "comet") continue;
    const cut = e.maxHealth * (5 / 8);
    e.health -= cut;
    trackDamageEvent(cut);
    // Вампиризм от сплэш-урона сильно приглушён (бьёт сразу по всей карте)
    applyLifestealHeal(cut * 0.3);
    spawnParticles(e.x, e.y, "#67e8f9", 7);
    spawnParticles(e.x, e.y, "#f472b6", 6);
  }
  checkAndHandleDeadEnemies();
  return true;
}

// BUMP SPLASH! — полная шкала (100%): импульсная волна расталкивает врагов
// и наносит урон, равный HP глазастика (2), всем задетым врагам
function triggerFullBumpSplash(now = performance.now()) {
  if (getSplashBarRatio() < 1) return false;
  splashBarStartScore = score;
  splashChargeExtra = 0;
  splashBarSpan = Math.min(188, Math.round(splashBarSpan * 1.35));

  playSfx("splash_bar");
  playSfx("slot_ultra");
  screenShakeUntil = now + 1150;
  screenShakeAmp = 14;
  graceUntil = Math.max(graceUntil, now + 5500);

  activeBeams.push({
    kind: "splash",
    x: player.x,
    y: player.y,
    maxR: 780,
    life: 70,
    maxLife: 70
  });
  addFloatingText(player.x, player.y - 75, "BUMP SPLASH!", "#fde047");

  applyBumpPush(780, 15);

  for (let i = 0; i < enemies.length; i++) {
    const e = enemies[i];
    if (e.type === "comet" || e.kbT === undefined || e.kbT <= 0) continue;
    e.health -= 2;
    trackDamageEvent(2);
    applyLifestealHeal(0.6);
    spawnParticles(e.x, e.y, "#fde047", 6);
  }
  checkAndHandleDeadEnemies();
  return true;
}

// Импульсная волна: задаёт врагам затухающую скорость от центра взрыва (kbT в секундах)
function applyBumpPush(radius, power) {
  for (const e of enemies) {
    if (e.type === "comet") continue;
    const dx = e.x - player.x, dy = e.y - player.y;
    const d = Math.hypot(dx, dy);
    if (d > radius + e.size) continue;
    const falloff = 1 - Math.min(0.65, (d / (radius + e.size)) * 0.5);
    const bossResist = e.isBoss ? 0.12 : 1; // боссы почти не отлетают
    const nx = d > 1 ? dx / d : 0, ny = d > 1 ? dy / d : -1;
    e.kbVx = nx * power * falloff * bossResist;
    e.kbVy = ny * power * falloff * bossResist;
    e.kbT = 0.5;
    spawnParticles(e.x, e.y, "#38bdf8", 3);
  }
}

// BUMP! — ступень первой звезды (~24% шкалы): только расталкивает, без урона
function triggerBumpWave(now = performance.now()) {
  const ratio = getSplashBarRatio();
  if (ratio < BUMP_STAGE_RATIO || ratio >= MID_SPLASH_RATIO) return false;
  splashBarStartScore = score;
  splashChargeExtra = 0;

  playSfx("splash_bar");
  screenShakeUntil = now + 420;
  screenShakeAmp = 6;

  activeBeams.push({
    kind: "splash",
    x: player.x,
    y: player.y,
    maxR: 650,
    life: 55,
    maxLife: 55
  });
  addFloatingText(player.x, player.y - 70, "BUMP!", "#38bdf8");
  applyBumpPush(650, 13);

  const R = 560;
  for (const e of enemies) {
    if (e.type === "comet") continue;
    if (Math.hypot(e.x - player.x, e.y - player.y) <= R + e.size) {
      const cut = e.maxHealth * (e.isBoss ? 0.125 : 0.25);
      e.health -= cut;
      trackDamageEvent(cut);
      applyLifestealHeal(cut * 0.3);
      spawnParticles(e.x, e.y, "#38bdf8", 5);
    }
  }
  checkAndHandleDeadEnemies();
  return true;
}

function checkRunStarMilestones() {
  if (runStarsClaimed >= RUN_STAR_MILESTONES.length) return;
  const st = RUN_STAR_MILESTONES[runStarsClaimed];
  if (score < st.score) return;
  runStarsClaimed++;
  runCoins += st.bonus;
  saveData.coins += st.bonus;
  playSfx("pickup_star");
  addFloatingText(player.x, player.y - 70, `★ +${st.bonus}`, "#f472b6");
  spawnParticles(player.x, player.y - 30, "#fde047", 10);
  spawnParticles(player.x, player.y - 30, "#f472b6", 10);
}

function checkAndHandleDeadEnemies() {
  for (let i = enemies.length - 1; i >= 0; i--) {
    const enemy = enemies[i];
    if (enemy.health <= 0) {
      const wasBoss = Boolean(enemy.isBoss);
      spawnParticles(enemy.x, enemy.y, wasBoss ? "#f43f5e" : "#fb923c", wasBoss ? 36 : 12);
      spawnEnemyDrops(enemy);
      score += Math.round((enemy.scoreValue || 1) * comboMult);
      if (!wasBoss) {
        comboStreak++;
        comboExpireAt = performance.now() + 3200;
        comboMult = getComboMult();
      }
      const xpGain = wasBoss ? 14 : (enemy.xpValue !== undefined ? enemy.xpValue : (enemy.scoreValue || 1));

      if (wasBoss) {
        activeBoss = null;
        if (bossCounter === 1) { nextBossScore = Math.max(score + 2200, 5200); nextBossTimeMs = runElapsedMs + 300000; } else if (bossCounter === 2) { nextBossScore = Math.max(score + 2800, 8500); nextBossTimeMs = runElapsedMs + 320000; } else { nextBossScore = score + 3500; nextBossTimeMs = runElapsedMs + 360000; }
        addFloatingText(enemy.x, enemy.y, "BOSS DOWN!", "#fde047");
        // Если это был босс с клонами — все его иллюзии рассыпаются вместе с ним
        for (let k = enemies.length - 1; k >= 0; k--) {
          if (k !== i && enemies[k] && enemies[k].isBossClone) {
            spawnParticles(enemies[k].x, enemies[k].y, "#67e8f9", 10);
            enemies.splice(k, 1);
            if (k < i) i--;
          }
        }
      }
      enemies.splice(i, 1);
      addPlayerXp(xpGain);
      maybeTriggerKillSlot(wasBoss);
    }
  }
}

function updatePlayerWeapons(now) {
  const nearest = findNearestEnemy();
  const isOverdrive = now < player.overdriveUntil;
  const totalHaste = player.hasteMult * BASE_TEMPO * (isOverdrive ? 1.6 : 1.0);
  const baseDmg = player.damage * player.dmgMult;

  // 1. АВТО-БЛАСТЕР (blaster)
  if (player.weapons.blaster && nearest) {
    const lvl = player.weapons.blaster;
    // 1 ур. — выстрел раз в ~2 сек, с каждым уровнем быстрее, потолок ~0.3 сек
    const cd = Math.max(300, 1850 * Math.pow(0.78, lvl - 1)) / totalHaste;
    if (now - (weaponTimers.blaster || 0) >= cd) {
      weaponTimers.blaster = now;
      playSfx("shoot");
      const aimAngle = Math.atan2(nearest.y - player.y, nearest.x - player.x) + (Math.random() - 0.5) * 0.05;
      // Пуля бластера на 1 ур. снимает ~1/2 HP глазастика (2 попадания на слабого врага)
      const dmg = baseDmg * (1 + (lvl - 1) * 0.3);
      for (let i = 0; i < 1; i++) {
        const offset = 0;
        bullets.push({
          x: player.x,
          y: player.y,
          size: 9,
          speed: 5.0 + Math.min(1.4, lvl * 0.15),
          angle: aimAngle + offset,
          pierceCount: lvl >= 5 ? 2 : 1,
          damage: dmg,
          attr: "agi",
          color: null
        });
      }
    }
  }

  // 2. ОРБИТАЛЬНЫЕ СФЕРЫ (orbitals) — постоянное вращение и контактный урон
  if (player.weapons.orbitals) {
    const lvl = player.weapons.orbitals;
    const orbCount = Math.min(7, lvl); // 1 ур. = одна сфера
    const orbRadius = 115;
    const rotSpeed = 0.0028 + lvl * 0.00035;
    // Сфера такой силы, что самый слабый враг гибнет за ~3 удара
    const orbDmg = baseDmg * (0.45 + (lvl - 1) * 0.22);

    for (let k = 0; k < orbCount; k++) {
      const a = now * rotSpeed + (Math.PI * 2 * k) / orbCount;
      const ox = player.x + Math.cos(a) * orbRadius;
      const oy = player.y + Math.sin(a) * orbRadius;

      for (let i = 0; i < enemies.length; i++) {
        const e = enemies[i];
        if (Math.hypot(e.x - ox, e.y - oy) < e.size + 18) {
          if (!e.lastOrbHit || now - e.lastOrbHit >= 360) {
            e.lastOrbHit = now;
            dealDamageToEnemy(e, orbDmg, "#c084fc", "str");
          }
        }
      }
    }
  }

  // 3. КОРМОВОЙ ИМПУЛЬС (rear_cannon)
  if (player.weapons.rear_cannon) {
    const lvl = player.weapons.rear_cannon;
    const cd = (920 * Math.pow(0.9, lvl - 1)) / totalHaste;
    if (now - (weaponTimers.rear_cannon || 0) >= cd) {
      weaponTimers.rear_cannon = now;
      const backAngle = player.angle; // Противоположно носу (нос = player.angle + Math.PI)
      const rays = lvl >= 3 ? [-0.09, 0.09] : [0];
      const dmg = baseDmg * (0.55 + (lvl - 1) * 0.35);
      for (const off of rays) {
        bullets.push({
          x: player.x,
          y: player.y,
          size: 11,
          speed: 5.4,
          angle: backAngle + off,
          pierceCount: 2 + Math.floor(lvl / 2),
          damage: dmg,
          attr: "agi",
          color: "#fb923c"
        });
      }
    }
  }

  // 4. КРЫЛАТЫЕ РАКЕТЫ (missiles) — строго 1 ракета каждые 2 секунды
  if (player.weapons.missiles && enemies.length > 0) {
    const lvl = player.weapons.missiles;
    const cd = 2000 / totalHaste;
    if (now - (weaponTimers.missiles || 0) >= cd) {
      weaponTimers.missiles = now;
      const dmg = baseDmg * (0.55 + (lvl - 1) * 0.65);
      const startAngle = player.angle + Math.PI + (Math.random() - 0.5) * 0.4;
      missiles.push({
        x: player.x,
        y: player.y,
        angle: startAngle,
        speed: 4.2,
        turnRate: 0.06,
        size: 10,
        damage: dmg,
        aoeRadius: 85 + lvl * 12,
        life: 240
      });
    }
  }

  // 5. КОЛЬЦО СВЕРХНОВОЙ (nova)
  if (player.weapons.nova) {
    const lvl = player.weapons.nova;
    const cd = (2300 * Math.pow(0.91, lvl - 1)) / totalHaste;
    if (now - (weaponTimers.nova || 0) >= cd) {
      weaponTimers.nova = now;
      const count = 6 + lvl * 2;
      const dmg = baseDmg * (0.5 + (lvl - 1) * 0.28);
      for (let i = 0; i < count; i++) {
        const a = (Math.PI * 2 * i) / count;
        bullets.push({
          x: player.x,
          y: player.y,
          size: 8,
          speed: 4.5,
          angle: a,
          pierceCount: 1 + Math.floor(lvl / 3),
          damage: dmg,
          attr: "int",
          color: "#fde047"
        });
      }
    }
  }

  // 6. ЦЕПНАЯ МОЛНИЯ (lightning)
  if (player.weapons.lightning && nearest) {
    const lvl = player.weapons.lightning;
    const cd = (1550 * Math.pow(0.9, lvl - 1)) / totalHaste;
    if (now - (weaponTimers.lightning || 0) >= cd) {
      weaponTimers.lightning = now;
      const bounces = 2 + lvl;
      const dmg = baseDmg * (0.5 + (lvl - 1) * 0.35);
      const hitSet = new Set();
      const points = [{ x: player.x, y: player.y }];
      let curX = player.x;
      let curY = player.y;

      for (let b = 0; b < bounces; b++) {
        const target = findNearestEnemy(curX, curY, hitSet);
        if (!target) break;
        const dist = Math.hypot(target.x - curX, target.y - curY);
        if (b > 0 && dist > 320) break;
        hitSet.add(target);
        points.push({ x: target.x, y: target.y });
        dealDamageToEnemy(target, dmg, "#60a5fa", "int");
        curX = target.x;
        curY = target.y;
      }

      if (points.length > 1) {
        activeBeams.push({ kind: "lightning", points, life: 24, maxLife: 24 });
      }
    }
  }

  // 7. КОСМИЧЕСКИЕ МИНЫ (mines)
  if (player.weapons.mines) {
    const lvl = player.weapons.mines;
    // Старт редко (~4 сек), с прокачкой всё быстрее
    const cd = (3900 * Math.pow(0.9, lvl - 1)) / totalHaste;
    if (now - (weaponTimers.mines || 0) >= cd) {
      weaponTimers.mines = now;
      mines.push({
        x: player.x,
        y: player.y,
        size: 18,
        aoeRadius: 110 + lvl * 12,
        damage: baseDmg * (0.55 + (lvl - 1) * 0.75),
        life: 520
      });
    }
  }

  // 8. СИЛОВАЯ ВОЛНА (shockwave)
  if (player.weapons.shockwave) {
    const lvl = player.weapons.shockwave;
    const cd = (2600 * Math.pow(0.9, lvl - 1)) / totalHaste;
    if (now - (weaponTimers.shockwave || 0) >= cd) {
      weaponTimers.shockwave = now;
      const maxR = 195 + lvl * 22;
      const dmg = baseDmg * (0.5 + (lvl - 1) * 0.32);
      const pushDist = 42 + lvl * 6;

      for (let i = 0; i < enemies.length; i++) {
        const e = enemies[i];
        const d = Math.hypot(e.x - player.x, e.y - player.y);
        if (d <= maxR + e.size) {
          dealDamageToEnemy(e, dmg, "#2dd4bf", "str");
          if (d > 1 && !e.isBoss) {
            e.x += ((e.x - player.x) / d) * pushDist;
            e.y += ((e.y - player.y) / d) * pushDist;
          }
        }
      }
      activeBeams.push({ kind: "shockwave", x: player.x, y: player.y, maxR, life: 34, maxLife: 34 });
    }
  }

  // 9. ПЛАЗМЕННЫЙ ДРОБОВИК (shotgun)
  if (player.weapons.shotgun && nearest) {
    const lvl = player.weapons.shotgun;
    const cd = (1350 * Math.pow(0.91, lvl - 1)) / totalHaste;
    if (now - (weaponTimers.shotgun || 0) >= cd) {
      weaponTimers.shotgun = now;
      const aimAngle = Math.atan2(nearest.y - player.y, nearest.x - player.x);
      const pellets = 4 + lvl;
      const dmg = baseDmg * (0.45 + (lvl - 1) * 0.2);
      for (let i = 0; i < pellets; i++) {
        const off = (i - (pellets - 1) / 2) * 0.11 + (Math.random() - 0.5) * 0.04;
        bullets.push({
          x: player.x,
          y: player.y,
          size: 7,
          speed: 5.6 + Math.random() * 0.6,
          angle: aimAngle + off,
          pierceCount: 1,
          damage: dmg,
          attr: "str",
          maxLife: 46, // Короткая дистанция полёта картечи
          color: "#f43f5e"
        });
      }
    }
  }

  // 10. РЕЛЬСОТРОН (railgun)
  if (player.weapons.railgun && enemies.length > 0) {
    const lvl = player.weapons.railgun;
    const cd = (2800 * Math.pow(0.9, lvl - 1)) / totalHaste;
    if (now - (weaponTimers.railgun || 0) >= cd) {
      weaponTimers.railgun = now;
      const target = findHighestHpEnemy() || nearest;
      if (target) {
        const angle = Math.atan2(target.y - player.y, target.x - player.x);
        const beamLen = 2200;
        const endX = player.x + Math.cos(angle) * beamLen;
        const endY = player.y + Math.sin(angle) * beamLen;
        const beamWidth = 22 + lvl * 3;
        const dmg = baseDmg * (0.55 + (lvl - 1) * 0.95);

        const dirX = Math.cos(angle);
        const dirY = Math.sin(angle);
        for (let i = 0; i < enemies.length; i++) {
          const e = enemies[i];
          const relX = e.x - player.x;
          const relY = e.y - player.y;
          const proj = relX * dirX + relY * dirY;
          if (proj > 0) {
            const perpDist = Math.abs(relX * (-dirY) + relY * dirX);
            if (perpDist <= e.size + beamWidth) {
              dealDamageToEnemy(e, dmg, "#e879f9", "int");
            }
          }
        }
        activeBeams.push({
          kind: "railgun",
          x1: player.x,
          y1: player.y,
          x2: endX,
          y2: endY,
          width: beamWidth,
          life: 28,
          maxLife: 28
        });
      }
    }
  }

  // 11. ПЛАЗМЕННЫЙ ШЛЕЙФ (plasma_trail)
  if (player.weapons.plasma_trail) {
    const lvl = player.weapons.plasma_trail;
    const cd = Math.max(200, 380 - lvl * 22);
    const moveMag = Math.hypot(player.vx, player.vy);
    if (moveMag > 0.25 && now - (weaponTimers.plasma_trail || 0) >= cd) {
      weaponTimers.plasma_trail = now;
      plasmaZones.push({
        x: player.x,
        y: player.y,
        radius: 26 + lvl * 7,
        damage: baseDmg * (0.45 + (lvl - 1) * 0.22),
        // На 1 ур. след короткий (~2.4 сек), с прокачкой тянется заметно дольше
        life: 100 + lvl * 45,
        maxLife: 100 + lvl * 45,
        tick: 0,
        phase: Math.random() * Math.PI * 2
      });
    }
  }

  // 12. ОРБИТАЛЬНЫЙ УДАР (orbital_strike)
  if (player.weapons.orbital_strike && enemies.length > 0) {
    const lvl = player.weapons.orbital_strike;
    const cd = (2500 * Math.pow(0.9, lvl - 1)) / totalHaste;
    if (now - (weaponTimers.orbital_strike || 0) >= cd) {
      weaponTimers.orbital_strike = now;
      const strikes = 1 + Math.floor((lvl - 1) / 2);
      const radius = 110 + lvl * 12;
      const dmg = baseDmg * (0.55 + (lvl - 1) * 0.65);

      for (let s = 0; s < strikes; s++) {
        const target = enemies[Math.floor(Math.random() * enemies.length)];
        if (!target) continue;
        const sx = target.x;
        const sy = target.y;
        for (let i = 0; i < enemies.length; i++) {
          const e = enemies[i];
          if (Math.hypot(e.x - sx, e.y - sy) <= radius + e.size) {
            dealDamageToEnemy(e, dmg, "#facc15", "int");
          }
        }
        spawnParticles(sx, sy, "#fde047", 18);
        activeBeams.push({ kind: "strike", x: sx, y: sy, radius, life: 30, maxLife: 30 });
      }
    }
  }

  // 13. ФАЗОВЫЙ БУМЕРАНГ (boomerang)
  if (player.weapons.boomerang && nearest) {
    const lvl = player.weapons.boomerang;
    const cd = (1750 * Math.pow(0.91, lvl - 1)) / totalHaste;
    if (now - (weaponTimers.boomerang || 0) >= cd) {
      weaponTimers.boomerang = now;
      const count = 1 + Math.floor((lvl - 1) / 2);
      const baseA = Math.atan2(nearest.y - player.y, nearest.x - player.x);
      const dmg = baseDmg * (0.5 + (lvl - 1) * 0.3);
      for (let i = 0; i < count; i++) {
        const a = baseA + (i - (count - 1) / 2) * 0.28;
        boomerangs.push({
          x: player.x,
          y: player.y,
          vx: Math.cos(a) * 6.2 * ENEMY_SPEED_MULT,
          vy: Math.sin(a) * 6.2 * ENEMY_SPEED_MULT,
          returning: false,
          distTraveled: 0,
          maxDist: 340 + lvl * 28,
          size: 14,
          spin: 0,
          damage: dmg,
          life: 240
        });
      }
    }
  }

  // 14. КРИО-ВОЛНА (cryo_pulse)
  if (player.weapons.cryo_pulse) {
    const lvl = player.weapons.cryo_pulse;
    const cd = (2750 * Math.pow(0.91, lvl - 1)) / totalHaste;
    if (now - (weaponTimers.cryo_pulse || 0) >= cd) {
      weaponTimers.cryo_pulse = now;
      const maxR = 220 + lvl * 24;
      const dmg = baseDmg * (0.5 + (lvl - 1) * 0.28);
      const slowDur = 2600 + lvl * 350;
      for (let i = 0; i < enemies.length; i++) {
        const e = enemies[i];
        if (Math.hypot(e.x - player.x, e.y - player.y) <= maxR + e.size) {
          dealDamageToEnemy(e, dmg, "#67e8f9", "int");
          e.slowUntil = now + slowDur;
        }
      }
      activeBeams.push({ kind: "cryo", x: player.x, y: player.y, maxR, life: 36, maxLife: 36 });
    }
  }

  // 15. ГРАВИ-ВИХРЬ (vortex) — спавнится в случайной точке, на 1 ур. слабо стягивает и почти не бьёт, усиливается с уровнем
  if (player.weapons.vortex) {
    const lvl = player.weapons.vortex;
    const cd = (2250 * Math.pow(0.9, lvl - 1)) / totalHaste;
    if (now - (weaponTimers.vortex || 0) >= cd) {
      weaponTimers.vortex = now;
      const randAngle = Math.random() * Math.PI * 2;
      const randDist = 110 + Math.random() * 270;
      const vx = Math.max(90, Math.min(GAME_WIDTH - 90, player.x + Math.cos(randAngle) * randDist));
      const vy = Math.max(120, Math.min(GAME_HEIGHT - 120, player.y + Math.sin(randAngle) * randDist));
      const life = 165 + lvl * 24;
      vortexes.push({
        x: vx,
        y: vy,
        radius: 105 + (lvl - 1) * 18,
        pullStrength: 0.68 + (lvl - 1) * 0.34,
        damage: baseDmg * (0.28 + (lvl - 1) * 0.32),
        life,
        maxLife: life
      });
    }
  }

  // 16. АВТО-ТУРЕЛЬ (laser_turret)
  if (player.weapons.laser_turret) {
    const lvl = player.weapons.laser_turret;
    const cd = (4200 * Math.pow(0.92, lvl - 1)) / totalHaste;
    if (now - (weaponTimers.laser_turret || 0) >= cd) {
      weaponTimers.laser_turret = now;
      if (turrets.length >= 2 + Math.floor(lvl / 2)) {
        turrets.shift();
      }
      const life = 420 + lvl * 45;
      turrets.push({
        x: player.x + (Math.random() - 0.5) * 40,
        y: player.y + (Math.random() - 0.5) * 40,
        size: 20,
        fireInterval: Math.max(240, 560 - lvl * 45),
        lastShot: now,
        damage: baseDmg * (0.5 + (lvl - 1) * 0.24),
        life,
        maxLife: life
      });
    }
  }

  // 17. РИКОШЕТ-ДИСК (ricochet)
  if (player.weapons.ricochet && nearest) {
    const lvl = player.weapons.ricochet;
    const cd = (1650 * Math.pow(0.91, lvl - 1)) / totalHaste;
    if (now - (weaponTimers.ricochet || 0) >= cd) {
      weaponTimers.ricochet = now;
      const a = Math.atan2(nearest.y - player.y, nearest.x - player.x);
      ricochets.push({
        x: player.x,
        y: player.y,
        vx: Math.cos(a) * 5.8 * ENEMY_SPEED_MULT,
        vy: Math.sin(a) * 5.8 * ENEMY_SPEED_MULT,
        size: 10,
        bouncesLeft: 2 + lvl,
        damage: baseDmg * (0.5 + (lvl - 1) * 0.26),
        lastHitEnemy: null,
        life: 210
      });
    }
  }

  checkAndHandleDeadEnemies();
}

function getSpawnEdgePoint(margin = 30) {
  const side = getRandomInt(0, 3);
  switch (side) {
    case 0: return { x: getRandomInt(0, GAME_WIDTH), y: -margin };
    case 1: return { x: GAME_WIDTH + margin, y: getRandomInt(0, GAME_HEIGHT) };
    case 2: return { x: getRandomInt(0, GAME_WIDTH), y: GAME_HEIGHT + margin };
    default: return { x: -margin, y: getRandomInt(0, GAME_HEIGHT) };
  }
}

function spawnEnemy() {
  const waveInfo = getCurrentWaveInfo(runElapsedMs);
  const curWave = waveInfo.wave;

  // Во время дуэли с боссом или за 10 сек до босса спавн приглушен
  if (activeBoss || waveInfo.bossIncoming) {
    if (activeBoss && Math.random() < 0.4) spawnSingleEnemy("basic");
    return;
  }

  // Проверяем появление босса по расписанию
  if (!activeBoss && curWave.isBoss) {
    spawnBoss(curWave.bossType);
    return;
  }

  // Роевой выброс по вероятности текущей волны (умеренно: 2-4 штуки)
  if (curWave.swarmChance > 0 && Math.random() < curWave.swarmChance) {
    const count = 2 + Math.floor(Math.random() * 3);
    for (let k = 0; k < count; k++) spawnSingleEnemy("swarm");
    return;
  }

  // Спавн обычных групп по типам волны (не более 1-2 врагов за такт)
  const types = curWave.types || ["basic"];
  const roll = Math.random();
  const groupCount = curWave.id === 1 ? 1 : (roll < 0.35 ? 2 : 1);
  for (let k = 0; k < groupCount; k++) {
    const pickedType = types[Math.floor(Math.random() * types.length)];
    spawnSingleEnemy(pickedType);
  }
}

// Урон врагов растёт вместе с очками и временем забега (классика жанра:
// поздняя катка должна наказывать за ошибку, а не царапать на 4 HP)
function getEnemyDamageScale() {
  return 1 + (score / 320) + Math.pow(Math.max(0, runElapsedMs - 120000) / 180000, 1.25);
}

function spawnSingleEnemy(forceType = null) {
  const pos = getSpawnEdgePoint(35);
  // HP врагов фиксировано: сложность растёт темпом и плотностью волн,
  // скоростью (OVERDRIVE) и уроном, а не раздуванием здоровья
  // После 3-й звезды (610 очков) — режим OVERDRIVE: скорость растёт до 1.65x
  const overdrivePush = score >= 610 ? Math.min(0.35, (score - 610) / 1400) : 0;
  const speedScale = Math.min(1.65, 1 + score / 2160 + overdrivePush);
  const dmgScale = getEnemyDamageScale();

  const roll = Math.random();
  let type = forceType || "basic";
  if (!forceType) {
    if (score >= 500 && roll < 0.08) {
      type = "goliath"; // Массивный мини-элитник
    } else if (score >= 233 && roll < 0.18) {
      type = "kamikaze";
    } else if (score >= 144 && roll < 0.32) {
      type = "shooter";
    } else if (score >= 89 && roll < 0.45) {
      type = "tank";
    } else if (score >= 30 && roll < 0.65) {
      type = "fast";
    } else if (roll < 0.85 && runElapsedMs > 20000) {
      type = Math.random() < 0.4 ? "swarm" : "basic";
    }
  }

  const initialAngle = Math.atan2(player.y - pos.y, player.x - pos.x);
  const base = {
    x: pos.x,
    y: pos.y,
    type,
    isBoss: false,
    lastShot: performance.now(),
    moveAngle: initialAngle,
    leadTime: 26 + Math.random() * 34,
    flankAngle: (Math.random() - 0.5) * 0.55,
    turnRate: type === "fast" ? 0.075 : type === "tank" ? 0.035 : 0.052
  };

  if (type === "swarm") {
    const hp = 1;
    enemies.push({
      ...base,
      size: 18,
      speed: (0.75 + Math.random() * 0.25) * speedScale * ENEMY_SPEED_MULT,
      health: hp,
      maxHealth: hp,
      damage: Math.round(8 * dmgScale),
      scoreValue: 1,
      coinChance: 0.15,
      coinAmount: 1
    });
  } else if (type === "goliath") {
    const hp = 14;
    enemies.push({
      ...base,
      size: 52,
      speed: (0.30 + Math.random() * 0.08) * speedScale * ENEMY_SPEED_MULT,
      health: hp,
      maxHealth: hp,
      damage: Math.round(34 * dmgScale),
      scoreValue: 5,
      coinChance: 0.95,
      coinAmount: 3
    });
  } else if (type === "fast") {
    const hp = 1;
    enemies.push({
      ...base,
      size: 22,
      speed: (0.85 + Math.random() * 0.18) * speedScale * ENEMY_SPEED_MULT,
      health: hp,
      maxHealth: hp,
      damage: Math.round(12 * dmgScale),
      scoreValue: 1,
      coinChance: 0.28,
      coinAmount: 1
    });
  } else if (type === "tank") {
    const hp = 5;
    enemies.push({
      ...base,
      size: 42,
      speed: (0.35 + Math.random() * 0.08) * speedScale * ENEMY_SPEED_MULT,
      health: hp,
      maxHealth: hp,
      damage: Math.round(24 * dmgScale),
      scoreValue: 3,
      coinChance: 0.78,
      coinAmount: 2
    });
  } else if (type === "shooter") {
    const hp = 3;
    enemies.push({
      ...base,
      size: 32,
      speed: (0.48 + Math.random() * 0.1) * speedScale * ENEMY_SPEED_MULT,
      health: hp,
      maxHealth: hp,
      damage: Math.round(15 * dmgScale),
      scoreValue: 2,
      coinChance: 0.48,
      coinAmount: 1,
      shootInterval: 8000 + getRandomInt(0, 2000),
      lastShot: performance.now() - 2000
    });
  } else if (type === "kamikaze") {
    const hp = 2;
    enemies.push({
      ...base,
      size: 28,
      speed: 0.65 * speedScale * ENEMY_SPEED_MULT,
      health: hp,
      maxHealth: hp,
      damage: Math.round(25 * dmgScale),
      scoreValue: 2,
      coinChance: 0.42,
      coinAmount: 1,
      enraged: false
    });
  } else {
    const hp = 1; // Глазастик: теперь 1 HP (лопается сочно с первого выстрела!)
    enemies.push({
      ...base,
      size: 30,
      speed: (0.55 + Math.random() * 0.22) * speedScale * ENEMY_SPEED_MULT,
      health: hp,
      maxHealth: hp,
      damage: Math.round(15 * dmgScale),
      scoreValue: 1,
      xpValue: 1.0,
      coinChance: 0.28,
      coinAmount: 1,
      aggroEye: Math.random() < 0.4, // Часть «глазастых» агрится в большом радиусе
      eyeAngry: false
    });
  }
}

function spawnBoss(forceType = null) {
  bossCounter++;
  const bossTypes = ["overlord", "destroyer", "mirage"];
  const bossType = forceType || bossTypes[(bossCounter - 1) % 3];
  const tierMult = Math.pow(PHI, Math.floor((bossCounter - 1) / 3));
  const pos = { x: GAME_WIDTH / 2, y: -90 };
  const dmgScale = getEnemyDamageScale();
  // Мобы на поле при выходе босса не пропадают — спавн затихает заранее (см. preBoss в stepGameWorld)

  if (bossType === "overlord") {
    const maxHp = Math.round(390 * tierMult); // Боссы: в 2 раза больше HP
    activeBoss = {
      x: pos.x,
      y: pos.y,
      type: "boss",
      isBoss: true,
      bossType: "overlord",
      title: bossCounter > 3 ? `OVERLORD MK-${bossCounter}` : "BOSS: OVERLORD",
      size: 76,
      speed: 0.5 * ENEMY_SPEED_MULT,
      health: maxHp,
      maxHealth: maxHp,
      damage: Math.round(27 * dmgScale),
      scoreValue: 21,
      coinReward: 21,
      lastActionTime: performance.now(),
      actionCooldown: 3400,
      actionIndex: 0
    };
  } else if (bossType === "destroyer") {
    const maxHp = Math.round(680 * tierMult);
    activeBoss = {
      x: pos.x,
      y: pos.y,
      type: "boss",
      isBoss: true,
      bossType: "destroyer",
      title: bossCounter > 3 ? `DESTROYER MK-${bossCounter}` : "BOSS: DESTROYER",
      size: 86,
      speed: 0.55 * ENEMY_SPEED_MULT,
      health: maxHp,
      maxHealth: maxHp,
      damage: Math.round(34 * dmgScale),
      scoreValue: 34,
      coinReward: 34,
      lastActionTime: performance.now(),
      actionCooldown: 3100,
      actionIndex: 0,
      dashUntil: 0,
      dashVx: 0,
      dashVy: 0,
      warnUntil: 0,
      warnTargetX: 0,
      warnTargetY: 0
    };
  } else {
    // 3-й босс: MIRAGE PHANTOM — умеет раздваиваться на голографических клонов
    const maxHp = Math.round(576 * tierMult);
    activeBoss = {
      x: pos.x,
      y: pos.y,
      type: "boss",
      isBoss: true,
      bossType: "mirage",
      title: bossCounter > 3 ? `MIRAGE MK-${bossCounter}` : "BOSS: MIRAGE",
      size: 80,
      speed: 0.58 * ENEMY_SPEED_MULT,
      health: maxHp,
      maxHealth: maxHp,
      damage: Math.round(30 * dmgScale),
      scoreValue: 34,
      coinReward: 34,
      lastActionTime: performance.now(),
      actionCooldown: 3300,
      actionIndex: 0
    };
  }

  playSfx("boss_spawn");
  enemies.push(activeBoss);
  upgradeBanner = { text: `WARNING! ${activeBoss.title}`, timer: 180 };
}

function updateBossBehavior(boss, now) {
  const tierMult = Math.pow(1.45, Math.floor((bossCounter - 1) / 3));
  if (boss.bossType === "overlord") {
    if (now - boss.lastActionTime >= boss.actionCooldown) {
      boss.lastActionTime = now;
      boss.actionIndex = (boss.actionIndex + 1) % 2;

      if (boss.actionIndex === 0) {
        const count = 10;
        for (let i = 0; i < count; i++) {
          const a = (Math.PI * 2 * i) / count;
          enemyBullets.push({
            x: boss.x,
            y: boss.y,
            vx: Math.cos(a) * 3.0 * ENEMY_SPEED_MULT,
            vy: Math.sin(a) * 3.0 * ENEMY_SPEED_MULT,
            size: 8,
            damage: Math.round(14 * getEnemyDamageScale())
          });
        }
      } else {
        // Не спавним миньонов, если на поле уже достаточно врагов
        const regCount = enemies.filter(e => !e.isBoss && e.type !== "comet").length;
        if (regCount < 4) {
          const minionHp = 3;
          for (let i = 0; i < 2; i++) {
            const a = Math.PI * i;
            enemies.push({
              x: boss.x + Math.cos(a) * 90,
              y: boss.y + Math.sin(a) * 90,
              type: "fast",
              isBoss: false,
              size: 22,
              speed: 1.1 * ENEMY_SPEED_MULT,
              health: minionHp,
              maxHealth: minionHp,
              damage: 12,
              scoreValue: 1,
              coinChance: 0.5,
              coinAmount: 1,
              lastShot: now
            });
          }
        }
      }
    }
  } else if (boss.bossType === "destroyer") {
    if (boss.warnUntil && now < boss.warnUntil) return;
    if (boss.warnUntil && now >= boss.warnUntil) {
      const angle = Math.atan2(boss.warnTargetY - boss.y, boss.warnTargetX - boss.x);
      boss.dashVx = Math.cos(angle) * 5.5;
      boss.dashVy = Math.sin(angle) * 5.5;
      boss.dashUntil = now + 700;
      boss.warnUntil = 0;
    }
    if (boss.dashUntil && now < boss.dashUntil) {
      boss.x = Math.max(boss.size, Math.min(GAME_WIDTH - boss.size, boss.x + boss.dashVx * TEMPO));
      boss.y = Math.max(boss.size, Math.min(GAME_HEIGHT - boss.size, boss.y + boss.dashVy * TEMPO));
      return;
    }

    if (now - boss.lastActionTime >= boss.actionCooldown) {
      boss.lastActionTime = now;
      boss.actionIndex = (boss.actionIndex + 1) % 3;

      if (boss.actionIndex === 0) {
        boss.warnTargetX = player.x;
        boss.warnTargetY = player.y;
        boss.warnUntil = now + 950;
      } else if (boss.actionIndex === 1) {
        const baseA = Math.atan2(player.y - boss.y, player.x - boss.x);
        for (let offset of [-0.36, -0.18, 0, 0.18, 0.36]) {
          const a = baseA + offset;
          enemyBullets.push({
            x: boss.x,
            y: boss.y,
            vx: Math.cos(a) * 3.6 * ENEMY_SPEED_MULT,
            vy: Math.sin(a) * 3.6 * ENEMY_SPEED_MULT,
            size: 9,
            damage: Math.round(16 * getEnemyDamageScale())
          });
        }
      } else {
        const regCount = enemies.filter(e => !e.isBoss && e.type !== "comet").length;
        if (regCount < 4) {
          const kamiHp = 3;
          enemies.push({
            x: boss.x,
            y: boss.y + 70,
            type: "kamikaze",
            isBoss: false,
            size: 28,
            speed: 0.8 * ENEMY_SPEED_MULT,
            health: kamiHp,
            maxHealth: kamiHp,
            damage: 22,
            scoreValue: 2,
            coinChance: 0.7,
            coinAmount: 2,
            enraged: false,
            lastShot: now
          });
        }
      }
    }
  } else if (boss.bossType === "mirage") {
    // 3-й босс MIRAGE: чередует клонирование и веер перламутровых снарядов
    if (now - boss.lastActionTime >= boss.actionCooldown) {
      boss.lastActionTime = now;
      boss.actionIndex = (boss.actionIndex + 1) % 2;

      const activeClones = enemies.filter(e => e.isBossClone).length;
      if (boss.actionIndex === 0 && activeClones < 2) {
        playSfx("boss_clone");
        spawnParticles(boss.x, boss.y, "#67e8f9", 18);
        spawnParticles(boss.x, boss.y, "#f472b6", 14);
        addFloatingText(boss.x, boss.y - 70, "ILLUSION!", "#67e8f9");

        // Клоны — точные копии босса MIRAGE (тот же размер и веер снарядов),
        // но спавнятся в рандомной точке карты и наносят 1/3 урона от оригинала
        const cloneHp = Math.max(12, Math.round(boss.maxHealth * 0.16));
        for (let k = 0; k < 2; k++) {
          if (enemies.filter(e => e.isBossClone).length >= 2) break;
          let cx = 120, cy = 300;
          for (let tries = 0; tries < 14; tries++) {
            const tx = 120 + Math.random() * (GAME_WIDTH - 240);
            const ty = 140 + Math.random() * (GAME_HEIGHT - 400);
            if (Math.hypot(tx - player.x, ty - player.y) >= 260) {
              cx = tx;
              cy = ty;
              break;
            }
          }
          spawnParticles(cx, cy, "#2dd4bf", 14);
          enemies.push({
            x: cx,
            y: cy,
            type: "shooter",
            isBoss: false,
            isBossClone: true,
            bossType: "mirage",
            size: 100,
            speed: 0.58 * ENEMY_SPEED_MULT,
            health: cloneHp,
            maxHealth: cloneHp,
            damage: Math.max(3, Math.round(boss.damage / 3)),
            scoreValue: 3,
            coinChance: 0.85,
            coinAmount: 2,
            shootInterval: 7500,
            bulletDmgMult: 1 / 3,
            lastShot: now - 1400,
            moveAngle: Math.atan2(player.y - cy, player.x - cx),
            turnRate: 0.048
          });
        }
      } else {
        const baseA = Math.atan2(player.y - boss.y, player.x - boss.x);
        for (const offset of [-0.48, -0.32, -0.16, 0, 0.16, 0.32, 0.48]) {
          const a = baseA + offset;
          enemyBullets.push({
            x: boss.x,
            y: boss.y,
            vx: Math.cos(a) * 3.3 * ENEMY_SPEED_MULT,
            vy: Math.sin(a) * 3.3 * ENEMY_SPEED_MULT,
            size: 8,
            damage: Math.round(14 * getEnemyDamageScale())
          });
        }
      }
    }
  }
}

function spawnEnemyDrops(enemy) {
  if (enemy.type === "comet") {
    // Призовая Комета взрывается веером из 8-13 перламутровых звёзд-амброзии
    const n = 8 + getRandomInt(0, 5);
    for (let k = 0; k < n; k++) {
      const a = (Math.PI * 2 * k) / n + Math.random() * 0.5;
      const dist = 24 + Math.random() * 65;
      drops.push({
        x: enemy.x + Math.cos(a) * dist,
        y: enemy.y + Math.sin(a) * dist,
        kind: "coin",
        value: 1,
        size: 15,
        life: 900
      });
    }
    drops.push({ x: enemy.x, y: enemy.y, kind: "shield", size: 22, life: 720 });
    addFloatingText(enemy.x, enemy.y - 20, "AMBROSIA!", "#f472b6");
    return;
  }

  if (enemy.isBoss) {
    const coinsPerDrop = 5;
    const dropsCount = Math.floor(enemy.coinReward / coinsPerDrop);
    for (let i = 0; i < dropsCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const dist = Math.random() * 85;
      drops.push({
        x: enemy.x + Math.cos(a) * dist,
        y: enemy.y + Math.sin(a) * dist,
        kind: "coin",
        value: coinsPerDrop,
        size: 18,
        life: 900
      });
    }
    drops.push({ x: enemy.x - 35, y: enemy.y, kind: "heal", size: 24, life: 900 });
    drops.push({ x: enemy.x + 35, y: enemy.y, kind: "shield", size: 24, life: 900 });
    drops.push({ x: enemy.x, y: enemy.y - 40, kind: "crit", size: 24, life: 900 });
    return;
  }

  if (Math.random() < Math.min(0.95, (enemy.coinChance || 0.45) + (player.coinBonus || 0) + (comboMult - 1) * 0.02)) {
    drops.push({
      x: enemy.x,
      y: enemy.y,
      kind: "coin",
      value: enemy.coinAmount || 1,
      size: 15,
      life: 720
    });
    if (drops.length > 95) drops.splice(0, drops.length - 95);
  }

  // Режиссёр: при низком HP чаще и «правильнее» падает помощь (аптечка/щит)
  const dirDrop = getDirectorMods(performance.now());
  let helpChance = 0.055;
  if (dirDrop.hpRatio < 0.5) helpChance += (0.5 - dirDrop.hpRatio) * 0.30;
  if (dirDrop.nearGoal) helpChance += 0.02;
  if (Math.random() < helpChance) {
    const r = Math.random();
    const healW = dirDrop.hpRatio < 0.5 ? 0.68 : 0.45;
    // Оставшуюся после хила долю поровну делят овердрайв, щит и крит-заряд
    const restW = (1 - healW) / 3;
    const kind = r < healW ? "heal" : r < healW + restW ? "overdrive" : r < healW + restW * 2 ? "shield" : "crit";
    drops.push({
      x: enemy.x + getRandomInt(-18, 18),
      y: enemy.y + getRandomInt(-18, 18),
      kind,
      size: 22,
      life: 720
    });
  }
}

function damagePlayer(rawAmount, now) {
  if (now < player.invulnUntil) return;
  if (now < player.shieldUntil) {
    player.shieldUntil = Math.max(now, player.shieldUntil - 1500);
    player.invulnUntil = now + 400;
    addFloatingText(player.x, player.y - 45, "SHIELD!", "#38bdf8");
    return;
  }

  // Ловкость: шанс полностью увернуться от удара (враг промахивается)
  if ((player.dodgeChance || 0) > 0 && Math.random() < player.dodgeChance) {
    player.invulnUntil = now + 300;
    addFloatingText(player.x, player.y - 45, "MISS", "#2dd4bf");
    return;
  }

  const finalDamage = Math.max(1, Math.round(rawAmount * (1 - player.armor)));
  player.hp = Math.max(0, player.hp - finalDamage);
  lastDamageTime = now;
  comboStreak = 0;
  comboMult = 1;
  player.invulnUntil = now + 650;
  spawnParticles(player.x, player.y, "#f87171", 12);
  addFloatingText(player.x, player.y - 40, `-${finalDamage} HP`, "#f87171");

  if (player.hp <= 0) {
    triggerGameOver();
  }
}

// ============================================================================
// 9. ОБНОВЛЕНИЕ СНАРЯДОВ, РАКЕТ, МИН, ШЛЕЙФА И ВРАГОВ
// ============================================================================
function updateBulletsAndProjectiles(now) {
  // Обычные пули, кормовые лучи, сверхновая, дробовик
  for (let i = bullets.length - 1; i >= 0; i--) {
    const b = bullets[i];
    b.x += Math.cos(b.angle) * b.speed * TEMPO;
    b.y += Math.sin(b.angle) * b.speed * TEMPO;
    if (b.maxLife !== undefined) {
      b.maxLife -= frameDt;
      if (b.maxLife <= 0) {
        bullets.splice(i, 1);
        continue;
      }
    }
    if (b.x < -40 || b.x > GAME_WIDTH + 40 || b.y < -40 || b.y > GAME_HEIGHT + 40) {
      bullets.splice(i, 1);
    }
  }

  // Крылатые ракеты с плавным подруливанием и AoE-взрывом
  for (let i = missiles.length - 1; i >= 0; i--) {
    const m = missiles[i];
    m.life -= frameDt;
    if (m.life <= 0) {
      missiles.splice(i, 1);
      continue;
    }
    const target = findNearestEnemy(m.x, m.y);
    if (target) {
      const desired = Math.atan2(target.y - m.y, target.x - m.x);
      const diff = normalizeAngleDiff(desired - m.angle);
      m.angle += Math.max(-m.turnRate, Math.min(m.turnRate, diff));
    }
    m.x += Math.cos(m.angle) * m.speed * TEMPO;
    m.y += Math.sin(m.angle) * m.speed * TEMPO;

    let exploded = false;
    for (let j = 0; j < enemies.length; j++) {
      const e = enemies[j];
      if (Math.hypot(e.x - m.x, e.y - m.y) < e.size + m.size) {
        exploded = true;
        break;
      }
    }
    if (exploded) {
      for (let j = 0; j < enemies.length; j++) {
        const e = enemies[j];
        if (Math.hypot(e.x - m.x, e.y - m.y) <= m.aoeRadius + e.size) {
          dealDamageToEnemy(e, m.damage, "#ef4444", "str");
        }
      }
      spawnParticles(m.x, m.y, "#ef4444", 16);
      activeBeams.push({ kind: "explosion", x: m.x, y: m.y, radius: m.aoeRadius, life: 24, maxLife: 24 });
      missiles.splice(i, 1);
    }
  }

  // Космические мины
  for (let i = mines.length - 1; i >= 0; i--) {
    const mn = mines[i];
    mn.life -= frameDt;
    let triggered = mn.life <= 0;
    if (!triggered) {
      for (let j = 0; j < enemies.length; j++) {
        const e = enemies[j];
        if (Math.hypot(e.x - mn.x, e.y - mn.y) < e.size + mn.size + 30) {
          triggered = true;
          break;
        }
      }
    }
    if (triggered) {
      for (let j = 0; j < enemies.length; j++) {
        const e = enemies[j];
        if (Math.hypot(e.x - mn.x, e.y - mn.y) <= mn.aoeRadius + e.size) {
          dealDamageToEnemy(e, mn.damage, "#fb923c", "str");
        }
      }
      spawnParticles(mn.x, mn.y, "#fb923c", 18);
      activeBeams.push({ kind: "explosion", x: mn.x, y: mn.y, radius: mn.aoeRadius, life: 26, maxLife: 26 });
      mines.splice(i, 1);
    }
  }

  // Плазменный шлейф
  for (let i = plasmaZones.length - 1; i >= 0; i--) {
    const pz = plasmaZones[i];
    pz.life -= frameDt;
    if (pz.life <= 0) {
      plasmaZones.splice(i, 1);
      continue;
    }
    // Тик урона по накопителю (life — дробный, %-остаток почти никогда не срабатывал)
    pz.tick = (pz.tick || 0) - frameDt;
    if (pz.tick <= 0) {
      pz.tick = 14;
      // Урон одного тика делится между всеми врагами, попавшими в зону следа
      const hitList = [];
      for (let j = 0; j < enemies.length; j++) {
        const e = enemies[j];
        if (Math.hypot(e.x - pz.x, e.y - pz.y) <= pz.radius + e.size * 0.7) hitList.push(e);
      }
      if (hitList.length > 0) {
        const perHit = pz.damage / hitList.length;
        for (const e of hitList) dealDamageToEnemy(e, perHit, "#3b82f6", "str");
      }
    }
  }

  // Фазовые бумеранги
  for (let i = boomerangs.length - 1; i >= 0; i--) {
    const bm = boomerangs[i];
    bm.life -= frameDt;
    bm.spin += 0.22 * TEMPO;
    if (bm.life <= 0) {
      boomerangs.splice(i, 1);
      continue;
    }
    if (!bm.returning) {
      bm.x += bm.vx * TEMPO;
      bm.y += bm.vy * TEMPO;
      bm.distTraveled += Math.hypot(bm.vx, bm.vy) * TEMPO;
      if (bm.distTraveled >= bm.maxDist) bm.returning = true;
    } else {
      const dx = player.x - bm.x;
      const dy = player.y - bm.y;
      const d = Math.hypot(dx, dy);
      if (d < player.size + 18) {
        boomerangs.splice(i, 1);
        continue;
      }
      bm.x += (dx / d) * 6.8 * TEMPO;
      bm.y += (dy / d) * 6.8 * TEMPO;
    }
    // Контактный урон бумеранга по накопителю тиков (~7 кадров)
    bm.tick = (bm.tick || 0) - frameDt;
    if (bm.tick <= 0) {
      bm.tick = 7;
      for (let j = 0; j < enemies.length; j++) {
        const e = enemies[j];
        if (Math.hypot(e.x - bm.x, e.y - bm.y) <= bm.size + e.size) {
          dealDamageToEnemy(e, bm.damage * 0.65, "#22d3ee", "agi");
        }
      }
    }
  }

  // Грави-вихри (стягивают врагов и наносят урон)
  for (let i = vortexes.length - 1; i >= 0; i--) {
    const vx = vortexes[i];
    vx.life -= frameDt;
    if (vx.life <= 0) {
      vortexes.splice(i, 1);
      continue;
    }
    // Тик урона по накопителю — вихрь и стягивает, и жжёт каждые ~16 кадров
    vx.tick = (vx.tick || 0) - frameDt;
    const doTick = vx.tick <= 0;
    if (doTick) vx.tick = 16;
    for (let j = 0; j < enemies.length; j++) {
      const e = enemies[j];
      const dx = vx.x - e.x;
      const dy = vx.y - e.y;
      const d = Math.hypot(dx, dy);
      if (d <= vx.radius + e.size && d > 4) {
        if (!e.isBoss) {
          e.x += (dx / d) * vx.pullStrength;
          e.y += (dy / d) * vx.pullStrength;
        }
        if (doTick) {
          dealDamageToEnemy(e, vx.damage, "#c084fc", "int");
        }
      }
    }
  }

  // Авто-турели
  for (let i = turrets.length - 1; i >= 0; i--) {
    const tr = turrets[i];
    tr.life -= frameDt;
    if (tr.life <= 0) {
      turrets.splice(i, 1);
      continue;
    }
    if (now - tr.lastShot >= tr.fireInterval && enemies.length > 0) {
      const target = findNearestEnemy(tr.x, tr.y);
      if (target) {
        tr.lastShot = now;
        const a = Math.atan2(target.y - tr.y, target.x - tr.x);
        bullets.push({
          x: tr.x,
          y: tr.y,
          size: 7,
          speed: 5.8,
          angle: a,
          pierceCount: 1,
          damage: tr.damage,
          attr: "agi",
          color: "#34d399"
        });
      }
    }
  }

  // Рикошет-диски
  for (let i = ricochets.length - 1; i >= 0; i--) {
    const rc = ricochets[i];
    rc.life -= frameDt;
    if (rc.life <= 0 || rc.x < -50 || rc.x > GAME_WIDTH + 50 || rc.y < -50 || rc.y > GAME_HEIGHT + 50) {
      ricochets.splice(i, 1);
      continue;
    }
    rc.x += rc.vx * TEMPO;
    rc.y += rc.vy * TEMPO;
    for (let j = 0; j < enemies.length; j++) {
      const e = enemies[j];
      if (e === rc.lastHitEnemy) continue;
      if (Math.hypot(e.x - rc.x, e.y - rc.y) <= rc.size + e.size) {
        dealDamageToEnemy(e, rc.damage, "#f472b6", "agi");
        rc.lastHitEnemy = e;
        rc.bouncesLeft--;
        if (rc.bouncesLeft <= 0) {
          ricochets.splice(i, 1);
          break;
        }
        const nextSet = new Set([e]);
        const nextTarget = findNearestEnemy(rc.x, rc.y, nextSet);
        if (nextTarget) {
          const na = Math.atan2(nextTarget.y - rc.y, nextTarget.x - rc.x);
          rc.vx = Math.cos(na) * 5.8;
          rc.vy = Math.sin(na) * 5.8;
        } else {
          rc.vx = -rc.vx;
          rc.vy = -rc.vy;
        }
        break;
      }
    }
  }

  // Вражеские пули
  for (let i = enemyBullets.length - 1; i >= 0; i--) {
    const eb = enemyBullets[i];
    eb.x += eb.vx * TEMPO;
    eb.y += eb.vy * TEMPO;
    if (eb.x < -40 || eb.x > GAME_WIDTH + 40 || eb.y < -40 || eb.y > GAME_HEIGHT + 40) {
      enemyBullets.splice(i, 1);
      continue;
    }
    if (Math.hypot(eb.x - player.x, eb.y - player.y) < eb.size + player.size * 0.8) {
      enemyBullets.splice(i, 1);
      damagePlayer(eb.damage, now);
    }
  }

  checkAndHandleDeadEnemies();
}

function steerEnemyWithLead(enemy, distance, spd, turnRate = 0.05) {
  if (distance <= 1) return;
  const leadScale = Math.min(1.15, distance / 240);
  const leadFrames = enemy.leadTime !== undefined ? enemy.leadTime : 34;
  const predictX = player.x + player.vx * leadFrames * leadScale;
  const predictY = player.y + player.vy * leadFrames * leadScale;

  const flank = (enemy.flankAngle || 0) * Math.min(1, distance / 280);
  const desiredAngle = Math.atan2(predictY - enemy.y, predictX - enemy.x) + flank;

  if (enemy.moveAngle === undefined) {
    enemy.moveAngle = desiredAngle;
  } else {
    const diff = normalizeAngleDiff(desiredAngle - enemy.moveAngle);
    const step = Math.max(-turnRate, Math.min(turnRate, diff * 0.18));
    enemy.moveAngle += step;
  }

  const slowMult = enemy.slowUntil && performance.now() < enemy.slowUntil ? 0.5 : 1.0;
  enemy.x += Math.cos(enemy.moveAngle) * spd * slowMult * TEMPO;
  enemy.y += Math.sin(enemy.moveAngle) * spd * slowMult * TEMPO;
}

function spawnPrizeComet(now) {
  const fromLeft = Math.random() < 0.5;
  enemies.push({
    x: fromLeft ? -70 : GAME_WIDTH + 70,
    y: 160 + Math.random() * (GAME_HEIGHT * 0.4),
    type: "comet",
    isBoss: false,
    noContact: true,
    vx: (fromLeft ? 1 : -1) * (1.5 + Math.random() * 0.4),
    vy: (Math.random() < 0.5 ? 1 : -1) * (0.3 + Math.random() * 0.3),
    size: 30,
    speed: 0,
    health: 6,
    maxHealth: 6,
    damage: 0,
    scoreValue: 0,
    xpValue: 9,
    cometUntil: now + 11000,
    lastShot: now,
    moveAngle: 0,
    turnRate: 0
  });
  addFloatingText(fromLeft ? 150 : GAME_WIDTH - 150, 300, "★ AMBROSIA ★", "#f472b6");
}

function updateEnemies(now) {
  if (!activeBoss && (score >= nextBossScore || runElapsedMs >= (typeof nextBossTimeMs !== "undefined" ? nextBossTimeMs : 180000))) {
    spawnBoss();
  }

  for (let i = enemies.length - 1; i >= 0; i--) {
    const enemy = enemies[i];

    // Каскадное уничтожение от SPLASH!-удара (в течение 2.5–3 секунд, с лутом, но без начисления XP)
    if (enemy.splashDoomTimer !== undefined) {
      enemy.splashDoomTimer -= frameDt;
      enemy.splashSparkle = (enemy.splashSparkle || 0) - frameDt;
      if (enemy.splashSparkle <= 0) {
        enemy.splashSparkle = 6;
        spawnParticles(enemy.x, enemy.y, "#67e8f9", 2);
      }
      if (enemy.splashDoomTimer <= 0) {
        spawnParticles(enemy.x, enemy.y, "#f472b6", 12);
        spawnParticles(enemy.x, enemy.y, "#67e8f9", 12);
        if (enemy.isBoss) {
          enemy.health = Math.max(1, enemy.health - Math.round(enemy.maxHealth * 0.25));
          delete enemy.splashDoomTimer;
        } else {
          spawnEnemyDrops(enemy);
          score += enemy.scoreValue || 1;
          enemies.splice(i, 1);
          continue;
        }
      }
    }

    // Затухающий толчок от BUMP-волны: врага несёт от корабля ~0.5 сек
    if (enemy.kbT > 0) {
      const kf = enemy.kbT / 0.5;
      enemy.x += enemy.kbVx * kf * frameDt;
      enemy.y += enemy.kbVy * kf * frameDt;
      enemy.kbT -= frameDt / 60;
    }

    let dx = player.x - enemy.x;
    let dy = player.y - enemy.y;
    let distance = Math.hypot(dx, dy);

    if (enemy.type === "comet") {
      // Призовая Комета летит по прямой и уходит за экран, не нанося урона
      enemy.x += enemy.vx;
      enemy.y += enemy.vy;
      if (Math.random() < 0.3) {
        spawnParticles(enemy.x - enemy.vx * 10, enemy.y - enemy.vy * 10, Math.random() < 0.5 ? "#f472b6" : "#67e8f9", 1);
      }
      if (now > enemy.cometUntil || enemy.x < -160 || enemy.x > GAME_WIDTH + 160 || enemy.y < -160 || enemy.y > GAME_HEIGHT + 160) {
        enemies.splice(i, 1);
        continue;
      }
    } else if (enemy.isBoss) {
      updateBossBehavior(enemy, now);
      if (!enemy.warnUntil && (!enemy.dashUntil || now >= enemy.dashUntil) && distance > 1) {
        steerEnemyWithLead(enemy, distance, enemy.speed, 0.032);
      }
    } else if (enemy.type === "shooter") {
      if (distance > 380) {
        steerEnemyWithLead(enemy, distance, enemy.speed, enemy.turnRate || 0.05);
      } else if (distance < 240 && distance > 1) {
        enemy.moveAngle = Math.atan2(-dy, -dx);
        enemy.x += Math.cos(enemy.moveAngle) * (enemy.speed * 0.6) * TEMPO;
        enemy.y += Math.sin(enemy.moveAngle) * (enemy.speed * 0.6) * TEMPO;
      }
      if (now - enemy.lastShot >= enemy.shootInterval) {
        enemy.lastShot = now;
        const aimX = player.x + player.vx * 18;
        const aimY = player.y + player.vy * 18;
        const a = Math.atan2(aimY - enemy.y, aimX - enemy.x);
        // Крупная тёмная сфера с мерцающим ореолом: летит редко (раз в ~2 сек),
        // но попадание заметно болезненно
        enemyBullets.push({
          x: enemy.x,
          y: enemy.y,
          vx: Math.cos(a) * 3.0,
          vy: Math.sin(a) * 3.0 * ENEMY_SPEED_MULT,
          size: 13,
          dark: true,
          damage: Math.max(4, Math.round(34 * getEnemyDamageScale() * (enemy.bulletDmgMult || 1)))
        });
      }
    } else if (enemy.type === "kamikaze") {
      if (distance < 300 && !enemy.enraged) {
        enemy.enraged = true;
        // Телеграф самоподрыва: «!» + красная вспышка — у игрока есть миг уйти с линии
        spawnParticles(enemy.x, enemy.y, "#ef4444", 12);
        addFloatingText(enemy.x, enemy.y - 40, "!", "#ef4444");
      }
      if (distance < 300) enemy.enraged = true;
      const spd = enemy.enraged ? enemy.speed * 1.75 : enemy.speed;
      steerEnemyWithLead(enemy, distance, spd, enemy.enraged ? 0.042 : 0.06);
    } else if (distance > 1) {
      // «Глазастые»: агро-особи замечают игрока в большом радиусе — глаз краснеет,
      // и они заметно быстрее начинают приближаться
      if (enemy.aggroEye && !enemy.eyeAngry && distance < 560) {
        enemy.eyeAngry = true;
        spawnParticles(enemy.x, enemy.y, "#ef4444", 6);
      }
      steerEnemyWithLead(enemy, distance, enemy.speed * (enemy.eyeAngry ? 1.35 : 1), enemy.turnRate || 0.052);
    }

    // Проверка столкновения с игроком
    distance = Math.hypot(player.x - enemy.x, player.y - enemy.y);
    if (!enemy.noContact && distance < player.size * 0.85 + enemy.size * 0.85) {
      damagePlayer(enemy.damage, now);
      if (enemy.type === "kamikaze") {
        spawnParticles(enemy.x, enemy.y, "#fb923c", 16);
        enemies.splice(i, 1);
        continue;
      }
    }

    // Попадание пуль игрока
    for (let j = bullets.length - 1; j >= 0; j--) {
      const bullet = bullets[j];
      if (Math.hypot(bullet.x - enemy.x, bullet.y - enemy.y) < bullet.size + enemy.size) {
        dealDamageToEnemy(enemy, bullet.damage, bullet.color || "#fde047", bullet.attr || "agi");
        bullet.pierceCount--;
        if (bullet.pierceCount <= 0) {
          bullets.splice(j, 1);
        }
        if (enemy.health <= 0) break;
      }
    }
  }

  checkAndHandleDeadEnemies();
}

function updateDrops(now) {
  const magnetRadius = 155 * player.magnetMult;
  for (let i = drops.length - 1; i >= 0; i--) {
    const d = drops[i];
    d.life -= frameDt;
    if (d.life <= 0) {
      drops.splice(i, 1);
      continue;
    }

    const dx = player.x - d.x;
    const dy = player.y - d.y;
    const dist = Math.hypot(dx, dy);

    if (dist < magnetRadius && dist > 1) {
      const pull = (d.kind === "coin" ? 4.8 : 3.8) * TEMPO;
      d.x += (dx / dist) * pull;
      d.y += (dy / dist) * pull;
    }

    if (dist < player.size + d.size) {
      if (d.kind === "coin") {
        runCoins += d.value;
        saveData.coins += d.value;
        playSfx("pickup_star");
        addFloatingText(d.x, d.y - 20, `+${d.value}`, "#ffd84d");
      } else if (d.kind === "heal") {
        const healAmt = 20;
        player.hp = Math.min(player.maxHp, player.hp + healAmt);
        playSfx("pickup_buff");
        addFloatingText(player.x, player.y - 30, `+${healAmt} HP`, "#4ade80");
      } else if (d.kind === "overdrive") {
        player.overdriveUntil = Math.max(now, player.overdriveUntil || 0) + 4000;
        playSfx("pickup_buff");
        addFloatingText(player.x, player.y - 30, "OVERDRIVE!", "#38bdf8");
      } else if (d.kind === "shield") {
        player.shieldUntil = Math.max(now, player.shieldUntil || 0) + 4000;
        playSfx("pickup_buff");
        addFloatingText(player.x, player.y - 30, "ENERGY SHIELD!", "#60a5fa");
      } else if (d.kind === "crit") {
        player.critUntil = Math.max(now, player.critUntil || 0) + 4000;
        playSfx("pickup_buff");
        addFloatingText(player.x, player.y - 30, "CRIT STORM!", "#f87171");
      }
      drops.splice(i, 1);
    }
  }
}

function updateEffects() {
  for (let i = moveClickMarkers.length - 1; i >= 0; i--) {
    const m = moveClickMarkers[i];
    if (m.life > 0) {
      m.life -= frameDt;
    } else {
      m.stay -= frameDt;
    }
    // Бледный кружок живёт, пока корабль не прилетит в точку клика (запасной лимит ~4 сек)
    const arrived = Math.hypot(player.x - m.x, player.y - m.y) < 50;
    if (arrived || m.stay <= 0) moveClickMarkers.splice(i, 1);
  }

  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx * TEMPO;
    p.y += p.vy * TEMPO;
    p.vx *= Math.pow(0.94, frameDt);
    p.vy *= Math.pow(0.94, frameDt);
    p.life -= frameDt;
    if (p.life <= 0) particles.splice(i, 1);
  }

  for (let i = activeBeams.length - 1; i >= 0; i--) {
    activeBeams[i].life -= frameDt;
    if (activeBeams[i].life <= 0) activeBeams.splice(i, 1);
  }

  for (let i = floatingTexts.length - 1; i >= 0; i--) {
    const ft = floatingTexts[i];
    ft.y -= 0.65 * TEMPO;
    ft.life -= frameDt;
    if (ft.life <= 0) floatingTexts.splice(i, 1);
  }

  if (upgradeBanner.timer > 0) upgradeBanner.timer -= frameDt;
}

// ============================================================================
// 10. ОТРИСОВКА МИРА, СПЕЦ-АТАК И БОЕВОГО HUD
// ============================================================================
function drawBackground(now = performance.now()) {
  // Базовый глубокий космос
  ctx.fillStyle = "#030712";
  ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

  // Слой 0: Самый глубокий слой — тусклые пиксельные звёздочки (дальний горизонт)
  for (let i = 0; i < 90; i++) {
    const st = DEEP_SPACE_STARS[i];
    const sx = (((st.x + bgOffsetX * st.speedMult) % GAME_WIDTH) + GAME_WIDTH) % GAME_WIDTH;
    const sy = (((st.y + bgOffsetY * st.speedMult) % GAME_HEIGHT) + GAME_HEIGHT) % GAME_HEIGHT;
    ctx.fillStyle = st.color;
    ctx.fillRect(Math.floor(sx), Math.floor(sy), st.size, st.size);
  }

  // Слой 1: Спрайт фоновой туманности (средний параллакс)
  if (hasSprite("background")) {
    ctx.save();
    ctx.globalAlpha = 0.88;
    const ox = (((bgOffsetX * 0.38) % GAME_WIDTH) + GAME_WIDTH) % GAME_WIDTH;
    const oy = (((bgOffsetY * 0.38) % GAME_HEIGHT) + GAME_HEIGHT) % GAME_HEIGHT;
    for (const dx of [ox - GAME_WIDTH, ox]) {
      for (const dy of [oy - GAME_HEIGHT, oy]) {
        ctx.drawImage(LOADED_IMAGES.background, dx, dy, GAME_WIDTH, GAME_HEIGHT);
      }
    }
    ctx.restore();
  }

  // Слой 2: Средние и ближние мерцающие звёзды (высокая динамика и глубина)
  for (let i = 90; i < DEEP_SPACE_STARS.length; i++) {
    const st = DEEP_SPACE_STARS[i];
    const sx = (((st.x + bgOffsetX * st.speedMult) % GAME_WIDTH) + GAME_WIDTH) % GAME_WIDTH;
    const sy = (((st.y + bgOffsetY * st.speedMult) % GAME_HEIGHT) + GAME_HEIGHT) % GAME_HEIGHT;
    const alpha = 0.65 + 0.35 * Math.sin(now * st.flickerSpeed + st.flickerPhase);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = st.color;
    ctx.fillRect(Math.floor(sx), Math.floor(sy), st.size, st.size);
    ctx.restore();
  }
}

function drawZonesAndMines(now) {
  // Плазменный шлейф — плавное дыхание размера и свечения
  for (const pz of plasmaZones) {
    ctx.save();
    const fadeIn = Math.min(1, (pz.maxLife - pz.life) / 22);
    const fadeOut = Math.min(1, pz.life / 55);
    const breath = 0.88 + 0.12 * Math.sin(now * 0.004 + (pz.phase || 0));
    const r = pz.radius * (0.94 + 0.08 * Math.sin(now * 0.003 + (pz.phase || 0)));
    ctx.globalAlpha = 0.6 * fadeIn * fadeOut * breath;
    // Тусклый тёмно-синий шлейф: глубокая заливка + приглушённая синяя кромка
    ctx.fillStyle = "rgba(30, 58, 138, 0.3)";
    ctx.strokeStyle = "#1d4ed8";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(pz.x, pz.y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "rgba(59, 130, 246, 0.3)";
    ctx.beginPath();
    ctx.arc(pz.x, pz.y, r * 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Мины
  for (const mn of mines) {
    ctx.save();
    ctx.translate(mn.x, mn.y);
    const pulse = 1 + Math.sin(now * 0.005) * 0.12;
    ctx.fillStyle = "#9a3412";
    ctx.strokeStyle = "#fb923c";
    ctx.lineWidth = 3;
    drawRegularPolygon(ctx, 0, 0, mn.size * pulse, 6, now * 0.0012);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = Math.sin(now * 0.006) > 0 ? "#ef4444" : "#fef08a";
    ctx.beginPath();
    ctx.arc(0, 0, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Грави-вихри
  for (const vx of vortexes) {
    ctx.save();
    ctx.translate(vx.x, vx.y);
    const fade = Math.min(1, vx.life / 40);
    ctx.globalAlpha = 0.72 * fade;
    const spin = now * 0.004;
    ctx.strokeStyle = "#c084fc";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, vx.radius * (0.92 + 0.08 * Math.sin(now * 0.005)), 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = "rgba(88, 28, 135, 0.45)";
    ctx.beginPath();
    ctx.arc(0, 0, vx.radius * 0.55, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#090d16";
    ctx.strokeStyle = "#e879f9";
    ctx.lineWidth = 2.5;
    drawRegularPolygon(ctx, 0, 0, 22, 6, spin);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Авто-турели
  for (const tr of turrets) {
    ctx.save();
    ctx.translate(tr.x, tr.y);
    ctx.fillStyle = "#065f46";
    ctx.strokeStyle = "#34d399";
    ctx.lineWidth = 3;
    drawRegularPolygon(ctx, 0, 0, tr.size, 6, now * 0.002);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#a7f3d0";
    ctx.beginPath();
    ctx.arc(0, 0, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

// Пухлая скруглённая 5-лучевая звезда (перламутровая «амброзия»)
function tracePuffyStar(c, r) {
  const pts = [];
  for (let k = 0; k < 10; k++) {
    const rad = k % 2 === 0 ? r : r * 0.55;
    const a = -Math.PI / 2 + (Math.PI * k) / 5;
    pts.push({ x: Math.cos(a) * rad, y: Math.sin(a) * rad });
  }
  c.beginPath();
  c.moveTo((pts[9].x + pts[0].x) / 2, (pts[9].y + pts[0].y) / 2);
  for (let k = 0; k < 10; k++) {
    const p = pts[k];
    const n = pts[(k + 1) % 10];
    c.quadraticCurveTo(p.x, p.y, (p.x + n.x) / 2, (p.y + n.y) / 2);
  }
  c.closePath();
}

function drawPuffyPearlStar(c, x, y, radius, now, outlineColor) {
  const t = (now || 0) / 1200;
  c.save();
  c.translate(x, y);
  c.rotate(Math.sin(t) * 0.14);
  const grad = c.createLinearGradient(-radius, -radius, radius, radius);
  grad.addColorStop(0, "#67e8f9");
  grad.addColorStop(0.5, "#f472b6");
  grad.addColorStop(1, "#fde047");
  c.fillStyle = grad;
  c.strokeStyle = outlineColor || "rgba(255, 255, 255, 0.9)";
  c.lineWidth = Math.max(1.5, radius * 0.08);
  tracePuffyStar(c, radius);
  c.fill();
  c.stroke();

  c.fillStyle = "rgba(255, 255, 255, 0.85)";
  c.beginPath();
  c.ellipse(-radius * 0.26, -radius * 0.3, radius * 0.2, radius * 0.11, -0.5, 0, Math.PI * 2);
  c.fill();
  c.restore();
}

function drawDrops() {
  const now = performance.now();
  for (const d of drops) {
    ctx.save();
    ctx.translate(d.x, d.y);
    if (d.life < 120 && Math.floor(d.life / 8) % 2 === 0) {
      ctx.globalAlpha = 0.4;
    }

    if (d.kind === "coin") {
      if (hasSprite("coin")) {
        ctx.drawImage(LOADED_IMAGES.coin, -d.size, -d.size, d.size * 2, d.size * 2);
      } else {
        drawPuffyPearlStar(ctx, 0, 0, d.size * 1.15, now, "#fde047");
      }
    } else if (d.kind === "heal") {
      if (hasSprite("drop_heal")) {
        ctx.drawImage(LOADED_IMAGES.drop_heal, -d.size, -d.size, d.size * 2, d.size * 2);
      } else {
        ctx.fillStyle = "#16a34a";
        ctx.strokeStyle = "#bbf7d0";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, d.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "#ffffff";
        ctx.fillRect(-d.size * 0.5, -d.size * 0.16, d.size, d.size * 0.32);
        ctx.fillRect(-d.size * 0.16, -d.size * 0.5, d.size * 0.32, d.size);
      }
    } else if (d.kind === "overdrive") {
      if (hasSprite("drop_overdrive")) {
        ctx.drawImage(LOADED_IMAGES.drop_overdrive, -d.size, -d.size, d.size * 2, d.size * 2);
      } else {
        ctx.fillStyle = "#0284c7";
        ctx.strokeStyle = "#bae6fd";
        ctx.lineWidth = 3;
        drawRegularPolygon(ctx, 0, 0, d.size, 4, 0);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "#fde047";
        ctx.beginPath();
        ctx.moveTo(4, -12);
        ctx.lineTo(-8, 2);
        ctx.lineTo(1, 2);
        ctx.lineTo(-4, 12);
        ctx.lineTo(8, -2);
        ctx.lineTo(-1, -2);
        ctx.closePath();
        ctx.fill();
      }
    } else if (d.kind === "crit") {
      ctx.fillStyle = "#b91c1c";
      ctx.strokeStyle = "#fca5a5";
      ctx.lineWidth = 3;
      drawRegularPolygon(ctx, 0, 0, d.size, 5, -Math.PI / 2);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2.5;
      for (let k = 0; k < 3; k++) {
        const a = (Math.PI / 3) * k;
        ctx.beginPath();
        ctx.moveTo(-Math.cos(a) * d.size * 0.45, -Math.sin(a) * d.size * 0.45);
        ctx.lineTo(Math.cos(a) * d.size * 0.45, Math.sin(a) * d.size * 0.45);
        ctx.stroke();
      }
    } else if (d.kind === "shield") {
      if (hasSprite("drop_shield")) {
        ctx.drawImage(LOADED_IMAGES.drop_shield, -d.size, -d.size, d.size * 2, d.size * 2);
      } else {
        ctx.fillStyle = "#2563eb";
        ctx.strokeStyle = "#93c5fd";
        ctx.lineWidth = 3;
        drawRegularPolygon(ctx, 0, 0, d.size, 6, Math.PI / 6);
        ctx.fill();
        ctx.stroke();

        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, d.size * 0.48, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    ctx.restore();
  }
}

function drawPlayerAndOrbitals(now) {
  // Отрисовка орбитальных сфер вокруг корабля
  if (player.weapons.orbitals) {
    const lvl = player.weapons.orbitals;
    const orbCount = Math.min(7, lvl); // Сколько сфер дамажит — столько же и крутится
    const orbRadius = 115;
    const rotSpeed = 0.0028 + lvl * 0.00035;

    ctx.save();
    ctx.strokeStyle = "rgba(168, 85, 247, 0.25)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(player.x, player.y, orbRadius, 0, Math.PI * 2);
    ctx.stroke();

    for (let k = 0; k < orbCount; k++) {
      const a = now * rotSpeed + (Math.PI * 2 * k) / orbCount;
      const ox = player.x + Math.cos(a) * orbRadius;
      const oy = player.y + Math.sin(a) * orbRadius;

      ctx.fillStyle = "#a855f7";
      ctx.strokeStyle = "#f3e8ff";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(ox, oy, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  ctx.save();
  ctx.translate(player.x, player.y);

  if (now < player.invulnUntil) {
    ctx.globalAlpha = 0.55 + 0.35 * Math.sin(now * 0.012);
  }

  if (now < player.overdriveUntil) {
    const odWave = 0.5 + 0.5 * Math.sin(now * 0.005);
    ctx.strokeStyle = `rgba(56, 189, 248, ${0.45 + 0.35 * odWave})`;
    ctx.lineWidth = 3 + odWave * 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, player.size + 9 + odWave * 4, 0, Math.PI * 2);
    ctx.stroke();
  }

  if (now < player.shieldUntil) {
    const shWave = 0.5 + 0.5 * Math.sin(now * 0.004);
    const shR = player.size + 16 + shWave * 5;
    ctx.fillStyle = `rgba(59, 130, 246, ${0.16 + 0.12 * shWave})`;
    ctx.strokeStyle = `rgba(96, 165, 250, ${0.65 + 0.3 * shWave})`;
    ctx.lineWidth = 3.5 + shWave * 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, shR, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  const thrustGoal = Math.hypot(player.targetX - player.x, player.targetY - player.y) > 5 ? 1 : 0;
  shipThrust += (thrustGoal - shipThrust) * Math.min(1, 0.14 * frameDt);
  ctx.rotate(player.angle);
  drawShipSprite(ctx, player.shipId, player.size, shipThrust);
  ctx.restore();

  // Полоска HP персонажа прямо снизу под кораблём игрока
  const pBarW = 74;
  const pBarH = 9;
  const pBarX = player.x - pBarW / 2;
  const pBarY = player.y + player.size + 14;
  const hpRatio = Math.max(0, Math.min(1, player.hp / player.maxHp));

  ctx.save();
  ctx.fillStyle = "rgba(9, 14, 26, 0.88)";
  ctx.strokeStyle = "rgba(255, 255, 255, 0.7)";
  ctx.lineWidth = 1.5;
  ctx.fillRect(pBarX, pBarY, pBarW, pBarH);
  ctx.strokeRect(pBarX, pBarY, pBarW, pBarH);

  ctx.fillStyle = hpRatio > 0.5 ? "#22c55e" : hpRatio > 0.25 ? "#f59e0b" : "#ef4444";
  ctx.fillRect(pBarX + 1.5, pBarY + 1.5, (pBarW - 3) * hpRatio, pBarH - 3);

  // Полоска кулдауна шифта прямо под полоской HP (появляется только если шифт прокачан)
  if ((player.buffs.buff_shift || 0) > 0) {
    const sBarW = pBarW;
    const sBarH = 5;
    const sBarX = pBarX;
    const sBarY = pBarY + pBarH + 3;
    const shiftRem = Math.max(0, shiftReadyAt - now);
    const shiftTotal = Math.max(1, player.shiftCooldownMs || 5000);
    const shiftFrac = Math.max(0, Math.min(1, 1 - shiftRem / shiftTotal));

    ctx.fillStyle = "rgba(4, 10, 20, 0.9)";
    ctx.strokeStyle = "rgba(56, 189, 248, 0.55)";
    ctx.lineWidth = 1;
    ctx.fillRect(sBarX, sBarY, sBarW, sBarH);
    ctx.strokeRect(sBarX, sBarY, sBarW, sBarH);

    ctx.fillStyle = shiftFrac >= 1 ? "#38bdf8" : "#4ade80";
    ctx.fillRect(sBarX + 1, sBarY + 1, (sBarW - 2) * shiftFrac, sBarH - 2);
  }

  ctx.restore();
}

function drawEnemies(now) {
  for (const enemy of enemies) {
    if (enemy.isBoss && enemy.warnUntil && now < enemy.warnUntil) {
      ctx.save();
      ctx.strokeStyle = "rgba(244, 63, 94, 0.75)";
      ctx.lineWidth = 8;
      ctx.setLineDash([18, 12]);
      ctx.beginPath();
      ctx.moveTo(enemy.x, enemy.y);
      ctx.lineTo(enemy.warnTargetX, enemy.warnTargetY);
      ctx.stroke();
      ctx.restore();
    }

    const enemyAngle = enemy.moveAngle !== undefined
      ? enemy.moveAngle
      : Math.atan2(player.y - enemy.y, player.x - enemy.x);
    ctx.save();
    ctx.translate(enemy.x, enemy.y);
    ctx.rotate(enemyAngle);
    drawEnemySprite(ctx, enemy, now);
    ctx.restore();

    // Полоска HP врагов сверху — появляется только после первого попадания
    if (!enemy.isBoss && enemy.maxHealth > 1 && enemy.health < enemy.maxHealth) {
      const bw = enemy.size * 1.5;
      const bh = 6;
      const bx = enemy.x - bw / 2;
      const by = enemy.y - enemy.size - 13;
      ctx.fillStyle = "rgba(0, 0, 0, 0.72)";
      ctx.fillRect(bx, by, bw, bh);
      ctx.fillStyle = "#ef4444";
      ctx.fillRect(bx, by, bw * Math.max(0, enemy.health / enemy.maxHealth), bh);
    }
  }
}

function drawBulletsAndBeams(now) {
  for (const bullet of bullets) {
    ctx.save();
    ctx.translate(bullet.x, bullet.y);
    ctx.rotate(bullet.angle);
    if (!bullet.color && hasSprite("bullet")) {
      ctx.drawImage(LOADED_IMAGES.bullet, -bullet.size, -bullet.size, bullet.size * 2, bullet.size * 2);
    } else {
      ctx.fillStyle = bullet.color || "#38bdf8";
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, bullet.size * 0.62, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  // Крылатые ракеты
  for (const m of missiles) {
    ctx.save();
    ctx.translate(m.x, m.y);
    ctx.rotate(m.angle);
    ctx.fillStyle = "#ef4444";
    ctx.strokeStyle = "#fde047";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(m.size * 1.2, 0);
    ctx.lineTo(-m.size * 0.9, -m.size * 0.65);
    ctx.lineTo(-m.size * 0.9, m.size * 0.65);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Фазовые бумеранги
  for (const bm of boomerangs) {
    ctx.save();
    ctx.translate(bm.x, bm.y);
    ctx.rotate(bm.spin);
    ctx.strokeStyle = "#22d3ee";
    ctx.fillStyle = "rgba(34, 211, 238, 0.35)";
    ctx.lineWidth = 3.5;
    drawRegularPolygon(ctx, 0, 0, bm.size, 4, 0);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Рикошет-диски
  for (const rc of ricochets) {
    ctx.save();
    ctx.translate(rc.x, rc.y);
    ctx.fillStyle = "#f472b6";
    ctx.strokeStyle = "#fbcfe8";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, rc.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Лучи, молнии, взрывы и силовые волны
  for (const bm of activeBeams) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, bm.life / bm.maxLife);
    if (bm.kind === "lightning") {
      // Зазубренная электрическая дуга между точками удара (перегенерируется каждый кадр = треск)
      const jag = [bm.points[0]];
      for (let i = 0; i < bm.points.length - 1; i++) {
        const a = bm.points[i];
        const b = bm.points[i + 1];
        const segLen = Math.hypot(b.x - a.x, b.y - a.y) || 1;
        const segs = Math.max(4, Math.round(segLen / 45));
        const nx = -(b.y - a.y) / segLen;
        const ny = (b.x - a.x) / segLen;
        for (let s = 1; s < segs; s++) {
          const t = s / segs;
          const off = (Math.random() - 0.5) * 2 * Math.sin(t * Math.PI) * Math.min(32, segLen * 0.2);
          jag.push({
            x: a.x + (b.x - a.x) * t + nx * off,
            y: a.y + (b.y - a.y) * t + ny * off
          });
        }
        jag.push(b);
      }

      const traceBolt = () => {
        ctx.beginPath();
        ctx.moveTo(jag[0].x, jag[0].y);
        for (let i = 1; i < jag.length; i++) ctx.lineTo(jag[i].x, jag[i].y);
        ctx.stroke();
      };

      ctx.shadowColor = "#60a5fa";
      ctx.shadowBlur = 26;
      ctx.strokeStyle = "rgba(59, 130, 246, 0.5)";
      ctx.lineWidth = 15;
      traceBolt();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = "#93c5fd";
      ctx.lineWidth = 5;
      traceBolt();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2;
      traceBolt();

      // Короткие ответвления дуги
      ctx.strokeStyle = "rgba(147, 197, 253, 0.75)";
      ctx.lineWidth = 2.5;
      for (let k = 2; k < jag.length - 1; k += 3) {
        if (Math.random() < 0.45) {
          const p = jag[k];
          const ba = Math.random() * Math.PI * 2;
          const bl = 16 + Math.random() * 26;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x + Math.cos(ba) * bl * 0.55, p.y + Math.sin(ba) * bl * 0.55);
          ctx.lineTo(p.x + Math.cos(ba + 0.6) * bl, p.y + Math.sin(ba + 0.6) * bl);
          ctx.stroke();
        }
      }
    } else if (bm.kind === "railgun") {
      ctx.strokeStyle = "#f0abfc";
      ctx.lineWidth = bm.width;
      ctx.beginPath();
      ctx.moveTo(bm.x1, bm.y1);
      ctx.lineTo(bm.x2, bm.y2);
      ctx.stroke();

      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = bm.width * 0.4;
      ctx.beginPath();
      ctx.moveTo(bm.x1, bm.y1);
      ctx.lineTo(bm.x2, bm.y2);
      ctx.stroke();
    } else if (bm.kind === "shockwave" || bm.kind === "cryo") {
      const progress = 1 - bm.life / bm.maxLife;
      const curR = bm.maxR * progress;
      ctx.strokeStyle = bm.kind === "cryo" ? "#67e8f9" : "#2dd4bf";
      ctx.fillStyle = bm.kind === "cryo" ? "rgba(103, 232, 249, 0.14)" : "transparent";
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(bm.x, bm.y, curR, 0, Math.PI * 2);
      if (bm.kind === "cryo") ctx.fill();
      ctx.stroke();
    } else if (bm.kind === "strike" || bm.kind === "explosion") {
      ctx.fillStyle = bm.kind === "strike" ? "rgba(250, 204, 21, 0.38)" : "rgba(239, 68, 68, 0.35)";
      ctx.strokeStyle = bm.kind === "strike" ? "#fef08a" : "#fca5a5";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(bm.x, bm.y, bm.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (bm.kind === "splash") {
      // Перламутровый сверкающий SPLASH!-удар на всё поле
      const progress = 1 - bm.life / bm.maxLife;
      const r1 = bm.maxR * progress;
      const r2 = bm.maxR * Math.max(0, progress - 0.14);
      ctx.shadowColor = "#67e8f9";
      ctx.shadowBlur = 32;
      ctx.strokeStyle = "#a5f3fc";
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.arc(bm.x, bm.y, r1, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = "#f472b6";
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.arc(bm.x, bm.y, r2, 0, Math.PI * 2);
      ctx.stroke();

      // Сияющие лучи-вспышки из центра
      ctx.strokeStyle = "#fef08a";
      ctx.lineWidth = 3;
      for (let k = 0; k < 12; k++) {
        const a = (Math.PI * 2 * k) / 12 + progress * 0.6;
        ctx.beginPath();
        ctx.moveTo(bm.x + Math.cos(a) * (r2 * 0.7), bm.y + Math.sin(a) * (r2 * 0.7));
        ctx.lineTo(bm.x + Math.cos(a) * (r1 * 1.04), bm.y + Math.sin(a) * (r1 * 1.04));
        ctx.stroke();
      }
      ctx.shadowBlur = 0;
    }
    ctx.restore();
  }

  // Вражеские пули
  for (const eb of enemyBullets) {
    ctx.save();
    ctx.translate(eb.x, eb.y);
    if (eb.dark) {
      // Тёмная тяжёлая сфера: угольное ядро + мерцающий фиолетово-алый ореол и искры
      const flick = 0.75 + 0.25 * Math.sin(now * 0.02 + eb.x * 0.13 + eb.y * 0.07);
      ctx.globalAlpha = 0.5 * flick;
      ctx.fillStyle = "#f43f5e";
      ctx.beginPath();
      ctx.arc(0, 0, eb.size * 1.55, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 0.75 * flick;
      ctx.strokeStyle = "#e879f9";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, eb.size * 1.15, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.fillStyle = "#090d16";
      ctx.beginPath();
      ctx.arc(0, 0, eb.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(232, 121, 249, 0.8)";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, 0, eb.size - 1, 0, Math.PI * 2);
      ctx.stroke();
      // Искорки-мерцание вокруг ядра
      for (let s = 0; s < 3; s++) {
        const sa = now * 0.008 + s * 2.1;
        const sr = eb.size + 6 + Math.sin(now * 0.015 + s) * 3;
        ctx.fillStyle = s === 1 ? "#f43f5e" : "#e879f9";
        ctx.beginPath();
        ctx.arc(Math.cos(sa) * sr, Math.sin(sa) * sr, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (hasSprite("enemy_bullet")) {
      ctx.drawImage(LOADED_IMAGES.enemy_bullet, -eb.size, -eb.size, eb.size * 2, eb.size * 2);
    } else {
      ctx.fillStyle = "#f43f5e";
      ctx.strokeStyle = "#fecdd3";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, eb.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }
}

function drawParticlesAndTexts() {
  // Без ctx.save/restore на элемент: на сотнях частиц это главный пожиратель кадра
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life / 35);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  ctx.textAlign = "center";
  for (const ft of floatingTexts) {
    ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
    ctx.font = "bold " + (ft.size || 30) + "px Arial";
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x, ft.y);
  }
  ctx.globalAlpha = 1;
}

// Маркер цели перемещения в стиле Dota 2: вспышка шевронов + бледный мигающий кружок до прибытия корабля
function drawMoveClickMarkers(now) {
  for (const m of moveClickMarkers) {
    ctx.save();

    if (m.life > 0) {
      const p = 1 - m.life / m.maxLife;
      ctx.globalAlpha = Math.max(0, m.life / m.maxLife);
      ctx.fillStyle = "#34d399";
      ctx.strokeStyle = "#a7f3d0";
      ctx.lineWidth = 3;

      const dist = 30 - p * 16;
      for (let k = 0; k < 4; k++) {
        const a = Math.PI / 4 + (Math.PI / 2) * k;
        const cx = m.x + Math.cos(a) * dist;
        const cy = m.y + Math.sin(a) * dist;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(a + Math.PI);
        ctx.beginPath();
        ctx.moveTo(9, 0);
        ctx.lineTo(-5, -7);
        ctx.lineTo(-5, 7);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      ctx.beginPath();
      ctx.arc(m.x, m.y, 4 + p * 4, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      // Мигающий курсор из зелёных стрелочек, пока корабль летит к точке
      const blink = 0.3 + 0.26 * Math.sin((now || 0) * 0.007);
      ctx.globalAlpha = Math.max(0.12, blink);
      ctx.fillStyle = "#34d399";
      ctx.strokeStyle = "#a7f3d0";
      ctx.lineWidth = 2;

      const dist = 20 + 5 * Math.sin((now || 0) * 0.009);
      for (let k = 0; k < 4; k++) {
        const a = Math.PI / 4 + (Math.PI / 2) * k;
        const cx = m.x + Math.cos(a) * dist;
        const cy = m.y + Math.sin(a) * dist;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(a + Math.PI);
        ctx.beginPath();
        ctx.moveTo(9, 0);
        ctx.lineTo(-5, -7);
        ctx.lineTo(-5, 7);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }

    ctx.restore();
  }
}

function drawHUD(now) {
  ctx.save();

  // Затемняющий градиент сверху: защищает читаемость HUD и отделяет интерфейс
  const topGrad = ctx.createLinearGradient(0, 0, 0, 218);
  topGrad.addColorStop(0, "rgba(2, 6, 15, 0.96)");
  topGrad.addColorStop(0.75, "rgba(2, 6, 15, 0.82)");
  topGrad.addColorStop(1, "rgba(2, 6, 15, 0.0)");
  ctx.fillStyle = topGrad;
  ctx.fillRect(0, 0, GAME_WIDTH, 218);

  // Пунктирная кислотно-зелёная разделительная линия под полоской уровня
  ctx.save();
  ctx.strokeStyle = "#bef264"; // Кислотно-зелёный, ближе к жёлтому
  ctx.lineWidth = 3.5;
  ctx.setLineDash([14, 10]);
  ctx.shadowColor = "#bef264";
  ctx.shadowBlur = 12;
  ctx.beginPath();
  ctx.moveTo(16, 216);
  ctx.lineTo(GAME_WIDTH - 16, 216);
  ctx.stroke();
  ctx.restore();

  // 1. Карточка аватара корабля с бейджем LVL + инфо-блок (скошенные шрифты)
  const rr = (x, y, w, h, r) => {
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, w, h, r); else ctx.rect(x, y, w, h);
  };
  const avX = 34, avY = 24, avS = 112;
  ctx.fillStyle = "rgba(8, 14, 26, 0.88)";
  ctx.strokeStyle = "#38bdf8";
  ctx.lineWidth = 3;
  rr(avX, avY, avS, avS, 18);
  ctx.fill();
  ctx.stroke();
  ctx.save();
  ctx.beginPath();
  ctx.rect(avX + 5, avY + 5, avS - 10, avS - 10);
  ctx.clip();
  const avaKey = (SHIPS.find(sh => sh.id === player.shipId) || {}).avatarSprite;
  if (avaKey && hasSprite(avaKey)) {
    const avaImg = LOADED_IMAGES[avaKey];
    const inner = avS - 10;
    const scale = Math.max(inner / avaImg.naturalWidth, inner / avaImg.naturalHeight);
    const dw = avaImg.naturalWidth * scale, dh = avaImg.naturalHeight * scale;
    ctx.drawImage(avaImg, avX + 5 + (inner - dw) / 2, avY + 5 + (inner - dh) / 2, dw, dh);
  } else {
    ctx.translate(avX + avS / 2, avY + avS / 2 - 6);
    drawShipSprite(ctx, player.shipId, 30);
  }
  ctx.restore();
  // Циановый бейдж уровня внизу карточки
  ctx.font = "italic 800 24px Arial";
  const lvlTxt = `LVL ${playerLevel}`;
  const lvlW = ctx.measureText(lvlTxt).width + 32;
  rr(avX + (avS - lvlW) / 2, avY + avS - 16, lvlW, 30, 15);
  ctx.fillStyle = "#0284c7";
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(lvlTxt, avX + avS / 2, avY + avS - 16 + 16);

  // Инфо-блок справа от аватара: имя / SCORE / COINS
  const shipMeta = SHIPS.find(sh => sh.id === player.shipId) || SHIPS[0];
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.font = "italic 800 28px Arial";
  ctx.fillStyle = "#ffffff";
  ctx.fillText(shipMeta.name, 176, 48);
  ctx.font = "italic 800 40px Arial";
  const scoreStr = `SCORE: ${score}`;
  ctx.fillText(scoreStr, 176, 92);
  ctx.font = "italic 800 32px Arial";
  ctx.fillStyle = "#ffd84d";
  ctx.fillText(`COINS: ${saveData.coins}`, 176, 134);
  if (comboMult > 1) {
    const comboColors = { 2: "#4ade80", 3: "#22d3ee", 5: "#c084fc", 8: "#f472b6", 13: "#fde047" };
    ctx.fillStyle = comboColors[comboMult] || "#4ade80";
    ctx.font = "italic 800 26px Arial";
    ctx.textAlign = "right";
    ctx.fillText(`COMBO x${comboMult}`, 430, 96);
    ctx.textAlign = "left";
  }

  // 1.4. Цифровой таймер забега и статус волны (каноны Brotato / Vampire Survivors)
  const waveInfo = getCurrentWaveInfo(runElapsedMs);
  const totalSec = Math.floor(runElapsedMs / 1000);
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  const timeStr = String(m).padStart(2, "0") + ":" + String(s).padStart(2, "0");

  // Оповещение о смене волны
  if (waveInfo.index !== lastAnnouncedWaveIndex && !waveInfo.wave.isBoss) {
    lastAnnouncedWaveIndex = waveInfo.index;
    upgradeBanner = { text: waveInfo.wave.name, timer: 140 };
  }

  const timerCenterX = 680;
  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  const remSecVal = (waveInfo && typeof waveInfo.remSec === "number") ? waveInfo.remSec : 0;
  const remM = Math.floor(remSecVal / 60);
  const remS = remSecVal % 60;
  const countdownStr = String(remM).padStart(2, "0") + ":" + String(remS).padStart(2, "0");

  // Таймер обратного отсчёта появляется ТОЛЬКО на последней минуте волны (remSecVal <= 60) или во время дуэли с боссом
  const showCountdown = (waveInfo && remSecVal <= 60) || Boolean(activeBoss);

  if (activeBoss) {
    ctx.font = "italic 900 22px Arial";
    ctx.shadowColor = "#facc15";
    ctx.shadowBlur = 8;
    ctx.fillStyle = "#facc15";
    ctx.fillText("BOSS", timerCenterX, 34);

    ctx.font = "italic 800 11px Arial";
    ctx.shadowBlur = 0;
    ctx.fillStyle = "rgba(250, 204, 21, 0.85)";
    ctx.fillText("DUEL", timerCenterX, 54);
  } else if (showCountdown) {
    ctx.font = "italic 900 22px Arial";
    ctx.shadowColor = (waveInfo && waveInfo.bossIncoming) ? "#f43f5e" : "#38bdf8";
    ctx.shadowBlur = (waveInfo && waveInfo.bossIncoming) ? 10 : 5;

    if (waveInfo && waveInfo.bossIncoming) {
      const pulse = 0.7 + 0.3 * Math.sin(now * 0.018);
      ctx.fillStyle = "rgba(244, 63, 94, " + pulse + ")";
      ctx.fillText("⚠ " + countdownStr, timerCenterX, 34);
    } else {
      ctx.fillStyle = "#f8fafc";
      ctx.fillText(countdownStr, timerCenterX, 34);
    }

    ctx.font = "italic 800 11px Arial";
    ctx.shadowBlur = 0;
    ctx.fillStyle = (waveInfo && waveInfo.bossIncoming) ? "#f87171" : "rgba(148, 163, 184, 0.8)";
    const rawWaveName = (waveInfo && waveInfo.wave && waveInfo.wave.name) ? waveInfo.wave.name : "PATROL";
    const subText = (waveInfo && waveInfo.bossIncoming) ? "BOSS INCOMING" : rawWaveName.replace(/WAVE \d+:\s*/, "");
    ctx.fillText(subText, timerCenterX, 54);
  } else {
    // До последней минуты таймер скрыт — по центру лаконично отображается текущая волна
    const rawWaveName = (waveInfo && waveInfo.wave && waveInfo.wave.name) ? waveInfo.wave.name : "PATROL";
    ctx.font = "italic 800 14px Arial";
    ctx.shadowColor = "#38bdf8";
    ctx.shadowBlur = 4;
    ctx.fillStyle = "rgba(226, 232, 240, 0.85)";
    ctx.fillText(rawWaveName, timerCenterX, 44);
  }
  ctx.restore();

  // 1.5. Верхняя правая перламутровая полоса заряда SPLASH! + 3 звезды забега (144 / 377 / 610)
  const starBarX = 460;
  const starBarW = 440;
  const starBarY = 112;
  const maxStarScore = RUN_STAR_MILESTONES[RUN_STAR_MILESTONES.length - 1].score;
  const splashRatio = getSplashBarRatio();
  const splashReady = splashRatio >= 1;
  const barH = splashReady ? 22 : 13;

  // Подсветка-пульс вокруг полосы — шкала должна быть заметной
  ctx.fillStyle = "rgba(15, 23, 42, 0.88)";
  ctx.fillRect(starBarX - 3, starBarY - barH / 2 - 3, starBarW + 6, barH + 6);
  ctx.strokeStyle = "rgba(103, 232, 249, 0.55)";
  ctx.lineWidth = 2;
  ctx.strokeRect(starBarX - 3, starBarY - barH / 2 - 3, starBarW + 6, barH + 6);

  if (splashReady) {
    // Мерцающее перламутровое свечение вокруг полной полосы
    const glowA = 0.3 + 0.22 * Math.sin((now || 0) * 0.012);
    ctx.save();
    ctx.globalAlpha = glowA;
    ctx.fillStyle = "#f472b6";
    ctx.fillRect(starBarX - 8, starBarY - barH / 2 - 8, starBarW + 16, barH + 16);
    ctx.restore();

    // Перламутровая переливающаяся заливка, когда полоса полная и готова к нажатию
    const shift = 0.5 + 0.5 * Math.sin((now || 0) * 0.006);
    const pGrad = ctx.createLinearGradient(starBarX, starBarY, starBarX + starBarW, starBarY);
    pGrad.addColorStop(0, "#67e8f9");
    pGrad.addColorStop(0.5, shift > 0.5 ? "#f472b6" : "#e879f9");
    pGrad.addColorStop(1, "#fde047");
    ctx.fillStyle = pGrad;
    ctx.fillRect(starBarX, starBarY - barH / 2, starBarW, barH);
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2.5;
    ctx.strokeRect(starBarX - 1, starBarY - barH / 2 - 1, starBarW + 2, barH + 2);
  } else {
    const cGrad = ctx.createLinearGradient(starBarX, starBarY, starBarX + starBarW, starBarY);
    cGrad.addColorStop(0, "#38bdf8");
    cGrad.addColorStop(1, "#f472b6");
    ctx.fillStyle = cGrad;
    ctx.fillRect(starBarX, starBarY - barH / 2, starBarW * splashRatio, barH);
  }

  for (let k = 0; k < RUN_STAR_MILESTONES.length; k++) {
    const st = RUN_STAR_MILESTONES[k];
    const sx = starBarX + (st.score / maxStarScore) * starBarW;
    const earned = score >= st.score;
    if (earned) {
      drawPuffyPearlStar(ctx, sx, starBarY, 11, now);
    } else {
      ctx.fillStyle = "rgba(255, 255, 255, 0.35)";
      ctx.strokeStyle = "rgba(255, 255, 255, 0.55)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(sx, starBarY, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  // Большая ломаная кнопка под полосой: SPLASH! со 2-й звезды, BUMP SPLASH! на полной
  if (splashRatio >= MID_SPLASH_RATIO) {
    const btnX = starBarX + 12;
    const btnW = starBarW - 24;
    const btnY = starBarY + barH / 2 + 30;
    const btnH = 54;
    const pulse = 0.78 + 0.22 * Math.sin((now || 0) * 0.012);
    const jagSeed = Math.floor((now || 0) / 150); // зубцы «передёргиваются» каждые ~150 мс

    ctx.save();
    ctx.globalAlpha = pulse;
    ctx.beginPath();
    // Хаотичный ломаный контур: верх с зубцами, правый торец, низ с зубцами, левый торец
    ctx.moveTo(btnX - 6, btnY + 6);
    for (let i = 0; i <= 12; i++) {
      const px = btnX + (i / 12) * btnW;
      const py = btnY + (((i * 7 + jagSeed * 3) % 3) - 1) * 7;
      ctx.lineTo(px, py);
    }
    ctx.lineTo(btnX + btnW + 8, btnY + btnH * 0.3);
    ctx.lineTo(btnX + btnW + 3, btnY + btnH - 6);
    for (let i = 12; i >= 0; i--) {
      const px = btnX + (i / 12) * btnW;
      const py = btnY + btnH + (((i * 11 + jagSeed * 5) % 3) - 1) * 7;
      ctx.lineTo(px, py);
    }
    ctx.lineTo(btnX - 9, btnY + btnH * 0.62);
    ctx.closePath();

    const btnGrad = ctx.createLinearGradient(btnX, btnY, btnX + btnW, btnY + btnH);
    btnGrad.addColorStop(0, "rgba(14, 116, 144, 0.95)");
    btnGrad.addColorStop(0.5, "rgba(190, 24, 93, 0.92)");
    btnGrad.addColorStop(1, "rgba(8, 47, 73, 0.95)");
    ctx.fillStyle = btnGrad;
    ctx.fill();
    ctx.strokeStyle = "#fde047";
    ctx.lineWidth = 3;
    ctx.stroke();

    const btnLabel = splashReady ? "BUMP SPLASH!" : "SPLASH!";
    ctx.font = "italic 800 " + (splashReady ? 30 : 36) + "px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 6;
    ctx.strokeText(btnLabel, btnX + btnW / 2, btnY + btnH / 2 + 1);
    ctx.fillStyle = "#fef9c3";
    ctx.fillText(btnLabel, btnX + btnW / 2, btnY + btnH / 2 + 1);
    ctx.restore();

    // На полной шкале (BUMP SPLASH!) — пульсирующий пиксельный указатель-рука 👆
    if (splashReady) {
      ctx.save();
      const handBob = Math.sin((now || 0) * 0.009) * 5;
      const hx = btnX + btnW / 2;
      const hy = btnY + btnH + 18 + handBob;

      // Пиксельная рука (белая с тёмной обводкой)
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(hx - 14, hy + 2, 28, 32);
      ctx.fillRect(hx - 5, hy - 14, 10, 20);

      ctx.fillStyle = "#ffffff";
      ctx.fillRect(hx - 11, hy + 5, 22, 26);
      ctx.fillRect(hx - 3, hy - 12, 6, 20);

      // Бейдж с подсказкой «ЛКМ + ПКМ»
      ctx.font = "italic 900 22px Arial";
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 5;
      ctx.strokeText("ЛКМ + ПКМ", hx, hy + 38);
      ctx.fillStyle = "#fde047";
      ctx.fillText("ЛКМ + ПКМ", hx, hy + 38);
      ctx.restore();
    }
  } else if (splashRatio >= BUMP_STAGE_RATIO) {
    // Ступень первой звезды (~24%): компактная ломаная кнопка BUMP! (только толчок)
    const hbX = starBarX + 14;
    const hbW = starBarW - 28;
    const hbY = starBarY + barH / 2 + 14;
    const hbH = 38;
    const pulse = 0.62 + 0.22 * Math.sin((now || 0) * 0.011);
    const jagSeed = Math.floor((now || 0) / 160);

    ctx.save();
    ctx.globalAlpha = pulse;
    ctx.beginPath();
    ctx.moveTo(hbX - 5, hbY + 5);
    for (let i = 0; i <= 10; i++) {
      ctx.lineTo(hbX + (i / 10) * hbW, hbY + (((i * 5 + jagSeed * 2) % 3) - 1) * 5);
    }
    ctx.lineTo(hbX + hbW + 6, hbY + hbH * 0.3);
    ctx.lineTo(hbX + hbW + 2, hbY + hbH - 5);
    for (let i = 10; i >= 0; i--) {
      ctx.lineTo(hbX + (i / 10) * hbW, hbY + hbH + (((i * 8 + jagSeed * 4) % 3) - 1) * 5);
    }
    ctx.lineTo(hbX - 7, hbY + hbH * 0.62);
    ctx.closePath();

    const hbGrad = ctx.createLinearGradient(hbX, hbY, hbX + hbW, hbY + hbH);
    hbGrad.addColorStop(0, "rgba(8, 51, 68, 0.92)");
    hbGrad.addColorStop(0.5, "rgba(14, 116, 144, 0.9)");
    hbGrad.addColorStop(1, "rgba(8, 51, 68, 0.92)");
    ctx.fillStyle = hbGrad;
    ctx.fill();
    ctx.strokeStyle = "#67e8f9";
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.font = "italic 800 22px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 5;
    ctx.strokeText("BUMP!", hbX + hbW / 2, hbY + hbH / 2 + 1);
    ctx.fillStyle = "#a5f3fc";
    ctx.fillText("BUMP!", hbX + hbW / 2, hbY + hbH / 2 + 1);
    ctx.restore();
  }

  // 2. Скошенный XP-бар-параллелограмм под аватаром и счётом
  const xpBarX = 34, xpBarY = 165, xpBarW = 386, xpBarH = 34, xpSkew = 16;
  const xpRatio = Math.min(1, Math.max(0, playerXp / xpToNext));
  ctx.beginPath();
  ctx.moveTo(xpBarX + xpSkew, xpBarY);
  ctx.lineTo(xpBarX + xpBarW, xpBarY);
  ctx.lineTo(xpBarX + xpBarW - xpSkew, xpBarY + xpBarH);
  ctx.lineTo(xpBarX, xpBarY + xpBarH);
  ctx.closePath();
  ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
  ctx.fill();
  ctx.strokeStyle = "rgba(56, 189, 248, 0.6)";
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = "#0ea5e9";
  ctx.fillRect(xpBarX, xpBarY, xpBarW * xpRatio, xpBarH);
  ctx.restore();
  ctx.fillStyle = "#ffffff";
  ctx.font = "italic 800 22px Arial";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(`LVL ${playerLevel} (${Math.floor(playerXp)}/${xpToNext} XP)`, xpBarX + xpBarW / 2, xpBarY + xpBarH / 2 + 1);

  // 3. Значки собранных навыков: оружие + пассивки (переносятся на 2-ю и 3-ю строку)
  const skillEntries = [...Object.entries(player.weapons), ...Object.entries(player.buffs)];
  let slotX = 34;
  let slotY = 228;
  for (const [wId, wLvl] of skillEntries) {
    const meta = UPGRADE_CATALOG.find(u => u.id === wId);
    if (!meta || meta.kind === "boost") continue;
    // Сверху только оружие и активные общие пассивки (шифт/вампиризм);
    // нитро имеет свою шкалу, атрибуты и бустеры иконок не имеют
    if (meta.kind === "buff" && wId !== "buff_shift" && wId !== "buff_vamp") continue;
    if (slotX + 78 > GAME_WIDTH - 60) {
      slotX = 34;
      slotY += 86;
    }
    // У шифта: пока навык на перезарядке — иконка сереет и на ней ползёт зелёная полоска
    const isShift = wId === "buff_shift";
    const shiftRem = isShift ? Math.max(0, shiftReadyAt - now) : 0;
    const shiftFrac = isShift ? 1 - Math.min(1, shiftRem / Math.max(1, player.shiftCooldownMs || 5000)) : 1;

    ctx.save();
    const icFile = upgradeIconFile(wId);
    const onCd = isShift && shiftRem > 0;
    if (hasIconFile(icFile)) {
      ctx.imageSmoothingEnabled = false;
      if (onCd) { ctx.filter = "grayscale(1)"; ctx.globalAlpha = 0.5; }
      ctx.drawImage(ICON_IMAGES[icFile], slotX + 7, slotY + 2, 64, 64);
      ctx.filter = "none";
      ctx.globalAlpha = 1;
    } else {
      ctx.fillStyle = meta.color;
      ctx.font = "italic 800 44px Arial";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      if (onCd) ctx.globalAlpha = 0.42;
      ctx.fillText(meta.icon, slotX + 39, slotY + 34);
      ctx.globalAlpha = 1;
    }
    if (onCd) {
      const cdTxt = (shiftRem / 1000).toFixed(1);
      ctx.font = "italic 800 24px Arial";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.lineWidth = 5;
      ctx.strokeStyle = "rgba(2, 6, 14, 0.92)";
      ctx.strokeText(cdTxt, slotX + 39, slotY + 34);
      ctx.fillStyle = "#e2e8f0";
      ctx.fillText(cdTxt, slotX + 39, slotY + 34);
    }

    ctx.fillStyle = "#ffffff";
    ctx.font = "italic 800 16px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineWidth = 4;
    ctx.strokeStyle = "rgba(2, 6, 14, 0.9)";
    ctx.strokeText(`Lv.${wLvl}`, slotX + 39, slotY + 72);
    ctx.fillText(`Lv.${wLvl}`, slotX + 39, slotY + 72);
    ctx.restore();

    slotX += 86;
  }

  // 4. Таймеры временных баффов с дропов (в паузе время заморожено)
  ctx.textAlign = "left";
  let buffY = 330;
  ctx.font = "italic 800 25px Arial";
  const hudNow = (isLevelUpPaused || isPaused) ? pauseStartTime : now;
  if (hudNow < player.overdriveUntil) {
    const sec = ((player.overdriveUntil - hudNow) / 1000).toFixed(1);
    ctx.fillStyle = "#38bdf8";
    ctx.fillText(`FIRE RATE: ${sec}s`, 28, buffY);
    buffY += 32;
  }
  if (hudNow < player.shieldUntil) {
    const sec = ((player.shieldUntil - hudNow) / 1000).toFixed(1);
    ctx.fillStyle = "#60a5fa";
    ctx.fillText(`SHIELD: ${sec}s`, 28, buffY);
    buffY += 32;
  }
  if (hudNow < player.critUntil) {
    const sec = ((player.critUntil - hudNow) / 1000).toFixed(1);
    ctx.fillStyle = "#f87171";
    ctx.fillText(`CRIT: ${sec}s`, 28, buffY);
  }

  // 5. Вертикальная лазерная полоса НИТРО слева внизу (кислотно-зелёный -> сине-голубой)
  const nBarX = 30;
  const nBarY = 1500;
  const nBarW = 22;
  const nBarH = 390;
  const maxNitro = player.nitroMaxFuel || 750;
  const nitroRatio = Math.max(0, Math.min(1, nitroFuel / maxNitro));
  const fillH = nBarH * nitroRatio;

  ctx.fillStyle = "rgba(10, 15, 28, 0.88)";
  ctx.strokeStyle = nitroActive ? "#a3e635" : "rgba(56, 189, 248, 0.55)";
  ctx.lineWidth = 2.5;
  ctx.fillRect(nBarX, nBarY, nBarW, nBarH);
  ctx.strokeRect(nBarX, nBarY, nBarW, nBarH);

  if (fillH > 1) {
    const nGrad = ctx.createLinearGradient(nBarX, nBarY, nBarX, nBarY + nBarH);
    nGrad.addColorStop(0, "#a3e635");   // кислотно-лаймовый сверху
    nGrad.addColorStop(0.45, "#4ade80");// неоново-зелёный в середине
    nGrad.addColorStop(1, "#06b6d4");   // сине-голубой снизу
    ctx.fillStyle = nGrad;
    ctx.fillRect(nBarX + 2, nBarY + (nBarH - fillH) + 2, nBarW - 4, Math.max(0, fillH - 4));

    // Тонкий белый лазерный стержень по центру полоски (как на загрузочном экране)
    ctx.fillStyle = "rgba(255, 255, 255, 0.78)";
    ctx.fillRect(nBarX + nBarW / 2 - 1.5, nBarY + (nBarH - fillH) + 2, 3, Math.max(0, fillH - 4));
  }

  ctx.font = "italic 800 16px Arial";
  ctx.fillStyle = nitroActive ? "#a3e635" : "#67e8f9";
  ctx.fillText("NITRO", nBarX + nBarW / 2, nBarY - 14);

  // 6. Крупный HP-бар Босса
  if (activeBoss) {
    const bw = 720;
    const bh = 38;
    const bx = (GAME_WIDTH - bw) / 2;
    const by = 1800;
    const bossRatio = Math.max(0, activeBoss.health / activeBoss.maxHealth);

    ctx.fillStyle = "#fca5a5";
    ctx.font = "italic 800 30px Arial";
    ctx.textAlign = "center";
    ctx.fillText(activeBoss.title, GAME_WIDTH / 2, by - 14);

    ctx.fillStyle = "rgba(15, 15, 25, 0.88)";
    ctx.strokeStyle = "#f87171";
    ctx.lineWidth = 4;
    ctx.fillRect(bx, by, bw, bh);
    ctx.strokeRect(bx, by, bw, bh);

    ctx.fillStyle = activeBoss.bossType === "overlord"
      ? "#dc2626"
      : activeBoss.bossType === "mirage"
        ? "#14b8a6"
        : "#a855f7";
    ctx.fillRect(bx + 4, by + 4, (bw - 8) * bossRatio, bh - 8);

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 24px Arial";
    ctx.fillText(`${Math.max(0, Math.ceil(activeBoss.health))} / ${activeBoss.maxHealth}`, GAME_WIDTH / 2, by + bh - 10);
  }

  // 7. Всплывающий баннер прокачки / появления босса
  if (upgradeBanner.timer > 0) {
    ctx.globalAlpha = Math.min(1, upgradeBanner.timer / 30);
    ctx.fillStyle = "rgba(15, 23, 42, 0.88)";
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 3;
    const boxW = 760;
    const boxH = 74;
    const boxX = (GAME_WIDTH - boxW) / 2;
    const boxY = 410;
    ctx.fillRect(boxX, boxY, boxW, boxH);
    ctx.strokeRect(boxX, boxY, boxW, boxH);

    ctx.fillStyle = "#fef08a";
    ctx.font = "bold 32px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(upgradeBanner.text, GAME_WIDTH / 2, boxY + boxH / 2);
  }

  ctx.restore();
}

// ============================================================================
// 11. УПРАВЛЕНИЕ ЦИКЛОМ ИГРЫ И ПЕРЕХОДАМИ ЭКРАНОВ
// ============================================================================
function applySelectedShipStats() {
  const ship = SHIPS.find(s => s.id === saveData.selectedShip) || SHIPS[0];
  player.shipId = ship.id;
  player.maxHp = ship.maxHp;
  player.hp = ship.maxHp;
  player.damage = ship.damage;
  player.fireCooldown = ship.fireCooldown;
  player.speed = ship.moveSpeed;
  player.armor = ship.armor;
  player.baseMaxHp = ship.maxHp;
  player.baseArmor = ship.armor;
  player.baseSpeed = ship.moveSpeed;
  player.baseXpMult = ship.baseXpMult || 1.0;
  player.dmgMult = 1.0;
  player.hasteMult = 1.0;
  player.magnetMult = ship.baseMagnet || 1.0;
  player.critChance = 0; // Пассивного крита не существует — криты только от временного бустера CRIT STORM
  player.lifesteal = 0.0;     // Доля урона, возвращаемая HP (вампиризм)
  player.lifestealPool = 0.0; // Накопитель крошечных долей лечения
  player.xpMult = ship.baseXpMult || 1.0;
  player.coinBonus = 0.0;
  player.attrDmgMult = { str: 1.0, agi: 1.0, int: 1.0 }; // Усиление урона по классу оружия (атрибуты)
  player.dodgeChance = 0.0;     // Ловкость: шанс промаха врагов
  player.splashChargeMult = 1.0;// Интеллект: скорость зарядки SPLASH-полосы
  player.nitroMaxFuel = 750;        // Стартовый бак нитро всего ~0.75 сек
  player.nitroRechargeMult = 1.0;
  player.shiftCooldownMs = 5000;    // Шифт закрыт со старта (откроется карточкой)
  player.shiftDistanceMult = 1.0;
  const startWeaponId = ship.startWeapon || "blaster";
  player.weapons = { [startWeaponId]: 1 };
  player.buffs = {};
}

function getReviveCost() {
  // Мастер-число 33 -> 108 -> 255...
  const base = 33 + sessionRevives * 39 + sessionRevives * sessionRevives * 36;
  // Режиссёр: умер в шаге от цели — возрождение ощутимо дешевле
  return reviveNearMiss ? Math.max(13, Math.round(base * 0.55)) : base;
}

function resetBattleState() {
  currentWaveIndex = 0;
  lastAnnouncedWaveIndex = -1;
  applySelectedShipStats();
  player.x = GAME_WIDTH / 2;
  player.y = GAME_HEIGHT / 2;
  player.vx = 0;
  player.vy = 0;
  player.targetX = GAME_WIDTH / 2;
  player.targetY = GAME_HEIGHT / 2;
  player.angle = 0;
  player.invulnUntil = 0;
  player.overdriveUntil = 0;
  player.shieldUntil = 0;
  player.critUntil = 0;

  score = 0;
  runCoins = 0;
  sessionSlotSpins = 0;
  sessionRevives = 0;
  comboStreak = 0;
  comboExpireAt = 0;
  comboMult = 1;
  runStarsClaimed = 0;
  moveClickMarkers = [];
  nextCometAt = 0;
  nextWaveAt = 0;
  waveSpawnLeft = 0;
  lastWaveTick = 0;
  recentKillTimestamps = [];
  recentDamageEvents = [];
  pendingSplashStrike = false;
  // Сброс режиссёра; обидная смерть у цели → скрытый буст удачи первых ~25 сек забега
  lastDamageTime = 0;
  drySpins = 0;
  clutchPending = false;
  lastClutchTime = -99999;
  lastHarderTarget = -1;
  nextRunBoostUntil = lastRunNearMiss ? performance.now() + 25000 : 0;
  lastRunNearMiss = false;
  reviveNearMiss = false;
  runElapsedMs = 0;
  graceUntil = 0;
  splashBarStartScore = 0;
  splashChargeExtra = 0;
  splashBarSpan = 220;
  screenShakeUntil = 0;
  screenShakeAmp = 0;
  shiftReadyAt = 0;
  shiftDashVx = 0;
  shiftDashVy = 0;
  shiftDashTimer = 0;
  nitroFuel = player.nitroMaxFuel || 750;
  nitroActive = false;
  lastTapAt = 0;
  bgOffsetX = 0;
  bgOffsetY = 0;
  bgVelX = 0;
  bgVelY = 0;
  playerLevel = 1;
  playerXp = 0;
  xpToNext = calcXpForNextLevel(1);
  isLevelUpPaused = false;
  pendingLevelUps = 0;
  if (levelUpOverlay) levelUpOverlay.classList.add("hidden");

  upgradeBanner = { text: "", timer: 0 };
  weaponTimers = {};

  bullets = [];
  missiles = [];
  mines = [];
  plasmaZones = [];
  boomerangs = [];
  vortexes = [];
  turrets = [];
  ricochets = [];
  activeBeams = [];
  enemyBullets = [];
  enemies = [];
  drops = [];
  particles = [];
  floatingTexts = [];

  activeBoss = null;
  nextBossScore = 2600; nextBossTimeMs = 375000;
  bossCounter = 0;
  lastSpawnTime = performance.now();
}

function startGame() {
  resetBattleState();
  gameStarted = true;
  gameOver = false;
  isPaused = false;

  menuOverlay.classList.add("hidden");
  gameOverOverlay.classList.add("hidden");
  shopOverlay.classList.add("hidden");
  pauseOverlay.classList.add("hidden");
  closeDevPanel();
  if (levelUpOverlay) levelUpOverlay.classList.add("hidden");
  musicToggle.style.display = "flex";

  // Музыка изначально выключена — включается только по желанию игрока в паузе
  if (musicUserEnabled && bgMusic.paused) {
    const playPromise = bgMusic.play();
    if (playPromise && typeof playPromise.catch === "function") {
      playPromise.catch(() => {});
    }
  }
  updateAudioToggleIcons();
}

function triggerGameOver() {
  gameOver = true;
  isLevelUpPaused = false;
  isPaused = false;
  pauseOverlay.classList.add("hidden");
  musicToggle.style.display = "none";
  if (levelUpOverlay) levelUpOverlay.classList.add("hidden");

  const prevBest = saveData.highScore;
  if (score > saveData.highScore) {
    saveData.highScore = score;
  }
  saveProgress();

  document.getElementById("endScore").textContent = score;
  document.getElementById("endBestScore").textContent = saveData.highScore;
  const endCoinsEl = document.getElementById("endTotalCoins");
  if (endCoinsEl) {
    endCoinsEl.textContent = `${saveData.coins} (+${runCoins})`;
  }

  // Строка «Почти дошёл!» — сколько оставалось до ближайшей цели
  const nearEl = document.getElementById("nearMissHint");
  if (nearEl) {
    const targets = [];
    if (runStarsClaimed < RUN_STAR_MILESTONES.length) {
      targets.push({ gap: RUN_STAR_MILESTONES[runStarsClaimed].score - score, label: `to STAR #${runStarsClaimed + 1}` });
    }
    if (!activeBoss && nextBossScore > score) {
      targets.push({ gap: nextBossScore - score, label: "to next BOSS" });
    }
    if (score < prevBest) {
      targets.push({ gap: prevBest - score, label: "to your BEST" });
    }
    const nearest = targets.filter(t => t.gap > 0).sort((a, b) => a.gap - b.gap)[0];
    nearEl.textContent = score >= prevBest && prevBest > 0
      ? "New record!"
      : nearest ? `${nearest.gap} pts ${nearest.label}` : "";
  }

  // Режиссёр: смерть в преддверии цели — скидка на возрождение + слот «второе дыхание»,
  // а без возрождения — скрытый буст удачи на старте следующего забега
  const nearestGap = (() => {
    const t = [];
    if (runStarsClaimed < RUN_STAR_MILESTONES.length) t.push(RUN_STAR_MILESTONES[runStarsClaimed].score - score);
    if (!activeBoss && nextBossScore > score) t.push(nextBossScore - score);
    if (score < prevBest) t.push(prevBest - score);
    const g = t.filter(x => x > 0);
    return g.length ? Math.min(...g) : Infinity;
  })();
  const bossAlmostDown = activeBoss && activeBoss.health <= activeBoss.maxHealth * 0.25;
  reviveNearMiss = nearestGap <= 40 || bossAlmostDown;
  lastRunNearMiss = reviveNearMiss || nearestGap <= 20;

  const revBtn = document.getElementById("reviveButton");
  const revCostEl = document.getElementById("reviveCostVal");
  if (revBtn) {
    const revCost = getReviveCost();
    if (revCostEl) revCostEl.textContent = `${revCost}`;
    revBtn.disabled = saveData.coins < revCost;
    revBtn.classList.toggle("revive-sale", reviveNearMiss);
  }

  gameOverOverlay.classList.remove("hidden");
}

function reviveGame() {
  if (!gameOver) return;
  const cost = getReviveCost();
  if (saveData.coins < cost) return;

  saveData.coins -= cost;
  sessionRevives++;
  saveProgress();

  const now = performance.now();
  player.hp = player.maxHp;
  player.invulnUntil = now + 3000;
  player.shieldUntil = now + 4500;
  player.targetX = player.x;
  player.targetY = player.y;
  isPointerDown = false;
  enemyBullets = [];

  // Отбрасываем ближайших врагов при возрождении
  for (let i = 0; i < enemies.length; i++) {
    const e = enemies[i];
    const d = Math.hypot(e.x - player.x, e.y - player.y) || 1;
    if (d < 360 && !e.isBoss) {
      e.x += ((e.x - player.x) / d) * 260;
      e.y += ((e.y - player.y) / d) * 260;
    }
  }
  activeBeams.push({ kind: "shockwave", x: player.x, y: player.y, maxR: 340, life: 36, maxLife: 36 });

  gameOver = false;
  gameOverOverlay.classList.add("hidden");
  musicToggle.style.display = "flex";
  lastSpawnTime = now;

  // «Второе дыхание»: возрождение у самой цели сразу дарит призовой слот
  if (reviveNearMiss) {
    reviveNearMiss = false;
    clutchPending = true;
    triggerCombatMiniSlot();
  }
}

function restartGame() {
  startGame();
}

function goHome() {
  gameStarted = false;
  gameOver = false;
  isLevelUpPaused = false;
  isPaused = false;
  staticFrameRendered = false;
  resetBattleState(); // Полностью очищаем старых врагов, пули и босса!
  musicToggle.style.display = "none";
  const ms = document.getElementById("combatMiniSlot");
  if (ms) ms.className = "mini-slot-hidden";
  const mr = document.getElementById("miniReelsRow");
  if (mr) mr.classList.remove("hidden");
  const mw = document.getElementById("miniSlotWin");
  if (mw) mw.classList.add("hidden");
  miniSlot.active = false;
  miniSlot.spinning = false;
  gameOverOverlay.classList.add("hidden");
  pauseOverlay.classList.add("hidden");
  shopOverlay.classList.add("hidden");
  if (levelUpOverlay) levelUpOverlay.classList.add("hidden");
  menuOverlay.classList.remove("hidden");

  const idx = SHIPS.findIndex(s => s.id === saveData.selectedShip);
  if (idx >= 0) previewShipIndex = idx;
  updateMenuUI();
}

// Единый источник правды для иконок звука: состояние картинок всегда
// отражает реальное положение дел (музыка играет/нет, SFX включены/нет)
function updateAudioToggleIcons() {
  const isPlaying = !bgMusic.paused;
  if (musicToggleImg) musicToggleImg.src = isPlaying ? "assets/ui/on.png" : "assets/ui/off.png";
  const sfxImg = document.getElementById("sfxToggleImg");
  if (sfxImg) sfxImg.src = sfxMuted ? "assets/ui/off.png" : "assets/ui/on.png";
  const musicLbl = document.getElementById("pauseMusicLabel");
  if (musicLbl) musicLbl.textContent = isPlaying ? "MUSIC: ON" : "MUSIC: OFF";
  const sfxLbl = document.getElementById("pauseSfxLabel");
  if (sfxLbl) sfxLbl.textContent = sfxMuted ? "SFX: OFF" : "SFX: ON";
  const trackLbl = document.getElementById("pauseTrackLabel");
  if (trackLbl) trackLbl.textContent = `TRACK: ${MUSIC_TRACKS[currentTrackIndex].name}`;
}

function switchTrack(index, autoPlay = true) {
  currentTrackIndex = (index + MUSIC_TRACKS.length) % MUSIC_TRACKS.length;
  const track = MUSIC_TRACKS[currentTrackIndex];
  const wasPlaying = !bgMusic.paused || autoPlay;
  bgMusic.src = track.file;
  bgMusic.load();
  if (wasPlaying && musicUserEnabled) {
    const p = bgMusic.play();
    if (p && typeof p.catch === "function") p.catch(() => {});
  }
  updateAudioToggleIcons();
}

function nextTrack() {
  switchTrack(currentTrackIndex + 1, !bgMusic.paused);
}

function toggleMusic() {
  if (bgMusic.paused) {
    musicUserEnabled = true;
    const p = bgMusic.play();
    if (p && typeof p.catch === "function") p.catch(() => {});
  } else {
    musicUserEnabled = false;
    bgMusic.pause();
  }
  updateAudioToggleIcons();
}

function toggleSfx() {
  sfxMuted = !sfxMuted;
  updateAudioToggleIcons();
}

// Вся логика мира за один кадр. Движение масштабируется на dtScale
// (реальная длительность кадра / 16.67мс) — темп одинаков на любой герцовке.
function stepGameWorld(now, dtScale) {
  TEMPO = BASE_TEMPO * dtScale;
  frameDt = dtScale;
  const elapsedDelta = dtScale * FRAME_MS_60;
  runElapsedMs += elapsedDelta;

  // НИТРО: затяжное зажатие (>= 140 мс) включает нитро-тягу — корабль ускоряется
  // ~в 1.8 раза и движется за свайпом, пока есть топливо и палец/ЛКМ не отпущены
  const maxNitro = player.nitroMaxFuel || 750;
  const wantNitro = isPointerDown && (now - pointerDownAt) >= 140 && nitroFuel > 0;
  // Звук нитро специально не играем — при частых свайпах и пустом баке он жужжал
  if (wantNitro) nitroActive = true;
  if (!wantNitro) nitroActive = false;
  if (nitroActive && nitroFuel > 0) {
    nitroFuel = Math.max(0, nitroFuel - elapsedDelta);
    if (Math.random() < 0.65) {
      const backA = player.angle + Math.PI + (Math.random() - 0.5) * 0.45;
      particles.push({
        x: player.x + Math.cos(backA) * (player.size * 0.8),
        y: player.y + Math.sin(backA) * (player.size * 0.8),
        vx: Math.cos(backA) * (3.5 + Math.random() * 2.5),
        vy: Math.sin(backA) * (3.5 + Math.random() * 2.5),
        size: 5 + Math.random() * 4,
        color: Math.random() < 0.55 ? "#a3e635" : "#38bdf8",
        life: 16 + Math.floor(Math.random() * 8)
      });
    }
    if (nitroFuel <= 0) nitroActive = false;
  } else {
    nitroActive = false;
    nitroFuel = Math.min(maxNitro, nitroFuel + elapsedDelta * 0.42 * (player.nitroRechargeMult || 1.0));
  }

  // Плавное скольжение за свайпом + НИТРО + ШИФТ-рывок с плавной остановкой
  const nitroBoost = nitroActive ? 1.8 : 1.0;
  const dxTarget = player.targetX - player.x;
  const dyTarget = player.targetY - player.y;
  const distTarget = Math.hypot(dxTarget, dyTarget);
  const maxStep = player.speed * 165 * nitroBoost;
  let nextX = player.x;
  let nextY = player.y;
  if (distTarget > 0.5) {
    const smoothStep = distTarget * player.speed * nitroBoost;
    const step = Math.min(smoothStep, maxStep) * TEMPO;
    nextX = player.x + (dxTarget / distTarget) * step;
    nextY = player.y + (dyTarget / distTarget) * step;
  }

  // Гидро-рывок ШИФТА (двойной тап): несёт вперёд на 3-4 корпуса с мягким торможением
  if (shiftDashTimer > 0) {
    nextX += shiftDashVx * dtScale;
    nextY += shiftDashVy * dtScale;
    const damp = Math.pow(0.86, dtScale);
    shiftDashVx *= damp;
    shiftDashVy *= damp;
    shiftDashTimer -= dtScale;
    if (Math.random() < 0.7) {
      spawnParticles(player.x, player.y, Math.random() < 0.5 ? "#67e8f9" : "#f472b6", 1);
    }
  }

  nextX = Math.max(player.size, Math.min(GAME_WIDTH - player.size, nextX));
  nextY = Math.max(player.size, Math.min(GAME_HEIGHT - player.size, nextY));
  player.vx = nextX - player.x;
  player.vy = nextY - player.y;
  player.x = nextX;
  player.y = Math.max(260, nextY);

  // Параллакс фона: скорость сдвига сглаживается, чтобы фон дрейфовал плавно
  const smoothK = 1 - Math.pow(0.94, dtScale);
  bgVelX += (-player.vx * 0.22 - bgVelX) * smoothK;
  bgVelY += (-player.vy * 0.22 - bgVelY) * smoothK;
  bgOffsetX += bgVelX;
  bgOffsetY += bgVelY - 0.09 * frameDt;

  updatePlayerWeapons(now);

  // Плавное начало первые 2 минуты (0..120 сек): начинаем с редких одиночных врагов (~2.2 сек),
  // постепенно разгоняясь к формуле по уровню героя
  const warmup = Math.min(1, runElapsedMs / 120000);
  const levelInterval = Math.max(520, 1150 - playerLevel * 45);
  const startDelay = Math.max(0, 1 - runElapsedMs / 80000);
  const baseInterval = (1950 * startDelay) + (1250 * (1 - warmup) + levelInterval * warmup) * (1 - startDelay);
  // Во время дуэли с боссом спавн мелких врагов сильно приглушён (×3.2 медленнее);
  // а за ~40 очков до выхода босса спавн заранее затихает (×2.8) — поле подчищается само,
  // мобы не исчезают искусственно
  let effectiveSpawnInterval = activeBoss ? baseInterval * 3.2 : baseInterval;
  if (!activeBoss && nextBossScore - score <= 40) effectiveSpawnInterval *= 2.8;

  // Режиссёр (Candy Crush DDA): дышит вместе с забегом и даёт передышку после чуда (inGrace)
  const dirMods = getDirectorMods(now);
  if (dirMods.inGrace) effectiveSpawnInterval *= 1.8;
  if (dirMods.bored) effectiveSpawnInterval *= 0.85;
  if (dirMods.drowning) effectiveSpawnInterval *= 1.35;
  if (dirMods.behindPace) effectiveSpawnInterval *= 1.15;

  // Пик напряжения в преддверии цели (85-98% до звезды/босса/рекорда): разовая мини-волна (только после 90 сек и без босса)
  if (!activeBoss && runElapsedMs >= 90000 && dirMods.nearGoal && lastHarderTarget !== dirMods.goalTarget && !dirMods.drowning) {
    lastHarderTarget = dirMods.goalTarget;
    waveSpawnLeft = Math.max(waveSpawnLeft, 3);
  }

  // Первая волна не раньше чем через 90 секунд спокойного старта; во время босса волны отключены
  if (!nextWaveAt) nextWaveAt = now + 90000;
  if (!activeBoss && runElapsedMs >= 90000 && now >= nextWaveAt) {
    nextWaveAt = now + 28000 + Math.random() * 16000;
    waveSpawnLeft = 2 + Math.min(4, Math.floor(playerLevel / 3));
    lastWaveTick = 0;
  }
  if (activeBoss || (!activeBoss && nextBossScore - score <= 40)) waveSpawnLeft = 0;
  if (waveSpawnLeft > 0 && now - lastWaveTick >= 320) {
    lastWaveTick = now;
    waveSpawnLeft--;
    spawnSingleEnemy();
  }

  const regularEnemyCount = enemies.reduce((n, e) => n + (!e.isBoss && e.type !== "comet" ? 1 : 0), 0);
  const maxRegularAllowed = activeBoss ? 4 : 42; // Умеренная плотность (максимум 42 моба вместо 120)
  if (waveSpawnLeft === 0 && regularEnemyCount < maxRegularAllowed && now - lastSpawnTime >= effectiveSpawnInterval) {
    lastSpawnTime = now;
    spawnEnemy();
  }

  updateBulletsAndProjectiles(now);
  updateEnemies(now);
  updateDrops(now);
  updateEffects();

  // Каскадное комбо и шкала звёзд забега
  if (comboStreak > 0 && now > comboExpireAt) {
    comboStreak = 0;
    comboMult = 1;
  }
  checkRunStarMilestones();

  // Редкая Призовая Комета-«амброзия» раз в ~72-95 секунд
  if (!nextCometAt) nextCometAt = now + 50000 + Math.random() * 20000;
  if (now >= nextCometAt) {
    nextCometAt = now + 72000 + Math.random() * 23000;
    spawnPrizeComet(now);
  }
}

const FRAME_MS_60 = 1000 / 60; // Эталонный кадр 60 Гц
let lastFrameTime = 0;
let lastRenderAt = 0;   // Кап рендера 60 FPS: на 120 Гц ProMotion пропускаем лишние кадры
let staticFrameRendered = false; // Замороженный кадр (меню/пауза) уже отрисован — канвас не трогаем

function gameLoop(now = performance.now()) {
  requestAnimationFrame(gameLoop);

  // Если вкладка свёрнута — полностью пропускаем кадр
  if (document.hidden) return;
  if (now - lastRenderAt < 15.4) return;

  lastRenderAt = now;
  if (pixelArtMode) {
    ctx.setTransform(270 / 1080, 0, 0, 480 / 1920, 0, 0);
  } else {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }
  // Бритвенная резкость пикселей (Nearest Neighbor): полное отключение сглаживания
  ctx.imageSmoothingEnabled = false;
  if (ctx.webkitImageSmoothingEnabled !== undefined) ctx.webkitImageSmoothingEnabled = false;
  if (ctx.mozImageSmoothingEnabled !== undefined) ctx.mozImageSmoothingEnabled = false;
  if (ctx.msImageSmoothingEnabled !== undefined) ctx.msImageSmoothingEnabled = false;

  ctx.clearRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

  ctx.save();
  // Медленная гидро-встряска экрана при активации верхней полосы SPLASH!
  if (now < screenShakeUntil) {
    const fade = Math.max(0, (screenShakeUntil - now) / 1150);
    const sx = Math.sin(now * 0.017) * screenShakeAmp * fade;
    const sy = Math.cos(now * 0.013) * screenShakeAmp * fade;
    ctx.translate(sx, sy);
  }
  drawBackground(now);

  if (gameStarted) {
    if (!isLevelUpPaused && !isPaused) {
      updateCombatMiniSlot(now);
    }
    if (isLevelUpPaused) {
      updateSlotMachine(now);
    }
    if (!gameOver && !isLevelUpPaused && !isPaused) {
      const dtMs = Math.min(50, Math.max(0.1, now - (lastFrameTime || now)));
      lastFrameTime = now;
      stepGameWorld(now, dtMs / FRAME_MS_60);
    } else {
      lastFrameTime = now;
    }

    drawZonesAndMines(now);
    drawDrops();
    drawPlayerAndOrbitals(now);
    drawBulletsAndBeams(now);
    drawEnemies(now);
    drawParticlesAndTexts();
    drawMoveClickMarkers(now);
    drawHUD(now);
  } else {
    renderShipPreview();
  }
  ctx.restore();
}

// ============================================================================
// 12. ВВОД (КЛИК = ДВИЖЕНИЕ, ЗАЖАТИЕ = ПОЛЁТ + НИТРО, ДВОЙНОЙ ТАП = ШИФТ)
// ============================================================================
let isPointerDown = false;
let mouseLeftDown = false;
let mouseRightDown = false;
let lastTouchTime = 0;
let pointerDownAt = 0;

function clientToCanvasCoords(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = GAME_WIDTH / rect.width;
  const scaleY = GAME_HEIGHT / rect.height;
  return {
    x: (clientX - rect.left) * scaleX,
    y: (clientY - rect.top) * scaleY
  };
}

function updatePlayerPosition(clientX, clientY) {
  if (!gameStarted || gameOver || isLevelUpPaused || isPaused) return;
  const pt = clientToCanvasCoords(clientX, clientY);
  player.targetX = Math.max(player.size, Math.min(GAME_WIDTH - player.size, pt.x));
  player.targetY = Math.max(player.size, Math.min(GAME_HEIGHT - player.size, pt.y));
  // Направление корпуса корабля плавно следует за курсором / свайпом
  player.angle = Math.atan2(player.targetY - player.y, player.targetX - player.x);
}

function pushMoveClickMarker() {
  if (!gameStarted || gameOver || isLevelUpPaused || isPaused) return;
  // Только один живой маркер — новый клик переносит целевой кружок
  moveClickMarkers = [{ x: player.targetX, y: player.targetY, life: 18, maxLife: 18, stay: 260 }];
}

function triggerShiftDash(now) {
  // Шифт — прокачиваемый навык: до выпадения карточки «Фазовый шифт» в слотах его нет
  if ((player.buffs.buff_shift || 0) <= 0) return;
  if (now < shiftReadyAt) return;
  shiftReadyAt = now + (player.shiftCooldownMs || 5000);
  const dashMult = player.shiftDistanceMult || 1.0;
  // Рывок вперёд на ~3.5-4 корпуса корабля (~215 px) с плавным торможением
  const dashSpeed = 28 * dashMult;
  const a = player.angle;
  shiftDashVx = Math.cos(a) * dashSpeed;
  shiftDashVy = Math.sin(a) * dashSpeed;
  shiftDashTimer = 20;
  // Смещаем целевую точку вперёд по курсу, чтобы корабль не разворачивался назад после шифта
  const forwardDist = 215 * dashMult;
  player.targetX = Math.max(player.size, Math.min(GAME_WIDTH - player.size, player.x + Math.cos(a) * forwardDist));
  player.targetY = Math.max(player.size, Math.min(GAME_HEIGHT - player.size, player.y + Math.sin(a) * forwardDist));
  player.invulnUntil = Math.max(player.invulnUntil, now + 260);
  playSfx("shift_dash");
  spawnParticles(player.x, player.y, "#67e8f9", 10);
}

function handlePointerStart(clientX, clientY) {
  if (!gameStarted || gameOver || isLevelUpPaused || isPaused) return;
  const now = performance.now();
  const pt = clientToCanvasCoords(clientX, clientY);

  // 1) Клик по полосе SPLASH: 1-я звезда = BUMP (толчок), 2-я = SPLASH (урон по карте),
  //    полная шкала = BUMP SPLASH! (толчок + урон 2 HP)
  const splashR = getSplashBarRatio();
  if (pt.x >= 400 && pt.x <= 980 && pt.y >= 8 && pt.y <= 160) {
    if (splashR >= 1 && triggerFullBumpSplash(now)) return;
    if (splashR >= MID_SPLASH_RATIO && triggerMidSplash(now)) return;
    if (splashR >= BUMP_STAGE_RATIO && triggerBumpWave(now)) return;
  }

  isPointerDown = true;
  pointerDownAt = now;
  updatePlayerPosition(clientX, clientY);
  pushMoveClickMarker();

  // 2) Двойной тап (<= 310 мс между нажатиями) = ШИФТ вперёд на 3-4 корпуса.
  // Зажатие = управление полётом + НИТРО-тяга (включается в stepGameWorld после ~140 мс удержания).
  const tapGap = now - lastTapAt;
  if (tapGap > 25 && tapGap <= 310) {
    lastTapAt = 0;
    triggerShiftDash(now);
  } else {
    lastTapAt = now;
    lastTapX = pt.x;
    lastTapY = pt.y;
  }
}

function handlePointerEnd() {
  isPointerDown = false;
  nitroActive = false;
}

canvas.addEventListener("mousedown", event => {
  if (performance.now() - lastTouchTime < 500) return;
  const now = performance.now();
  if (event.button === 0) mouseLeftDown = true;
  if (event.button === 2) mouseRightDown = true;

  const pt = clientToCanvasCoords(event.clientX, event.clientY);
  const isSplashHit = pt.x >= 400 && pt.x <= 980 && pt.y >= 8 && pt.y <= 180;
  const splashR = getSplashBarRatio();

  if (isSplashHit) {
    // 3-я ступень (полная шкала BUMP SPLASH!): требует одновременного нажатия ЛКМ + ПКМ
    if (splashR >= 1) {
      if ((mouseLeftDown && mouseRightDown) || event.buttons === 3) {
        triggerFullBumpSplash(now);
      }
      return;
    }
    // 1-я и 2-я ступени: нажимаются ЛЕВОЙ кнопкой мыши (или правой)
    if (splashR >= MID_SPLASH_RATIO) {
      triggerMidSplash(now);
      return;
    }
    if (splashR >= BUMP_STAGE_RATIO) {
      triggerBumpWave(now);
      return;
    }
  }

  // Управление кораблём в бою: поддерживается как ЛКМ, так и ПКМ
  if (event.button === 0 || event.button === 2) {
    handlePointerStart(event.clientX, event.clientY);
  }
});

canvas.addEventListener("contextmenu", event => event.preventDefault());
document.addEventListener("contextmenu", event => {
  if (gameStarted) event.preventDefault();
});

canvas.addEventListener("mousemove", event => {
  if (performance.now() - lastTouchTime < 500) return;
  if (isPointerDown) {
    updatePlayerPosition(event.clientX, event.clientY);
  }
});

window.addEventListener("mouseup", event => {
  if (event.button === 0) mouseLeftDown = false;
  if (event.button === 2) mouseRightDown = false;
  if (!mouseLeftDown && !mouseRightDown) {
    handlePointerEnd();
  }
});

window.addEventListener("blur", () => {
  mouseLeftDown = false;
  mouseRightDown = false;
  handlePointerEnd();
});

// На iPhone/Android: touchstart с preventDefault + passive: false полностью глушит лупу
canvas.addEventListener("touchstart", event => {
  lastTouchTime = performance.now();
  event.preventDefault();
  if (event.touches.length > 0) {
    const pt = clientToCanvasCoords(event.touches[0].clientX, event.touches[0].clientY);
    const isSplashHit = pt.x >= 400 && pt.x <= 980 && pt.y >= 8 && pt.y <= 180;
    const splashR = getSplashBarRatio();
    if (isSplashHit) {
      if (splashR >= 1 && triggerFullBumpSplash(lastTouchTime)) return;
      if (splashR >= MID_SPLASH_RATIO && triggerMidSplash(lastTouchTime)) return;
      if (splashR >= BUMP_STAGE_RATIO && triggerBumpWave(lastTouchTime)) return;
    }
    handlePointerStart(event.touches[0].clientX, event.touches[0].clientY);
  }
}, { passive: false });

canvas.addEventListener("touchmove", event => {
  lastTouchTime = performance.now();
  event.preventDefault();
  if (event.touches.length > 0) {
    updatePlayerPosition(event.touches[0].clientX, event.touches[0].clientY);
  }
}, { passive: false });

window.addEventListener("touchend", () => {
  lastTouchTime = performance.now();
  handlePointerEnd();
});

// Блокируем лупу и выделение только при игре на канвасе
canvas.addEventListener("selectstart", e => e.preventDefault());
canvas.addEventListener("gesturestart", e => e.preventDefault());
canvas.addEventListener("gesturechange", e => e.preventDefault());
canvas.addEventListener("gestureend", e => e.preventDefault());

document.body.addEventListener("touchmove", event => {
  if (event.target.tagName !== "INPUT" && event.target.tagName !== "TEXTAREA") {
    event.preventDefault();
  }
}, { passive: false });

function resizeCanvas() {
  // visualViewport точнее innerWidth/innerHeight на iOS Safari (учитывает
  // динамическую адресную строку и полоску Home Indicator)
  const vw = window.visualViewport ? window.visualViewport.width : window.innerWidth;
  const vh = window.visualViewport ? window.visualViewport.height : window.innerHeight;
  const scale = Math.min(vw / GAME_WIDTH, vh / GAME_HEIGHT);
  const left = (vw - GAME_WIDTH * scale) / 2;
  const top = (vh - GAME_HEIGHT * scale) / 2;
  gameContainer.style.transform = `scale(${scale})`;
  gameContainer.style.left = `${left}px`;
  gameContainer.style.top = `${top}px`;
}

window.addEventListener("load", () => {
  loadSave();
  const idx = SHIPS.findIndex(s => s.id === saveData.selectedShip);
  if (idx >= 0) previewShipIndex = idx;
  updateMenuUI();
  resizeCanvas();

  // 3-секундный загрузочный экран с красным лазером
  if (bootOverlay && bootLaserFill) {
    setTimeout(() => {
      bootLaserFill.style.width = "100%";
    }, 80);
    setTimeout(() => {
      bootOverlay.classList.add("fade-out");
    }, 2450);
    setTimeout(() => {
      bootOverlay.classList.add("hidden");
    }, 2950);
  }

  // Скрытый жест сброса прогресса (для iPhone / Telegram / Safari): 5 быстрых тапов по логотипу в меню
  const logoEl = document.getElementById("logo");
  let logoTapTimes = [];
  if (logoEl) {
    logoEl.addEventListener("click", () => {
      const now = performance.now();
      logoTapTimes = logoTapTimes.filter(t => now - t < 1800);
      logoTapTimes.push(now);
      if (logoTapTimes.length >= 5) {
        logoTapTimes = [];
        if (typeof window.confirm !== "function" || window.confirm("Сбросить весь прогресс, рекорд и COINS до нуля?")) {
          localStorage.removeItem(SAVE_KEY);
          saveData = { highScore: 0, coins: 0, unlockedShips: ["scout"], selectedShip: "scout" };
          previewShipIndex = 0;
          saveProgress();
          updateMenuUI();
        }
      }
    });
  }

  requestAnimationFrame(gameLoop);
});

window.addEventListener("resize", resizeCanvas);
window.addEventListener("orientationchange", resizeCanvas);

// iOS Safari: музыка в свёрнутой вкладке держит аудио-сессию и CPU — глушим её
// и ставим игру на паузу, чтобы корабль не разбился в фоне
let musicAutoPaused = false;
function pauseMusicForBackground() {
  if (bgMusic && !bgMusic.paused) {
    bgMusic.pause();
    musicAutoPaused = true;
    updateAudioToggleIcons();
  }
}
function resumeMusicFromBackground() {
  if (!musicAutoPaused) return;
  musicAutoPaused = false;
  const p = bgMusic.play();
  if (p && typeof p.catch === "function") p.catch(() => {});
  updateAudioToggleIcons();
}
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    pauseMusicForBackground();
    openPause();
  } else {
    resumeMusicFromBackground();
  }
});
window.addEventListener("pagehide", pauseMusicForBackground);
window.addEventListener("pageshow", resumeMusicFromBackground);
// iOS Safari двигает visualViewport при появлении/скрытии адресной строки
if (window.visualViewport) {
  window.visualViewport.addEventListener("resize", resizeCanvas);
}

function openHelpModal() {
  const el = document.getElementById("helpModal");
  if (el) el.classList.remove("hidden");
}
function closeHelpModal() {
  const el = document.getElementById("helpModal");
  if (el) el.classList.add("hidden");
}
