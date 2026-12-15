import * as THREE from '../vendor/three.module.min.js';
import { AssetManager } from './assets.js';
import { HorrorAudio } from './audio.js';
import { CampusWorld, KEYPAD_CODE } from './campus_world.js';
import { StalkerEntity } from './entity.js';

// === DOM 元素 ===
const canvas = document.getElementById('game-canvas');
const hud = document.getElementById('hud');
const titleScreen = document.getElementById('title-screen');
const pauseScreen = document.getElementById('pause-screen');
const deathScreen = document.getElementById('death-screen');
const winScreen = document.getElementById('win-screen');
const loadingBox = document.getElementById('loading-box');
const loadingBar = document.getElementById('loading-bar');
const loadingText = document.getElementById('loading-text');
const startActions = document.getElementById('start-actions');

const objectiveText = document.getElementById('objective-text');
const fuseCountEl = document.getElementById('fuse-count');
const relicCountEl = document.getElementById('relic-count');
const flashStatusEl = document.getElementById('flash-status');
const camStatusEl = document.getElementById('cam-status');
const photoToast = document.getElementById('photo-toast');
const photoPreview = document.getElementById('photo-preview');
const photoDownload = document.getElementById('photo-download');
const btnTouchCam = document.getElementById('btn-touch-cam');
const mobCamLabel = document.getElementById('mob-cam-label');
const btnTouchCar = document.getElementById('btn-touch-car');
const mobCarLabel = document.getElementById('mob-car-label');
const invKeyEl = document.getElementById('inv-key');
const invCrowbarEl = document.getElementById('inv-crowbar');
const invCardEl = document.getElementById('inv-card');
const crosshair = document.getElementById('crosshair');
const interactPrompt = document.getElementById('interact-prompt');
const subtitleBox = document.getElementById('subtitle-box');
const stanceTag = document.getElementById('stance-tag');
const staminaWrap = document.getElementById('stamina-wrap');
const staminaBar = document.getElementById('stamina-bar');
const fearOverlay = document.getElementById('fear-overlay');
const lockerOverlay = document.getElementById('locker-overlay');
const jumpscareFlash = document.getElementById('jumpscare-flash');
const staticNoise = document.getElementById('static-noise');

const noteModal = document.getElementById('note-modal');
const noteCode = document.getElementById('note-code');
const noteDate = document.getElementById('note-date');
const noteTitle = document.getElementById('note-title');
const noteBody = document.getElementById('note-body');
const quizBox = document.getElementById('quiz-box');
const quizFeedback = document.getElementById('quiz-feedback');
const keypadModal = document.getElementById('keypad-modal');
const keypadDisplay = document.getElementById('keypad-display');
const keypadMsg = document.getElementById('keypad-msg');
const questTracker = document.getElementById('quest-tracker');
const questStageTitle = document.getElementById('quest-stage-title');
const questList = document.getElementById('quest-list');
const questTip = document.getElementById('quest-tip');
const lockHint = document.getElementById('lock-hint');
const minimapCanvas = document.getElementById('minimap-canvas');
const minimapCtx = minimapCanvas.getContext('2d');

// === 手机 / 平板触控 DOM 引用与状态 ===
const btnMobileLandscape = document.getElementById('btn-mobile-landscape');
const btnTitleLandscape = document.getElementById('btn-title-landscape');
const btnPortraitLandscape = document.getElementById('btn-portrait-landscape');
const portraitTip = document.getElementById('portrait-tip');
const btnMobileQuest = document.getElementById('btn-mobile-quest');
const btnMobilePause = document.getElementById('btn-mobile-pause');
const mobileLookPad = document.getElementById('mobile-look-pad');
const mobileJoyZone = document.getElementById('mobile-joystick-zone');
const joyBase = document.getElementById('joy-base');
const joyKnob = document.getElementById('joy-knob');
const btnTouchFlash = document.getElementById('btn-touch-flash');
const btnTouchSilent = document.getElementById('btn-touch-silent');
const btnTouchSprint = document.getElementById('btn-touch-sprint');
const btnTouchInteract = document.getElementById('btn-touch-interact');
const mobInteractLabel = document.getElementById('mob-interact-label');
const iosFsModal = document.getElementById('ios-fs-modal');
const btnIosFsClose = document.getElementById('btn-ios-fs-close');

const isIOSDevice = /iPhone|iPad|iPod/i.test(navigator.userAgent);
const isStandalonePWA = Boolean(window.navigator.standalone || window.matchMedia?.('(display-mode: fullscreen)').matches || window.matchMedia?.('(display-mode: standalone)').matches);

const mobileState = {
  isMobile: false,
  forceLandscape: false,
  joyX: 0,
  joyY: 0,
  joyTouchId: null,
  joyCenterX: 0,
  joyCenterY: 0,
  lookTouchId: null,
  lookLastX: 0,
  lookLastY: 0,
  silentToggle: false,
  sprintToggle: false
};

function detectMobileOrTablet() {
  const coarse = window.matchMedia?.('(pointer: coarse)').matches;
  const hasTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  const minDim = Math.min(window.innerWidth, window.innerHeight);
  const mobileUA = /Android|iPhone|iPad|iPod|HarmonyOS|Mobile|Tablet/i.test(navigator.userAgent);
  return Boolean(coarse || (hasTouch && (minDim <= 1024 || mobileUA)));
}

function getLogicalViewportSize() {
  if (mobileState.forceLandscape) {
    return { w: window.innerHeight, h: window.innerWidth };
  }
  return { w: window.innerWidth, h: window.innerHeight };
}

function getLogicalTouchPoint(touch) {
  if (mobileState.forceLandscape) {
    // 页面顺时针旋转 90° 后的精准触摸坐标重映射
    return { x: touch.clientY, y: window.innerWidth - touch.clientX };
  }
  return { x: touch.clientX, y: touch.clientY };
}

function isNaturallyLandscapeNow() {
  return window.innerWidth > window.innerHeight || Boolean(window.matchMedia?.('(orientation: landscape)').matches);
}

function applyForceLandscapeBounds() {
  if (mobileState.forceLandscape) {
    document.body.classList.add('force-landscape');
    document.body.style.left = `${window.innerWidth}px`;
    document.body.style.width = `${window.innerHeight}px`;
    document.body.style.height = `${window.innerWidth}px`;
  } else {
    document.body.classList.remove('force-landscape');
    document.body.style.left = '';
    document.body.style.width = '';
    document.body.style.height = '';
  }
}

function clearForceLandscape() {
  if (mobileState.forceLandscape || document.body.classList.contains('force-landscape')) {
    mobileState.forceLandscape = false;
    applyForceLandscapeBounds();
  }
}

function updateLandscapeUI() {
  const isNaturallyLandscape = isNaturallyLandscapeNow();
  const isNowLandscape = isNaturallyLandscape || mobileState.forceLandscape;
  let label = '↻ 一键横屏';
  if (mobileState.forceLandscape) label = '✕ 退出横屏';
  else if (isNaturallyLandscape) label = isStandalonePWA ? '✓ 真全屏' : document.fullscreenElement ? '✕ 退出全屏' : '⛶ 真全屏';

  if (btnMobileLandscape) {
    btnMobileLandscape.textContent = label;
    btnMobileLandscape.classList.toggle('hidden', isStandalonePWA && isNaturallyLandscape);
  }
  if (btnTitleLandscape) btnTitleLandscape.textContent = isNowLandscape ? '✓ 已处于横屏' : '↻ 一键横屏（推荐）';
  if (portraitTip) {
    portraitTip.classList.toggle('hidden', !mobileState.isMobile || isNowLandscape);
  }
}

function syncDeviceMode() {
  mobileState.isMobile = detectMobileOrTablet();
  document.body.classList.toggle('is-mobile', mobileState.isMobile);
  // 铁律：只要非移动设备，或手机/浏览器本身已经处于物理/原生横屏，立刻彻底清除 CSS 旋转，绝不二重旋转！
  if (!mobileState.isMobile || isNaturallyLandscapeNow()) {
    clearForceLandscape();
  } else if (mobileState.forceLandscape) {
    applyForceLandscapeBounds();
  }
  updateLandscapeUI();
}

let landscapeFallbackTimer = null;

async function toggleLandscapeMode() {
  if (!mobileState.isMobile) return;
  if (landscapeFallbackTimer) {
    clearTimeout(landscapeFallbackTimer);
    landscapeFallbackTimer = null;
  }

  const isNaturallyLandscape = isNaturallyLandscapeNow();

  // 情况 1：当前已启用 CSS 强制横屏 -> 退出强制横屏
  if (mobileState.forceLandscape) {
    clearForceLandscape();
    try {
      screen.orientation?.unlock?.();
    } catch (_) {}
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
    } catch (_) {}
    resizeViewport();
    return;
  }

  // 情况 2：当前手机本身已经是物理/原生横屏 -> 切换无网址栏全屏（安卓原生全屏，iPhone 弹出添加到主屏幕真全屏引导！）
  if (isNaturallyLandscape) {
    const docEl = document.documentElement;
    const reqFs = docEl.requestFullscreen || docEl.webkitRequestFullscreen;
    if (document.fullscreenElement) {
      try {
        await document.exitFullscreen();
      } catch (_) {}
      setTimeout(resizeViewport, 120);
      return;
    }
    if (reqFs && !isIOSDevice) {
      try {
        await reqFs.call(docEl);
        setTimeout(resizeViewport, 120);
        return;
      } catch (_) {}
    }
    // iPhone Safari 禁止普通网页隐藏网址栏 -> 弹出 2 步添加到主屏幕真全屏指引
    if (iosFsModal && !isStandalonePWA) {
      iosFsModal.classList.remove('hidden');
    }
    return;
  }

  // 情况 3：当前处于竖屏 -> 优先尝试原生全屏 + 方向锁定横屏
  let nativeLocked = false;
  try {
    const docEl = document.documentElement;
    const reqFs = docEl.requestFullscreen || docEl.webkitRequestFullscreen;
    if (reqFs && !document.fullscreenElement) {
      await reqFs.call(docEl);
    }
    if (screen.orientation && typeof screen.orientation.lock === 'function') {
      await screen.orientation.lock('landscape');
      nativeLocked = true;
    }
  } catch (_) {
    nativeLocked = false;
  }

  // 给原生旋转留足 380ms 动画时间；仅当 380ms 后依然死锁在竖屏才启用精准像素级 CSS 强制横屏
  landscapeFallbackTimer = setTimeout(() => {
    landscapeFallbackTimer = null;
    if (!nativeLocked && !isNaturallyLandscapeNow()) {
      mobileState.forceLandscape = true;
      applyForceLandscapeBounds();
    } else {
      clearForceLandscape();
    }
    resizeViewport();
  }, 380);
}

// === Three.js 核心初始化（明亮通透开放校园虚拟世界：2.0x 超清抗锯齿 + 180m 远景视野 + 轻薄暮色大气透视） ===
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
let currentPixelRatio = Math.min(window.devicePixelRatio || 1, 2.0);
renderer.setPixelRatio(currentPixelRatio);
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = false;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.32;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0b1020);
scene.fog = new THREE.FogExp2(0x11172a, 0.0175);

const camera = new THREE.PerspectiveCamera(68, window.innerWidth / window.innerHeight, 0.05, 160);
scene.add(camera);

