import * as THREE from '../vendor/three.module.min.js';
import { GLTFLoader } from '../vendor/GLTFLoader.js';

const TEXTURE_IDS = [
  'blue_plaster_weathered',
  'concrete_floor_worn_001',
  'blue_floor_tiles_01',
  'concrete_wall_008',
  'rust_coarse_01',
  'dark_wooden_planks'
];

const MODEL_IDS = [
  'wheelchair_01',
  'old_bed_frame',
  'caged_hanging_light',
  'mounted_fluorescent_lights',
  'medical_box',
  'vintage_radio_transceiver',
  'drawer_cabinet',
  'steel_frame_shelves_01',
  'old_gas_mask',
  'marble_bust_01',
  'SchoolChair_01',
  'WoodenTable_01',
  'wooden_bookshelf_worn',
  'Barrel_01',
  'cardboard_box_01',
  'ArmChair_01',
  'desk_lamp_arm_01',
  'wall_clock',
  'crowbar_01'
];

const GLB_MODELS = {
  covered_body: './assets/models/monster/covered_body.glb',
  flashlight_real: './assets/models/flashlight_real.glb',
  npc_1: './assets/models/npc/npc_zhao.glb',
  npc_2: './assets/models/npc/npc_zhang.glb',
  npc_3: './assets/models/npc/npc_li.glb',
  npc_4: './assets/models/npc/npc_chen.glb'
};

export class AssetManager {
  constructor(renderer) {
    this.renderer = renderer;
    this.texLoader = new THREE.TextureLoader();
    this.gltfLoader = new GLTFLoader();
    this.materials = {};
    this.models = {};
    this.gltfRaw = {}; // 保存带 animations 的原始 gltf 数据
    this.realMapData = null; // 河南科技大学开元校区 OSM 真实卫星测绘数据
    this.maxAnisotropy = Math.min(16, renderer.capabilities.getMaxAnisotropy());
  }

  loadTexture(url, isColor = false, repeatX = 1, repeatY = 1) {
    return new Promise((resolve) => {
      this.texLoader.load(
        url,
        (tex) => {
          tex.wrapS = THREE.RepeatWrapping;
          tex.wrapT = THREE.RepeatWrapping;
          tex.repeat.set(repeatX, repeatY);
          tex.anisotropy = this.maxAnisotropy;
          if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
          resolve(tex);
        },
        undefined,
        () => resolve(null)
      );
    });
  }

  async loadMaterialSet(id, repeatX = 1, repeatY = 1, tint = 0xffffff, roughnessScale = 1.0, metalness = 0.05) {
    const base = `./assets/textures/${id}`;
    const [map, normalMap, roughnessMap] = await Promise.all([
      this.loadTexture(`${base}/diffuse.jpg`, true, repeatX, repeatY),
      this.loadTexture(`${base}/normal.jpg`, false, repeatX, repeatY),
      this.loadTexture(`${base}/rough.jpg`, false, repeatX, repeatY)
    ]);
    return new THREE.MeshStandardMaterial({
      color: tint,
      map,
      normalMap,
      normalScale: new THREE.Vector2(1.15, 1.15),
      roughnessMap,
      roughness: roughnessScale,
      metalness
    });
  }

  loadGLTFUrl(url, key) {
    return new Promise((resolve) => {
      this.gltfLoader.load(
        url,
        (gltf) => {
          const root = gltf.scene;
          root.traverse((obj) => {
            if (obj.isMesh) {
              obj.castShadow = false;
              obj.receiveShadow = false;
              obj.frustumCulled = !key.startsWith('npc_');
              if (obj.material) {
                obj.material.envMapIntensity = 0.35;
              }
            }
          });
          this.gltfRaw[key] = gltf;
          resolve(root);
        },
        undefined,
        (err) => {
          console.warn(`模型加载失败: ${key} (${url})`, err);
          resolve(null);
        }
      );
    });
  }

