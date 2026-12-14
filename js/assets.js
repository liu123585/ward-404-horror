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
  npc_1: './assets/models/npc/suit_clean2.glb',
  npc_2: './assets/models/npc/suit_clean2.glb',
  npc_3: './assets/models/npc/suit_clean2.glb',
  npc_4: './assets/models/npc/suit_clean2.glb'
};

export class AssetManager {
  constructor(renderer) {
    this.renderer = renderer;
    this.texLoader = new THREE.TextureLoader();
    this.gltfLoader = new GLTFLoader();
    this.materials = {};
    this.models = {};
    this.gltfRaw = {}; // 保存带 animations 的原始 gltf 数据
    this.maxAnisotropy = Math.min(2, renderer.capabilities.getMaxAnisotropy());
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
 * 生成做旧医院门牌与干涸血渍贴图（低饱和度写实质感）
 */
export function createSignMaterial(text, subText = '', bgColor = '#252f2c', textColor = '#dfd8c3') {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 176;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, 512, 176);

  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  for (let i = 0; i < 120; i++) {
    ctx.fillRect(Math.random() * 512, Math.random() * 176, Math.random() * 18, Math.random() * 5);
  }
  ctx.strokeStyle = 'rgba(220,210,190,0.42)';
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, 496, 160);

  ctx.fillStyle = textColor;
  ctx.font = 'bold 58px "Microsoft YaHei", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 256, subText ? 68 : 88);

  if (subText) {
    ctx.fillStyle = 'rgba(220, 214, 195, 0.78)';
    ctx.font = '24px Consolas, "Microsoft YaHei", monospace';
    ctx.fillText(subText, 256, 128);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.72, metalness: 0.15 });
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
 * 生成河南科技大学「鼎宝」商周青铜饕餮纹与“河科大·鼎宝”铭文贴图
 */
export function createBronzeDingTexture(isFace = false) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  // 古青铜底色（氧化铜绿 + 深青铜渐变）
  const bg = ctx.createLinearGradient(0, 0, 0, 512);
  bg.addColorStop(0, '#365446');
  bg.addColorStop(0.5, '#2b4338');
  bg.addColorStop(1, '#1f3028');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 512);

  // 岁月铜锈斑驳颗粒
  for (let i = 0; i < 650; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = 2 + Math.random() * 10;
    ctx.fillStyle =
      Math.random() < 0.5
        ? `rgba(82, 134, 108, ${0.08 + Math.random() * 0.14})`
        : `rgba(24, 34, 28, ${0.12 + Math.random() * 0.18})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // 商周回字云雷纹边框（暗金色浮雕感）
  ctx.strokeStyle = '#9c834c';
  ctx.lineWidth = 10;
  ctx.strokeRect(20, 20, 472, 472);
  ctx.lineWidth = 4;
  ctx.strokeRect(38, 38, 436, 436);

  // 上下回纹装饰带
  ctx.fillStyle = '#8b7442';
  for (let x = 52; x < 460; x += 36) {
    ctx.strokeRect(x, 52, 24, 24);
    ctx.strokeRect(x, 436, 24, 24);
  }

  if (isFace) {
    // 鼎宝正面：神秘饕餮眉纹 + 底部“河科大 · 1952”青铜铭文
    ctx.strokeStyle = '#b49758';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(96, 150);
    ctx.quadraticCurveTo(165, 112, 225, 165);
    ctx.moveTo(416, 150);
    ctx.quadraticCurveTo(347, 112, 287, 165);
    ctx.stroke();

    ctx.fillStyle = '#c5aa6c';
    ctx.font = 'bold 34px "SimSun", "Noto Serif SC", serif';
    ctx.textAlign = 'center';
    ctx.fillText('河 科 大 · 鼎 宝', 256, 405);
  } else {
    // 侧面/背面：青铜饕餮纹与校训暗刻“明德博学 日新笃行”
    ctx.fillStyle = 'rgba(182, 155, 96, 0.72)';
    ctx.font = 'bold 44px "SimSun", "Noto Serif SC", serif';
    ctx.textAlign = 'center';
    ctx.fillText('明 德 博 学', 256, 225);
    ctx.fillText('日 新 笃 行', 256, 305);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