// 第一人称手持真实 3D 复古手电筒容器（绑定在摄像机右下角）
const handGroup = new THREE.Group();
handGroup.position.set(0.25, -0.21, -0.42);
handGroup.visible = false;
camera.add(handGroup);
let flashlightLensMat = null;
let handEquipLift = 0; // 开灯抬起 / 关灯压低平滑过渡值

// 单束宽光锥强光手电（合并原双 SpotLight 为单束高性能强光，片元计算直降一半！）
const flashlight = new THREE.SpotLight(0xfff6e5, 82.0, 26, Math.PI / 3.4, 0.62, 1.0);
flashlight.castShadow = false;
const flashTarget = new THREE.Object3D();
scene.add(flashlight);
scene.add(flashTarget);
flashlight.target = flashTarget;

const flashFill = new THREE.PointLight(0xe5decb, 2.2, 8.5, 1.0);
scene.add(flashFill);

// === 核心子系统 ===
const assets = new AssetManager(renderer);
const audio = new HorrorAudio();
let levelMap = null;
let entity = null;

// === 游戏运行状态 ===
const state = {
  mode: 'LOADING', // LOADING | TITLE | PLAYING | NOTE | KEYPAD | PAUSED | JUMPSCARE | DEAD | WIN
  fuses: 0,
  relics: 0,
  camCooldown: 0,
  powerRestored: false,
  emergencyLights: false,
  flashlightOn: true,
  stamina: 100,
  exhausted: false,
  isHiding: false,
  isDriving: false,
  currentLocker: null,
  mouseSensitivity: 1.0,
  playTime: 0,
  anthemQuizSolved: false,
  inventory: {
    key_archive: false,
    crowbar: false,
    card_403: false
  },
  activeKeypadDoor: null,
  keypadInput: '',
  events: {
    firstBangTriggered: false,
    wheelchairTurned: false,
    ward404PhantomArmed: false,
    ward404PhantomTriggered: false
  },
  quest: {
    stage: 1, // 1:大厅起步 -> 2:找钥匙和撬棍 -> 3:探索档案室与402 -> 4:进入403拿密码 -> 5:解密404 -> 6:配电房合闸与逃生
    moved: false,
    readFirstNote: false,
    openedLobbyDoor: false,
    fusesGot: { fuse_1: false, fuse_2: false, fuse_3: false, fuse_4: false },
    readClue1: false,
    readClue2: false,
    unlocked404: false,
    reachedLobbyFinal: false
  }
};

// 第一人称控制器变量（引入 targetYaw/targetPitch 丝滑插值，彻底根治高轮询率鼠标转视角卡顿感！）
const player = {
  pos: new THREE.Vector3(),
  yaw: 0,
  pitch: 0,
  targetYaw: 0,
  targetPitch: 0,
  eyeHeight: 1.66,
  bobPhase: 0,
  stepTimer: 0,
  swayYaw: 0,
  swayPitch: 0,
  cameraShake: 0
};

const keys = {};
const raycaster = new THREE.Raycaster();
const centerNDC = new THREE.Vector2(0, 0);
let currentTarget = null;
let subtitleTimer = 0;
let jumpscareTimer = 0;
let minimapAccum = 0;
let raycastAccum = 0;

function showSubtitle(text, duration = 4.2) {
  subtitleBox.textContent = text;
  subtitleBox.classList.remove('hidden');
  subtitleTimer = duration;
}

function updateFlashlightUI() {
  if (!flashStatusEl) return;
  if (state.flashlightOn) {
    flashStatusEl.textContent = '已开启';
    flashStatusEl.className = 'flash-status on';
  } else {
    flashStatusEl.textContent = '隐身中';
    flashStatusEl.className = 'flash-status off';
  }
}

function updateInventoryUI() {
  invKeyEl?.classList.toggle('owned', state.inventory.key_archive);
  invCrowbarEl?.classList.toggle('owned', state.inventory.crowbar);
  invCardEl?.classList.toggle('owned', state.inventory.card_403);
}

let lastQuestCache = '';
function renderQuestTracker() {
  const q = state.quest;
  const inv = state.inventory;

  if (q.stage === 1 && q.moved && q.readFirstNote && q.openedLobbyDoor) {
    q.stage = 2;
    showSubtitle('【进入第 2/6 阶段】先去公教一楼 101 拿【教务处钥匙】，去后勤维修间拿【后勤撬棍】！', 5.0);
  }
  if (q.stage === 2 && inv.key_archive && inv.crowbar) {
    q.stage = 3;
    showSubtitle('【进入第 3/6 阶段】开锁进入东北【教务处档案室】，并撬开西侧【工科一号楼】！', 5.0);
  }
  if (q.stage === 3 && q.fusesGot.fuse_1 && q.fusesGot.fuse_2 && inv.card_403) {
    q.stage = 4;
    showSubtitle('【进入第 4/6 阶段】刷河科大一卡通进入东侧【图书馆典藏室】，找陈馆长拿密码与保险丝！', 5.0);
  }
  if (q.stage === 4 && q.fusesGot.fuse_3 && q.readClue2) {
    q.stage = 5;
    showSubtitle('【进入第 5/6 阶段】建校密码已齐（1952）！前往东南【校史馆 404】输入密码解锁！', 5.5);
  }
  if (q.stage <= 5 && state.fuses >= 4) {
    q.stage = 6;
    showSubtitle('【最终阶段 6/6】4 枚保险丝集齐！冲向西北【开元总配电房】合闸，再逃回门卫室出口！', 5.5);
  }

  const isMob = mobileState.isMobile;
  let title = '';
  let items = [];
  let tipHtml = isMob
    ? '保命法则：公教1楼是绝对安全屋！遇紫金【鼎宝】立刻点右下角【手电】关灯隐身，它看不到光就会绕开！'
    : '保命法则：公教1楼是绝对安全屋！遇紫金【鼎宝】立刻按 <span class="key-badge">F</span> 关手电隐身，它看不到光就会环绕走开！';

  if (q.stage === 1) {
    title = '任务 1/6 · 熟悉公教1楼与开元导览';
    items = isMob
      ? [
          { done: q.moved, html: '用左摇杆移动 · 靠近门口保卫处赵处长点【对话】' },
          { done: q.readFirstNote, html: '到公教1楼展示台点【阅读】查看《午夜断电通知》' },
          { done: q.openedLobbyDoor, html: '面对公教1楼木门点【开门】进入教学楼连廊' }
        ]
      : [
          { done: q.moved, html: '<span class="key-badge">WASD</span> 移动 · 按 <span class="key-badge">E</span> 与门口保卫处赵处长对话' },
          { done: q.readFirstNote, html: '到公教1楼展示台按 <span class="key-badge">E</span> 阅读《午夜断电通知》' },
          { done: q.openedLobbyDoor, html: '推开公教1楼木门进入开元教学楼群连廊' }
        ];
  } else if (q.stage === 2) {
    title = '任务 2/6 · 搜寻公教与工科楼工具';
    items = [
      { done: inv.key_archive, html: '前往中央 <b>公教2-5号楼</b>（可与张主任对话），拾取【教务处钥匙】' },
      { done: inv.crowbar, html: '前往东南 <b>工科6号楼·后勤间</b> 展示台，拾取【后勤撬棍】' }
    ];
  } else if (q.stage === 3) {
    title = '任务 3/6 · 公教3楼与工科1-3号楼';
    items = [
      { done: q.fusesGot.fuse_1, html: '用钥匙开东北 <b>公教3楼·教务档案室</b>，拾取保险丝 #1' },
      { done: q.readClue1, html: '阅读教务档案室建校密码备忘（前半段 19）' },
      { done: q.fusesGot.fuse_2 && inv.card_403, html: '用撬棍撬开西侧 <b>工科1-3号楼</b>，拿保险丝 #2 与【河科大一卡通】' }
    ];
  } else if (q.stage === 4) {
    title = '任务 4/6 · 深入工科5号楼典藏室';
    items = [
      { done: q.fusesGot.fuse_3, html: '刷一卡通进入东侧 <b>工科5号楼·典藏室</b>（可与陈老师对话），拿保险丝 #3' },
      { done: q.readClue2, html: '阅读校史年鉴摘录（获取河科大建校密码 1952）' }
    ];
  } else if (q.stage === 5) {
    title = '任务 5/6 · 解密校史馆 404 紫金鼎宝厅';
    items = [
      { done: q.unlocked404, html: '前往东南 <b>校史馆 404 厅</b> 门前，按 <span class="key-badge">E</span> 输入 1952 解锁' },
      { done: q.fusesGot.fuse_4, html: '进入校史馆 404 拾取最后一枚保险丝 #4' }
    ];
  } else {
    title = '任务 6/6 · 工科4-6配电房合闸并逃离！';
    items = [
      { done: state.powerRestored, html: '前往西北角 <b>工科4-6号楼·配电房</b>（小地图黄点）按 <span class="key-badge">E</span> 合闸' },
      { done: q.reachedLobbyFinal, html: '沿连廊逃回西南角 <b>公教1楼·安全值班室</b>（小地图绿色出口）' },
      { done: false, html: '对准防爆铁门按 <span class="key-badge">E</span> 逃离开元教学楼！' }
    ];
  }

  const listHtml = items
    .map((it) => `<li class="${it.done ? 'done' : ''}">${it.done ? '✓ ' : '☐ '}${it.html}</li>`)
    .join('');
  const cacheKey = `${title}|${listHtml}|${tipHtml}`;
  if (cacheKey === lastQuestCache) return;
  lastQuestCache = cacheKey;

  questStageTitle.textContent = title;
  questList.innerHTML = listHtml;
  questTip.innerHTML = tipHtml;
}

function updateObjectiveUI() {
  fuseCountEl.textContent = `${state.fuses} / 4`;
  if (relicCountEl) relicCountEl.textContent = `${state.relics} / 4`;
  updateFlashlightUI();
  updateInventoryUI();
  if (state.powerRestored) {
    objectiveText.textContent = '目标：开元校区已恢复通电！立刻返回正北【开元北大门】通关！';
    objectiveText.style.color = '#86efac';
  } else if (state.fuses >= 4) {
    objectiveText.textContent = '目标：已集齐 4 枚保险丝！前往西南侧【工科4-6号楼总闸】合闸通电';
    objectiveText.style.color = '#fde68a';
  } else {
    objectiveText.textContent = `云游开元校区：收集 4 枚校园保险丝 (${state.fuses}/4) · 洛阳印记 (${state.relics}/4)`;
    objectiveText.style.color = '#f8f5eb';
  }
  renderQuestTracker();
}