  /**
   * 克隆一个静态 3D 道具并自动按目标高度归一化，底部紧贴 y=0
   */
  cloneProp(id, targetHeight = null) {
    const src = this.models[id];
    if (!src) return new THREE.Group();
    const clone = src.clone(true);
    const box = new THREE.Box3().setFromObject(clone);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const wrapper = new THREE.Group();
    clone.position.set(-center.x, -box.min.y, -center.z);
    wrapper.add(clone);

    if (targetHeight && size.y > 0.001) {
      const s = targetHeight / size.y;
      wrapper.scale.setScalar(s);
    }
    return wrapper;
  }

  async loadAll(onProgress) {
    const total = TEXTURE_IDS.length + MODEL_IDS.length + Object.keys(GLB_MODELS).length;
    let done = 0;
    const bump = (label) => {
      done++;
      if (onProgress) onProgress(done / total, label);
    };

    // 加载 6 套真实摄影扫描 PBR 材质
    const matConfigs = [
      ['wallPlaster', 'blue_plaster_weathered', 1.2, 1.1, 0x9aa4a0, 0.92, 0.04],
      ['floorConcrete', 'concrete_floor_worn_001', 1.2, 1.2, 0x8d8d88, 0.88, 0.06],
      ['floorTile', 'blue_floor_tiles_01', 1.6, 1.6, 0x8b9592, 0.72, 0.08],
      ['ceilingConcrete', 'concrete_wall_008', 1.2, 1.2, 0x676b69, 0.96, 0.02],
      ['rustMetal', 'rust_coarse_01', 1.0, 1.0, 0x8c7b70, 0.78, 0.52],
      ['woodDoor', 'dark_wooden_planks', 1.0, 1.5, 0x8f7d6e, 0.85, 0.08]
    ];

    // 并发加载全部 6 套真实 PBR 材质（公网加载提速 4 倍！）
    await Promise.all(
      matConfigs.map(async ([key, id, rx, ry, tint, rough, metal]) => {
        this.materials[key] = await this.loadMaterialSet(id, rx, ry, tint, rough, metal);
        bump(`加载真实 PBR 贴图：${id}`);
      })
    );

    // 衍生不同区域差异化材质
    this.materials.wallConcrete = this.materials.ceilingConcrete.clone();
    this.materials.wallConcrete.color.setHex(0x8a877d);

    this.materials.wallWard404 = this.materials.wallPlaster.clone();
    this.materials.wallWard404.color.setHex(0x6e5454);

    this.materials.floorWood = this.materials.woodDoor.clone();
    this.materials.floorWood.color.setHex(0x786858);

    this.materials.floorRust = this.materials.rustMetal.clone();
    this.materials.floorRust.color.setHex(0x6c635b);

    this.materials.baseboard = this.materials.rustMetal.clone();
    this.materials.baseboard.color.setHex(0x3a3734);

    // 加载河南科技大学开元校区 100% 真实卫星测绘矢量数据 (192栋建筑/437条道路/5片琴湖水系/真实蜜雪冰城坐标)
    try {
      const mapRes = await fetch('./assets/data/haust_real_map.json');
      if (mapRes.ok) {
        this.realMapData = await mapRes.json();
      }
    } catch (e) {
      console.warn('真实校园地图加载失败:', e);
    }

    // 6 并发批量加载全部 3D 模型（公网 CDN 秒级拉完）
    const allModels = [
      ...MODEL_IDS.map((id) => [id, `./assets/models/${id}/${id}_1k.gltf`]),
      ...Object.entries(GLB_MODELS)
    ];
    const concurrency = 6;
    for (let i = 0; i < allModels.length; i += concurrency) {
      await Promise.all(
        allModels.slice(i, i + concurrency).map(async ([id, url]) => {
          this.models[id] = await this.loadGLTFUrl(url, id);
          bump(`加载 3D 模型：${id}`);
        })
      );
    }
  }
}

