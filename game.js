// ============================================================================
// 1. РЕЕСТР АССЕТОВ (легко заменить любую геометрическую фигуру на свой PNG)
// Просто укажите путь к файлу вместо null, например: ship_stinger: "stinger.png"
// ============================================================================
const SPRITES_CONFIG = {
  background: "background.png",
  bullet: "bullet.png",
  enemy_bullet: null,

  // Корабли игрока
  ship_scout: "player.png",
  ship_stinger: null,
  ship_titan: null,

  // Враги
  enemy_basic: "enemy.png",
  enemy_fast: null,
  enemy_tank: null,
  enemy_shooter: null,
  enemy_kamikaze: null,

  // Боссы
  boss_overlord: null,
  boss_destroyer: null,

  // Дропы и монеты
  coin: null,
  drop_heal: null,
  drop_overdrive: null,
  drop_shield: null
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
// 2. КОНФИГУРАЦИЯ КОРАБЛЕЙ И КАТАЛОГ ПРОКАЧКИ (12 ОРУДИЙ + 5 БАФФОВ)
// ============================================================================
const SHIPS = [
  {
    id: "scout",
    name: "SCOUT MK-I",
    role: "Сбалансированный перехватчик",
    spriteKey: "ship_scout",
    price: 0,
    maxHp: 100,
    damage: 1.0,
    fireCooldown: 340,
    moveSpeed: 0.013,
    armor: 0.0
  },
  {
    id: "stinger",
    name: "STINGER X-9",
    role: "Скоростной штурмовик",
    spriteKey: "ship_stinger",
    price: 150,
    maxHp: 75,
    damage: 1.0,
    fireCooldown: 230,
    moveSpeed: 0.019,
    armor: 0.05
  },
  {
    id: "titan",
    name: "TITAN AEGIS",
    role: "Тяжёлый бронированный крейсер",
    spriteKey: "ship_titan",
    price: 350,
    maxHp: 180,
    damage: 1.7,
    fireCooldown: 420,
    moveSpeed: 0.010,
    armor: 0.25
  }
];

// Каталог из 12 активных видов оружия и 5 пассивных улучшений
const UPGRADE_CATALOG = [
  // --- АКТИВНОЕ ОРУЖИЕ (12 видов) ---
  {
    id: "blaster",
    kind: "weapon",
    name: "Авто-бластер",
    icon: "✦",
    color: "#38bdf8",
    newDesc: "Основное орудие: одиночный прицельный выстрел в ближайшего врага.",
    upgradeDesc: "Урон +30%, скорострельность +10%. Всегда 1 точная пуля."
  },
  {
    id: "orbitals",
    kind: "weapon",
    name: "Орбитальные сферы",
    icon: "❂",
    color: "#a855f7",
    newDesc: "Энергетические сферы вращаются вокруг корабля и режут врагов при касании.",
    upgradeDesc: "+1 орбитальная сфера, урон +25% и выше скорость вращения."
  },
  {
    id: "rear_cannon",
    kind: "weapon",
    name: "Кормовой импульс",
    icon: "«",
    color: "#f97316",
    newDesc: "Выпускает мощный пробивной снаряд назад, прикрывая хвост от погони.",
    upgradeDesc: "Урон +30%, выше пробитие и скорострельность (с 3 ур. — двойной луч)."
  },
  {
    id: "missiles",
    kind: "weapon",
    name: "Крылатые ракеты",
    icon: "▲",
    color: "#ef4444",
    newDesc: "Запускает ракеты с подруливанием, которые взрываются по площади (AoE).",
    upgradeDesc: "Урон взрыва +28%, быстрее перезарядка, каждые 2 ур. +1 ракета."
  },
  {
    id: "nova",
    kind: "weapon",
    name: "Кольцо Сверхновой",
    icon: "✺",
    color: "#fde047",
    newDesc: "Периодически выпускает круговой залп плазмы во все стороны вокруг корабля.",
    upgradeDesc: "+2 снаряда в кольце, урон +25% и быстрее перезарядка."
  },
  {
    id: "lightning",
    kind: "weapon",
    name: "Цепная молния",
    icon: "⚡",
    color: "#60a5fa",
    newDesc: "Бьёт разрядом тока в ближайшую цель и перескакивает по цепочке на соседних врагов.",
    upgradeDesc: "+1 отскок молнии, урон разряда +28% и быстрее перезарядка."
  },
  {
    id: "mines",
    kind: "weapon",
    name: "Космические мины",
    icon: "◉",
    color: "#fb923c",
    newDesc: "Сбрасывает позади корабля магнитные мины, взрывающиеся при приближении врагов.",
    upgradeDesc: "Урон взрыва +32%, больше радиус поражения и чаще сброс мин."
  },
  {
    id: "shockwave",
    kind: "weapon",
    name: "Силовая волна",
    icon: "◎",
    color: "#2dd4bf",
    newDesc: "Испускает расширяющийся импульс вокруг корабля, нанося урон и отталкивая врагов.",
    upgradeDesc: "Урон +25%, больше радиус волны, сильнее отталкивание и быстрее откат."
  },
  {
    id: "shotgun",
    kind: "weapon",
    name: "Плазменный дробовик",
    icon: "⋮",
    color: "#f43f5e",
    newDesc: "Выстреливает плотным веером картечи на ближнюю дистанцию по ближайшему врагу.",
    upgradeDesc: "+2 картечины в залпе, урон +24% и быстрее перезарядка."
  },
  {
    id: "railgun",
    kind: "weapon",
    name: "Рельсотрон",
    icon: "━",
    color: "#e879f9",
    newDesc: "Сверхмощный сквозной луч через весь экран по самой жирной цели.",
    upgradeDesc: "Урон луча +35%, шире калибр и быстрее перезарядка."
  },
  {
    id: "plasma_trail",
    kind: "weapon",
    name: "Плазменный шлейф",
    icon: "≈",
    color: "#4ade80",
    newDesc: "Оставляет за кораблём при движении горящие зоны плазмы, обжигающие преследователей.",
    upgradeDesc: "Урон горения +28%, дольше жизнь плазмы и больше размер зон."
  },
  {
    id: "orbital_strike",
    kind: "weapon",
    name: "Орбитальный удар",
    icon: "☄",
    color: "#facc15",
    newDesc: "Обрушивает с орбиты энергетический столб в скопление врагов на экране.",
    upgradeDesc: "Урон удара +30%, шире область взрыва, каждые 2 ур. +1 удар за залп."
  },

  // --- ПАССИВНЫЕ БАФФЫ (5 видов) ---
  {
    id: "buff_damage",
    kind: "buff",
    name: "Перегрузка реактора",
    icon: "⚔",
    color: "#f87171",
    newDesc: "Увеличивает урон абсолютно всех видов оружия на +18%.",
    upgradeDesc: "Ещё +18% к общему урону всех ваших орудий."
  },
  {
    id: "buff_haste",
    kind: "buff",
    name: "Квантовый ускоритель",
    icon: "⏱",
    color: "#38bdf8",
    newDesc: "Повышает скорострельность и скорость отката всех атак на +14%.",
    upgradeDesc: "Ещё +14% к скорости перезарядки всех видов оружия."
  },
  {
    id: "buff_hp",
    kind: "buff",
    name: "Титановый корпус",
    icon: "✚",
    color: "#4ade80",
    newDesc: "Увеличивает макс. здоровье на +25 HP и сразу восстанавливает 35 HP.",
    upgradeDesc: "Ещё +25 к макс. здоровью и мгновенный ремонт на 35 HP."
  },
  {
    id: "buff_speed",
    kind: "buff",
    name: "Форсаж двигателей",
    icon: "»",
    color: "#fde047",
    newDesc: "Повышает скорость и отзывчивость движения корабля на +15%.",
    upgradeDesc: "Ещё +15% к скорости полёта и манёвренности корабля."
  },
  {
    id: "buff_defense",
    kind: "buff",
    name: "Поле защиты и Магнит",
    icon: "◈",
    color: "#60a5fa",
    newDesc: "Снижает входящий урон на +5% и увеличивает радиус притяжения монет на +35%.",
    upgradeDesc: "Ещё +5% к броне корабля и +35% к радиусу магнита."
  }
];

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

const menuOverlay = document.getElementById("menuOverlay");
const gameOverOverlay = document.getElementById("gameOverOverlay");
const levelUpOverlay = document.getElementById("levelUpOverlay");
const shopOverlay = document.getElementById("shopOverlay");
const pauseOverlay = document.getElementById("pauseOverlay");
const pauseBtn = document.getElementById("pauseBtn");
const bgMusic = document.getElementById("bgMusic");
const musicToggle = document.getElementById("musicToggle");
const musicToggleImg = document.getElementById("musicToggleImg");

const GAME_WIDTH = 1080;
const GAME_HEIGHT = 1920;

let gameStarted = false;
let gameOver = false;
let isLevelUpPaused = false;
let isPaused = false;
let pauseStartTime = 0;
let pendingLevelUps = 0;
let currentChoices = [];

let previewShipIndex = 0;

let score = 0;
let runCoins = 0;
let bgOffsetX = 0;
let bgOffsetY = 0;
let bgVelX = 0;
let bgVelY = 0;
let playerLevel = 1;
let playerXp = 0;
let xpToNext = 6;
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
  shieldUntil: 0,
  // Множители от пассивных баффов и уровни открытого оружия
  dmgMult: 1.0,
  hasteMult: 1.0,
  magnetMult: 1.0,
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
let activeBeams = []; // Молнии, рельсотрон, орбитальные удары, силовые волны
let enemyBullets = [];
let enemies = [];
let drops = [];
let particles = [];
let floatingTexts = [];

let activeBoss = null;
let nextBossScore = 180;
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

function drawShipSprite(c, shipId, size) {
  const spriteKey = `ship_${shipId}`;
  if (hasSprite(spriteKey)) {
    c.drawImage(LOADED_IMAGES[spriteKey], -size, -size, size * 2, size * 2);
    return;
  }

  if (shipId === "stinger") {
    c.save();
    c.fillStyle = "#0ea5e9";
    c.strokeStyle = "#e0f2fe";
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(size * 1.15, 0);
    c.lineTo(-size * 0.9, -size * 0.95);
    c.lineTo(-size * 0.45, 0);
    c.lineTo(-size * 0.9, size * 0.95);
    c.closePath();
    c.fill();
    c.stroke();

    c.fillStyle = "#38bdf8";
    c.beginPath();
    c.moveTo(size * 0.45, 0);
    c.lineTo(-size * 0.25, -size * 0.28);
    c.lineTo(-size * 0.25, size * 0.28);
    c.closePath();
    c.fill();
    c.restore();
  } else if (shipId === "titan") {
    c.save();
    c.fillStyle = "#d97706";
    c.strokeStyle = "#fef08a";
    c.lineWidth = 4;
    drawRegularPolygon(c, 0, 0, size * 1.05, 6, 0);
    c.fill();
    c.stroke();

    c.fillStyle = "#f59e0b";
    drawRegularPolygon(c, 0, 0, size * 0.62, 6, Math.PI / 6);
    c.fill();

    c.fillStyle = "#fef08a";
    c.fillRect(size * 0.35, -size * 0.22, size * 0.75, size * 0.44);
    c.restore();
  } else {
    c.fillStyle = "#3b82f6";
    c.strokeStyle = "#ffffff";
    c.lineWidth = 3;
    drawRegularPolygon(c, 0, 0, size, 3, Math.PI);
    c.fill();
    c.stroke();
  }
}

function drawEnemySprite(c, enemy, now) {
  const key = enemy.isBoss ? `boss_${enemy.bossType}` : `enemy_${enemy.type}`;
  if (hasSprite(key)) {
    c.drawImage(LOADED_IMAGES[key], -enemy.size, -enemy.size, enemy.size * 2, enemy.size * 2);
    return;
  }

  const s = enemy.size;
  if (enemy.isBoss) {
    if (enemy.bossType === "overlord") {
      c.fillStyle = "#991b1b";
      c.strokeStyle = "#fca5a5";
      c.lineWidth = 5;
      drawRegularPolygon(c, 0, 0, s, 6, 0);
      c.fill();
      c.stroke();

      c.fillStyle = "#ef4444";
      drawRegularPolygon(c, 0, 0, s * 0.65, 6, now * 0.002);
      c.fill();

      c.fillStyle = "#fef08a";
      c.beginPath();
      c.arc(0, 0, s * 0.26, 0, Math.PI * 2);
      c.fill();
    } else {
      c.strokeStyle = "#c084fc";
      c.lineWidth = 6;
      c.beginPath();
      c.arc(0, 0, s * 0.95, 0, Math.PI * 2);
      c.stroke();

      c.fillStyle = "#581c87";
      c.strokeStyle = "#f0abfc";
      c.lineWidth = 4;
      drawRegularPolygon(c, 0, 0, s * 0.82, 8, -now * 0.0025);
      c.fill();
      c.stroke();

      c.fillStyle = "#e879f9";
      drawRegularPolygon(c, 0, 0, s * 0.45, 4, now * 0.004);
      c.fill();
    }
    return;
  }

  switch (enemy.type) {
    case "fast":
      c.fillStyle = "#facc15";
      c.strokeStyle = "#fef9c3";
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
      c.fillStyle = "#b91c1c";
      c.strokeStyle = "#fecaca";
      c.lineWidth = 4;
      drawRegularPolygon(c, 0, 0, s, 8, Math.PI / 8);
      c.fill();
      c.stroke();
      c.fillStyle = "#7f1d1d";
      drawRegularPolygon(c, 0, 0, s * 0.58, 8, Math.PI / 8);
      c.fill();
      break;

    case "shooter":
      c.fillStyle = "#7e22ce";
      c.strokeStyle = "#e9d5ff";
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(s, 0);
      c.lineTo(-s * 0.85, -s * 0.9);
      c.lineTo(-s * 0.5, 0);
      c.lineTo(-s * 0.85, s * 0.9);
      c.closePath();
      c.fill();
      c.stroke();

      c.fillStyle = "#f43f5e";
      c.beginPath();
      c.arc(s * 0.2, 0, s * 0.28, 0, Math.PI * 2);
      c.fill();
      break;

    case "kamikaze": {
      const pulse = 1 + Math.sin(now * 0.018) * 0.14;
      c.fillStyle = enemy.enraged ? "#ef4444" : "#f97316";
      c.strokeStyle = "#fde047";
      c.lineWidth = 3;
      drawRegularPolygon(c, 0, 0, s * pulse, 5, now * 0.006);
      c.fill();
      c.stroke();

      c.fillStyle = "#fef08a";
      c.beginPath();
      c.arc(0, 0, s * 0.35, 0, Math.PI * 2);
      c.fill();
      break;
    }

    default:
      c.fillStyle = "#22c55e";
      c.beginPath();
      c.arc(0, 0, s, 0, Math.PI * 2);
      c.fill();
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
  const dmgPct = Math.min(100, (ship.damage / 2.0) * 100);
  const shotsPerSec = (1000 / ship.fireCooldown).toFixed(1);
  const ratePct = Math.min(100, ((1000 / ship.fireCooldown) / 5.0) * 100);
  const spdPct = Math.min(100, (ship.moveSpeed / 0.021) * 100);
  const armPct = Math.min(100, (ship.armor / 0.35) * 100);

  document.getElementById("statHpBar").style.width = `${hpPct}%`;
  document.getElementById("statHpVal").textContent = `${ship.maxHp}`;

  document.getElementById("statDmgBar").style.width = `${dmgPct}%`;
  document.getElementById("statDmgVal").textContent = `${ship.damage.toFixed(1)}`;

  document.getElementById("statRateBar").style.width = `${ratePct}%`;
  document.getElementById("statRateVal").textContent = `${shotsPerSec}/с`;

  document.getElementById("statSpdBar").style.width = `${spdPct}%`;
  document.getElementById("statSpdVal").textContent = `${Math.round((ship.moveSpeed / 0.013) * 100)}%`;

  document.getElementById("statArmBar").style.width = `${armPct}%`;
  document.getElementById("statArmVal").textContent = `${Math.round(ship.armor * 100)}%`;

  const actionBtn = document.getElementById("shipActionBtn");
  actionBtn.className = "ship-action-btn";
  if (isSelected) {
    actionBtn.classList.add("selected");
    actionBtn.textContent = "ВЫБРАН";
  } else if (isUnlocked) {
    actionBtn.classList.add("select");
    actionBtn.textContent = "ВЫБРАТЬ";
  } else if (saveData.coins >= ship.price) {
    actionBtn.classList.add("buy");
    actionBtn.textContent = `КУПИТЬ ЗА ${ship.price} МОНЕТ`;
  } else {
    actionBtn.classList.add("locked");
    actionBtn.textContent = `НУЖНО ${ship.price} МОНЕТ`;
  }
}

function renderShipPreview() {
  if (!previewCtx || gameStarted || shopOverlay.classList.contains("hidden")) return;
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

function openPause() {
  if (!gameStarted || gameOver || isLevelUpPaused || isPaused) return;
  isPaused = true;
  pauseOverlay.classList.remove("hidden");
}

function resumeGame() {
  if (!isPaused) return;
  isPaused = false;
  pauseOverlay.classList.add("hidden");
}

function quitToMenu() {
  isPaused = false;
  pauseOverlay.classList.add("hidden");
  goHome();
}

// ============================================================================
// 7. СИСТЕМА УРОВНЕЙ ИГРОКА И ВЫБОРА ИЗ 2 СЛУЧАЙНЫХ СПОСОБНОСТЕЙ
// ============================================================================
function calcXpForNextLevel(lvl) {
  return Math.round(6 + (lvl - 1) * 5 + Math.pow(lvl - 1, 1.32) * 2);
}

function getUpgradeCurrentLevel(id) {
  return player.weapons[id] || player.buffs[id] || 0;
}

function addPlayerXp(amount) {
  if (gameOver) return;
  playerXp += amount;
  while (playerXp >= xpToNext) {
    playerXp -= xpToNext;
    playerLevel++;
    xpToNext = calcXpForNextLevel(playerLevel);
    pendingLevelUps++;
  }
  if (pendingLevelUps > 0 && !isLevelUpPaused) {
    openLevelUpModal();
  }
}

function rollTwoUpgradeChoices() {
  const pool = [...UPGRADE_CATALOG];
  // Перемешиваем пул Фишером-Йетсом и берём 2 случайных варианта
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = pool[i];
    pool[i] = pool[j];
    pool[j] = tmp;
  }
  return [pool[0], pool[1]];
}

function openLevelUpModal() {
  isLevelUpPaused = true;
  pauseStartTime = performance.now();
  currentChoices = rollTwoUpgradeChoices();

  const badgeEl = document.getElementById("levelUpBadge");
  if (badgeEl) badgeEl.textContent = `УРОВЕНЬ ${playerLevel}!`;

  for (let i = 0; i < 2; i++) {
    const item = currentChoices[i];
    const curLvl = getUpgradeCurrentLevel(item.id);
    const iconEl = document.getElementById(`choiceIcon${i}`);
    const tagEl = document.getElementById(`choiceTag${i}`);
    const titleEl = document.getElementById(`choiceTitle${i}`);
    const descEl = document.getElementById(`choiceDesc${i}`);

    if (iconEl) {
      iconEl.textContent = item.icon;
      iconEl.style.color = item.color;
      iconEl.style.borderColor = item.color;
    }

    if (tagEl) {
      tagEl.className = "choice-tag";
      if (curLvl > 0) {
        tagEl.classList.add("upgrade");
        tagEl.textContent = `УЛУЧШЕНИЕ: УР. ${curLvl} → ${curLvl + 1}`;
      } else if (item.kind === "buff") {
        tagEl.classList.add("buff");
        tagEl.textContent = "ПАССИВНЫЙ БАФФ";
      } else {
        tagEl.textContent = "НОВОЕ ОРУЖИЕ";
      }
    }

    if (titleEl) titleEl.textContent = item.name;
    if (descEl) descEl.textContent = curLvl > 0 ? item.upgradeDesc : item.newDesc;
  }

  if (levelUpOverlay) {
    levelUpOverlay.classList.remove("hidden");
  }
}

function applyUpgradeItem(item) {
  if (item.kind === "weapon") {
    const prev = player.weapons[item.id] || 0;
    player.weapons[item.id] = prev + 1;
    if (prev === 0) {
      weaponTimers[item.id] = 0; // Чтобы новое оружие выстрелило сразу после выбора
    }
    upgradeBanner = { text: `${item.name.toUpperCase()} — УР. ${prev + 1}!`, timer: 180 };
  } else {
    const prev = player.buffs[item.id] || 0;
    player.buffs[item.id] = prev + 1;

    if (item.id === "buff_damage") {
      player.dmgMult += 0.18;
    } else if (item.id === "buff_haste") {
      player.hasteMult += 0.14;
    } else if (item.id === "buff_hp") {
      player.maxHp += 25;
      player.hp = Math.min(player.maxHp, player.hp + 35);
    } else if (item.id === "buff_speed") {
      player.speed *= 1.15;
    } else if (item.id === "buff_defense") {
      player.armor = Math.min(0.6, player.armor + 0.05);
      player.magnetMult += 0.35;
    }
    upgradeBanner = { text: `${item.name.toUpperCase()} — УР. ${prev + 1}!`, timer: 180 };
  }
}

function selectUpgradeChoice(index) {
  if (!isLevelUpPaused || !currentChoices[index]) return;
  const elapsed = performance.now() - pauseStartTime;
  if (elapsed > 0 && elapsed < 1400) return; // задержка ~1.4с, чтобы успеть прочитать карточки
  const chosen = currentChoices[index];
  applyUpgradeItem(chosen);

  // Компенсируем время паузы для всех активных таймеров
  const now = performance.now();
  const pausedFor = Math.max(0, now - pauseStartTime);
  if (player.invulnUntil > pauseStartTime) player.invulnUntil += pausedFor;
  if (player.overdriveUntil > pauseStartTime) player.overdriveUntil += pausedFor;
  if (player.shieldUntil > pauseStartTime) player.shieldUntil += pausedFor;
  lastSpawnTime += pausedFor;

  pendingLevelUps = Math.max(0, pendingLevelUps - 1);
  if (pendingLevelUps > 0) {
    openLevelUpModal();
  } else {
    isLevelUpPaused = false;
    if (levelUpOverlay) levelUpOverlay.classList.add("hidden");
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

function addFloatingText(x, y, text, color = "#ffffff") {
  floatingTexts.push({ x, y, text, color, life: 90, maxLife: 90 });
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
}

function dealDamageToEnemy(enemy, dmg, hitColor = "#fde047") {
  enemy.health -= dmg;
  spawnParticles(enemy.x, enemy.y, hitColor, 3);
}

function checkAndHandleDeadEnemies() {
  for (let i = enemies.length - 1; i >= 0; i--) {
    const enemy = enemies[i];
    if (enemy.health <= 0) {
      spawnParticles(enemy.x, enemy.y, enemy.isBoss ? "#f43f5e" : "#fb923c", enemy.isBoss ? 36 : 12);
      spawnEnemyDrops(enemy);
      score += enemy.scoreValue || 1;
      const xpGain = enemy.isBoss ? 14 : (enemy.xpValue !== undefined ? enemy.xpValue : (enemy.scoreValue || 1));

      if (enemy.isBoss) {
        activeBoss = null;
        nextBossScore = score + (bossCounter === 1 ? 240 : 300);
        addFloatingText(enemy.x, enemy.y, "БОСС ПОВЕРЖЕН!", "#fde047");
      }
      enemies.splice(i, 1);
      addPlayerXp(xpGain);
    }
  }
}

function updatePlayerWeapons(now) {
  const nearest = findNearestEnemy();
  const isOverdrive = now < player.overdriveUntil;
  const totalHaste = player.hasteMult * (isOverdrive ? 1.6 : 1.0);
  const baseDmg = player.damage * player.dmgMult;

  // 1. АВТО-БЛАСТЕР (blaster)
  if (player.weapons.blaster && nearest) {
    const lvl = player.weapons.blaster;
    const cd = (player.fireCooldown * 1.8 * Math.pow(0.92, lvl - 1)) / totalHaste;
    if (now - (weaponTimers.blaster || 0) >= cd) {
      weaponTimers.blaster = now;
      const aimAngle = Math.atan2(nearest.y - player.y, nearest.x - player.x) + (Math.random() - 0.5) * 0.05;
      const dmg = baseDmg * (1 + (lvl - 1) * 0.3);
      for (let i = 0; i < 1; i++) {
        const offset = 0;
        bullets.push({
          x: player.x,
          y: player.y,
          size: 14,
          speed: 5.0 + Math.min(1.4, lvl * 0.15),
          angle: aimAngle + offset,
          pierceCount: lvl >= 5 ? 2 : 1,
          damage: dmg,
          color: null
        });
      }
    }
  }

  // 2. ОРБИТАЛЬНЫЕ СФЕРЫ (orbitals) — постоянное вращение и контактный урон
  if (player.weapons.orbitals) {
    const lvl = player.weapons.orbitals;
    const orbCount = Math.min(7, 1 + lvl);
    const orbRadius = 115;
    const rotSpeed = 0.0028 + lvl * 0.00035;
    const orbDmg = baseDmg * (0.85 + (lvl - 1) * 0.25);

    for (let k = 0; k < orbCount; k++) {
      const a = now * rotSpeed + (Math.PI * 2 * k) / orbCount;
      const ox = player.x + Math.cos(a) * orbRadius;
      const oy = player.y + Math.sin(a) * orbRadius;

      for (let i = 0; i < enemies.length; i++) {
        const e = enemies[i];
        if (Math.hypot(e.x - ox, e.y - oy) < e.size + 18) {
          if (!e.lastOrbHit || now - e.lastOrbHit >= 360) {
            e.lastOrbHit = now;
            dealDamageToEnemy(e, orbDmg, "#c084fc");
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
      const dmg = baseDmg * (1.5 + (lvl - 1) * 0.35);
      for (const off of rays) {
        bullets.push({
          x: player.x,
          y: player.y,
          size: 18,
          speed: 5.4,
          angle: backAngle + off,
          pierceCount: 2 + Math.floor(lvl / 2),
          damage: dmg,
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
      const dmg = baseDmg * (1.9 + (lvl - 1) * 0.65);
      const startAngle = player.angle + Math.PI + (Math.random() - 0.5) * 0.4;
      missiles.push({
        x: player.x,
        y: player.y,
        angle: startAngle,
        speed: 4.2,
        turnRate: 0.06,
        size: 14,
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
      const dmg = baseDmg * (1.1 + (lvl - 1) * 0.28);
      for (let i = 0; i < count; i++) {
        const a = (Math.PI * 2 * i) / count;
        bullets.push({
          x: player.x,
          y: player.y,
          size: 13,
          speed: 4.5,
          angle: a,
          pierceCount: 1 + Math.floor(lvl / 3),
          damage: dmg,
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
      const dmg = baseDmg * (1.35 + (lvl - 1) * 0.35);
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
        dealDamageToEnemy(target, dmg, "#60a5fa");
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
    const cd = (2100 * Math.pow(0.9, lvl - 1)) / totalHaste;
    if (now - (weaponTimers.mines || 0) >= cd) {
      weaponTimers.mines = now;
      mines.push({
        x: player.x,
        y: player.y,
        size: 18,
        aoeRadius: 110 + lvl * 12,
        damage: baseDmg * (2.6 + (lvl - 1) * 0.75),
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
      const dmg = baseDmg * (1.25 + (lvl - 1) * 0.32);
      const pushDist = 42 + lvl * 6;

      for (let i = 0; i < enemies.length; i++) {
        const e = enemies[i];
        const d = Math.hypot(e.x - player.x, e.y - player.y);
        if (d <= maxR + e.size) {
          dealDamageToEnemy(e, dmg, "#2dd4bf");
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
      const dmg = baseDmg * (0.75 + (lvl - 1) * 0.2);
      for (let i = 0; i < pellets; i++) {
        const off = (i - (pellets - 1) / 2) * 0.11 + (Math.random() - 0.5) * 0.04;
        bullets.push({
          x: player.x,
          y: player.y,
          size: 11,
          speed: 5.6 + Math.random() * 0.6,
          angle: aimAngle + off,
          pierceCount: 1,
          damage: dmg,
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
        const dmg = baseDmg * (3.2 + (lvl - 1) * 0.95);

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
              dealDamageToEnemy(e, dmg, "#e879f9");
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
        radius: 34 + lvl * 5,
        damage: baseDmg * (0.45 + (lvl - 1) * 0.15),
        life: 230 + lvl * 24,
        maxLife: 230 + lvl * 24,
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
      const dmg = baseDmg * (2.5 + (lvl - 1) * 0.65);

      for (let s = 0; s < strikes; s++) {
        const target = enemies[Math.floor(Math.random() * enemies.length)];
        if (!target) continue;
        const sx = target.x;
        const sy = target.y;
        for (let i = 0; i < enemies.length; i++) {
          const e = enemies[i];
          if (Math.hypot(e.x - sx, e.y - sy) <= radius + e.size) {
            dealDamageToEnemy(e, dmg, "#facc15");
          }
        }
        spawnParticles(sx, sy, "#fde047", 18);
        activeBeams.push({ kind: "strike", x: sx, y: sy, radius, life: 30, maxLife: 30 });
      }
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
  // Обычно одиночный враг, иногда пара (~28%) или тройка (~12%) — каждый со своей стороны экрана
  const roll = Math.random();
  const count = roll < 0.12 ? 3 : roll < 0.40 ? 2 : 1;
  for (let k = 0; k < count; k++) {
    spawnSingleEnemy();
  }
}

function spawnSingleEnemy() {
  const pos = getSpawnEdgePoint(35);
  const difficultyMult = 1 + (score / 130) + Math.pow(score / 360, 1.35);
  const speedScale = Math.min(1.45, 1 + score / 2000);

  const roll = Math.random();
  let type = "basic";
  if (score >= 260 && roll < 0.14) {
    type = "kamikaze";
  } else if (score >= 150 && roll < 0.30) {
    type = "shooter";
  } else if (score >= 80 && roll < 0.50) {
    type = "tank";
  } else if (score >= 30 && roll < 0.74) {
    type = "fast";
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

  if (type === "fast") {
    const hp = Math.max(1, Math.round(1.2 * difficultyMult));
    enemies.push({
      ...base,
      size: 22,
      speed: (0.95 + Math.random() * 0.22) * speedScale,
      health: hp,
      maxHealth: hp,
      damage: 12,
      scoreValue: 1,
      coinChance: 0.45,
      coinAmount: 1
    });
  } else if (type === "tank") {
    const hp = Math.round(6 * difficultyMult);
    enemies.push({
      ...base,
      size: 44,
      speed: (0.36 + Math.random() * 0.1) * speedScale,
      health: hp,
      maxHealth: hp,
      damage: 26,
      scoreValue: 3,
      coinChance: 1.0,
      coinAmount: 3
    });
  } else if (type === "shooter") {
    const hp = Math.round(3 * difficultyMult);
    enemies.push({
      ...base,
      size: 32,
      speed: (0.5 + Math.random() * 0.12) * speedScale,
      health: hp,
      maxHealth: hp,
      damage: 15,
      scoreValue: 2,
      coinChance: 0.75,
      coinAmount: 2,
      shootInterval: Math.max(1800, 2900 - score * 0.6)
    });
  } else if (type === "kamikaze") {
    const hp = Math.round(2.2 * difficultyMult);
    enemies.push({
      ...base,
      size: 28,
      speed: 0.65 * speedScale,
      health: hp,
      maxHealth: hp,
      damage: 25,
      scoreValue: 2,
      coinChance: 0.65,
      coinAmount: 2,
      enraged: false
    });
  } else {
    const hp = Math.max(1, Math.round(1.6 * difficultyMult));
    enemies.push({
      ...base,
      size: 30,
      speed: (0.55 + Math.random() * 0.22) * speedScale,
      health: hp,
      maxHealth: hp,
      damage: 15,
      scoreValue: 1,
      xpValue: 0.15,
      coinChance: 0.45,
      coinAmount: 1
    });
  }
}

function spawnBoss() {
  bossCounter++;
  const isSecondBoss = bossCounter % 2 === 0;
  const tierMult = Math.pow(1.7, Math.floor((bossCounter - 1) / 2));
  const pos = { x: GAME_WIDTH / 2, y: -90 };

  if (!isSecondBoss) {
    const maxHp = Math.round(120 * tierMult);
    activeBoss = {
      x: pos.x,
      y: pos.y,
      type: "boss",
      isBoss: true,
      bossType: "overlord",
      title: bossCounter > 2 ? `OVERLORD MK-${bossCounter}` : "БОСС: OVERLORD",
      size: 76,
      speed: 0.5,
      health: maxHp,
      maxHealth: maxHp,
      damage: 30,
      scoreValue: 20,
      coinReward: 35,
      lastActionTime: performance.now(),
      actionCooldown: 3200,
      actionIndex: 0
    };
  } else {
    const maxHp = Math.round(240 * tierMult);
    activeBoss = {
      x: pos.x,
      y: pos.y,
      type: "boss",
      isBoss: true,
      bossType: "destroyer",
      title: bossCounter > 2 ? `DESTROYER MK-${bossCounter}` : "БОСС: DESTROYER",
      size: 86,
      speed: 0.55,
      health: maxHp,
      maxHealth: maxHp,
      damage: 35,
      scoreValue: 35,
      coinReward: 70,
      lastActionTime: performance.now(),
      actionCooldown: 2900,
      actionIndex: 0,
      dashUntil: 0,
      dashVx: 0,
      dashVy: 0,
      warnUntil: 0,
      warnTargetX: 0,
      warnTargetY: 0
    };
  }

  enemies.push(activeBoss);
  upgradeBanner = { text: `ВНИМАНИЕ! ${activeBoss.title}`, timer: 180 };
}

function updateBossBehavior(boss, now) {
  const tierMult = Math.pow(1.5, Math.floor((bossCounter - 1) / 2));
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
            vx: Math.cos(a) * 3.0,
            vy: Math.sin(a) * 3.0,
            size: 13,
            damage: 14
          });
        }
      } else {
        const minionHp = Math.max(2, Math.round(2.5 * tierMult));
        for (let i = 0; i < 3; i++) {
          const a = (Math.PI * 2 * i) / 3;
          enemies.push({
            x: boss.x + Math.cos(a) * 90,
            y: boss.y + Math.sin(a) * 90,
            type: "fast",
            isBoss: false,
            size: 22,
            speed: 1.15,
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
      boss.x = Math.max(boss.size, Math.min(GAME_WIDTH - boss.size, boss.x + boss.dashVx));
      boss.y = Math.max(boss.size, Math.min(GAME_HEIGHT - boss.size, boss.y + boss.dashVy));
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
            vx: Math.cos(a) * 3.6,
            vy: Math.sin(a) * 3.6,
            size: 14,
            damage: 16
          });
        }
      } else {
        const kamiHp = Math.max(3, Math.round(3.5 * tierMult));
        for (let side of [-1, 1]) {
          enemies.push({
            x: boss.x + side * 95,
            y: boss.y,
            type: "kamikaze",
            isBoss: false,
            size: 28,
            speed: 0.8,
            health: kamiHp,
            maxHealth: kamiHp,
            damage: 24,
            scoreValue: 2,
            coinChance: 0.7,
            coinAmount: 2,
            enraged: false,
            lastShot: now
          });
        }
      }
    }
  }
}

function spawnEnemyDrops(enemy) {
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
    return;
  }

  if (Math.random() < (enemy.coinChance || 0.45)) {
    drops.push({
      x: enemy.x,
      y: enemy.y,
      kind: "coin",
      value: enemy.coinAmount || 1,
      size: 15,
      life: 720
    });
  }

  if (Math.random() < 0.055) {
    const r = Math.random();
    const kind = r < 0.45 ? "heal" : r < 0.78 ? "overdrive" : "shield";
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
    addFloatingText(player.x, player.y - 45, "ЩИТ!", "#38bdf8");
    return;
  }

  const finalDamage = Math.max(1, Math.round(rawAmount * (1 - player.armor)));
  player.hp = Math.max(0, player.hp - finalDamage);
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
    b.x += Math.cos(b.angle) * b.speed;
    b.y += Math.sin(b.angle) * b.speed;
    if (b.maxLife !== undefined) {
      b.maxLife--;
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
    m.life--;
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
    m.x += Math.cos(m.angle) * m.speed;
    m.y += Math.sin(m.angle) * m.speed;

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
          dealDamageToEnemy(e, m.damage, "#ef4444");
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
    mn.life--;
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
          dealDamageToEnemy(e, mn.damage, "#fb923c");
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
    pz.life--;
    if (pz.life <= 0) {
      plasmaZones.splice(i, 1);
      continue;
    }
    if (pz.life % 14 === 0) {
      for (let j = 0; j < enemies.length; j++) {
        const e = enemies[j];
        if (Math.hypot(e.x - pz.x, e.y - pz.y) <= pz.radius + e.size * 0.7) {
          dealDamageToEnemy(e, pz.damage, "#4ade80");
        }
      }
    }
  }

  // Вражеские пули
  for (let i = enemyBullets.length - 1; i >= 0; i--) {
    const eb = enemyBullets[i];
    eb.x += eb.vx;
    eb.y += eb.vy;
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

  enemy.x += Math.cos(enemy.moveAngle) * spd;
  enemy.y += Math.sin(enemy.moveAngle) * spd;
}

function updateEnemies(now) {
  if (!activeBoss && score >= nextBossScore) {
    spawnBoss();
  }

  for (let i = enemies.length - 1; i >= 0; i--) {
    const enemy = enemies[i];
    let dx = player.x - enemy.x;
    let dy = player.y - enemy.y;
    let distance = Math.hypot(dx, dy);

    if (enemy.isBoss) {
      updateBossBehavior(enemy, now);
      if (!enemy.warnUntil && (!enemy.dashUntil || now >= enemy.dashUntil) && distance > 1) {
        steerEnemyWithLead(enemy, distance, enemy.speed, 0.032);
      }
    } else if (enemy.type === "shooter") {
      if (distance > 380) {
        steerEnemyWithLead(enemy, distance, enemy.speed, enemy.turnRate || 0.05);
      } else if (distance < 240 && distance > 1) {
        enemy.moveAngle = Math.atan2(-dy, -dx);
        enemy.x += Math.cos(enemy.moveAngle) * (enemy.speed * 0.6);
        enemy.y += Math.sin(enemy.moveAngle) * (enemy.speed * 0.6);
      }
      if (now - enemy.lastShot >= enemy.shootInterval) {
        enemy.lastShot = now;
        const aimX = player.x + player.vx * 18;
        const aimY = player.y + player.vy * 18;
        const a = Math.atan2(aimY - enemy.y, aimX - enemy.x);
        enemyBullets.push({
          x: enemy.x,
          y: enemy.y,
          vx: Math.cos(a) * 3.0,
          vy: Math.sin(a) * 3.0,
          size: 11,
          damage: 12
        });
      }
    } else if (enemy.type === "kamikaze") {
      if (distance < 300) enemy.enraged = true;
      const spd = enemy.enraged ? enemy.speed * 1.75 : enemy.speed;
      steerEnemyWithLead(enemy, distance, spd, enemy.enraged ? 0.042 : 0.06);
    } else if (distance > 1) {
      steerEnemyWithLead(enemy, distance, enemy.speed, enemy.turnRate || 0.052);
    }

    // Проверка столкновения с игроком
    distance = Math.hypot(player.x - enemy.x, player.y - enemy.y);
    if (distance < player.size * 0.85 + enemy.size * 0.85) {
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
        dealDamageToEnemy(enemy, bullet.damage);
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
    d.life--;
    if (d.life <= 0) {
      drops.splice(i, 1);
      continue;
    }

    const dx = player.x - d.x;
    const dy = player.y - d.y;
    const dist = Math.hypot(dx, dy);

    if (dist < magnetRadius && dist > 1) {
      const pull = d.kind === "coin" ? 4.8 : 3.8;
      d.x += (dx / dist) * pull;
      d.y += (dy / dist) * pull;
    }

    if (dist < player.size + d.size) {
      if (d.kind === "coin") {
        runCoins += d.value;
        saveData.coins += d.value;
        addFloatingText(d.x, d.y - 20, `+${d.value}`, "#ffd84d");
      } else if (d.kind === "heal") {
        const healAmt = 20;
        player.hp = Math.min(player.maxHp, player.hp + healAmt);
        addFloatingText(player.x, player.y - 30, `+${healAmt} HP`, "#4ade80");
      } else if (d.kind === "overdrive") {
        player.overdriveUntil = now + 5500;
        addFloatingText(player.x, player.y - 30, "УСКОРЕНИЕ АТАКИ!", "#38bdf8");
      } else if (d.kind === "shield") {
        player.shieldUntil = now + 5000;
        addFloatingText(player.x, player.y - 30, "ЭНЕРГОЩИТ!", "#60a5fa");
      }
      drops.splice(i, 1);
    }
  }
}

function updateEffects() {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx;
    p.y += p.vy;
    p.vx *= 0.94;
    p.vy *= 0.94;
    p.life--;
    if (p.life <= 0) particles.splice(i, 1);
  }

  for (let i = activeBeams.length - 1; i >= 0; i--) {
    activeBeams[i].life--;
    if (activeBeams[i].life <= 0) activeBeams.splice(i, 1);
  }

  for (let i = floatingTexts.length - 1; i >= 0; i--) {
    const ft = floatingTexts[i];
    ft.y -= 0.65;
    ft.life--;
    if (ft.life <= 0) floatingTexts.splice(i, 1);
  }

  if (upgradeBanner.timer > 0) upgradeBanner.timer--;
}

// ============================================================================
// 10. ОТРИСОВКА МИРА, СПЕЦ-АТАК И БОЕВОГО HUD
// ============================================================================
function drawBackground() {
  if (hasSprite("background")) {
    // Параллакс: фон смещается против движения корабля, тайлится по краям
    const ox = ((bgOffsetX % GAME_WIDTH) + GAME_WIDTH) % GAME_WIDTH;
    const oy = ((bgOffsetY % GAME_HEIGHT) + GAME_HEIGHT) % GAME_HEIGHT;
    for (const dx of [ox - GAME_WIDTH, ox]) {
      for (const dy of [oy - GAME_HEIGHT, oy]) {
        ctx.drawImage(LOADED_IMAGES.background, dx, dy, GAME_WIDTH, GAME_HEIGHT);
      }
    }
  } else {
    ctx.fillStyle = "#111827";
    ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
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
    ctx.globalAlpha = 0.68 * fadeIn * fadeOut * breath;
    ctx.fillStyle = "rgba(74, 222, 128, 0.32)";
    ctx.strokeStyle = "#4ade80";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(pz.x, pz.y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "rgba(187, 247, 208, 0.45)";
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
}

function drawDrops() {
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
        ctx.fillStyle = "#fbbf24";
        ctx.strokeStyle = "#fef08a";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, d.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "#92400e";
        ctx.font = "bold 18px Arial";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("$", 0, 1);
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
    const orbCount = Math.min(7, 1 + lvl);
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

  ctx.rotate(player.angle);
  drawShipSprite(ctx, player.shipId, player.size);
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

    if (!enemy.isBoss && enemy.maxHealth > 1 && enemy.health < enemy.maxHealth) {
      const bw = enemy.size * 1.6;
      const bh = 7;
      const bx = enemy.x - bw / 2;
      const by = enemy.y - enemy.size - 14;
      ctx.fillStyle = "rgba(0, 0, 0, 0.65)";
      ctx.fillRect(bx, by, bw, bh);
      ctx.fillStyle = "#ef4444";
      ctx.fillRect(bx, by, bw * Math.max(0, enemy.health / enemy.maxHealth), bh);
    }
  }
}

function drawBulletsAndBeams() {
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
    } else if (bm.kind === "shockwave") {
      const progress = 1 - bm.life / bm.maxLife;
      const curR = bm.maxR * progress;
      ctx.strokeStyle = "#2dd4bf";
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(bm.x, bm.y, curR, 0, Math.PI * 2);
      ctx.stroke();
    } else if (bm.kind === "strike" || bm.kind === "explosion") {
      ctx.fillStyle = bm.kind === "strike" ? "rgba(250, 204, 21, 0.38)" : "rgba(239, 68, 68, 0.35)";
      ctx.strokeStyle = bm.kind === "strike" ? "#fef08a" : "#fca5a5";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(bm.x, bm.y, bm.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  // Вражеские пули
  for (const eb of enemyBullets) {
    ctx.save();
    ctx.translate(eb.x, eb.y);
    if (hasSprite("enemy_bullet")) {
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
  for (const p of particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, p.life / 35);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  for (const ft of floatingTexts) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
    ctx.font = "bold 30px Arial";
    ctx.fillStyle = ft.color;
    ctx.textAlign = "center";
    ctx.fillText(ft.text, ft.x, ft.y);
    ctx.restore();
  }
}

function drawHUD(now) {
  ctx.save();

  // 1. Полоска HP игрока
  const hpBarX = 28;
  const hpBarY = 24;
  const hpBarW = 360;
  const hpBarH = 34;
  const hpRatio = Math.max(0, player.hp / player.maxHp);

  ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
  ctx.strokeStyle = "rgba(255, 255, 255, 0.35)";
  ctx.lineWidth = 3;
  ctx.fillRect(hpBarX, hpBarY, hpBarW, hpBarH);
  ctx.strokeRect(hpBarX, hpBarY, hpBarW, hpBarH);

  ctx.fillStyle = hpRatio > 0.5 ? "#22c55e" : hpRatio > 0.25 ? "#f59e0b" : "#ef4444";
  ctx.fillRect(hpBarX + 3, hpBarY + 3, (hpBarW - 6) * hpRatio, hpBarH - 6);

  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 22px Arial";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(`HP: ${Math.ceil(player.hp)} / ${player.maxHp}`, hpBarX + hpBarW / 2, hpBarY + hpBarH / 2 + 1);

  // 2. Полоска опыта (XP) и уровня персонажа (LVL)
  const xpBarY = 68;
  const xpBarH = 26;
  const xpRatio = Math.min(1, Math.max(0, playerXp / xpToNext));

  ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
  ctx.strokeStyle = "rgba(56, 189, 248, 0.5)";
  ctx.lineWidth = 2.5;
  ctx.fillRect(hpBarX, xpBarY, hpBarW, xpBarH);
  ctx.strokeRect(hpBarX, xpBarY, hpBarW, xpBarH);

  ctx.fillStyle = "#0ea5e9";
  ctx.fillRect(hpBarX + 2, xpBarY + 2, (hpBarW - 4) * xpRatio, xpBarH - 4);

  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 19px Arial";
  ctx.fillText(`LVL ${playerLevel} (${Math.floor(playerXp)}/${xpToNext} XP)`, hpBarX + hpBarW / 2, xpBarY + xpBarH / 2 + 1);

  // 3. Счёт и монеты
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.font = "bold 36px Arial";
  ctx.fillStyle = "#ffffff";
  ctx.fillText(`SCORE: ${score}`, 28, 134);

  ctx.font = "bold 30px Arial";
  ctx.fillStyle = "#ffd84d";
  ctx.fillText(`COINS: ${runCoins}`, 28, 172);

  // 4. Значки собранного арсенала оружия
  const weaponEntries = Object.entries(player.weapons);
  let slotX = 28;
  const slotY = 190;
  for (const [wId, wLvl] of weaponEntries) {
    const meta = UPGRADE_CATALOG.find(u => u.id === wId);
    if (!meta) continue;
    ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
    ctx.strokeStyle = meta.color;
    ctx.lineWidth = 2.5;
    ctx.fillRect(slotX, slotY, 64, 52);
    ctx.strokeRect(slotX, slotY, 64, 52);

    ctx.fillStyle = meta.color;
    ctx.font = "bold 24px Arial";
    ctx.textAlign = "center";
    ctx.fillText(meta.icon, slotX + 32, slotY + 26);

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 16px Arial";
    ctx.fillText(`Ур.${wLvl}`, slotX + 32, slotY + 46);
    slotX += 72;
  }

  // 5. Таймеры временных баффов с дропов
  ctx.textAlign = "left";
  let buffY = 272;
  ctx.font = "bold 25px Arial";
  if (now < player.overdriveUntil) {
    const sec = ((player.overdriveUntil - now) / 1000).toFixed(1);
    ctx.fillStyle = "#38bdf8";
    ctx.fillText(`УСКОРЕНИЕ АТАКИ: ${sec}с`, 28, buffY);
    buffY += 32;
  }
  if (now < player.shieldUntil) {
    const sec = ((player.shieldUntil - now) / 1000).toFixed(1);
    ctx.fillStyle = "#60a5fa";
    ctx.fillText(`ЭНЕРГОЩИТ: ${sec}с`, 28, buffY);
  }

  // 6. Крупный HP-бар Босса
  if (activeBoss) {
    const bw = 720;
    const bh = 38;
    const bx = (GAME_WIDTH - bw) / 2;
    const by = 275;
    const bossRatio = Math.max(0, activeBoss.health / activeBoss.maxHealth);

    ctx.fillStyle = "#fca5a5";
    ctx.font = "bold 30px Arial";
    ctx.textAlign = "center";
    ctx.fillText(activeBoss.title, GAME_WIDTH / 2, by - 14);

    ctx.fillStyle = "rgba(15, 15, 25, 0.88)";
    ctx.strokeStyle = "#f87171";
    ctx.lineWidth = 4;
    ctx.fillRect(bx, by, bw, bh);
    ctx.strokeRect(bx, by, bw, bh);

    ctx.fillStyle = activeBoss.bossType === "overlord" ? "#dc2626" : "#a855f7";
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
    const boxY = 345;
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
  player.dmgMult = 1.0;
  player.hasteMult = 1.0;
  player.magnetMult = 1.0;
  player.weapons = { blaster: 1 };
  player.buffs = {};
}

function resetBattleState() {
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

  score = 0;
  runCoins = 0;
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
  activeBeams = [];
  enemyBullets = [];
  enemies = [];
  drops = [];
  particles = [];
  floatingTexts = [];

  activeBoss = null;
  nextBossScore = 180;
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
  if (levelUpOverlay) levelUpOverlay.classList.add("hidden");
  musicToggle.style.display = "flex";
  pauseBtn.style.display = "flex";

  const playPromise = bgMusic.play();
  if (playPromise && typeof playPromise.catch === "function") {
    playPromise.catch(() => {});
  }
}

function triggerGameOver() {
  gameOver = true;
  isLevelUpPaused = false;
  isPaused = false;
  pauseOverlay.classList.add("hidden");
  pauseBtn.style.display = "none";
  if (levelUpOverlay) levelUpOverlay.classList.add("hidden");

  if (score > saveData.highScore) {
    saveData.highScore = score;
  }
  saveProgress();

  document.getElementById("endScore").textContent = score;
  document.getElementById("endBestScore").textContent = saveData.highScore;
  document.getElementById("endCoinsEarned").textContent = `+${runCoins}`;
  document.getElementById("endTotalCoins").textContent = saveData.coins;

  gameOverOverlay.classList.remove("hidden");
}

function restartGame() {
  startGame();
}

function goHome() {
  gameStarted = false;
  gameOver = false;
  isLevelUpPaused = false;
  isPaused = false;
  musicToggle.style.display = "none";
  pauseBtn.style.display = "none";
  gameOverOverlay.classList.add("hidden");
  pauseOverlay.classList.add("hidden");
  shopOverlay.classList.add("hidden");
  if (levelUpOverlay) levelUpOverlay.classList.add("hidden");
  menuOverlay.classList.remove("hidden");

  const idx = SHIPS.findIndex(s => s.id === saveData.selectedShip);
  if (idx >= 0) previewShipIndex = idx;
  updateMenuUI();
}

function toggleMusic() {
  if (bgMusic.paused) {
    bgMusic.play();
    musicToggleImg.src = "on.png";
  } else {
    bgMusic.pause();
    musicToggleImg.src = "off.png";
  }
}

function gameLoop(now = performance.now()) {
  ctx.clearRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
  drawBackground();

  if (gameStarted) {
    if (!gameOver && !isLevelUpPaused && !isPaused) {
      const nextX = player.x + (player.targetX - player.x) * player.speed;
      const nextY = player.y + (player.targetY - player.y) * player.speed;
      player.vx = nextX - player.x;
      player.vy = nextY - player.y;
      player.x = nextX;
      player.y = nextY;

      // Параллакс фона: скорость сдвига сглаживается, чтобы фон дрейфовал плавно
      bgVelX += (-player.vx * 0.22 - bgVelX) * 0.06;
      bgVelY += (-player.vy * 0.22 - bgVelY) * 0.06;
      bgOffsetX += bgVelX;
      bgOffsetY += bgVelY - 0.09;

      updatePlayerWeapons(now);

      const baseInterval = Math.max(420, 1450 - score * 0.8);
      const effectiveSpawnInterval = activeBoss ? baseInterval * 1.9 : baseInterval;
      if (now - lastSpawnTime >= effectiveSpawnInterval) {
        lastSpawnTime = now;
        spawnEnemy();
      }

      updateBulletsAndProjectiles(now);
      updateEnemies(now);
      updateDrops(now);
      updateEffects();
    }

    drawZonesAndMines(now);
    drawDrops();
    drawPlayerAndOrbitals(now);
    drawBulletsAndBeams();
    drawEnemies(now);
    drawParticlesAndTexts();
    drawHUD(now);
  } else {
    renderShipPreview();
  }

  requestAnimationFrame(gameLoop);
}

// ============================================================================
// 12. ВВОД (МЫШЬ + СЕНСОРНЫЙ ЭКРАН) И МАСШТАБИРОВАНИЕ 9:16
// ============================================================================
function updatePlayerPosition(clientX, clientY) {
  if (!gameStarted || gameOver || isLevelUpPaused || isPaused) return;
  const rect = canvas.getBoundingClientRect();
  const scale = GAME_WIDTH / rect.width;
  player.targetX = Math.max(player.size, Math.min(GAME_WIDTH - player.size, (clientX - rect.left) * scale));
  player.targetY = Math.max(player.size, Math.min(GAME_HEIGHT - player.size, (clientY - rect.top) * scale));
  // Направление корпуса корабля плавно следует за курсором / свайпом
  player.angle = Math.atan2(player.targetY - player.y, player.targetX - player.x);
}

canvas.addEventListener("mousemove", event => {
  updatePlayerPosition(event.clientX, event.clientY);
});

canvas.addEventListener("touchstart", event => {
  if (event.touches.length > 0) {
    updatePlayerPosition(event.touches[0].clientX, event.touches[0].clientY);
  }
}, { passive: true });

canvas.addEventListener("touchmove", event => {
  event.preventDefault();
  if (event.touches.length > 0) {
    updatePlayerPosition(event.touches[0].clientX, event.touches[0].clientY);
  }
}, { passive: false });

document.body.addEventListener("touchmove", event => {
  if (event.target.tagName !== "INPUT" && event.target.tagName !== "TEXTAREA") {
    event.preventDefault();
  }
}, { passive: false });

function resizeCanvas() {
  const scale = Math.min(window.innerWidth / GAME_WIDTH, window.innerHeight / GAME_HEIGHT);
  const left = (window.innerWidth - GAME_WIDTH * scale) / 2;
  const top = (window.innerHeight - GAME_HEIGHT * scale) / 2;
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
  requestAnimationFrame(gameLoop);
});

window.addEventListener("resize", resizeCanvas);