function resetGame() {
  // 重置地图上可拾取物与状态
  if (levelMap) {
    for (const d of levelMap.doors) {
      d.isOpen = false;
      d.angle = 0;
      d.targetAngle = 0;
      d.lockType = d.initialLock;
      if (d.barricadeGroup) d.barricadeGroup.visible = true;
      if (d.lockLightMat) {
        d.lockLightMat.color.setHex(0xcc2222);
        d.lockLightMat.emissive.setHex(0xcc2222);
      }
    }
    for (const mesh of levelMap.interactables) {
      const it = mesh.userData.interactable;
      if (it && (it.type === 'fuse' || it.type === 'item' || it.type === 'relic')) {
        it.collected = false;
        it.group.visible = true;
      }
    }
    if (levelMap.breakerBox) {
      levelMap.breakerBox.activated = false;
      levelMap.breakerBox.lampMat.color.setHex(0xb92222);
      levelMap.breakerBox.lampMat.emissive.setHex(0xb92222);
    }
    if (levelMap.exitIndicatorMat) {
      levelMap.exitIndicatorMat.color.setHex(0xaa1d1d);
      levelMap.exitIndicatorMat.emissive.setHex(0xaa1d1d);
    }
    if (levelMap.spookyWheelchair) {
      levelMap.spookyWheelchair.rotation.y = -Math.PI / 2;
    }
  }

  // 玩家出生在中心「开元安全值班岗」前（正立视角绝不倒立！），一眼看到真实路灯大道与四周开元真实楼群！
  const sp = levelMap?.spawnPos || { x: 12, z: -24 };
  player.pos.set(sp.x, 0, sp.z);
  player.yaw = 0;
  player.pitch = 0;
  camera.rotation.order = 'YXZ';
  camera.rotation.set(0, player.yaw, 0);
  player.targetYaw = player.yaw;
  player.targetPitch = 0;
  player.swayYaw = player.yaw;
  player.swayPitch = 0;
  player.eyeHeight = 1.66;
  player.cameraShake = 0;
  handGroup.visible = true;
  camera.fov = 68;
  camera.updateProjectionMatrix();

  state.fuses = 0;
  state.relics = 0;
  state.camCooldown = 0;
  state.powerRestored = false;
  state.emergencyLights = false;
  state.flashlightOn = true;
  state.stamina = 100;
  state.exhausted = false;
  state.isHiding = false;
  state.isDriving = false;
  if (mobCarLabel) mobCarLabel.textContent = '开车';
  btnTouchCar?.classList.remove('active');
  if (levelMap?.shuttleCar) {
    levelMap.shuttleCar.speed = 0;
    levelMap.shuttleCar.yaw = 0;
    levelMap.shuttleCar.mesh.position.set(sp.x + 5.2, 0, sp.z + 2.5);
    levelMap.shuttleCar.mesh.rotation.y = 0;
  }
  state.currentLocker = null;
  state.playTime = 0;
  state.anthemQuizSolved = false;
  state.inventory = { key_archive: false, crowbar: false, card_403: false };
  state.activeKeypadDoor = null;
  state.keypadInput = '';
  state.events = {
    firstBangTriggered: false,
    wheelchairTurned: false,
    ward404PhantomArmed: false,
    ward404PhantomTriggered: false
  };
  state.quest = {
    stage: 1,
    moved: false,
    readFirstNote: false,
    openedLobbyDoor: false,
    fusesGot: { fuse_1: false, fuse_2: false, fuse_3: false, fuse_4: false },
    readClue1: false,
    readClue2: false,
    unlocked404: false,
    reachedLobbyFinal: false
  };

  if (entity) entity.reset();

  lockerOverlay.classList.add('hidden');
  staticNoise.classList.add('hidden');
  jumpscareFlash.style.opacity = '0';
  fearOverlay.style.opacity = '0';
  deathScreen.classList.add('hidden');
  winScreen.classList.add('hidden');
  pauseScreen.classList.add('hidden');
  noteModal.classList.add('hidden');
  keypadModal.classList.add('hidden');
  questTracker.classList.remove('hidden');
  updateObjectiveUI();

  showSubtitle('欢迎云游【河南科技大学开元校区】！向前走就是大鼎广场、开元图书馆、琴湖拱桥与菁12蜜雪冰城！', 6.0);
}

// === 交互逻辑 ===
function handleInteract() {
  if (state.mode === 'NOTE') {
    closeNote();
    return;
  }
  if (state.mode !== 'PLAYING') return;

  // 若正在铁皮柜躲藏，按 E 离开柜子
  if (state.isHiding && state.currentLocker) {
    state.isHiding = false;
  state.isDriving = false;
  if (mobCarLabel) mobCarLabel.textContent = '开车';
  btnTouchCar?.classList.remove('active');
  if (levelMap?.shuttleCar) {
    levelMap.shuttleCar.speed = 0;
    levelMap.shuttleCar.yaw = 0;
    levelMap.shuttleCar.mesh.position.set(sp.x + 5.2, 0, sp.z + 2.5);
    levelMap.shuttleCar.mesh.rotation.y = 0;
  }
    player.pos.set(state.currentLocker.exitPos.x, 0, state.currentLocker.exitPos.z);
    state.currentLocker = null;
    lockerOverlay.classList.add('hidden');
    audio.playDoorSound(true, player.pos);
    entity.alertSound(player.pos, 9);
    return;
  }

  if (!currentTarget) return;

  switch (currentTarget.type) {
    case 'door': {
      // 处理各类门锁解谜机制
      if (currentTarget.lockType === 'key_archive') {
        if (!state.inventory.key_archive) {
          audio.playClick(0.5);
          showSubtitle('档案室的门反锁了！请先去中央【401病房】找到【档案室钥匙】。', 3.6);
          return;
        }
        currentTarget.lockType = null;
        audio.playClick(1.4);
        showSubtitle('使用【档案室钥匙】打开了门锁！', 2.8);
      } else if (currentTarget.lockType === 'crowbar') {
        if (!state.inventory.crowbar) {
          audio.playClick(0.5);
          showSubtitle('门被厚木板钉死了！请先去东南角的【东侧维修间】找【生锈撬棍】。', 3.6);
          return;
        }
        currentTarget.lockType = null;
        if (currentTarget.barricadeGroup) currentTarget.barricadeGroup.visible = false;
        audio.playDistantBang(player.pos);
        showSubtitle('用【生锈撬棍】硬生生撬开了封门木板！巨大的声响惊动了黑暗中的怪物！', 4.2);
        entity.activate(1.2);
        entity.alertSound(player.pos, 24, false, state.flashlightOn);
      } else if (currentTarget.lockType === 'card_403') {
        if (!state.inventory.card_403) {
          audio.playClick(0.45);
          showSubtitle('电子门禁已锁定！请先在【402观察室】找到【403门禁卡】。', 3.6);
          return;
        }
        currentTarget.lockType = null;
        if (currentTarget.lockLightMat) {
          currentTarget.lockLightMat.color.setHex(0x42c46b);
          currentTarget.lockLightMat.emissive.setHex(0x42c46b);
        }
        audio.playClick(1.55);
        showSubtitle('滴——【403门禁卡】验证通过，门禁已解锁！', 3.0);
      } else if (currentTarget.lockType === 'keypad_404') {
        openKeypad(currentTarget);
        return;
      }

      currentTarget.isOpen = !currentTarget.isOpen;
      currentTarget.targetAngle = currentTarget.isOpen ? Math.PI * 0.56 : 0;
      if (!currentTarget.isOpen) {
        levelMap.pushOutOfDoor(currentTarget, player.pos, 0.44);
      }
      if (currentTarget.isOpen && currentTarget.gx === 5 && currentTarget.gz === 14 && !state.quest.openedLobbyDoor) {
        state.quest.openedLobbyDoor = true;
        renderQuestTracker();
      }
      audio.playDoorSound(currentTarget.isOpen, new THREE.Vector3(currentTarget.wx, 1.2, currentTarget.wz));
      entity.alertSound(new THREE.Vector3(currentTarget.wx, 0, currentTarget.wz), 11, false, state.flashlightOn);
      break;
    }

    case 'item': {
      if (currentTarget.collected) return;
      currentTarget.collected = true;
      currentTarget.group.visible = false;
      state.inventory[currentTarget.id] = true;
      audio.playClick(1.35);
      updateObjectiveUI();
      showSubtitle(`获得了关键道具：【${currentTarget.label}】！`, 3.2);
      // 延迟 120ms 唤醒怪物，确保按 E 拾取钥匙/撬棍/门卡的当前帧 0 卡顿！
      if (currentTarget.id === 'key_archive' || currentTarget.id === 'crowbar') {
        setTimeout(() => entity?.activate(1), 120);
      }
      break;
    }

    case 'locker': {
      state.isHiding = true;
      state.currentLocker = currentTarget;
      player.yaw = currentTarget.lookYaw;
      player.pitch = 0;
      player.targetYaw = currentTarget.lookYaw;
      player.targetPitch = 0;
      lockerOverlay.classList.remove('hidden');
      audio.playDoorSound(false, player.pos);
      if (state.flashlightOn) {
        showSubtitle('手电筒的光会从柜缝漏出去！按 [F] 关掉手电！', 3.0);
      }
      break;
    }

    case 'fuse': {
      if (currentTarget.collected) return;
      currentTarget.collected = true;
      currentTarget.group.visible = false;
      state.fuses++;
      if (currentTarget.id in state.quest.fusesGot) {
        state.quest.fusesGot[currentTarget.id] = true;
      }
      audio.playClick(1.25);
      updateObjectiveUI();

      if (state.fuses === 1) {
        state.emergencyLights = true;
        audio.playPowerSwitch(true);
        player.cameraShake = 0.25;
        showSubtitle('应急红灯启动了……那个怪物已经苏醒！记住：遇到它立刻按 [F] 关手电即隐身无敌！', 5.5);
        entity.activate(1.2);
        entity.alertSound(player.pos, 18, false, state.flashlightOn);
      } else if (state.fuses === 2) {
        entity.activate(1.8);
        audio.playDistantBang(new THREE.Vector3(17, 0, -2));
        showSubtitle(`已收集 ${state.fuses}/4 枚保险丝……日新路上紫金鼎宝的脚步声越来越近了！`, 4.2);
      } else if (state.fuses === 3) {
        entity.activate(2.4);
        showSubtitle('还差最后 1 枚保险丝！就在上了建校年份密码锁的【校史馆 404 厅】里！', 4.5);
      } else if (state.fuses === 4) {
        entity.activate(2.8);
        state.events.ward404PhantomArmed = true;
      }
      break;
    }

    case 'car': {
      toggleDriveShuttleCar();
      break;
    }

    case 'mixue': {
      state.stamina = 100;
      state.exhausted = false;
      audio.playClick(1.55);
      showSubtitle('🍋 你在【菁12楼下·蜜雪冰城】干了一杯 ¥4 冰鲜柠檬水！体力瞬间回满 100%！', 4.5);
      break;
    }

    case 'relic': {
      if (currentTarget.collected) return;
      currentTarget.collected = true;
      currentTarget.group.visible = false;
      state.relics++;
      audio.playClick(1.45);
      updateObjectiveUI();
      showSubtitle(`✨ 收集【${currentTarget.label}】(${state.relics}/4)！${currentTarget.desc}`, 5.2);
      break;
    }

    case 'npc': {
      const npc = currentTarget.npcData;
      openNote({
        code: `河南科技大学 · ${npc.title}`,
        date: '人物对话',
        title: npc.name,
        body: npc.dialog,
        hasAnthemQuiz: !!npc.hasAnthemQuiz
      });
      break;
    }

    case 'note': {
      if (currentTarget.noteData.id === 'note_1') state.quest.readFirstNote = true;
      if (currentTarget.noteData.id === 'note_2') state.quest.readClue1 = true;
      if (currentTarget.noteData.id === 'note_3') state.quest.readClue2 = true;
      renderQuestTracker();
      openNote(currentTarget.noteData);
      break;
    }

    case 'breaker': {
      if (currentTarget.activated) return;
      if (state.fuses < 4) {
        audio.playClick(0.6);
        showSubtitle(`保险丝槽还空着，必须集齐 4 枚保险丝（当前 ${state.fuses}/4）。`, 3.2);
        return;
      }
      currentTarget.activated = true;
      state.powerRestored = true;
      currentTarget.lampMat.color.setHex(0x42c46b);
      currentTarget.lampMat.emissive.setHex(0x42c46b);
      levelMap.exitIndicatorMat.color.setHex(0x42c46b);
      levelMap.exitIndicatorMat.emissive.setHex(0x42c46b);

      audio.playPowerSwitch(true);
      player.cameraShake = 0.45;
      updateObjectiveUI();
      showSubtitle('总闸已合！公教1楼出口防爆门已通电，但巨响激怒了紫金鼎宝——快逃回公教1楼！', 5.5);

      entity.activate(3.4);
      entity.alertSound(player.pos, 99, true, state.flashlightOn);
      break;
    }

    case 'exit': {
      if (!state.powerRestored) {
        audio.playClick(0.5);
        showSubtitle('防爆门断电锁死了，必须去西北角【工科4-6号楼·配电房】装入 4 枚保险丝合闸。', 3.5);
        return;
      }
      triggerWin();
      break;
    }
  }
}