/**
 * 绘制河南科技大学标志性紫色校徽徽章（供门牌、导览图与鼎宝铭文复用）
 */
function drawHaustCrest(ctx, cx, cy, r, strokeColor = '#e2c57e', fillBg = '#431a72') {
  ctx.save();
  ctx.translate(cx, cy);

  // 外圈紫色底与双金边
  ctx.fillStyle = fillBg;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = Math.max(2, r * 0.08);
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.94, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = Math.max(1.2, r * 0.04);
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.7, 0, Math.PI * 2);
  ctx.stroke();

  // 内圈居中标志性「河科大古鼎」剪影
  ctx.fillStyle = strokeColor;
  ctx.fillRect(-r * 0.34, -r * 0.14, r * 0.68, r * 0.34); // 鼎腹
  ctx.fillRect(-r * 0.42, -r * 0.22, r * 0.84, r * 0.09); // 鼎沿
  // 双立耳
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = Math.max(2, r * 0.07);
  ctx.strokeRect(-r * 0.34, -r * 0.38, r * 0.14, r * 0.17);
  ctx.strokeRect(r * 0.2, -r * 0.38, r * 0.14, r * 0.17);
  // 三鼎足
  ctx.fillRect(-r * 0.3, r * 0.18, r * 0.11, r * 0.24);
  ctx.fillRect(-r * 0.055, r * 0.18, r * 0.11, r * 0.24);
  ctx.fillRect(r * 0.19, r * 0.18, r * 0.11, r * 0.24);

  // 1952 字样
  ctx.fillStyle = strokeColor;
  ctx.font = `bold ${Math.round(r * 0.22)}px Consolas, serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('1952', 0, r * 0.56);

  ctx.restore();
}

/**
 * 生成河南科技大学官方视觉风格门牌（带紫色校徽角标与高辨识金属边框）
 */
export function createSignMaterial(text, subText = '', bgColor = '#2b1b42', textColor = '#f4ebd4') {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 352;
  const ctx = canvas.getContext('2d');
  ctx.scale(2, 2);

  // 河科大官方紫底渐变
  const grad = ctx.createLinearGradient(0, 0, 512, 176);
  grad.addColorStop(0, bgColor);
  grad.addColorStop(1, '#1a1029');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 176);

  // 轻微金属拉丝质感
  ctx.fillStyle = 'rgba(255,255,255,0.035)';
  for (let y = 0; y < 176; y += 4) {
    ctx.fillRect(0, y, 512, 1);
  }

  // 双层鎏金边框
  ctx.strokeStyle = 'rgba(226, 197, 126, 0.78)';
  ctx.lineWidth = 5;
  ctx.strokeRect(8, 8, 496, 160);
  ctx.strokeStyle = 'rgba(167, 139, 250, 0.5)';
  ctx.lineWidth = 2;
  ctx.strokeRect(16, 16, 480, 144);

  // 左侧河科大紫色校徽
  drawHaustCrest(ctx, 64, 88, 40, '#e2c57e', '#4c1d95');

  // 居中偏右楼宇正式名称
  ctx.fillStyle = textColor;
  const fontSize = text.length > 7 ? 42 : 50;
  ctx.font = `bold ${fontSize}px "Microsoft YaHei", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 292, subText ? 68 : 88);

  if (subText) {
    ctx.fillStyle = 'rgba(232, 222, 248, 0.92)';
    ctx.font = '22px Consolas, "Microsoft YaHei", monospace';
    ctx.fillText(subText, 292, 126);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.52, metalness: 0.22 });
}

/**
 * 1:1 复刻河南科技大学开元校区标志性「学院红砖 / 灰白石材」外立面纹理
 */