function openNote(data) {
  state.mode = 'NOTE';
  document.exitPointerLock?.();
  noteCode.textContent = data.code;
  noteDate.textContent = data.date;
  noteTitle.textContent = data.title;
  noteBody.textContent = data.body;
  if (quizBox) {
    if (data.hasAnthemQuiz) {
      quizBox.classList.remove('hidden');
      quizFeedback.textContent = state.anthemQuizSolved
        ? '✅ 暗号已核验！校史馆 404 门禁密码为【1952】，校友体力恢复 +50% 生效中！'
        : '点选正确答案核验河科大本校学子身份：';
      document.querySelectorAll('.quiz-opt').forEach((b) => {
        b.classList.remove('wrong');
        b.classList.toggle('correct', state.anthemQuizSolved && b.dataset.ans === 'A');
      });
    } else {
      quizBox.classList.add('hidden');
    }
  }
  noteModal.classList.remove('hidden');
  audio.playClick(0.9);
}

function requestLockSafe() {
  if (mobileState.isMobile) return;
  try {
    const p = canvas.requestPointerLock?.();
    if (p && typeof p.catch === 'function') p.catch(() => {});
  } catch (_) {}
}

function closeNote() {
  noteModal.classList.add('hidden');
  state.mode = 'PLAYING';
  requestLockSafe();
}

// === 404 电子密码键盘交互 ===
function openKeypad(doorObj) {
  state.mode = 'KEYPAD';
  state.activeKeypadDoor = doorObj;
  state.keypadInput = '';
  document.exitPointerLock?.();
  updateKeypadDisplay();
  keypadMsg.textContent = '请输入河南科技大学 4 位建校年份密码（线索在公教3楼档案室与工科5号楼）';
  keypadMsg.style.color = '#a6a298';
  keypadModal.classList.remove('hidden');
  audio.playClick(1.0);
}

function closeKeypad() {
  keypadModal.classList.add('hidden');
  state.activeKeypadDoor = null;
  state.mode = 'PLAYING';
  requestLockSafe();
}

function updateKeypadDisplay() {
  const padded = (state.keypadInput + '____').slice(0, 4).split('').join(' ');
  keypadDisplay.textContent = padded;
}

function handleKeypadInput(key) {
  if (state.mode !== 'KEYPAD') return;
  if (key === 'CLR') {
    state.keypadInput = '';
    audio.playClick(0.7);
    updateKeypadDisplay();
    return;
  }
  if (key === 'OK') {
    if (state.keypadInput === KEYPAD_CODE) {
      const d = state.activeKeypadDoor;
      if (d) {
        d.lockType = null;
        d.isOpen = true;
        d.targetAngle = Math.PI * 0.56;
        if (d.lockLightMat) {
          d.lockLightMat.color.setHex(0x42c46b);
          d.lockLightMat.emissive.setHex(0x42c46b);
        }
      }
      state.quest.unlocked404 = true;
      audio.playClick(1.6);
      audio.playDoorSound(true, player.pos);
      closeKeypad();
      renderQuestTracker();
      showSubtitle('滴——密码正确！404 禁闭室的门缓缓弹开了……', 3.8);
    } else {
      audio.playClick(0.35);
      keypadMsg.textContent = '密码错误！提示：结合档案室（前半段）与 403 诊疗室（后半段）病历。';
      keypadMsg.style.color = '#e07272';
      state.keypadInput = '';
      updateKeypadDisplay();
    }
    return;
  }
  if (/^[0-9]$/.test(key) && state.keypadInput.length < 4) {
    state.keypadInput += key;
    audio.playClick(1.1);
    updateKeypadDisplay();
  }
}

function triggerFatalJumpscare() {
  state.mode = 'JUMPSCARE';
  jumpscareTimer = 0;
  handGroup.visible = false;
  lockerOverlay.classList.add('hidden');
  hud.classList.add('hidden');
  audio.playJumpscare(true);
}

function triggerWin() {
  state.mode = 'WIN';
  document.exitPointerLock?.();
  hud.classList.add('hidden');
  const mins = Math.floor(state.playTime / 60);
  const secs = Math.floor(state.playTime % 60);
  document.getElementById('win-stats').textContent =
    `厚重的闸门在你身后轰然合拢，广播里的《河南科技大学校歌》渐渐平息。清晨的微光洒在琴湖水面上——明天早八高数课总算不用迟到了！（逃生耗时：${mins}分${secs}秒）`;
  winScreen.classList.remove('hidden');
  audio.playPowerSwitch(true);
}

// === 开放校园动态事件脚本 ===
function updateScriptedHorrorEvents() {
  if (state.quest.stage === 6 && state.powerRestored && player.pos.z <= -48 && !state.quest.reachedLobbyFinal) {
    state.quest.reachedLobbyFinal = true;
    renderQuestTracker();
  }

  // 2. 踏上琴湖拱桥中央时触发 0.35 秒突发紫金残影闪现惊悚演出！
  if (!state.events.wheelchairTurned && Math.abs(player.pos.x) < 2.5 && Math.abs(player.pos.z - 11) < 2.2) {
    state.events.wheelchairTurned = true;
    entity.triggerPhantomFlash(camera);
    player.cameraShake = 0.45;
    showSubtitle('湖面雾气中闪过一道紫金黑影……别停下，快穿过琴湖拱桥！', 4.0);
  }
}

let realMinimapCache = null;

function ensureRealMinimapCache() {
  if (realMinimapCache || !levelMap?.realData) return;
  const SIZE = 1200; // 1200×1200 高清真实卫星地图离屏底图
  const HALF = SIZE / 2;
  const MAP_SCALE = 1.42; // 每游戏米对应 1.42px，覆盖完整 840m×840m 开元校区！
  realMinimapCache = document.createElement('canvas');
  realMinimapCache.width = SIZE;
  realMinimapCache.height = SIZE;
  const c = realMinimapCache.getContext('2d');

  c.fillStyle = '#14201a';
  c.fillRect(0, 0, SIZE, SIZE);

  const tx = (x) => HALF + x * MAP_SCALE;
  const tz = (z) => HALF + z * MAP_SCALE;

  // 1. 真实 5 片琴湖水系
  c.fillStyle = '#1f6fa8';
  for (const w of levelMap.realData.waters || []) {
    if (!w.pts || w.pts.length < 3) continue;
    c.beginPath();
    c.moveTo(tx(w.pts[0][0]), tz(w.pts[0][1]));
    for (let i = 1; i < w.pts.length; i++) c.lineTo(tx(w.pts[i][0]), tz(w.pts[i][1]));
    c.closePath();
    c.fill();
  }

  // 2. 真实 437 条校园道路网
  c.strokeStyle = '#535c6b';
  c.lineCap = 'round';
  c.lineJoin = 'round';
  for (const r of levelMap.realData.roads || []) {
    if (!r.pts || r.pts.length < 2) continue;
    c.lineWidth = Math.max(2, (r.w || 2.8) * MAP_SCALE * 0.85);
    c.beginPath();
    c.moveTo(tx(r.pts[0][0]), tz(r.pts[0][1]));
    for (let i = 1; i < r.pts.length; i++) c.lineTo(tx(r.pts[i][0]), tz(r.pts[i][1]));
    c.stroke();
  }

  // 3. 真实 192 栋开元建筑多边形轮廓
  for (const b of levelMap.realData.buildings || []) {
    if (!b.pts || b.pts.length < 3) continue;
    c.fillStyle = b.style === 'stone' ? '#6d7a8c' : '#964b42';
    c.beginPath();
    c.moveTo(tx(b.pts[0][0]), tz(b.pts[0][1]));
    for (let i = 1; i < b.pts.length; i++) c.lineTo(tx(b.pts[i][0]), tz(b.pts[i][1]));
    c.closePath();
    c.fill();
    c.strokeStyle = 'rgba(255,255,255,0.22)';
    c.lineWidth = 1;
    c.stroke();
  }

  // 4. 真实蜜雪冰城 / 肯德基红点标记
  c.fillStyle = '#ff3b47';
  for (const p of levelMap.realData.pois || []) {
    c.beginPath();
    c.arc(tx(p.x), tz(p.z), 5, 0, Math.PI * 2);
    c.fill();
  }

  // 5. 53 栋真实命名楼宇高对比度描边字
  c.font = 'bold 14px "Microsoft YaHei", sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.lineWidth = 3;
  c.strokeStyle = 'rgba(6, 8, 12, 0.95)';
  c.fillStyle = '#fef3c7';
  for (const b of levelMap.realData.buildings || []) {
    if (!b.name) continue;
    c.strokeText(b.name, tx(b.cx), tz(b.cz));
    c.fillText(b.name, tx(b.cx), tz(b.cz));
  }
}

/**
 * 渲染 100% 真实卫星测绘级「河南科技大学开元校区」高清导航雷达！
 */
function renderMinimap() {
  if (!levelMap || !minimapCtx) return;
  ensureRealMinimapCache();
  const ctx = minimapCtx;
  const W = minimapCanvas.width;
  const H = minimapCanvas.height;
  const halfW = W / 2;
  const halfH = H / 2;
  const zoom = mobileState.isMobile ? 0.72 : 0.9;
  const MAP_SCALE = 1.42;

  ctx.fillStyle = '#14201a';
  ctx.fillRect(0, 0, W, H);

  if (realMinimapCache) {
    const cx = realMinimapCache.width / 2 + player.pos.x * MAP_SCALE;
    const cz = realMinimapCache.height / 2 + player.pos.z * MAP_SCALE;
    ctx.save();
    ctx.translate(halfW, halfH);
    ctx.scale(zoom, zoom);
    ctx.drawImage(realMinimapCache, -cx, -cz);
    ctx.restore();
  }

  // 中心玩家方向箭头 + 视野扇形
  const dirX = -Math.sin(player.yaw);
  const dirZ = -Math.cos(player.yaw);
  const angle = Math.atan2(dirZ, dirX);

  ctx.save();
  ctx.translate(halfW, halfH);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.arc(0, 0, mobileState.isMobile ? 52 : 62, angle - 0.52, angle + 0.52);
  ctx.closePath();
  ctx.fillStyle = 'rgba(255, 245, 200, 0.28)';
  ctx.fill();

  ctx.rotate(angle);
  ctx.beginPath();
  ctx.moveTo(16, 0);
  ctx.lineTo(-10, -10);
  ctx.lineTo(-5, 0);
  ctx.lineTo(-10, 10);
  ctx.closePath();
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.strokeStyle = '#090d10';
  ctx.lineWidth = 2.6;
  ctx.stroke();
  ctx.restore();
}

// === 主更新循环（含动态帧率保护：若连续低于 40 FPS 自动微降渲染分辨率确保丝滑不卡！） ===
let lastTime = performance.now();
let fpsFrames = 0;
let fpsAccum = 0;
let autoScaleDone = false;

function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  const elapsed = now * 0.001;

  if (state.mode === 'PLAYING' && !autoScaleDone) {
    fpsFrames++;
    fpsAccum += dt;
    if (fpsAccum >= 2.0) {
      const avgFps = fpsFrames / fpsAccum;
      if (avgFps < 32 && currentPixelRatio > 1.25) {
        currentPixelRatio = Math.max(1.25, currentPixelRatio * 0.85);
        renderer.setPixelRatio(currentPixelRatio);
        const { w, h } = getLogicalViewportSize();
        renderer.setSize(w, h);
      } else {
        autoScaleDone = true;
      }
      fpsFrames = 0;
      fpsAccum = 0;
    }
  }

  if (state.mode === 'PLAYING') {
    state.playTime += dt;

    // === GTA 灵魂模式：驾驶「河科大校园小白车」第三人称自由飙车！ ===
    if (state.isDriving && levelMap?.shuttleCar) {
      const car = levelMap.shuttleCar;
      let throttle = 0;
      let steer = 0;
      if (keys['KeyW']) throttle += 1;
      if (keys['KeyS']) throttle -= 1;
      if (keys['KeyA']) steer += 1;
      if (keys['KeyD']) steer -= 1;
      if (mobileState.joyY < -0.15) throttle += -mobileState.joyY;
      if (mobileState.joyY > 0.15) throttle -= mobileState.joyY;
      if (Math.abs(mobileState.joyX) > 0.12) steer -= mobileState.joyX;

      const maxFwd = 18.5;
      const maxRev = -7.5;
      if (throttle !== 0) {
        car.speed = THREE.MathUtils.clamp(car.speed + throttle * 16.5 * dt, maxRev, maxFwd);
      } else {
        car.speed *= Math.exp(-3.6 * dt);
        if (Math.abs(car.speed) < 0.08) car.speed = 0;
      }

      if (Math.abs(car.speed) > 0.25 && steer !== 0) {
        const dirSign = car.speed >= 0 ? 1 : -1;
        car.yaw += steer * 1.95 * dirSign * dt;
      }

      const vx = -Math.sin(car.yaw) * car.speed * dt;
      const vz = -Math.cos(car.yaw) * car.speed * dt;
      const nx = car.mesh.position.x + vx;
      const nz = car.mesh.position.z + vz;
      if (!levelMap.collides(nx, car.mesh.position.z, 1.05)) {
        car.mesh.position.x = nx;
      } else {
        car.speed *= -0.25;
      }
      if (!levelMap.collides(car.mesh.position.x, nz, 1.05)) {
        car.mesh.position.z = nz;
      } else {
        car.speed *= -0.25;
      }

      car.mesh.rotation.y = car.yaw;
      for (const w of car.wheels) {
        w.rotation.x -= (car.speed * dt) / 0.34;
      }

      // 同步玩家坐标与 GTA 经典第三人称追尾视角（绝对正立，车尾后上方 6.8m 俯视整条大道！）
      player.pos.set(car.mesh.position.x, 0, car.mesh.position.z);
      player.yaw = car.yaw;
      player.targetYaw = car.yaw;
      handGroup.visible = false;

      const camDist = 6.8;
      const camTargetX = car.mesh.position.x + Math.sin(car.yaw) * camDist;
      const camTargetZ = car.mesh.position.z + Math.cos(car.yaw) * camDist;
      camera.position.x += (camTargetX - camera.position.x) * Math.min(1, dt * 8);
      camera.position.z += (camTargetZ - camera.position.z) * Math.min(1, dt * 8);
      camera.position.y += (3.55 - camera.position.y) * Math.min(1, dt * 8);

      camera.rotation.order = 'YXZ';
      camera.rotation.y = car.yaw;
      camera.rotation.x = -0.22;
      camera.rotation.z = 0;

      // 车头双远光强光大灯照亮前方百米大道！
      const fwdX = -Math.sin(car.yaw);
      const fwdZ = -Math.cos(car.yaw);
      flashlight.position.set(car.mesh.position.x + fwdX * 1.9, 1.25, car.mesh.position.z + fwdZ * 1.9);
      flashTarget.position.set(car.mesh.position.x + fwdX * 26, 0.4, car.mesh.position.z + fwdZ * 26);
      flashlight.intensity = 135.0;
      flashFill.position.set(car.mesh.position.x, 2.2, car.mesh.position.z);
      flashFill.intensity = 3.2;

      const aiRes = entity.update(
        dt,
        elapsed,
        { position: player.pos, flashlightOn: true, isHiding: false },
        triggerFatalJumpscare
      );
      levelMap.update(dt, elapsed, state.emergencyLights, aiRes.fear, car.mesh.position);
      audio.updateTension(dt, aiRes.fear, aiRes.isChasing);
      minimapAccum += dt;
      if (minimapAccum >= 0.1) {
        minimapAccum = 0;
        renderMinimap();
      }
      if (subtitleTimer > 0) {
        subtitleTimer -= dt;
        if (subtitleTimer <= 0) subtitleBox.classList.add('hidden');
      }
      renderer.render(scene, camera);
      return;
    }

    // 1. 第一人称移动与物理滑动碰撞（支持 PC 键鼠 + 手机/平板虚拟摇杆与触控按钮！）
    const wantSilentWalk =
      (!!(keys['AltLeft'] || keys['AltRight'] || keys['ControlLeft'] || keys['ControlRight'] || keys['KeyC']) ||
        mobileState.silentToggle) &&
      !state.exhausted &&
      !state.isHiding;
    const joyAutoSprint = mobileState.isMobile && mobileState.joyY < -0.88 && Math.abs(mobileState.joyX) < 0.55;
    const wantSprint =
      (!!(keys['ShiftLeft'] || keys['ShiftRight']) || mobileState.sprintToggle || joyAutoSprint) &&
      !wantSilentWalk &&
      !state.exhausted &&
      !state.isHiding;

    let moveX = 0;
    let moveZ = 0;
    if (!state.isHiding) {
      if (keys['KeyW']) moveZ -= 1;
      if (keys['KeyS']) moveZ += 1;
      if (keys['KeyA']) moveX -= 1;
      if (keys['KeyD']) moveX += 1;
      if (mobileState.joyX !== 0 || mobileState.joyY !== 0) {
        moveX += mobileState.joyX;
        moveZ += mobileState.joyY;
      }
    }

    const isMoving = Math.hypot(moveX, moveZ) > 0.08;
    if (isMoving && !state.quest.moved) {
      state.quest.moved = true;
      renderQuestTracker();
    }
    const isSprinting = isMoving && wantSprint && state.stamina > 1;
    const isSilentWalking = isMoving && wantSilentWalk && state.stamina > 1;

    if (isSprinting) {
      state.stamina = Math.max(0, state.stamina - dt * 23);
      if (state.stamina <= 0) state.exhausted = true;
    } else if (isSilentWalking) {
      // 静步监听与奔跑共用同一条体力条（消耗略低于冲刺）
      state.stamina = Math.max(0, state.stamina - dt * 15);
      if (state.stamina <= 0) state.exhausted = true;
    } else {
      const regenBoost = state.anthemQuizSolved ? 1.5 : 1.0;
      state.stamina = Math.min(100, state.stamina + dt * (isMoving ? 10 : 20) * regenBoost);
      if (state.exhausted && state.stamina >= 25) state.exhausted = false;
    }

    // 耐力 UI 更新
    if (state.stamina < 99 || isSilentWalking) {
      staminaWrap.classList.remove('hidden');
      staminaBar.style.width = `${state.stamina}%`;
      staminaBar.classList.toggle('low', state.exhausted || state.stamina < 25);
    } else {
      staminaWrap.classList.add('hidden');
    }

    stanceTag.classList.toggle('hidden', !wantSilentWalk && !state.isHiding);
    if (state.isHiding) stanceTag.textContent = '铁皮柜内屏息躲藏 [E 出来]';
    else if (wantSilentWalk) stanceTag.textContent = state.exhausted ? '体力耗尽（恢复中）' : '静步监听（自身无脚步声 · 耗体力）';

    if (isMoving) {
      const len = Math.hypot(moveX, moveZ);
      moveX /= len;
      moveZ /= len;

      const relicBoost = 1 + state.relics * 0.05;
      const speed = (isSprinting ? 8.4 : isSilentWalking ? 2.6 : 4.8) * relicBoost;
      const sin = Math.sin(player.yaw);
      const cos = Math.cos(player.yaw);
      const vx = (moveX * cos + moveZ * sin) * speed * dt;
      const vz = (-moveX * sin + moveZ * cos) * speed * dt;

      // 分轴 3D 立体碰撞滑动（支持一楼门墙 + 3D 楼梯 + 二楼教室与玻璃空中连廊！）
      if (!levelMap.collides3D(player.pos.x + vx, player.pos.y, player.pos.z, 0.36)) {
        player.pos.x += vx;
      }
      if (!levelMap.collides3D(player.pos.x, player.pos.y, player.pos.z + vz, 0.36)) {
        player.pos.z += vz;
      }

      // 头部起伏与真实脚步声（静步监听时完全静音，方便边走边清晰听怪物脚步！）
      player.bobPhase += dt * (isSprinting ? 13.5 : isSilentWalking ? 5.0 : 8.5);
      if (!isSilentWalking) {
        player.stepTimer -= dt;
        if (player.stepTimer <= 0) {
          player.stepTimer = isSprinting ? 0.31 : 0.48;
          audio.playPlayerFootstep('concrete', isSprinting, false);
          if (isSprinting) {
            entity.alertSound(player.pos, 18.0, false, state.flashlightOn);
          }
        }
      }
    }

    // 真实 3D 垂直楼层高度平滑过渡（走上楼梯丝滑升至二楼 3.25m 教室与空中连廊！）
    const targetFloorY = state.isHiding ? 0 : levelMap.getFloorHeightAt(player.pos.x, player.pos.z, player.pos.y);
    player.pos.y += (targetFloorY - player.pos.y) * Math.min(1, dt * 14);

    // 高度平滑过渡（站立 / 静步微压低重心 / 躲柜）
    const targetEye = state.isHiding ? 1.56 : wantSilentWalk ? 1.44 : 1.66;
    player.eyeHeight += (targetEye - player.eyeHeight) * Math.min(1, dt * 10);

    const bobY = isMoving ? Math.sin(player.bobPhase) * (isSprinting ? 0.065 : isSilentWalking ? 0.014 : 0.032) : Math.sin(elapsed * 1.6) * 0.008;
    const bobX = isMoving ? Math.cos(player.bobPhase * 0.5) * (isSprinting ? 0.035 : isSilentWalking ? 0.006 : 0.014) : 0;

    if (state.isHiding && state.currentLocker) {
      camera.position.set(
        state.currentLocker.hidePos.x,
        state.currentLocker.hidePos.y + Math.sin(elapsed * 2.1) * 0.006,
        state.currentLocker.hidePos.z
      );
    } else {
      camera.position.set(player.pos.x + bobX, player.pos.y + player.eyeHeight + bobY, player.pos.z);
    }

    // 丝滑视角插值（指数阻尼跟手零延迟，彻底消除转头阶梯感与微卡顿！）
    const lookSmooth = 1 - Math.exp(-34 * dt);
    player.yaw += (player.targetYaw - player.yaw) * lookSmooth;
    player.pitch += (player.targetPitch - player.pitch) * lookSmooth;

    // 摄像机震动衰减
    let shakePitch = 0;
    let shakeYaw = 0;
    if (player.cameraShake > 0) {
      player.cameraShake = Math.max(0, player.cameraShake - dt * 1.6);
      shakePitch = (Math.random() - 0.5) * player.cameraShake * 0.14;
      shakeYaw = (Math.random() - 0.5) * player.cameraShake * 0.14;
    }

    camera.rotation.order = 'YXZ';
    camera.rotation.y = player.yaw + shakeYaw;
    camera.rotation.x = player.pitch + shakePitch;
    camera.rotation.z = 0;

    // 2. 第一人称手持 3D 复古手电筒惯性摆动、呼吸起伏与开关压低动画
    player.swayYaw += (player.yaw - player.swayYaw) * Math.min(1, dt * 12);
    player.swayPitch += (player.pitch - player.swayPitch) * Math.min(1, dt * 12);

    handGroup.visible = !state.isHiding;
    if (handGroup.visible) {
      const targetLift = state.flashlightOn ? 0 : -0.075;
      handEquipLift += (targetLift - handEquipLift) * Math.min(1, dt * 12);
      const swayX = THREE.MathUtils.clamp((player.swayYaw - player.yaw) * 0.22, -0.05, 0.05);
      const swayY = THREE.MathUtils.clamp((player.pitch - player.swayPitch) * 0.22, -0.04, 0.04);
      const handBobX = isMoving ? Math.cos(player.bobPhase * 0.5) * (isSprinting ? 0.022 : 0.009) : 0;
      const handBobY = isMoving ? Math.abs(Math.sin(player.bobPhase)) * (isSprinting ? -0.02 : -0.009) : Math.sin(elapsed * 1.8) * 0.004;

      handGroup.position.set(0.22 + swayX + handBobX, -0.19 + handEquipLift + swayY + handBobY, -0.4);
      handGroup.rotation.set(
        (state.flashlightOn ? 0.05 : -0.22) + swayY * 1.4,
        0.12 + swayX * 1.8,
        -0.05 - swayX * 1.2
      );
      if (flashlightLensMat) {
        flashlightLensMat.color.setHex(state.flashlightOn ? 0xfff6dd : 0x222628);
      }
    }

    const flashDir = new THREE.Vector3(0, 0, -1).applyEuler(new THREE.Euler(player.swayPitch, player.swayYaw, 0, 'YXZ'));
    flashlight.position.copy(camera.position).addScaledVector(flashDir, 0.14);
    flashTarget.position.copy(camera.position).addScaledVector(flashDir, 8.0);
    flashFill.position.copy(camera.position);

    // 3. 更新 3D 音频听者位置
    const camFwd = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
    const camUp = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
    audio.updateListener(camera.position, camFwd, camUp);

    // 4. 更新追猎者 AI 与恐惧压迫感
    const aiRes = entity.update(
      dt,
      elapsed,
      {
        position: state.isHiding && state.currentLocker ? state.currentLocker.hidePos : player.pos,
        flashlightOn: state.flashlightOn,
        isHiding: state.isHiding || player.pos.y > 1.8
      },
      triggerFatalJumpscare
    );

    // 手电筒保持稳定常亮；关手电时保留柔和的暗视觉冷微光，既隐身压抑又能看清四周道路与家具轮廓
    flashlight.intensity = state.flashlightOn ? 82.0 : 0;
    if (state.flashlightOn) {
      flashFill.color.setHex(0xe5decb);
      flashFill.intensity = 2.2;
    } else {
      flashFill.color.setHex(0x8ea4b0);
      flashFill.intensity = 1.05;
    }

    // 更新地图门动画与动态光源裁剪（仅启用玩家附近最近 4 盏灯）
    levelMap.update(dt, elapsed, state.emergencyLights, aiRes.fear, camera.position);

    // 更新心跳声、追逐弦乐与暗红恐惧边缘
    audio.updateTension(dt, aiRes.fear, aiRes.isChasing);
    const pulse = 0.72 + 0.28 * Math.sin(elapsed * (aiRes.isChasing ? 11 : 5));
    fearOverlay.style.opacity = (aiRes.fear * pulse * 0.92).toFixed(3);

    // 5. 射线检测可交互物体（节流至每 75ms 执行一次，大幅减少转视角 CPU 抖动）
    if (state.isHiding) {
      currentTarget = null;
      crosshair.classList.remove('active');
      interactPrompt.textContent = mobileState.isMobile ? '点击【离开】走出铁皮柜' : '[E] 离开铁皮柜';
      interactPrompt.classList.remove('hidden');
      if (btnTouchInteract) {
        btnTouchInteract.classList.add('ready');
        mobInteractLabel.textContent = '离开';
      }
    } else {
      raycastAccum += dt;
      if (raycastAccum >= 0.075) {
        raycastAccum = 0;
        raycaster.setFromCamera(centerNDC, camera);
        raycaster.far = 2.85;
        const hits = raycaster.intersectObjects(levelMap.interactables, false);
        let found = null;
        for (const h of hits) {
          const obj = h.object.userData.interactable;
          if (obj && !obj.collected) {
            found = obj;
            break;
          }
        }
        currentTarget = found;
        if (found) {
          crosshair.classList.add('active');
          const rawPrompt = found.getPrompt(state);
          // 手机端去掉冗余的电脑 [E] 按键前缀，只保留干净利落的目标说明，且点击提示条本身也可直接交互！
          interactPrompt.textContent = mobileState.isMobile ? rawPrompt.replace(/^\[E\]\s*/i, '') : rawPrompt;
          interactPrompt.classList.remove('hidden');
          if (btnTouchInteract) {
            btnTouchInteract.classList.add('ready');
            const shortMap = {
              door: found.isOpen ? '关门' : '开门',
              npc: '对话',
              note: '阅读',
              fuse: '拾取',
              item: '拾取',
              locker: '躲藏',
              breaker: '合闸',
              exit: '逃离',
              mixue: '点单',
              relic: '收集'
            };
            mobInteractLabel.textContent = shortMap[found.type] || '交互';
          }
        } else {
          crosshair.classList.remove('active');
          interactPrompt.classList.add('hidden');
          if (btnTouchInteract) {
            btnTouchInteract.classList.remove('ready');
            mobInteractLabel.textContent = '交互';
          }
        }
      }
    }

    // 更新灵视闪光相机冷却
    if (state.camCooldown > 0) {
      state.camCooldown = Math.max(0, state.camCooldown - dt);
      const sec = Math.ceil(state.camCooldown);
      if (camStatusEl) {
        camStatusEl.textContent = sec > 0 ? `${sec}s` : '就绪';
        camStatusEl.className = sec > 0 ? 'flash-status off' : 'flash-status on';
      }
      if (mobCamLabel) mobCamLabel.textContent = sec > 0 ? `${sec}s` : '闪光拍';
    }

    // 心理恐怖脚本事件 & 节流刷新战术雷达（10fps + 离屏静态底图缓存，极低 CPU 占用）
    updateScriptedHorrorEvents();
    minimapAccum += dt;
    if (minimapAccum >= 0.1) {
      minimapAccum = 0;
      renderMinimap();
    }

    // 字幕定时隐藏
    if (subtitleTimer > 0) {
      subtitleTimer -= dt;
      if (subtitleTimer <= 0) subtitleBox.classList.add('hidden');
    }
  } else if (state.mode === 'JUMPSCARE') {
    jumpscareTimer += dt;
    const progress = Math.min(1, jumpscareTimer / 1.45);

    // 终极恐怖突脸演出：剧烈高频抖动 + 极速 FOV 骤缩 + 猩红/惨白高频爆闪 + 雪花干扰！
    camera.fov = 68 - Math.min(28, progress * 34);
    camera.updateProjectionMatrix();
    camera.rotation.z = (Math.random() - 0.5) * 0.42;
    jumpscareFlash.style.opacity = Math.floor(progress * 28) % 2 === 0 ? '0.52' : '0.08';
    flashlight.intensity = 0;
    flashFill.intensity = 0;

    entity.updateJumpscarePose(camera, dt, progress);

    // 末段切入雪花噪点，去掉刺眼高频闪烁
    jumpscareFlash.style.opacity = '0';
    if (jumpscareTimer > 0.95) {
      staticNoise.classList.remove('hidden');
    }
    if (jumpscareTimer >= 1.38) {
      state.mode = 'DEAD';
      camera.rotation.z = 0;
      jumpscareFlash.style.opacity = '0';
      document.exitPointerLock?.();
      deathScreen.classList.remove('hidden');
    }
  } else if (state.mode === 'TITLE' && levelMap) {
    // 标题背景：在真实卫星开元校区中心大道上空缓缓巡航俯瞰暖黄路灯与 192 栋真实楼宇（严禁 Z 轴翻转！）
    const sp = levelMap.spawnPos || { x: 12, z: -24 };
    camera.position.set(sp.x + Math.sin(elapsed * 0.14) * 8, 9.5, sp.z + 18);
    camera.rotation.order = 'YXZ';
    camera.rotation.set(-0.18, Math.sin(elapsed * 0.12) * 0.25, 0);
    flashlight.intensity = 0;
    flashFill.intensity = 0;
    levelMap.update(dt, elapsed, false, 0, camera.position);
  }

  renderer.render(scene, camera);
}