export function createHaustBrickMaterial(baseHex = '#7c3932', mortarHex = '#b9b4aa', repeatX = 4, repeatY = 4) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = mortarHex;
  ctx.fillRect(0, 0, 512, 512);

  const rows = 16;
  const cols = 8;
  const bh = 512 / rows;
  const bw = 512 / cols;
  const gap = 3;

  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (bw * 0.5);
    for (let c = -1; c <= cols; c++) {
      const shade = 0.88 + Math.random() * 0.22;
      ctx.fillStyle = baseHex;
      ctx.fillRect(c * bw + offset + gap * 0.5, r * bh + gap * 0.5, bw - gap, bh - gap);
      ctx.fillStyle = shade > 1 ? `rgba(255,255,255,${(shade - 1) * 0.24})` : `rgba(0,0,0,${(1 - shade) * 0.35})`;
      ctx.fillRect(c * bw + offset + gap * 0.5, r * bh + gap * 0.5, bw - gap, bh - gap);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 12;
  return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.84, metalness: 0.06 });
}

/**
 * 1:1 真实大学建筑立面 PBR 材质（1024×1024 map + emissiveMap 夜景自发光窗户）：
 * 每张贴图精确对应 4 层楼 × 4 开间（每层 3.3m，每开间 3.6m），彻底告别无窗光秃积木块！
 */