// === 视口自适应与事件绑定 ===
function resizeViewport() {
  syncDeviceMode();
  const { w, h } = getLogicalViewportSize();
  camera.aspect = w / Math.max(1, h);
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
}

function scheduleOrientationSync() {
  resizeViewport();
  setTimeout(resizeViewport, 180);
  setTimeout(resizeViewport, 420);
}

window.addEventListener('resize', resizeViewport);
window.addEventListener('orientationchange', scheduleOrientationSync);
screen.orientation?.addEventListener?.('change', scheduleOrientationSync);
window.matchMedia?.('(orientation: landscape)')?.addEventListener?.('change', scheduleOrientationSync);
document.addEventListener('fullscreenchange', scheduleOrientationSync);

let photoHideTimer = null;

/**
 * 独家创意神器：「河科大灵视闪光相机」
 * 1) 闪光灯瞬间致盲定身前方 12.5m 内的紫金鼎宝 2.8 秒（绝境反杀逃生！）
 * 2) 零损耗即时合成带「子夜开元 · 洛阳开元大道263号」定位水印的实拍照片，支持一键存图发抖音！
 */
function triggerCameraFlashPhoto() {
  if (state.mode !== 'PLAYING') return;
  if (state.camCooldown > 0) {
    audio.playClick(0.5);
    showSubtitle(`灵视相机闪光灯充能中（剩余 ${Math.ceil(state.camCooldown)} 秒）...`, 2.0);
    return;
  }

  state.camCooldown = 10.0;
  if (camStatusEl) {
    camStatusEl.textContent = '10s';
    camStatusEl.className = 'flash-status off';
  }
  if (mobCamLabel) mobCamLabel.textContent = '10s';

  audio.playClick(1.65);
  jumpscareFlash.style.background = '#ffffff';
  jumpscareFlash.style.opacity = '0.88';
  setTimeout(() => {
    jumpscareFlash.style.opacity = '0';
    jumpscareFlash.style.background = '';
  }, 150);

  // 检查是否拍中紫金鼎宝 -> 强光致盲定身 2.8 秒！
  const camFwd = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
  const stunned = entity?.stunByCameraFlash(player.pos, camFwd);
  if (stunned) {
    player.cameraShake = 0.28;
    showSubtitle('📸 灵视闪光命中！紫金鼎宝被强光致盲定身 2.8 秒，快趁机逃跑！', 4.2);
  } else {
    showSubtitle('📸 已拍下《子夜开元》实拍照片！可点击左下/上方卡片一键存图发抖音！', 3.5);
  }

  // 即时渲染一帧并合成带洛阳·河科大定位水印的实拍照片
  try {
    renderer.render(scene, camera);
    const snap = document.createElement('canvas');
    snap.width = 960;
    snap.height = 540;
    const sctx = snap.getContext('2d');
    sctx.drawImage(canvas, 0, 0, snap.width, snap.height);

    // 底部紫金胶片水印条
    sctx.fillStyle = 'rgba(20, 10, 36, 0.82)';
    sctx.fillRect(0, 476, 960, 64);
    sctx.strokeStyle = '#d9b667';
    sctx.lineWidth = 2;
    sctx.beginPath();
    sctx.moveTo(0, 476);
    sctx.lineTo(960, 476);
    sctx.stroke();

    sctx.fillStyle = '#fef3c7';
    sctx.font = 'bold 24px "Microsoft YaHei", sans-serif';
    sctx.fillText('《子夜开元：鼎影惊魂》· 河南科技大学开元校区', 24, 514);
    sctx.fillStyle = '#c4b5fd';
    sctx.font = '18px Consolas, "Microsoft YaHei", sans-serif';
    sctx.textAlign = 'right';
    sctx.fillText(stunned ? '📸 闪光命中紫金鼎宝！ · 中国·洛阳·开元大道263号' : '📍 中国·洛阳·开元大道263号 · 00:15', 936, 514);

    const dataUrl = snap.toDataURL('image/png');
    if (photoPreview && photoDownload && photoToast) {
      photoPreview.src = dataUrl;
      photoDownload.href = dataUrl;
      photoToast.classList.remove('hidden');
      if (photoHideTimer) clearTimeout(photoHideTimer);
      photoHideTimer = setTimeout(() => photoToast.classList.add('hidden'), 6500);
    }
  } catch (_) {}
}