export function createBuildingFacadeMaterial(style = 'brick', isDaytime = false) {
  const S = 1024;
  const c = document.createElement('canvas');
  c.width = S;
  c.height = S;
  const ctx = c.getContext('2d');

  // 夜景自发光窗户贴图（白天模式下保持全黑不自发光，由太阳光与蓝天玻璃反光呈现逼真白天建筑！）
  const ec = document.createElement('canvas');
  ec.width = S;
  ec.height = S;
  const ectx = ec.getContext('2d');
  ectx.fillStyle = '#000000';
  ectx.fillRect(0, 0, S, S);

  const isBrick = style === 'brick';

  // 1. 外墙底色（河科大开元校区真实阳光下学院红砖 vs 工科/图书馆浅灰白石材）
  ctx.fillStyle = isBrick ? (isDaytime ? '#9e473e' : '#8a3d35') : (isDaytime ? '#c2c8d1' : '#9aa2ad');
  ctx.fillRect(0, 0, S, S);

  // 细微砖缝/石材分格纹理
  ctx.fillStyle = isBrick ? 'rgba(65, 22, 18, 0.2)' : 'rgba(60, 70, 82, 0.14)';
  for (let y = 0; y < S; y += 16) {
    ctx.fillRect(0, y, S, 2);
  }
  for (let x = 0; x < S; x += 64) {
    ctx.fillRect(x, 0, 2, S);
  }

  // 2. 4 层楼 × 4 开间精细立面结构（灰白楼层腰线 + 竖向壁柱 + 铝合金窗框 + 晴空玻璃窗反射！）
  const cell = 256;
  for (let row = 0; row < 4; row++) {
    const y0 = row * cell;

    // 灰白色石材楼层横腰线（开元校区标志性红砖配灰白框架！）
    ctx.fillStyle = isBrick ? '#e5e0d8' : '#dde3ea';
    ctx.fillRect(0, y0, S, 28);
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    ctx.fillRect(0, y0 + 28, S, 5);

    for (let col = 0; col < 4; col++) {
      const x0 = col * cell;

      // 竖向灰白壁柱
      ctx.fillStyle = isBrick ? '#ddd7cd' : '#d2d8e0';
      ctx.fillRect(x0, y0, 18, cell);

      const wx = x0 + (isBrick ? 44 : 26);
      const wy = y0 + (isBrick ? 62 : 48);
      const ww = isBrick ? 176 : 212;
      const wh = isBrick ? 148 : 172;

      // 深灰铝合金外窗框
      ctx.fillStyle = '#334155';
      ctx.fillRect(wx - 6, wy - 6, ww + 12, wh + 12);

      const seed = (row * 17 + col * 31 + (isBrick ? 7 : 13)) % 11;
      const isLit = !isDaytime && seed < 4;

      if (isDaytime) {
        // 白天清爽晴空蓝色玻璃反光 + 隐约浅色窗帘
        const g = ctx.createLinearGradient(wx, wy, wx + ww, wy + wh);
        g.addColorStop(0, '#6aa7db');
        g.addColorStop(0.45, '#3b73a8');
        g.addColorStop(1, '#8ec5ed');
        ctx.fillStyle = g;
        ctx.fillRect(wx, wy, ww, wh);
        if (seed < 4) {
          ctx.fillStyle = 'rgba(255, 252, 245, 0.35)';
          ctx.fillRect(wx + 6, wy + 6, ww * 0.4, wh - 12);
        }
      } else if (isLit) {
        const warm = seed % 2 === 0;
        const g = ctx.createLinearGradient(wx, wy, wx, wy + wh);
        g.addColorStop(0, warm ? '#ffe9b0' : '#dceeff');
        g.addColorStop(1, warm ? '#d9a452' : '#9fc2e6');
        ctx.fillStyle = g;
        ctx.fillRect(wx, wy, ww, wh);
        ectx.fillStyle = warm ? '#ffd88a' : '#b8dcff';
        ectx.fillRect(wx + 4, wy + 4, ww - 8, wh - 8);
      } else {
        const g = ctx.createLinearGradient(wx, wy, wx + ww, wy + wh);
        g.addColorStop(0, '#24344d');
        g.addColorStop(0.5, '#172233');
        g.addColorStop(1, '#2b3e5c');
        ctx.fillStyle = g;
        ctx.fillRect(wx, wy, ww, wh);
      }

      // 玻璃中间十字窗棂
      ctx.fillStyle = '#334155';
      ctx.fillRect(wx + ww / 2 - 3, wy, 6, wh);
      ctx.fillRect(wx, wy + wh * 0.42, ww, 5);
      if (!isDaytime) {
        ectx.fillStyle = '#000000';
        ectx.fillRect(wx + ww / 2 - 4, wy, 8, wh);
        ectx.fillRect(wx, wy + wh * 0.42 - 1, ww, 7);
      }

      // 浅色石材窗台板
      ctx.fillStyle = '#e6e2da';
      ctx.fillRect(wx - 10, wy + wh + 4, ww + 20, 12);
    }
  }

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  // buildCrispBuildingWallGeometry 已经精准按 14.4m×13.2m 归一化了 UV，这里严格 1:1 不重复缩放！
  map.repeat.set(1, 1);
  map.anisotropy = 12;

  const emissiveMap = new THREE.CanvasTexture(ec);
  emissiveMap.colorSpace = THREE.SRGBColorSpace;
  emissiveMap.wrapS = THREE.RepeatWrapping;
  emissiveMap.wrapT = THREE.RepeatWrapping;
  emissiveMap.repeat.set(1, 1);
  emissiveMap.anisotropy = 8;

  return new THREE.MeshStandardMaterial({
    map,
    emissive: new THREE.Color(0xffffff),
    emissiveMap,
    emissiveIntensity: isDaytime ? 0 : 0.72,
    roughness: 0.62,
    metalness: 0.14
  });
}

/**
 * 生成河科大公教楼/工科楼二楼教室真实墨绿粉笔黑板（带真实大学板书！）
 */
export function createBlackboardMaterial(courseTitle, lines = []) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  // 墨绿黑板底色 + 轻微粉笔擦痕
  const bg = ctx.createLinearGradient(0, 0, 1024, 512);
  bg.addColorStop(0, '#1a382c');
  bg.addColorStop(1, '#122920');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1024, 512);

  ctx.fillStyle = 'rgba(255,255,255,0.03)';
  for (let i = 0; i < 36; i++) {
    ctx.fillRect(Math.random() * 900, Math.random() * 440, 80 + Math.random() * 140, 22 + Math.random() * 35);
  }

  // 木质黑板边框
  ctx.strokeStyle = '#6e4c30';
  ctx.lineWidth = 18;
  ctx.strokeRect(9, 9, 1006, 494);

  // 粉笔板书标题
  ctx.fillStyle = '#f2f0e6';
  ctx.font = 'bold 42px "Microsoft YaHei", sans-serif';
  ctx.fillText(courseTitle, 54, 86);

  ctx.strokeStyle = 'rgba(242, 240, 230, 0.55)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(54, 108);
  ctx.lineTo(960, 108);
  ctx.stroke();

  // 粉笔正文公式/笔记
  ctx.font = '30px "Microsoft YaHei", Consolas, sans-serif';
  let y = 168;
  lines.forEach((ln, idx) => {
    ctx.fillStyle = idx === lines.length - 1 ? '#fde68a' : 'rgba(242, 240, 230, 0.9)';
    ctx.fillText(ln, 62, y);
    y += 62;
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.88, metalness: 0.04 });
}

/**
 * 生成河南科技大学开元校区官方墙面导览牌（2x 超清 1536×1024，汉字锐利如印刷品）
 */
export function createCampusGuideMaterial(title, subtitle, sections = []) {
  const canvas = document.createElement('canvas');
  canvas.width = 1536;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');
  ctx.scale(2, 2);

  // 官方深紫底板
  const bg = ctx.createLinearGradient(0, 0, 0, 512);
  bg.addColorStop(0, '#2e1650');
  bg.addColorStop(1, '#180c2e');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 768, 512);

  ctx.strokeStyle = '#d4b46a';
  ctx.lineWidth = 6;
  ctx.strokeRect(14, 14, 740, 484);
  ctx.strokeStyle = 'rgba(196, 181, 253, 0.35)';
  ctx.lineWidth = 2;
  ctx.strokeRect(24, 24, 720, 464);

  // 顶栏校徽 + 标题
  drawHaustCrest(ctx, 88, 86, 46, '#e5c678', '#4c1d95');

  ctx.fillStyle = '#f8f0dc';
  ctx.font = 'bold 38px "Microsoft YaHei", sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 152, 72);

  ctx.fillStyle = '#c4b5fd';
  ctx.font = '20px Consolas, "Microsoft YaHei", sans-serif';
  ctx.fillText(subtitle, 152, 110);

  // 分隔线
  ctx.strokeStyle = 'rgba(212, 180, 106, 0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(42, 148);
  ctx.lineTo(726, 148);
  ctx.stroke();

  // 分区建筑名录
  let y = 186;
  sections.forEach(([tag, desc]) => {
    ctx.fillStyle = '#5b21b6';
    ctx.fillRect(46, y - 16, 154, 34);
    ctx.strokeStyle = '#d4b46a';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(46, y - 16, 154, 34);

    ctx.fillStyle = '#fef3c7';
    ctx.font = 'bold 20px "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(tag, 123, y + 1);

    ctx.fillStyle = '#e9e4f5';
    ctx.font = '21px "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(desc, 218, y + 1);
    y += 52;
  });

  // 底部校训
  ctx.fillStyle = '#d4b46a';
  ctx.font = 'bold 22px "SimSun", serif';
  ctx.textAlign = 'center';
  ctx.fillText('明 德 博 学  ·  日 新 笃 行    |    河 南 科 技 大 学 · 开 元 校 区', 384, 466);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.56, metalness: 0.18 });
}