function toggleDriveShuttleCar() {
  if (state.mode !== 'PLAYING' || !levelMap?.shuttleCar) return;
  const car = levelMap.shuttleCar;
  if (state.isDriving) {
    // 下车：切回第一人称视角并站在车旁安全空位
    state.isDriving = false;
    car.speed = 0;
    const sideX = car.mesh.position.x + Math.cos(car.yaw) * 2.1;
    const sideZ = car.mesh.position.z - Math.sin(car.yaw) * 2.1;
    if (!levelMap.collides(sideX, sideZ, 0.45)) {
      player.pos.set(sideX, 0, sideZ);
    }
    player.yaw = car.yaw;
    player.targetYaw = car.yaw;
    player.pitch = 0;
    player.targetPitch = 0;
    handGroup.visible = true;
    if (mobCarLabel) mobCarLabel.textContent = '开车';
    btnTouchCar?.classList.remove('active');
    audio.playDoorSound(true, player.pos);
    showSubtitle('已下车，切回第一人称步行探索！', 2.4);
  } else {
    // 上车（若离车较远则直接把河科大校园小白车一键召唤到当前安全位置！）
    const dist = Math.hypot(car.mesh.position.x - player.pos.x, car.mesh.position.z - player.pos.z);
    if (dist > 7.5) {
      car.mesh.position.set(player.pos.x, 0, player.pos.z);
      car.yaw = player.yaw;
      car.mesh.rotation.y = car.yaw;
    }
    state.isDriving = true;
    state.isHiding = false;
    handGroup.visible = false;
    if (mobCarLabel) mobCarLabel.textContent = '下车';
    btnTouchCar?.classList.add('active');
    audio.playClick(1.3);
    showSubtitle('🚌 已坐上【河科大校园小白车】！WASD/摇杆飙车云游开元校区，按 [G] 下车！', 4.0);
  }
}

function toggleFlashlightAction() {
  if (state.mode !== 'PLAYING') return;
  state.flashlightOn = !state.flashlightOn;
  updateFlashlightUI();
  if (btnTouchFlash) btnTouchFlash.classList.toggle('active', state.flashlightOn);
  audio.playClick(state.flashlightOn ? 1.15 : 0.8);
  if (!state.flashlightOn && entity) {
    const evaded = entity.onPlayerFlashlightOff(player.pos);
    if (evaded) {
      showSubtitle('你关掉了手电筒进入黑暗隐身……紫金鼎宝失去了你的踪迹，转身朝远处环绕走开了。', 3.8);
    }
  }
}

function applyLookDelta(dx, dy, sensScale = 0.0021) {
  const sens = sensScale * state.mouseSensitivity;
  player.targetYaw -= dx * sens;
  player.targetPitch -= dy * sens;

  if (state.isHiding && state.currentLocker) {
    const base = state.currentLocker.lookYaw;
    let rel = player.targetYaw - base;
    while (rel > Math.PI) rel -= Math.PI * 2;
    while (rel < -Math.PI) rel += Math.PI * 2;
    rel = Math.max(-0.58, Math.min(0.58, rel));
    player.targetYaw = base + rel;
    player.targetPitch = Math.max(-0.35, Math.min(0.35, player.targetPitch));
  } else {
    player.targetPitch = Math.max(-Math.PI * 0.44, Math.min(Math.PI * 0.44, player.targetPitch));
  }
}

// === 手机 / 平板多点触控：虚拟摇杆 + 划屏转视角 + 弧形功能按钮组 ===
function setupMobileTouchControls() {
  syncDeviceMode();

  // 三个一键横屏入口（标题页、游戏内顶栏、竖屏提醒条）
  [btnMobileLandscape, btnTitleLandscape, btnPortraitLandscape].forEach((btn) => {
    btn?.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      toggleLandscapeMode();
    });
  });

  // 顶部任务栏折叠 / 暂停按钮
  btnMobileQuest?.addEventListener('click', (e) => {
    e.stopPropagation();
    questTracker.classList.toggle('hidden');
  });
  btnMobilePause?.addEventListener('click', (e) => {
    e.stopPropagation();
    if (state.mode === 'PLAYING') {
      state.mode = 'PAUSED';
      pauseScreen.classList.remove('hidden');
    }
  });

  btnIosFsClose?.addEventListener('click', () => {
    iosFsModal?.classList.add('hidden');
  });
  iosFsModal?.addEventListener('click', (e) => {
    if (e.target === iosFsModal) iosFsModal.classList.add('hidden');
  });

  // 右下角弧形按钮组 & 屏幕中间交互提示条均可一键触发交互
  interactPrompt?.addEventListener('touchstart', (e) => {
    if (!mobileState.isMobile) return;
    e.preventDefault();
    e.stopPropagation();
    handleInteract();
  }, { passive: false });

  btnTouchInteract?.addEventListener('touchstart', (e) => {
    e.preventDefault();
    e.stopPropagation();
    handleInteract();
  }, { passive: false });
  btnTouchInteract?.addEventListener('click', (e) => {
    e.stopPropagation();
    if (!('ontouchstart' in window)) handleInteract();
  });

  btnTouchCar?.addEventListener('touchstart', (e) => {
    e.preventDefault();
    e.stopPropagation();
    toggleDriveShuttleCar();
  }, { passive: false });

  btnTouchCam?.addEventListener('touchstart', (e) => {
    e.preventDefault();
    e.stopPropagation();
    triggerCameraFlashPhoto();
  }, { passive: false });

  btnTouchFlash?.addEventListener('touchstart', (e) => {
    e.preventDefault();
    e.stopPropagation();
    toggleFlashlightAction();
  }, { passive: false });

  btnTouchSilent?.addEventListener('touchstart', (e) => {
    e.preventDefault();
    e.stopPropagation();
    mobileState.silentToggle = !mobileState.silentToggle;
    if (mobileState.silentToggle) {
      mobileState.sprintToggle = false;
      btnTouchSprint?.classList.remove('active');
    }
    btnTouchSilent.classList.toggle('active', mobileState.silentToggle);
    audio.playClick(mobileState.silentToggle ? 0.72 : 1.0);
  }, { passive: false });

  btnTouchSprint?.addEventListener('touchstart', (e) => {
    e.preventDefault();
    e.stopPropagation();
    mobileState.sprintToggle = !mobileState.sprintToggle;
    if (mobileState.sprintToggle) {
      mobileState.silentToggle = false;
      btnTouchSilent?.classList.remove('active');
    }
    btnTouchSprint.classList.toggle('active', mobileState.sprintToggle);
    audio.playClick(mobileState.sprintToggle ? 1.25 : 0.9);
  }, { passive: false });

  // 左下角虚拟摇杆（独立追踪 touch.identifier，完美支持多指同时转视角）
  const maxJoyR = 44;
  const resetJoystick = () => {
    mobileState.joyTouchId = null;
    mobileState.joyX = 0;
    mobileState.joyY = 0;
    if (joyKnob) joyKnob.style.transform = 'translate(0px, 0px)';
  };

  mobileJoyZone?.addEventListener('touchstart', (e) => {
    if (state.mode !== 'PLAYING') return;
    e.preventDefault();
    for (const t of e.changedTouches) {
      if (mobileState.joyTouchId !== null) break;
      mobileState.joyTouchId = t.identifier;
      const pt = getLogicalTouchPoint(t);
      const rect = joyBase.getBoundingClientRect();
      // 若处于 CSS 旋转，直接以手指按下的点为摇杆逻辑中心，跟手度堪比原生手游！
      if (mobileState.forceLandscape) {
        mobileState.joyCenterX = pt.x;
        mobileState.joyCenterY = pt.y;
      } else {
        mobileState.joyCenterX = rect.left + rect.width / 2;
        mobileState.joyCenterY = rect.top + rect.height / 2;
      }
      const dx = pt.x - mobileState.joyCenterX;
      const dy = pt.y - mobileState.joyCenterY;
      const dist = Math.hypot(dx, dy);
      if (dist > 6) {
        const clamped = Math.min(dist, maxJoyR);
        const nx = (dx / dist) * clamped;
        const ny = (dy / dist) * clamped;
        joyKnob.style.transform = `translate(${nx}px, ${ny}px)`;
        mobileState.joyX = nx / maxJoyR;
        mobileState.joyY = ny / maxJoyR;
      }
    }
  }, { passive: false });

  mobileJoyZone?.addEventListener('touchmove', (e) => {
    if (mobileState.joyTouchId === null) return;
    e.preventDefault();
    for (const t of e.changedTouches) {
      if (t.identifier !== mobileState.joyTouchId) continue;
      const pt = getLogicalTouchPoint(t);
      const dx = pt.x - mobileState.joyCenterX;
      const dy = pt.y - mobileState.joyCenterY;
      const dist = Math.hypot(dx, dy);
      if (dist < 6) {
        mobileState.joyX = 0;
        mobileState.joyY = 0;
        joyKnob.style.transform = 'translate(0px, 0px)';
      } else {
        const clamped = Math.min(dist, maxJoyR);
        const nx = (dx / dist) * clamped;
        const ny = (dy / dist) * clamped;
        joyKnob.style.transform = `translate(${nx}px, ${ny}px)`;
        mobileState.joyX = nx / maxJoyR;
        mobileState.joyY = ny / maxJoyR;
      }
    }
  }, { passive: false });

  const endJoy = (e) => {
    for (const t of e.changedTouches) {
      if (t.identifier === mobileState.joyTouchId) {
        resetJoystick();
      }
    }
  };
  mobileJoyZone?.addEventListener('touchend', endJoy);
  mobileJoyZone?.addEventListener('touchcancel', endJoy);

  // 右半屏空白区域：第一人称丝滑划屏转视角（Look Pad）
  mobileLookPad?.addEventListener('touchstart', (e) => {
    if (state.mode !== 'PLAYING') return;
    e.preventDefault();
    for (const t of e.changedTouches) {
      if (mobileState.lookTouchId !== null) break;
      mobileState.lookTouchId = t.identifier;
      const pt = getLogicalTouchPoint(t);
      mobileState.lookLastX = pt.x;
      mobileState.lookLastY = pt.y;
    }
  }, { passive: false });

  mobileLookPad?.addEventListener('touchmove', (e) => {
    if (state.mode !== 'PLAYING' || mobileState.lookTouchId === null) return;
    e.preventDefault();
    for (const t of e.changedTouches) {
      if (t.identifier !== mobileState.lookTouchId) continue;
      const pt = getLogicalTouchPoint(t);
      const dx = pt.x - mobileState.lookLastX;
      const dy = pt.y - mobileState.lookLastY;
      mobileState.lookLastX = pt.x;
      mobileState.lookLastY = pt.y;
      if (Math.abs(dx) < 160 && Math.abs(dy) < 160) {
        applyLookDelta(dx, dy, 0.0052);
      }
    }
  }, { passive: false });

  const endLook = (e) => {
    for (const t of e.changedTouches) {
      if (t.identifier === mobileState.lookTouchId) {
        mobileState.lookTouchId = null;
      }
    }
  };
  mobileLookPad?.addEventListener('touchend', endLook);
  mobileLookPad?.addEventListener('touchcancel', endLook);
}