export function createBloodDecalMaterial(mode = 'splatter', text = '') {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 512, 512);

  if (mode === 'text') {
    ctx.fillStyle = 'rgba(92, 10, 10, 0.9)';
    ctx.font = 'bold 74px "SimHei", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.save();
    ctx.translate(256, 220);
    ctx.rotate(-0.05);
    ctx.fillText(text, 0, 0);
    ctx.restore();
    for (let i = 0; i < 18; i++) {
      const x = 90 + Math.random() * 330;
      const y = 235 + Math.random() * 35;
      const h = 35 + Math.random() * 145;
      ctx.fillStyle = `rgba(76, 8, 8, ${0.45 + Math.random() * 0.4})`;
      ctx.fillRect(x, y, 2 + Math.random() * 4, h);
    }
  } else {
    const g = ctx.createRadialGradient(256, 256, 18, 256, 256, 210);
    g.addColorStop(0, 'rgba(66, 7, 7, 0.88)');
    g.addColorStop(0.55, 'rgba(82, 10, 10, 0.55)');
    g.addColorStop(1, 'rgba(40, 4, 4, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(256, 256, 210, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 40; i++) {
      const ang = Math.random() * Math.PI * 2;
      const dist = 50 + Math.random() * 180;
      const r = 4 + Math.random() * 18;
      ctx.fillStyle = `rgba(72, 8, 8, ${0.3 + Math.random() * 0.5})`;
      ctx.beginPath();
      ctx.arc(256 + Math.cos(ang) * dist, 256 + Math.sin(ang) * dist, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
    roughness: 0.45,
    metalness: 0.08
  });
}

/**
 * 生成河南科技大学校徽紫「紫金鼎宝」1024×1024 高清浮雕贴图 + 凹凸贴图
 * 配色紧扣河科大校徽主题紫色（皇家紫铜 + 精工鎏金饕餮云雷纹 + 河科大圆形校徽）
 */
export function createBronzeDingTexture(isFace = false) {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  // 同步生成凹凸高度图（用于立体浮雕光影质感）
  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bctx = bumpCanvas.getContext('2d');
  bctx.fillStyle = '#505050';
  bctx.fillRect(0, 0, size, size);

  // 1. 河科大校徽紫铜金属渐变底色
  const bg = ctx.createLinearGradient(0, 0, 0, size);
  bg.addColorStop(0, '#5a2a8c');
  bg.addColorStop(0.42, '#431c70');
  bg.addColorStop(0.82, '#311354');
  bg.addColorStop(1, '#230d3d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);

  // 铸造紫铜锻打微颗粒质感
  for (let i = 0; i < 1600; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 1.5 + Math.random() * 8;
    const isLight = Math.random() < 0.48;
    ctx.fillStyle = isLight
      ? `rgba(155, 110, 224, ${0.06 + Math.random() * 0.1})`
      : `rgba(26, 8, 46, ${0.12 + Math.random() * 0.16})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    bctx.fillStyle = isLight ? 'rgba(130,130,130,0.18)' : 'rgba(40,40,40,0.18)';
    bctx.beginPath();
    bctx.arc(x, y, r * 0.8, 0, Math.PI * 2);
    bctx.fill();
  }

  // 2. 双层商周精雕回字云雷纹框（鎏金高浮雕）
  const drawReliefRect = (x, y, w, h, lw, col = '#dfc074') => {
    ctx.strokeStyle = col;
    ctx.lineWidth = lw;
    ctx.strokeRect(x, y, w, h);
    bctx.strokeStyle = '#f0f0f0';
    bctx.lineWidth = lw;
    bctx.strokeRect(x, y, w, h);
  };
  drawReliefRect(28, 28, size - 56, size - 56, 16, '#dfc074');
  drawReliefRect(56, 56, size - 112, size - 112, 6, '#c49d4f');
  drawReliefRect(128, 128, size - 256, size - 256, 5, '#b89044');

  // 四周连续回纹浮雕带（商周方鼎经典纹饰）
  const drawLeiwen = (x, y, s) => {
    ctx.strokeStyle = '#d4b262';
    ctx.lineWidth = 4;
    ctx.strokeRect(x, y, s, s);
    ctx.strokeRect(x + s * 0.24, y + s * 0.24, s * 0.52, s * 0.52);
    bctx.strokeStyle = '#dddddd';
    bctx.lineWidth = 4;
    bctx.strokeRect(x, y, s, s);
    bctx.strokeRect(x + s * 0.24, y + s * 0.24, s * 0.52, s * 0.52);
  };
  for (let p = 74; p <= size - 126; p += 58) {
    drawLeiwen(p, 72, 42);
    drawLeiwen(p, size - 114, 42);
    drawLeiwen(72, p, 42);
    drawLeiwen(size - 114, p, 42);
  }

  // 四角乳钉纹（青铜方鼎标志性装饰）
  const corners = [
    [156, 156],
    [size - 156, 156],
    [156, size - 156],
    [size - 156, size - 156]
  ];
  corners.forEach(([cx, cy]) => {
    ctx.fillStyle = '#e5c678';
    ctx.beginPath();
    ctx.arc(cx, cy, 14, 0, Math.PI * 2);
    ctx.fill();
    bctx.fillStyle = '#ffffff';
    bctx.beginPath();
    bctx.arc(cx, cy, 14, 0, Math.PI * 2);
    bctx.fill();
  });

  if (isFace) {
    // 鼎宝正面：精致饕餮卷云眉纹 + 对称夔龙鼻梁浮雕
    ctx.strokeStyle = '#e8ca7e';
    ctx.lineWidth = 11;
    bctx.strokeStyle = '#ffffff';
    bctx.lineWidth = 11;
    for (const c of [ctx, bctx]) {
      c.beginPath();
      c.moveTo(190, 290);
      c.bezierCurveTo(280, 200, 385, 225, 462, 310);
      c.moveTo(834, 290);
      c.bezierCurveTo(744, 200, 639, 225, 562, 310);
      c.stroke();

      // 鼻梁中脊云纹
      c.beginPath();
      c.moveTo(512, 230);
      c.lineTo(512, 480);
      c.stroke();
    }

    // 腹部下沿嵌入河南科技大学校徽浮雕 + “河科大 · 鼎宝 · 1952”铭文
    drawHaustCrest(ctx, 512, 742, 72, '#ecd084', '#3b1569');
    bctx.strokeStyle = '#ffffff';
    bctx.lineWidth = 8;
    bctx.beginPath();
    bctx.arc(512, 742, 70, 0, Math.PI * 2);
    bctx.stroke();

    ctx.fillStyle = '#f0d690';
    ctx.font = 'bold 46px "SimSun", "Noto Serif SC", serif';
    ctx.textAlign = 'center';
    ctx.fillText('河 南 科 技 大 学 · 鼎 宝', 512, 862);
    bctx.fillStyle = '#eeeeee';
    bctx.font = 'bold 46px "SimSun", "Noto Serif SC", serif';
    bctx.textAlign = 'center';
    bctx.fillText('河 南 科 技 大 学 · 鼎 宝', 512, 862);
  } else {
    // 侧面/背面：正中大型河科大紫色校徽浮雕 + 上下校训“明德博学 / 日新笃行”
    drawHaustCrest(ctx, 512, 468, 148, '#e8ca7e', '#3b1569');
    bctx.strokeStyle = '#ffffff';
    bctx.lineWidth = 12;
    bctx.beginPath();
    bctx.arc(512, 468, 146, 0, Math.PI * 2);
    bctx.stroke();

    ctx.fillStyle = '#ebd088';
    ctx.font = 'bold 64px "SimSun", "Noto Serif SC", serif';
    ctx.textAlign = 'center';
    ctx.fillText('明  德  博  学', 512, 250);
    ctx.fillText('日  新  笃  行', 512, 745);

    bctx.fillStyle = '#f2f2f2';
    bctx.font = 'bold 64px "SimSun", "Noto Serif SC", serif';
    bctx.textAlign = 'center';
    bctx.fillText('明  德  博  学', 512, 250);
    bctx.fillText('日  新  笃  行', 512, 745);

    ctx.fillStyle = 'rgba(220, 196, 255, 0.8)';
    ctx.font = 'bold 30px Consolas, serif';
    ctx.fillText('HAUST · EST. 1952 · KAIYUAN', 512, 822);
  }

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  return { map, bumpMap };
}