setupMobileTouchControls();

window.addEventListener('keydown', (e) => {
  if (e.code === 'AltLeft' || e.code === 'AltRight') {
    e.preventDefault();
  }
  keys[e.code] = true;

  // 密码盘模式支持直接用键盘输入数字/退格/回车/ESC
  if (state.mode === 'KEYPAD') {
    if (e.key >= '0' && e.key <= '9') handleKeypadInput(e.key);
    else if (e.code === 'Backspace') handleKeypadInput('CLR');
    else if (e.code === 'Enter') handleKeypadInput('OK');
    else if (e.code === 'Escape') closeKeypad();
    return;
  }

  if (state.mode === 'PLAYING') {
    if ((e.code === 'KeyW' || e.code === 'KeyA' || e.code === 'KeyS' || e.code === 'KeyD') && !state.quest.moved) {
      state.quest.moved = true;
      renderQuestTracker();
    } else if (e.code === 'KeyH') {
      questTracker.classList.toggle('hidden');
    }
  }
  if (e.code === 'KeyE') {
    handleInteract();
  } else if (e.code === 'KeyF' && state.mode === 'PLAYING') {
    toggleFlashlightAction();
  } else if (e.code === 'KeyV' && state.mode === 'PLAYING') {
    triggerCameraFlashPhoto();
  } else if (e.code === 'KeyG' && state.mode === 'PLAYING') {
    toggleDriveShuttleCar();
  } else if (e.code === 'Escape' && state.mode === 'NOTE') {
    closeNote();
  }
});

window.addEventListener('keyup', (e) => {
  keys[e.code] = false;
});

window.addEventListener('mousemove', (e) => {
  if (state.mode !== 'PLAYING' || document.pointerLockElement !== canvas) return;
  if (Math.abs(e.movementX) > 180 || Math.abs(e.movementY) > 180) return;
  applyLookDelta(e.movementX, e.movementY, 0.0021);
});

document.addEventListener('pointerlockchange', () => {
  const locked = document.pointerLockElement === canvas;
  document.body.classList.toggle('pointer-locked', locked);
  if (locked) {
    lockHint.classList.add('hidden');
  } else if (state.mode === 'PLAYING') {
    // 用户按 ESC 退出鼠标锁定时进入暂停菜单并显示鼠标
    state.mode = 'PAUSED';
    pauseScreen.classList.remove('hidden');
  }
});

// 如果处于游玩中但鼠标意外未锁定，点击画面任意位置立刻重新锁定隐藏鼠标
canvas.addEventListener('click', () => {
  if (state.mode === 'PLAYING' && document.pointerLockElement !== canvas) {
    requestLockSafe();
  }
});

noteModal.addEventListener('click', closeNote);

// 校歌歌词暗号填空按钮交互（阻止冒泡避免点选项时误关弹窗）
quizBox?.addEventListener('click', (e) => e.stopPropagation());
document.querySelectorAll('.quiz-opt').forEach((btn) => {
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    const ans = btn.dataset.ans;
    document.querySelectorAll('.quiz-opt').forEach((b) => b.classList.remove('wrong', 'correct'));
    if (ans === 'A') {
      btn.classList.add('correct');
      state.anthemQuizSolved = true;
      state.quest.readClue2 = true;
      audio.playClick(1.4);
      quizFeedback.textContent =
        '✅ 回答正确！“滔滔黄河，巍巍嵩岳；桃李芬芳，根在河洛”！已获得【校友体力恢复 +50% 加持】，校史馆 404 密码正是建校年份【1952】！';
      renderQuestTracker();
    } else {
      btn.classList.add('wrong');
      audio.playClick(0.55);
      quizFeedback.textContent = '❌ 再想想哦～提示：洛阳名山（嵩岳）与河洛文化！';
    }
  });
});

document.querySelectorAll('.kp-btn').forEach((btn) => {
  btn.addEventListener('click', () => handleKeypadInput(btn.dataset.key));
});
document.getElementById('keypad-close').addEventListener('click', closeKeypad);

document.getElementById('sens-slider').addEventListener('input', (e) => {
  state.mouseSensitivity = parseFloat(e.target.value);
});

document.getElementById('vol-slider').addEventListener('input', (e) => {
  audio.setVolume(parseFloat(e.target.value));
});

function startPlay() {
  titleScreen.classList.add('hidden');
  hud.classList.remove('hidden');
  resetGame();
  state.mode = 'PLAYING';
  // 重置手机端开关状态，且手机端进游戏默认折叠任务栏以免遮挡左下角摇杆（点顶部「任务」随时展开）
  mobileState.silentToggle = false;
  mobileState.sprintToggle = false;
  btnTouchSilent?.classList.remove('active');
  btnTouchSprint?.classList.remove('active');
  btnTouchFlash?.classList.add('active');
  if (mobileState.isMobile) {
    questTracker.classList.add('hidden');
    // 安卓 / 鸿蒙浏览器：点「开始游戏」同步顺带请求原生真全屏（隐藏网址栏）并锁定横屏，一步到位！
    if (!isIOSDevice && !document.fullscreenElement) {
      const docEl = document.documentElement;
      const reqFs = docEl.requestFullscreen || docEl.webkitRequestFullscreen;
      if (reqFs) {
        Promise.resolve(reqFs.call(docEl))
          .then(() => screen.orientation?.lock?.('landscape'))
          .catch(() => {});
      }
    }
  }
  updateLandscapeUI();

  if (!mobileState.isMobile) {
    requestLockSafe();
    // 如果当前浏览器环境未立刻进入锁定，顶部显示点击锁定提示
    setTimeout(() => {
      if (state.mode === 'PLAYING' && document.pointerLockElement !== canvas) {
        lockHint.classList.remove('hidden');
      }
    }, 250);
  }
  // 异步初始化音频系统（不阻塞 PointerLock）
  audio.init();
}

document.getElementById('btn-start').addEventListener('click', startPlay);
document.getElementById('btn-retry').addEventListener('click', startPlay);
document.getElementById('btn-play-again').addEventListener('click', startPlay);

document.getElementById('btn-resume').addEventListener('click', () => {
  pauseScreen.classList.add('hidden');
  state.mode = 'PLAYING';
  requestLockSafe();
});

document.getElementById('btn-restart-pause').addEventListener('click', startPlay);

// === 启动资源加载 ===
async function bootstrap() {
  requestAnimationFrame(animate);
  await assets.loadAll((ratio, label) => {
    loadingBar.style.width = `${Math.round(ratio * 100)}%`;
    loadingText.textContent = label;
  });

  loadingText.textContent = '正在生成 140m 开放式河南科技大学开元校区虚拟世界...';
  levelMap = new CampusWorld(scene, assets);
  entity = new StalkerEntity(scene, assets, levelMap, audio);

  // 装配第一人称经典圆柱形真实 3D 强光手电筒 (flashlight_real.glb)
  // 注意：该模型含 SkinnedMesh，必须直接使用原对象，不能 .clone(true) 否则骨架丢失导致不可见！
  const flModel = assets.models.flashlight_real;
  if (flModel) {
    flModel.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(flModel);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    // 归一化长度至 0.30 米，旋转长轴对准正前方 -Z
    const maxLen = Math.max(size.x, size.y, size.z) || 1;
    const s = 0.3 / maxLen;
    const holder = new THREE.Group();
    flModel.position.set(-center.x, -center.y, -center.z);
    holder.add(flModel);
    holder.scale.setScalar(s);
    if (size.x >= size.y && size.x >= size.z) {
      holder.rotation.y = -Math.PI / 2; // 灯头精准朝向正前方 -Z！
    } else if (size.y >= size.x && size.y >= size.z) {
      holder.rotation.x = -Math.PI / 2;
    }
    // 彻底替换掉原模型带 KHR_materials_transmission / alphaMode:BLEND 的透明材质，
    // 保留真实高精度金属滚花法线贴图，转为 100% 实心深枪黑磨砂战术金属材质！
    holder.traverse((o) => {
      if (o.isMesh) {
        o.frustumCulled = false;
        const oldMat = o.material;
        o.material = new THREE.MeshStandardMaterial({
          color: 0x2a2f34,
          normalMap: oldMat?.normalMap || null,
          roughness: 0.38,
          metalness: 0.76,
          transparent: false,
          opacity: 1.0,
          depthWrite: true
        });
      }
    });
    handGroup.add(holder);
  }

  // GPU Shader 预编译与全场景纹理预热：彻底消灭游玩时第一次转头看到新家具的瞬间卡顿！
  entity.root.visible = true;
  handGroup.visible = true;
  renderer.compile(scene, camera);
  renderer.render(scene, camera);
  entity.root.visible = false;
  handGroup.visible = false;

  state.mode = 'TITLE';
  loadingBox.classList.add('hidden');
  startActions.classList.remove('hidden');
}

bootstrap();
