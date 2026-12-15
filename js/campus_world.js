import * as THREE from '../vendor/three.module.min.js';
import {
  createSignMaterial,
  createCampusGuideMaterial,
  createHaustBrickMaterial,
  createBlackboardMaterial
} from './assets.js';

export const WORLD_HALF = 68; // 136m × 136m 真实开阔开放式开元校区虚拟世界！
export const KEYPAD_CODE = '1952';

/**
 * 河南科技大学开元校区（洛龙区开元大道263号）1:1 真实方位开放地图坐标表
 * 坐标系：-Z 为正北（开元北大门），+Z 为正南（关林路方向），-X 为正西（工科/嘉园），+X 为正东（农医/菁园/乾园）
 */
export const CAMPUS_LANDMARKS = [
  { id: 'north_gate', name: '开元北大门', x: 0, z: -56, color: '#a855f7' },
  { id: 'ding_plaza', name: '大鼎广场', x: 0, z: -42, color: '#eab308' },
  { id: 'gongjiao', name: '公教1-5楼', x: -24, z: -26, color: '#ef4444' },
  { id: 'library', name: '开元图书馆', x: 0, z: -12, color: '#3b82f6' },
  { id: 'qinhu', name: '琴湖', x: 0, z: 10, color: '#06b6d4' },
  { id: 'gongke13', name: '工科1-3(材信土)', x: -34, z: 6, color: '#64748b' },
  { id: 'gongke46', name: '工科4-6(数化综)', x: -34, z: 32, color: '#64748b' },
  { id: 'wenke', name: '文科1-2楼·嘉园', x: -28, z: -48, color: '#ec4899' },
  { id: 'nongyi', name: '农医教', x: 30, z: -12, color: '#22c55e' },
  { id: 'jingyuan', name: '菁园·菁12蜜雪', x: 34, z: 14, color: '#f43f5e' },
  { id: 'qianyuan', name: '乾园·地下商街', x: 32, z: 40, color: '#f59e0b' },
  { id: 'museum404', name: '校史馆404', x: 26, z: -38, color: '#8b5cf6' }
];

export const NOTES_DATA = [
  {
    id: 'note_1',
    code: '河南科技大学 · 开元校区校园导览手记',
    date: '洛阳·开元大道263号',
    title: '欢迎云游河南科技大学开元校区',
    body:
      '欢迎来到【河南科技大学 · 开元校区（洛龙区开元大道263号）】3D 开放虚拟校园！\n\n' +
      '你可以沿着宽阔的开元中轴大道与日新路自由漫步：正北是开元北大门与大鼎广场，中央是宏伟的开元图书馆与波光粼粼的琴湖（可走上琴湖拱桥拍照！）；西侧是公教1-5楼、文科1-2楼（嘉园）与工科1-6号楼（材料/信息/土木/数统/化工）；东侧是校史馆、农医教、菁园（含菁12楼下蜜雪冰城、菁11菜鸟驿站）和乾园地下商业街。\n\n' +
      '校园寻宝与逃生玩法：\n' +
      '· 集齐 4 枚【校园总闸保险丝】前往西侧【工科4号楼配电处】合闸，再回【开元北大门】即可通关！\n' +
      '· 紫金【鼎宝】正在校园大道巡逻！按 [F] 关手电即可隐身避让，或按 [V] / 📷 举起【灵视闪光相机】致盲定身它 2.8 秒并一键存图发抖音！'
  },
  {
    id: 'note_2',
    code: '公教3楼 · 校史备忘（上）',
    date: '开元校区公教楼群',
    title: '校史馆 404 门禁密码（前两位）',
    body:
      '校史馆 404 紫金鼎宝厅的 4 位电子密码，正是河南科技大学的【建校年份】。\n\n' +
      '前两位已确认：【 1 9 】\n\n' +
      '去东侧【菁园 / 工科5号楼】找陈老师对上校歌文化暗号，即可解锁完整密码与校友体力加持！'
  },
  {
    id: 'note_3',
    code: '开元图书馆 · 校史年鉴摘录',
    date: '馆藏 380 万册',
    title: '校史馆 404 门禁密码（完整）',
    body:
      '校训：明德博学，日新笃行。\n' +
      '校徽色：河科大皇家紫。\n' +
      '学校肇始于【1952】年，校史馆 404 门禁完整密码为【 1952 】！'
  },
  {
    id: 'note_4',
    code: '校史馆 404 · 紫金鼎宝考据',
    date: '神都洛阳 · 河洛文化',
    title: '紫金鼎宝与洛阳十三朝古都',
    body:
      '洛阳是青铜器文化发祥地，开元校区大鼎广场与紫金鼎宝承载着河科大人扎根河洛、问鼎一流的精神。\n\n' +
      '拿上最后一枚保险丝去西侧【工科4号楼总闸】合闸，再冲回正北【开元北大门】吧！'
  }
];

// 生成精致真人五官面部贴图（彻底告别光秃秃的肉色圆球！）
function createAnimeRealisticFaceTexture(gender = 'M', glasses = false) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');

  // 温润肤色渐变
  const grad = ctx.createRadialGradient(128, 128, 20, 128, 128, 130);
  grad.addColorStop(0, '#f2cdb3');
  grad.addColorStop(1, '#ddb192');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // 柔和腮红
  ctx.fillStyle = gender === 'F' ? 'rgba(232, 125, 135, 0.22)' : 'rgba(200, 120, 105, 0.12)';
  ctx.beginPath();
  ctx.ellipse(82, 146, 20, 11, 0, 0, Math.PI * 2);
  ctx.ellipse(174, 146, 20, 11, 0, 0, Math.PI * 2);
  ctx.fill();

  // 眉毛
  ctx.strokeStyle = '#241c1a';
  ctx.lineWidth = gender === 'F' ? 4 : 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(74, 100);
  ctx.quadraticCurveTo(96, 92, 114, 100);
  ctx.moveTo(142, 100);
  ctx.quadraticCurveTo(160, 92, 182, 100);
  ctx.stroke();

  // 传神双眼（眼白 + 深褐瞳孔 + 高光点）
  for (const ex of [95, 161]) {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(ex, 120, 15, gender === 'F' ? 11 : 9, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#231815';
    ctx.beginPath();
    ctx.arc(ex, 120, 7.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ex - 2.5, 117, 2.5, 0, Math.PI * 2);
    ctx.fill();

    // 上眼线
    ctx.strokeStyle = '#1b1412';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(ex, 122, 15, Math.PI * 1.12, Math.PI * 1.88);
    ctx.stroke();
  }

  // 可选精致眼镜
  if (glasses) {
    ctx.strokeStyle = '#22242a';
    ctx.lineWidth = 3.5;
    ctx.strokeRect(72, 106, 46, 28);
    ctx.strokeRect(138, 106, 46, 28);
    ctx.beginPath();
    ctx.moveTo(118, 118);
    ctx.lineTo(138, 118);
    ctx.stroke();
  }

  // 鼻子阴影与微笑嘴唇
  ctx.strokeStyle = 'rgba(135, 86, 62, 0.55)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(128, 124);
  ctx.lineTo(125, 146);
  ctx.lineTo(133, 147);
  ctx.stroke();

  ctx.strokeStyle = gender === 'F' ? '#c25b68' : '#96564c';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(110, 169);
  ctx.quadraticCurveTo(128, 179, 146, 169);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// 生成 NPC 头顶清爽精致半透明悬浮名牌（一看就认出每位老师/同学！）
function createNameplateSprite(name, role) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d');

  ctx.fillStyle = 'rgba(28, 16, 48, 0.84)';
  ctx.beginPath();
  ctx.roundRect(16, 16, 480, 96, 20);
  ctx.fill();

  ctx.strokeStyle = 'rgba(232, 202, 126, 0.85)';
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.fillStyle = '#fef3c7';
  ctx.font = 'bold 34px "Microsoft YaHei", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(name, 256, 48);

  ctx.fillStyle = '#d8b4fe';
  ctx.font = '22px "Microsoft YaHei", sans-serif';
  ctx.fillText(role, 256, 86);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sp = new THREE.Sprite(mat);
  sp.scale.set(1.9, 0.48, 1);
  return sp;
}

export class CampusWorld {
  constructor(scene, assets) {
    this.scene = scene;
    this.assets = assets;
    this.walls = []; // { minX, maxX, minZ, maxZ } 室外建筑墙体与物理实体碰撞
    this.doors = []; // 保留兼容接口
    this.lockers = [];
    this.interactables = [];
    this.ceilingLights = [];
    this.cullableProps = [];
    this.npcEntities = [];
    this.stairRamps = [];
    this.upperWalkZones = [];
    this.cullTimer = 0;

    this.breakerBox = null;
    this.exitGate = null;
    this.exitIndicatorMat = null;

    this.buildBrightSkyAndGround();
    this.buildNorthGateAndDingPlaza();
    this.buildQinhuLakeAndBridge();
    this.buildWalkableCampusBuildings();
    this.buildCampusShopsAndDorms();
    this.buildInstancedTreesAndLamps();
    this.buildObjectivesAndRelics();
    this.buildDetailedCampusNPCs();
  }

  /**
   * 1. 通透明亮的洛阳傍晚蓝调晴空 + 140m 真实开放校园道路、绿茵草坪与人行道
   *    彻底告别漆黑压抑感，视野清晰通透如真实云游大学校园！
   */
  buildBrightSkyAndGround() {
    // 1. 电影级深夜校园夜空（深邃午夜蓝黑 + 微弱星光 + 压迫感夜雾，衬托高亮度暖黄路灯！）
    const skyCanvas = document.createElement('canvas');
    skyCanvas.width = 32;
    skyCanvas.height = 256;
    const sctx = skyCanvas.getContext('2d');
    const sg = sctx.createLinearGradient(0, 0, 0, 256);
    sg.addColorStop(0.0, '#050712');
    sg.addColorStop(0.55, '#0c1224');
    sg.addColorStop(0.85, '#191d36');
    sg.addColorStop(1.0, '#26233d');
    sctx.fillStyle = sg;
    sctx.fillRect(0, 0, 32, 256);
    const skyTex = new THREE.CanvasTexture(skyCanvas);
    skyTex.colorSpace = THREE.SRGBColorSpace;
    const skyDome = new THREE.Mesh(
      new THREE.SphereGeometry(140, 24, 16),
      new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false })
    );
    this.scene.add(skyDome);

    // 高悬午夜冷月
    const moon = new THREE.Mesh(
      new THREE.SphereGeometry(3.2, 20, 20),
      new THREE.MeshBasicMaterial({ color: 0xe6e0ff, fog: false })
    );
    moon.position.set(-28, 56, 35);
    this.scene.add(moon);

    // 真实深夜校园冷月环境底光（暗处有未知恐怖感，但绝非一片死黑，靠高亮度暖黄路灯照亮整条校园大道！）
    const hemi = new THREE.HemisphereLight(0x3a4d75, 0x161c22, 0.52);
    this.scene.add(hemi);

    const moonDir = new THREE.DirectionalLight(0x88a4d6, 0.38);
    moonDir.position.set(-28, 56, 35);
    this.scene.add(moonDir);

    // 整片校园绿茵草坪底面 (144m × 144m)
    const grassMat = new THREE.MeshStandardMaterial({ color: 0x3f6b47, roughness: 0.94, metalness: 0.02 });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(156, 156), grassMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.02;
    this.scene.add(ground);

    // 宽阔校园柏油主干道（南北开元中轴大道 + 东西日新路 + 环形校园路）
    const roadMat = new THREE.MeshStandardMaterial({ color: 0x3b4048, roughness: 0.86, metalness: 0.06 });
    const sidewalkMat = new THREE.MeshStandardMaterial({ color: 0xb4afa6, roughness: 0.88 });
    const lineMat = new THREE.MeshBasicMaterial({ color: 0xf0ead6 });

    const addRoad = (x, z, w, d) => {
      const sw = new THREE.Mesh(new THREE.PlaneGeometry(w + 2.4, d + 2.4), sidewalkMat);
      sw.rotation.x = -Math.PI / 2;
      sw.position.set(x, 0.005, z);
      const rd = new THREE.Mesh(new THREE.PlaneGeometry(w, d), roadMat);
      rd.rotation.x = -Math.PI / 2;
      rd.position.set(x, 0.015, z);
      this.scene.add(sw, rd);
    };

    // 南北开元中轴主干道（北大门 -> 大鼎广场 -> 图书馆 -> 琴湖 -> 南广场）
    addRoad(0, -34, 9.5, 44);
    addRoad(0, 36, 9.5, 36);
    // 东西主干道（日新路：西工科区 <-> 图书馆南侧 <-> 农医教/菁园）
    addRoad(0, -2, 86, 8.0);
    addRoad(0, 26, 86, 7.2);
    // 东西两条南北支路（串联公教/工科 与 校史馆/农医教/菁园/乾园）
    addRoad(-17, 4, 6.4, 96);
    addRoad(17, 4, 6.4, 96);

    // 道路虚线标线（InstancedMesh 合批）
    const dashGeo = new THREE.PlaneGeometry(0.24, 2.2);
    dashGeo.rotateX(-Math.PI / 2);
    const dashes = [];
    const dummy = new THREE.Object3D();
    for (let z = -52; z <= -18; z += 4.8) {
      dummy.position.set(0, 0.024, z);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      dashes.push(dummy.matrix.clone());
    }
    for (let x = -40; x <= 40; x += 5.2) {
      if (Math.abs(x) < 6) continue;
      dummy.position.set(x, 0.024, -2);
      dummy.rotation.set(0, Math.PI / 2, 0);
      dummy.updateMatrix();
      dashes.push(dummy.matrix.clone());
    }
    const imDash = new THREE.InstancedMesh(dashGeo, lineMat, dashes.length);
    dashes.forEach((m, i) => imDash.setMatrixAt(i, m));
    this.scene.add(imDash);

    // 校园四周红砖铁艺围墙（防止走出地图边界）
    const fenceMat = new THREE.MeshStandardMaterial({ color: 0x5c3632, roughness: 0.82 });
    const addBorderWall = (x, z, w, d) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, 2.6, d), fenceMat);
      m.position.set(x, 1.3, z);
      this.scene.add(m);
      this.walls.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2 });
    };
    addBorderWall(0, -WORLD_HALF, WORLD_HALF * 2, 1.2);
    addBorderWall(0, WORLD_HALF, WORLD_HALF * 2, 1.2);
    addBorderWall(-WORLD_HALF, 0, 1.2, WORLD_HALF * 2);
    addBorderWall(WORLD_HALF, 0, 1.2, WORLD_HALF * 2);
  }

  /**
   * 2. 正北「河南科技大学开元北大门（开元大道263号）」+ 宏伟「大鼎中心广场」
   */
  buildNorthGateAndDingPlaza() {
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0xd4cfc7, roughness: 0.68 });
    const purpleMat = new THREE.MeshStandardMaterial({ color: 0x4c1d95, roughness: 0.42, metalness: 0.35 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xd9b667, roughness: 0.3, metalness: 0.82 });

    // 开元北大门（正北 z = -58，同时也是安全区与最终通关出口！）
    const gate = new THREE.Group();
    gate.position.set(0, 0, -58);
    for (const sx of [-7.5, -3.8, 3.8, 7.5]) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(1.1, 7.2, 1.2), stoneMat);
      col.position.set(sx, 3.6, 0);
      gate.add(col);
      this.walls.push({ minX: sx - 0.65, maxX: sx + 0.65, minZ: -58.7, maxZ: -57.3 });
    }
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(17.6, 1.65, 1.5), stoneMat);
    lintel.position.set(0, 7.6, 0);
    gate.add(lintel);

    const gateTitle = new THREE.Mesh(
      new THREE.PlaneGeometry(11.5, 1.55),
      createSignMaterial('河南科技大学 · 开元校区', 'HENAN UNIVERSITY OF SCIENCE AND TECHNOLOGY · 开元大道263号', '#3b1569', '#fef3c7')
    );
    gateTitle.position.set(0, 7.6, 0.78);
    gate.add(gateTitle);

    // 出口通电指示灯柱与交互热区
    this.exitIndicatorMat = new THREE.MeshStandardMaterial({
      color: 0xcc2222,
      emissive: 0xcc2222,
      emissiveIntensity: 1.5
    });
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 12), this.exitIndicatorMat);
    lamp.position.set(0, 6.2, 0.8);
    gate.add(lamp);

    const exitHit = new THREE.Mesh(
      new THREE.BoxGeometry(7.2, 3.2, 1.6),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
    );
    exitHit.position.set(0, 1.6, 0.4);
    gate.add(exitHit);
    this.exitGate = {
      type: 'exit',
      x: 0,
      z: -57.5,
      getPrompt: (st) =>
        st.powerRestored
          ? '[E] 穿过【开元北大门】离开校区（通关！）'
          : '北大门智能闸门已断电锁死（需集齐 4 枚保险丝去工科4号楼合闸）'
    };
    exitHit.userData.interactable = this.exitGate;
    this.interactables.push(exitHit);
    this.scene.add(gate);

    // 大鼎中心广场（z = -42，圆形石材铺装 + 紫金大鼎雕塑 + 校训石碑）
    const plaza = new THREE.Mesh(
      new THREE.CylinderGeometry(8.8, 9.2, 0.08, 32),
      new THREE.MeshStandardMaterial({ color: 0xc2bdb5, roughness: 0.78 })
    );
    plaza.position.set(0, 0.04, -42);
    this.scene.add(plaza);

    const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 2.2, 1.1, 16), stoneMat);
    pedestal.position.set(0, 0.55, -42);
    const ding = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.55, 1.35), purpleMat);
    ding.position.set(0, 1.9, -42);
    const dingRim = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.18, 1.6), goldMat);
    dingRim.position.set(0, 2.72, -42);
    this.scene.add(pedestal, ding, dingRim);
    this.walls.push({ minX: -2.1, maxX: 2.1, minZ: -44.1, maxZ: -39.9 });

    // 校训景石碑（明德博学 · 日新笃行）
    const mottoBoard = new THREE.Mesh(
      new THREE.BoxGeometry(4.6, 1.9, 0.45),
      createSignMaterial('明 德 博 学 · 日 新 笃 行', '河南科技大学校训 · 始建于 1952 年', '#3b1569', '#fde68a')
    );
    mottoBoard.position.set(0, 1.1, -35.5);
    this.scene.add(mottoBoard);
    this.walls.push({ minX: -2.4, maxX: 2.4, minZ: -35.8, maxZ: -35.2 });
  }

  /**
   * 3. 中央标志性景观「琴湖」+ 可步行湖心汉白玉拱桥（云游河科大必打卡机位！）
   */
  buildQinhuLakeAndBridge() {
    const lakeW = 24;
    const lakeD = 16;
    const cx = 0;
    const cz = 11;

    // 湛蓝清透泛波湖面
    const water = new THREE.Mesh(
      new THREE.PlaneGeometry(lakeW, lakeD),
      new THREE.MeshStandardMaterial({
        color: 0x266c9c,
        emissive: 0x10334d,
        emissiveIntensity: 0.45,
        roughness: 0.12,
        metalness: 0.65
      })
    );
    water.rotation.x = -Math.PI / 2;
    water.position.set(cx, 0.04, cz);
    this.scene.add(water);

    // 湖岸石材护堤（东西两侧设为碰撞防止掉水里，中间留出 4.4m 宽拱桥通道可直接走过湖面！）
    const bankMat = new THREE.MeshStandardMaterial({ color: 0xbcb7ae, roughness: 0.72 });
    const addBank = (x, z, w, d) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.35, d), bankMat);
      m.position.set(x, 0.175, z);
      this.scene.add(m);
    };
    addBank(cx, cz - lakeD / 2, lakeW + 0.8, 0.6);
    addBank(cx, cz + lakeD / 2, lakeW + 0.8, 0.6);
    addBank(cx - lakeW / 2, cz, 0.6, lakeD);
    addBank(cx + lakeW / 2, cz, 0.6, lakeD);

    // 湖面左右两侧水域碰撞（中间 x in [-2.2, 2.2] 为可步行拱桥！）
    this.walls.push({ minX: cx - lakeW / 2, maxX: -2.2, minZ: cz - lakeD / 2, maxZ: cz + lakeD / 2 });
    this.walls.push({ minX: 2.2, maxX: cx + lakeW / 2, minZ: cz - lakeD / 2, maxZ: cz + lakeD / 2 });

    // 横跨琴湖的汉白玉景观桥（可自由走上桥拍琴湖与图书馆全景！）
    const bridgeDeck = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.24, lakeD + 1.4), bankMat);
    bridgeDeck.position.set(0, 0.16, cz);
    this.scene.add(bridgeDeck);
    for (const sx of [-2.05, 2.05]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.92, lakeD + 1.2), bankMat);
      rail.position.set(sx, 0.68, cz);
      this.scene.add(rail);
    }

    // 琴湖石牌
    const lakeSign = new THREE.Mesh(
      new THREE.PlaneGeometry(2.6, 0.85),
      createSignMaterial('琴 湖 · QINHU LAKE', '河南科技大学开元校区核心水系景观', '#1e3a5f', '#f0f9ff')
    );
    lakeSign.position.set(4.5, 1.35, cz - lakeD / 2 - 0.5);
    this.scene.add(lakeSign);
  }

  /**
   * 4. 1:1 真实方位与外立面复刻：独栋可走进探索的开元校区教学楼、图书馆与宿舍楼群！
   *    每一栋楼大门敞开，玩家可以直接走进去参观真实室内教室黑板、书架、实验室或宿舍床铺！
   */
  buildWalkableCampusBuildings() {
    const redBrickMat = createHaustBrickMaterial('#8c3d35', '#cfc9bf', 5, 4);
    const greyStoneMat = createHaustBrickMaterial('#9aa0a8', '#d0d3d8', 4, 4);
    const whiteTrimMat = new THREE.MeshStandardMaterial({ color: 0xdad6ce, roughness: 0.65 });
    const innerFloorMat = new THREE.MeshStandardMaterial({ color: 0xc2beb6, roughness: 0.72 });
    const libGlassMat = new THREE.MeshStandardMaterial({
      color: 0x3b72a8,
      emissive: 0x163252,
      emissiveIntensity: 0.35,
      roughness: 0.15,
      metalness: 0.72
    });
    const winLitMat = new THREE.MeshBasicMaterial({ color: 0xfff0c2 });
    const deskMat = new THREE.MeshStandardMaterial({ color: 0x805a3b, roughness: 0.7 });

    const buildings = [
      {
        id: 'library', name: '开元图书馆（中心主馆）', sub: '6.9万㎡ · 馆藏380万册 · 洛阳市科技图书馆',
        x: 0, z: -15, w: 18, d: 13, floors: 6, style: 'library', doorSide: 'S',
        boardTitle: '河南科技大学图书馆 · 中心主馆一楼大厅',
        boardLines: ['· 建筑面积 6.9 万㎡ · 全国高校单体面积前列', '· 加挂「洛阳市科技图书馆」牌子', '· 校训：明德博学，日新笃行（1952）']
      },
      {
        id: 'gongjiao', name: '公教 1~5 号楼', sub: '公共基础课教学楼群 · 阶梯教室 & 空中连廊',
        x: -32, z: -22, w: 18, d: 14, floors: 5, style: 'brick', doorSide: 'E',
        boardTitle: '《高等数学》· 开元校区公教2楼201多媒体教室',
        boardLines: ['· 洛必达法则：lim f(x)/g(x) = lim f\'(x)/g\'(x)', '· 公教1-5楼通过空中连廊相互串联', '· 课间 10 分钟赶课必经之路！']
      },
      {
        id: 'wenke', name: '文科 1~2 号楼 · 嘉园', sub: '人文 / 经管 / 法学 / 外语学院 · 毗邻小北门',
        x: -32, z: -46, w: 16, d: 12, floors: 4, style: 'brick', doorSide: 'E',
        boardTitle: '开元校区 · 文科1-2号楼 & 嘉园生活区',
        boardLines: ['· 嘉园毗邻小北门，以文科/经管/法学专业为主', '· 宿舍配有独立阳台、空调与独卫', '· 嘉园12号楼下设有快递收发中心']
      },
      {
        id: 'gongke13', name: '工科 1~3 号楼', sub: '工科1材料 · 工科2信息/AI · 工科3土木建筑',
        x: -34, z: 8, w: 18, d: 14, floors: 5, style: 'stone', doorSide: 'E',
        boardTitle: '开元校区工科1-3号楼真实学院分布',
        boardLines: ['· 工科1号楼：材料科学与工程学院（国重实验室）', '· 工科2号楼：信息工程学院 / 人工智能学院', '· 工科3号楼：土木建筑学院（力学实验中心）']
      },
      {
        id: 'gongke46', name: '工科 4~6 号楼', sub: '工科4数学统计 · 工科5化学化工 · 工科6综合',
        x: -34, z: 36, w: 18, d: 14, floors: 5, style: 'stone', doorSide: 'E',
        boardTitle: '开元校区工科4-6号楼真实学院分布',
        boardLines: ['· 工科4号楼：数学与统计学院（206报告厅）', '· 工科5号楼：化学化工学院（112报告厅）', '· 工科6号楼：综合教学楼 · 校园总配电闸在此！']
      },
      {
        id: 'museum404', name: '校史馆 404 · 紫金鼎宝厅', sub: '河南科技大学 1952 校史馆 · 建校密码 1952',
        x: 32, z: -38, w: 14, d: 12, floors: 4, style: 'brick', doorSide: 'W',
        boardTitle: '河南科技大学校史馆 · 1952—至今',
        boardLines: ['· 肇始于 1952 年北京机械工业学校 -> 洛阳工学院', '· 2002 年洛阳工学院/医专/农专合并组建河科大', '· 紫金鼎宝守护着整座开元校区！']
      },
      {
        id: 'nongyi', name: '农医教（农医实验楼）', sub: '医学院 / 护理 / 农学院 / 林学院 / 动科院',
        x: 34, z: -12, w: 18, d: 14, floors: 4, style: 'brick', doorSide: 'W',
        boardTitle: '开元校区 · 农医教教学科研组团',
        boardLines: ['· 医学、护理、农学、林学、动物科技专业核心区', '· 毗邻菁园生活区（菁12蜜雪冰城就在南边！）', '· 严格区分开元校区与西苑老校区！']
      }
    ];

    const winGeo = new THREE.PlaneGeometry(1.5, 1.6);
    const winMatrices = [];
    const dummy = new THREE.Object3D();

    buildings.forEach((b) => {
      const mat = b.style === 'brick' ? redBrickMat : greyStoneMat;
      const floorH = 3.4;
      const totalH = b.floors * floorH;
      const wallT = 0.45;
      const doorW = 4.2;

      // 一楼内部明亮地砖（可直接走进每一栋楼！）
      const floor = new THREE.Mesh(new THREE.PlaneGeometry(b.w - 0.6, b.d - 0.6), innerFloorMat);
      floor.rotation.x = -Math.PI / 2;
      floor.position.set(b.x, 0.03, b.z);
      this.scene.add(floor);

      // 一楼四面墙（在 doorSide 留出宽敞 4.2m 敞开大门让玩家自由进出！）
      const addWallSeg = (wx, wz, ww, wd, h = floorH, y0 = 0) => {
        const m = new THREE.Mesh(new THREE.BoxGeometry(ww, h, wd), mat);
        m.position.set(wx, y0 + h / 2, wz);
        this.scene.add(m);
        if (y0 === 0) {
          this.walls.push({ minX: wx - ww / 2, maxX: wx + ww / 2, minZ: wz - wd / 2, maxZ: wz + wd / 2 });
        }
      };

      // 北墙 / 南墙
      if (b.doorSide === 'S') {
        addWallSeg(b.x, b.z - b.d / 2, b.w, wallT);
        const sideW = (b.w - doorW) / 2;
        addWallSeg(b.x - (doorW + sideW) / 2, b.z + b.d / 2, sideW, wallT);
        addWallSeg(b.x + (doorW + sideW) / 2, b.z + b.d / 2, sideW, wallT);
      } else {
        addWallSeg(b.x, b.z - b.d / 2, b.w, wallT);
        addWallSeg(b.x, b.z + b.d / 2, b.w, wallT);
      }

      // 西墙 / 东墙
      if (b.doorSide === 'E') {
        addWallSeg(b.x - b.w / 2, b.z, wallT, b.d);
        const sideD = (b.d - doorW) / 2;
        addWallSeg(b.x + b.w / 2, b.z - (doorW + sideD) / 2, wallT, sideD);
        addWallSeg(b.x + b.w / 2, b.z + (doorW + sideD) / 2, wallT, sideD);
      } else if (b.doorSide === 'W') {
        addWallSeg(b.x + b.w / 2, b.z, wallT, b.d);
        const sideD = (b.d - doorW) / 2;
        addWallSeg(b.x - b.w / 2, b.z - (doorW + sideD) / 2, wallT, sideD);
        addWallSeg(b.x - b.w / 2, b.z + (doorW + sideD) / 2, wallT, sideD);
      } else {
        addWallSeg(b.x - b.w / 2, b.z, wallT, b.d);
        addWallSeg(b.x + b.w / 2, b.z, wallT, b.d);
      }

      // 2 楼至顶层宏伟建筑主体 + 灰白石材腰线
      const upperH = totalH - floorH;
      const upperBox = new THREE.Mesh(new THREE.BoxGeometry(b.w, upperH, b.d), mat);
      upperBox.position.set(b.x, floorH + upperH / 2, b.z);
      this.scene.add(upperBox);

      for (let f = 1; f <= b.floors; f++) {
        const belt = new THREE.Mesh(new THREE.BoxGeometry(b.w + 0.4, 0.24, b.d + 0.4), whiteTrimMat);
        belt.position.set(b.x, f * floorH, b.z);
        this.scene.add(belt);
      }

      // 图书馆大面积现代蓝色玻璃幕墙
      if (b.style === 'library') {
        const glass = new THREE.Mesh(new THREE.PlaneGeometry(b.w * 0.78, upperH * 0.85), libGlassMat);
        glass.position.set(b.x, floorH + upperH / 2, b.z + b.d / 2 + 0.08);
        this.scene.add(glass);
      }

      // 门楣 + 楼顶双招牌（大字清晰锐利！）
      const signMat = createSignMaterial(b.name, b.sub, '#3b1569', '#fef3c7');
      const doorSign = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 1.35), signMat);
      const roofSign = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 2.0), signMat);
      if (b.doorSide === 'S') {
        doorSign.position.set(b.x, 3.55, b.z + b.d / 2 + 0.26);
        roofSign.position.set(b.x, totalH - 1.3, b.z + b.d / 2 + 0.28);
      } else if (b.doorSide === 'E') {
        doorSign.position.set(b.x + b.w / 2 + 0.26, 3.55, b.z);
        doorSign.rotation.y = Math.PI / 2;
        roofSign.position.set(b.x + b.w / 2 + 0.28, totalH - 1.3, b.z);
        roofSign.rotation.y = Math.PI / 2;
      } else {
        doorSign.position.set(b.x - b.w / 2 - 0.26, 3.55, b.z);
        doorSign.rotation.y = -Math.PI / 2;
        roofSign.position.set(b.x - b.w / 2 - 0.28, totalH - 1.3, b.z);
        roofSign.rotation.y = -Math.PI / 2;
      }
      this.scene.add(doorSign, roofSign);

      // 室内正面超大墨绿黑板 + 整齐课桌（玩家走进每栋楼都能看到真实教室！）
      const bb = new THREE.Mesh(
        new THREE.PlaneGeometry(5.2, 1.9),
        createBlackboardMaterial(b.boardTitle, b.boardLines)
      );
      bb.position.set(b.x, 1.95, b.z - b.d / 2 + 0.35);
      this.scene.add(bb);

      for (let r = 0; r < 2; r++) {
        for (let c = -1; c <= 1; c++) {
          const desk = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.76, 0.6), deskMat);
          desk.position.set(b.x + c * 2.4, 0.38, b.z - 1.2 + r * 2.3);
          this.scene.add(desk);
        }
      }

      // 收集高层亮灯窗户矩阵（InstancedMesh 统一绘制）
      for (let f = 1; f < b.floors; f++) {
        const wy = f * floorH + 1.7;
        for (let i = -2; i <= 2; i++) {
          if (b.doorSide === 'S') {
            dummy.position.set(b.x + i * 3.0, wy, b.z + b.d / 2 + 0.12);
            dummy.rotation.set(0, 0, 0);
          } else {
            const s = b.doorSide === 'E' ? 1 : -1;
            dummy.position.set(b.x + s * (b.w / 2 + 0.12), wy, b.z + i * 2.4);
            dummy.rotation.set(0, s > 0 ? Math.PI / 2 : -Math.PI / 2, 0);
          }
          dummy.updateMatrix();
          if ((f + i) % 2 === 0) winMatrices.push(dummy.matrix.clone());
        }
      }
    });

    if (winMatrices.length > 0) {
      const imWin = new THREE.InstancedMesh(winGeo, winLitMat, winMatrices.length);
      winMatrices.forEach((m, i) => imWin.setMatrixAt(i, m));
      this.scene.add(imWin);
    }
  }

  /**
   * 5. 东侧生活区真实复刻：
   *    - 菁园12号楼（楼下实景「蜜雪冰城」红白小店，按 E 喝冰鲜柠檬水回满体力！）
   *    - 菁11菜鸟驿站 + 乾园地下商业街
   *    - 可走进去参观的「菁园四人间（上床下桌+阳台）」与「乾园六人间（上下铺+阳台）」真实宿舍楼！
   */
  buildCampusShopsAndDorms() {
    const redBrick = createHaustBrickMaterial('#91453c', '#d4cec4', 4, 4);
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf6f4f0, roughness: 0.55 });
    const mxRedMat = new THREE.MeshStandardMaterial({ color: 0xd9232e, roughness: 0.42 });
    const frameMat = new THREE.MeshStandardMaterial({ color: 0xd8d5d0, metalness: 0.4, roughness: 0.45 });
    const woodMat = new THREE.MeshStandardMaterial({ color: 0xb58d62, roughness: 0.72 });
    const quiltBlue = new THREE.MeshStandardMaterial({ color: 0x3b78b5, roughness: 0.85 });
    const quiltPink = new THREE.MeshStandardMaterial({ color: 0xb85a8a, roughness: 0.85 });
    const floorMat = new THREE.MeshStandardMaterial({ color: 0xc9c5be, roughness: 0.75 });

    // === A. 菁园12号楼（含楼下「蜜雪冰城」+ 可进入的四人间上床下桌样板宿舍！） ===
    const jx = 34;
    const jz = 14;
    const dormFloor1 = new THREE.Mesh(new THREE.PlaneGeometry(14, 12), floorMat);
    dormFloor1.rotation.x = -Math.PI / 2;
    dormFloor1.position.set(jx, 0.03, jz);
    this.scene.add(dormFloor1);

    // 菁12上层 6 层宿舍大楼（实高 19.5m）
    const jUpper = new THREE.Mesh(new THREE.BoxGeometry(14, 16.5, 12), redBrick);
    jUpper.position.set(jx, 3.4 + 8.25, jz);
    this.scene.add(jUpper);

    const jSign = new THREE.Mesh(
      new THREE.PlaneGeometry(6.8, 1.9),
      createSignMaterial('菁园 12 号楼 · 四人间(上床下桌)', '楼下：蜜雪冰城 · 旁：菁11菜鸟驿站', '#4c1d95', '#fef3c7')
    );
    jSign.position.set(jx - 7.15, 16.5, jz);
    jSign.rotation.y = -Math.PI / 2;
    this.scene.add(jSign);

    // 菁12楼下「蜜雪冰城」红白发光小店（紧邻东主干道 x = 25.5, z = 14）
    const shop = new THREE.Group();
    shop.position.set(25.2, 0, 14);
    shop.rotation.y = -Math.PI / 2;
    const counter = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.08, 1.2), whiteMat);
    counter.position.set(0, 0.54, 0);
    const awning = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.95, 1.45), mxRedMat);
    awning.position.set(0, 2.8, 0.12);
    const mxSign = new THREE.Mesh(
      new THREE.PlaneGeometry(4.5, 0.85),
      createSignMaterial('蜜雪冰城 · 河科大菁12楼下店', '冰鲜柠檬水¥4 · 摩天脆脆¥3 [E 买一杯回满体力]', '#d9232e', '#ffffff')
    );
    mxSign.position.set(0, 2.8, 0.86);
    shop.add(counter, awning, mxSign);

    const mxHit = new THREE.Mesh(
      new THREE.BoxGeometry(4.5, 2.6, 1.8),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
    );
    mxHit.position.set(0, 1.3, 0.2);
    shop.add(mxHit);
    mxHit.userData.interactable = {
      type: 'mixue',
      getPrompt: () => '[E] 在【菁12楼下·蜜雪冰城】喝杯冰鲜柠檬水（瞬间回满体力！）'
    };
    this.interactables.push(mxHit);
    this.scene.add(shop);

    // 菁12一楼开放式「四人间 · 上床下桌 + 独立阳台」样板间
    const buildUpperBedDesk = (x, z, qMat) => {
      const u = new THREE.Group();
      u.position.set(x, 0, z);
      for (const sx of [-0.9, 0.9]) {
        for (const sz of [-0.45, 0.45]) {
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.05, 0.06), frameMat);
          post.position.set(sx, 1.025, sz);
          u.add(post);
        }
      }
      const bed = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.08, 0.94), woodMat);
      bed.position.set(0, 1.68, 0);
      const quilt = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.14, 0.82), qMat);
      quilt.position.set(-0.1, 1.79, 0);
      const desk = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.05, 0.65), woodMat);
      desk.position.set(-0.28, 0.76, -0.1);
      const wardrobe = new THREE.Mesh(new THREE.BoxGeometry(0.54, 1.64, 0.68), woodMat);
      wardrobe.position.set(0.62, 0.82, -0.1);
      u.add(bed, quilt, desk, wardrobe);
      this.scene.add(u);
    };
    buildUpperBedDesk(jx - 2.0, jz - 2.2, quiltBlue);
    buildUpperBedDesk(jx + 2.0, jz - 2.2, quiltPink);
    const d4Label = new THREE.Mesh(
      new THREE.PlaneGeometry(4.2, 1.1),
      createSignMaterial('菁园四人间 · 上床下桌', '独立书桌衣柜 + 独立阳台 + 空调独卫', '#3b1569', '#fef3c7')
    );
    d4Label.position.set(jx, 2.6, jz - 4.2);
    this.scene.add(d4Label);

    // === B. 乾园宿舍区 + 乾园地下商业街 + 可进入的「六人间 · 经典上下铺」样板间 ===
    const qx = 34;
    const qz = 40;
    const dormFloor2 = new THREE.Mesh(new THREE.PlaneGeometry(14, 12), floorMat);
    dormFloor2.rotation.x = -Math.PI / 2;
    dormFloor2.position.set(qx, 0.03, qz);
    this.scene.add(dormFloor2);

    const qUpper = new THREE.Mesh(new THREE.BoxGeometry(14, 16.5, 12), redBrick);
    qUpper.position.set(qx, 3.4 + 8.25, qz);
    this.scene.add(qUpper);

    const qSign = new THREE.Mesh(
      new THREE.PlaneGeometry(6.8, 1.9),
      createSignMaterial('乾园宿舍区 · 地下商业街', '六人间上下铺/四人间 · 乾园浴池 · 牛肉汤', '#5b21b6', '#fef3c7')
    );
    qSign.position.set(qx - 7.15, 16.5, qz);
    qSign.rotation.y = -Math.PI / 2;
    this.scene.add(qSign);

    const buildBunkBed = (x, z, qMat) => {
      const u = new THREE.Group();
      u.position.set(x, 0, z);
      for (const sx of [-0.9, 0.9]) {
        for (const sz of [-0.45, 0.45]) {
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.0, 0.06), frameMat);
          post.position.set(sx, 1.0, sz);
          u.add(post);
        }
      }
      for (const by of [0.46, 1.56]) {
        const bed = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.08, 0.94), woodMat);
        bed.position.set(0, by, 0);
        const quilt = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.14, 0.82), qMat);
        quilt.position.set(-0.1, by + 0.11, 0);
        u.add(bed, quilt);
      }
      this.scene.add(u);
    };
    buildBunkBed(qx - 2.0, qz - 2.2, quiltBlue);
    buildBunkBed(qx + 2.0, qz - 2.2, quiltPink);
    const d6Label = new THREE.Mesh(
      new THREE.PlaneGeometry(4.2, 1.1),
      createSignMaterial('乾园六人间 · 经典上下铺', '上下双层床 + 阳台空调 + 地下商街超近', '#4c1d95', '#fef3c7')
    );
    d6Label.position.set(qx, 2.6, qz - 4.2);
    this.scene.add(d6Label);

    // 菁11 菜鸟驿站独立小亭
    const postSign = new THREE.Mesh(
      new THREE.PlaneGeometry(3.4, 1.05),
      createSignMaterial('菁11楼下 · 菜鸟驿站', '河科大菁园快递收发中心', '#1d4ed8', '#ffffff')
    );
    postSign.position.set(25.2, 2.2, 22);
    postSign.rotation.y = -Math.PI / 2;
    this.scene.add(postSign);
  }

  /**
   * 6. 借鉴《网页版罪恶都市》InstancedMesh 批量合批：48 棵法桐垂柳 + 32 盏校园路灯（仅 4 个 Draw Call！）
   */
  buildInstancedTreesAndLamps() {
    const dummy = new THREE.Object3D();
    const treePts = [];
    for (let z = -50; z <= 50; z += 11) {
      if (Math.abs(z - 11) < 9 || Math.abs(z + 2) < 5) continue;
      treePts.push([-7.5, z], [7.5, z]);
    }
    for (let x = -46; x <= 46; x += 11) {
      if (Math.abs(x) < 12) continue;
      treePts.push([x, -7.2], [x, 3.2], [x, 21], [x, 31]);
    }

    const trunkGeo = new THREE.CylinderGeometry(0.16, 0.24, 3.2, 7);
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4d3a2c, roughness: 0.92 });
    const crownGeo = new THREE.DodecahedronGeometry(1.75, 1);
    const crownMat = new THREE.MeshStandardMaterial({ color: 0x2d5e3b, roughness: 0.86 });

    const imTrunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treePts.length);
    const imCrowns = new THREE.InstancedMesh(crownGeo, crownMat, treePts.length);
    treePts.forEach(([x, z], i) => {
      dummy.position.set(x, 1.6, z);
      dummy.rotation.set(0, i * 0.6, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      imTrunks.setMatrixAt(i, dummy.matrix);

      dummy.position.set(x, 4.1, z);
      dummy.scale.set(1.1, 1.25, 1.1);
      dummy.updateMatrix();
      imCrowns.setMatrixAt(i, dummy.matrix);
    });
    this.scene.add(imTrunks, imCrowns);

    // 校园暖黄高杆路灯（带真实高亮度 PointLight 照明 + 地面暖光光晕，像真实半夜走在河科大校园！）
    const lampPts = [];
    for (let z = -50; z <= 46; z += 14) {
      lampPts.push([-6.2, z], [6.2, z], [-21.5, z], [21.5, z]);
    }
    const poleGeo = new THREE.CylinderGeometry(0.06, 0.09, 5.2, 8);
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x353945, metalness: 0.55, roughness: 0.45 });
    const bulbGeo = new THREE.SphereGeometry(0.28, 10, 10);
    const bulbMat = new THREE.MeshBasicMaterial({ color: 0xfff0b8 });

    // 地面暖黄路灯光晕贴片（让远处每一盏路灯都显得超级明亮真实！）
    const glowCanvas = document.createElement('canvas');
    glowCanvas.width = 128;
    glowCanvas.height = 128;
    const gctx = glowCanvas.getContext('2d');
    const gg = gctx.createRadialGradient(64, 64, 4, 64, 64, 62);
    gg.addColorStop(0, 'rgba(255, 224, 150, 0.46)');
    gg.addColorStop(0.5, 'rgba(255, 200, 110, 0.16)');
    gg.addColorStop(1, 'rgba(255, 190, 90, 0)');
    gctx.fillStyle = gg;
    gctx.fillRect(0, 0, 128, 128);
    const glowGeo = new THREE.PlaneGeometry(7.2, 7.2);
    glowGeo.rotateX(-Math.PI / 2);
    const glowMat = new THREE.MeshBasicMaterial({
      map: new THREE.CanvasTexture(glowCanvas),
      transparent: true,
      depthWrite: false
    });

    const imPoles = new THREE.InstancedMesh(poleGeo, poleMat, lampPts.length);
    const imBulbs = new THREE.InstancedMesh(bulbGeo, bulbMat, lampPts.length);
    const imGlows = new THREE.InstancedMesh(glowGeo, glowMat, lampPts.length);
    lampPts.forEach(([x, z], i) => {
      dummy.position.set(x, 2.6, z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      imPoles.setMatrixAt(i, dummy.matrix);

      dummy.position.set(x, 5.3, z);
      dummy.updateMatrix();
      imBulbs.setMatrixAt(i, dummy.matrix);

      dummy.position.set(x, 0.035, z);
      dummy.updateMatrix();
      imGlows.setMatrixAt(i, dummy.matrix);
    });
    this.scene.add(imPoles, imBulbs, imGlows);

    // 关键校园地标与主干道真实高亮度暖黄 PointLight 路灯池（动态激活离玩家最近的 6 盏，极亮且稳帧！）
    const realLightSpots = [
      [0, -52], [0, -40], [0, -24], [0, -6], [0, 11], [0, 26],
      [-20, -44], [-20, -22], [-20, 8], [-20, 34],
      [20, -38], [20, -12], [20, 14], [20, 38],
      [-32, -22], [-32, 8], [-32, 36], [32, -12], [32, 14], [32, 40]
    ];
    realLightSpots.forEach(([lx, lz]) => {
      const pl = new THREE.PointLight(0xffdca0, 42, 24, 1.35);
      pl.position.set(lx, 5.1, lz);
      pl.visible = false;
      this.scene.add(pl);
      this.ceilingLights.push({
        light: pl,
        x: lx,
        z: lz,
        baseColor: new THREE.Color(0xffdca0),
        baseIntensity: 42
      });
    });
  }

  /**
   * 7. 放置 4 枚校园总闸保险丝、4 枚洛阳河洛印记、校园导览牌与工科4号楼总电闸箱
   */
  buildObjectivesAndRelics() {
    const pedMat = new THREE.MeshStandardMaterial({ color: 0x4b1d7a, roughness: 0.45, metalness: 0.35 });
    const addPedestal = (x, z) => {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.85, 0.75), pedMat);
      p.position.set(x, 0.425, z);
      this.scene.add(p);
      return 0.85;
    };

    // 导览笔记 #1（北大门大鼎广场旁，开局抬头可见！）
    const n1Y = addPedestal(-4.2, -48);
    const paper = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.02, 0.42),
      new THREE.MeshStandardMaterial({ color: 0xf4ecd8, emissive: 0x4a3e28, emissiveIntensity: 0.4 })
    );
    paper.position.set(-4.2, n1Y + 0.02, -48);
    this.scene.add(paper);
    paper.userData.interactable = {
      type: 'note',
      noteData: NOTES_DATA[0],
      getPrompt: () => '[E] 阅读《河南科技大学开元校区导览手记》'
    };
    this.interactables.push(paper);

    // 4 枚校园总闸保险丝（分布在公教、工科1-3、图书馆、校史馆404，自由探索收集！）
    const fuseSpots = [
      { id: 'fuse_1', label: '公教楼保险丝 #1', x: -30, z: -22 },
      { id: 'fuse_2', label: '工科1-3保险丝 #2', x: -32, z: 8 },
      { id: 'fuse_3', label: '开元图书馆保险丝 #3', x: 0, z: -15 },
      { id: 'fuse_4', label: '校史馆404保险丝 #4', x: 30, z: -38 }
    ];
    fuseSpots.forEach((f) => {
      const topY = addPedestal(f.x, f.z);
      const grp = new THREE.Group();
      grp.position.set(f.x, topY + 0.12, f.z);
      const body = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.08, 0.34, 14),
        new THREE.MeshStandardMaterial({ color: 0xf5c542, emissive: 0x996515, emissiveIntensity: 1.0, metalness: 0.7 })
      );
      body.rotation.z = Math.PI / 2;
      grp.add(body);
      this.scene.add(grp);
      body.userData.interactable = {
        type: 'fuse',
        id: f.id,
        label: f.label,
        group: grp,
        collected: false,
        getPrompt: () => `[E] 拾取【${f.label}】`
      };
      this.interactables.push(body);
    });

    // 4 枚「神都洛阳 · 河洛印记」地标彩蛋（收集永久加速！）
    const relics = [
      { id: 'relic_longmen', label: '洛阳印记 · 龙门石窟', desc: '伊阙石刻千年，卢舍那大佛守望神都！', x: 4.5, z: -42, color: 0xf59e0b },
      { id: 'relic_peony', label: '洛阳印记 · 国色牡丹', desc: '唯有牡丹真国色，花开时节动京城！', x: -28, z: -46, color: 0xec4899 },
      { id: 'relic_yingtian', label: '洛阳印记 · 隋唐应天门', desc: '万国来朝的隋唐盛世气象！', x: 0, z: 11, color: 0xa855f7 },
      { id: 'relic_soup', label: '洛阳印记 · 洛阳牛肉汤', desc: '乾园干饭人的灵魂早饭燃料！', x: 26, z: 40, color: 0x38bdf8 }
    ];
    relics.forEach((r) => {
      const grp = new THREE.Group();
      grp.position.set(r.x, 1.15, r.z);
      const gem = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.22, 0),
        new THREE.MeshStandardMaterial({ color: r.color, emissive: r.color, emissiveIntensity: 0.85, roughness: 0.2 })
      );
      const hit = new THREE.Mesh(
        new THREE.BoxGeometry(0.6, 0.7, 0.6),
        new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
      );
      grp.add(gem, hit);
      this.scene.add(grp);
      hit.userData.interactable = {
        type: 'relic',
        id: r.id,
        label: r.label,
        desc: r.desc,
        group: grp,
        collected: false,
        getPrompt: () => `[E] 收集【${r.label}】`
      };
      this.interactables.push(hit);
    });

    // 工科4号楼总配电闸箱（x = -23.5, z = 36）
    const boxGrp = new THREE.Group();
    boxGrp.position.set(-23.5, 0, 36);
    const boxBody = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 1.8, 0.65),
      new THREE.MeshStandardMaterial({ color: 0x3b424c, metalness: 0.6, roughness: 0.45 })
    );
    boxBody.position.y = 0.9;
    const lampMat = new THREE.MeshStandardMaterial({ color: 0xcc2222, emissive: 0xcc2222, emissiveIntensity: 1.4 });
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), lampMat);
    lamp.position.set(0, 1.95, 0.25);
    const bSign = new THREE.Mesh(
      new THREE.PlaneGeometry(1.5, 0.52),
      createSignMaterial('校园总配电闸', '集齐4枚保险丝合闸', '#4c1d95', '#fef3c7')
    );
    bSign.position.set(0, 2.38, 0.2);
    boxGrp.add(boxBody, lamp, bSign);
    this.scene.add(boxGrp);

    this.breakerBox = {
      type: 'breaker',
      x: -23.5,
      z: 36,
      activated: false,
      lampMat,
      getPrompt: (st) =>
        this.breakerBox.activated
          ? '开元校区总闸已通电！快回正北【开元北大门】！'
          : st.fuses >= 4
            ? '[E] 装入 4 枚保险丝并合闸通电！'
            : `总配电箱缺少保险丝（当前 ${st.fuses}/4）`
    };
    boxBody.userData.interactable = this.breakerBox;
    this.interactables.push(boxBody);

    // 校园总导览牌（大鼎广场旁）
    const guideBoard = new THREE.Mesh(
      new THREE.PlaneGeometry(3.8, 2.5),
      createCampusGuideMaterial(
        '河南科技大学 · 开元校区实景导览',
        'KAIYUAN CAMPUS · 洛阳开元大道263号（绝不混淆西苑老校区）',
        [
          ['北门/广场', '开元北大门(安全区/出口) · 大鼎中心广场 · 校训碑'],
          ['中央核心', '开元图书馆(6F玻璃幕墙) · 琴湖与汉白玉景观拱桥'],
          ['西侧教学', '公教1-5楼 · 文科1-2楼(嘉园) · 工科1-3(材/信/土) · 工科4-6(数/化/综)'],
          ['东侧生活', '校史馆404 · 农医教 · 菁12蜜雪冰城(四人间) · 乾园商街(六人间)']
        ]
      )
    );
    guideBoard.position.set(5.6, 1.85, -48);
    guideBoard.rotation.y = -0.35;
    this.scene.add(guideBoard);
  }

  /**
   * 8. 全面精细打磨的 14 位河科大真实校园 NPC：
   *    - 4 位核心高精东亚真人 .glb 教职工 + 10 位带精细五官贴图/眼镜/双肩包/头顶半透明名牌的河科大同学与保安！
   *    - 全部严格双脚贴地 y = 0 配阴影，靠近自动转身微笑对视，彻底告别粗糙简陋！
   */
  buildDetailedCampusNPCs() {
    const sc = document.createElement('canvas');
    sc.width = 64;
    sc.height = 64;
    const sctx = sc.getContext('2d');
    const sg = sctx.createRadialGradient(32, 32, 4, 32, 32, 30);
    sg.addColorStop(0, 'rgba(0,0,0,0.55)');
    sg.addColorStop(1, 'rgba(0,0,0,0)');
    sctx.fillStyle = sg;
    sctx.fillRect(0, 0, 64, 64);
    const shadowMat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false });

    // A. 4 位高精写实东亚真人 .glb 教职工 NPC
    const glbNPCs = [
      {
        modelKey: 'npc_1', name: '保卫处 · 赵处长', title: '开元北大门安全值班岗',
        x: -3.2, z: -53.5, rotY: 0.4, height: 1.79,
        dialog:
          '同学你好！欢迎来到【河南科技大学开元校区】！北大门一带是安全区，外面那尊苏醒过来的紫金【鼎宝】不敢踏进北门广场。\n\n' +
          '沿着中轴大道往南走就是大鼎广场、开元图书馆和琴湖拱桥；西边是公教1-5楼和工科1-6号楼，东边是农医教、菁12楼下蜜雪冰城和乾园！\n\n' +
          '集齐 4 枚保险丝去西侧【工科4号楼总闸】合闸后，回到北大门就能通关！遇到紫金鼎宝按 [F] 关手电隐身，或按 [V] 用灵视闪光相机定身它 2.8 秒！'
      },
      {
        modelKey: 'npc_2', name: '教务处 · 张主任', title: '公教1-5号楼',
        x: -22.5, z: -22, rotY: Math.PI / 2, height: 1.66,
        dialog:
          '同学，这片红砖灰白大楼就是咱们开元校区的【公教1-5号楼】，里面直接可以走进教室看黑板课桌，第 1 枚保险丝就在一楼教室展示台上！\n\n' +
          '往南穿过日新路就是【工科1-3号楼（材料/信息/土木）】和【工科4-6号楼（数统/化工/综合）】，每栋楼都敞开门欢迎参观！'
      },
      {
        modelKey: 'npc_3', name: '材料学院 · 李教授', title: '工科1-3号楼（材/信/土）',
        x: -24, z: 8, rotY: Math.PI / 2, height: 1.77,
        dialog:
          '欢迎来到开元校区工科组团！一定要记清哦：工科1号楼是材料学院、工科2号楼是信息/人工智能学院、工科3号楼是土木建筑学院，绝对不会和西苑老校区搞混！\n\n' +
          '第 2 枚保险丝就在楼内展示台上，拿完可以去琴湖拱桥拍张照，再去东边菁园喝杯菁12楼下的蜜雪冰城！'
      },
      {
        modelKey: 'npc_4', name: '化工与校史 · 陈老师', title: '农医教 / 校史馆顾问',
        x: 23.5, z: -12, rotY: -Math.PI / 2, height: 1.67, hasAnthemQuiz: true,
        dialog:
          '你好呀同学！这边就是开元校区东侧的【农医教】和【菁园生活区】，再往南一点就是同学们最爱的【菁12楼下蜜雪冰城】！\n\n' +
          '来对一句咱们河科大的校园文化暗号吧，答对立刻送你【校友体力恢复 +50% 加持】！'
      }
    ];

    glbNPCs.forEach((cfg) => {
      const gltf = this.assets.gltfRaw[cfg.modelKey];
      if (!gltf || !gltf.scene) return;
      const model = gltf.scene;
      model.traverse((o) => {
        if (o.isMesh && o.material) {
          o.frustumCulled = false;
          const mats = Array.isArray(o.material) ? o.material : [o.material];
          mats.forEach((m) => {
            if (m.metalness !== undefined) m.metalness = Math.min(0.15, m.metalness);
            if (m.roughness !== undefined) m.roughness = Math.max(0.68, m.roughness);
          });
        }
      });
      const lArm = model.getObjectByName('LeftArm');
      const rArm = model.getObjectByName('RightArm');
      if (lArm) lArm.rotation.x += 0.14;
      if (rArm) rArm.rotation.x += 0.14;

      model.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(model);
      const size = new THREE.Vector3();
      box.getSize(size);
      const scale = size.y > 0.001 ? cfg.height / size.y : 1.0;
      model.scale.setScalar(scale);

      model.updateMatrixWorld(true);
      const box2 = new THREE.Box3().setFromObject(model);
      const c2 = new THREE.Vector3();
      box2.getCenter(c2);
      model.position.set(-c2.x, -box2.min.y, -c2.z);

      const container = new THREE.Group();
      container.position.set(cfg.x, 0, cfg.z);
      container.rotation.y = cfg.rotY;
      container.add(model);

      const shadow = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.95), shadowMat);
      shadow.rotation.x = -Math.PI / 2;
      shadow.position.y = 0.02;
      container.add(shadow);

      const plate = createNameplateSprite(cfg.name, cfg.title);
      plate.position.set(0, cfg.height + 0.38, 0);
      container.add(plate);

      const hit = new THREE.Mesh(
        new THREE.BoxGeometry(0.9, 2.0, 0.9),
        new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
      );
      hit.position.y = 1.0;
      container.add(hit);
      hit.userData.interactable = { type: 'npc', npcData: cfg, getPrompt: () => `[E] 与【${cfg.name}】对话` };
      this.interactables.push(hit);

      this.scene.add(container);
      this.npcEntities.push({ container, baseYaw: cfg.rotY, x: cfg.x, z: cfg.z });
      this.walls.push({ minX: cfg.x - 0.35, maxX: cfg.x + 0.35, minZ: cfg.z - 0.35, maxZ: cfg.z + 0.35 });
    });

    // B. 10 位细节拉满的河科大校园师生与洛阳向导 NPC（带精致五官面部贴图、眼镜、双肩包、悬浮名牌！）
    const crowdList = [
      {
        name: '摄影社 · 抖音学长', title: '大鼎广场实拍打卡点', x: 3.6, z: -48, rotY: -0.45,
        gender: 'M', glasses: true, coat: 0x4c2a85, pants: 0x1e222d, hair: 0x1a1716, pack: true,
        dialog: '学弟/学妹！站在大鼎广场按 [V]（手机点 📷 闪光拍）可以拍下带「中国·洛阳·开元大道263号」定位水印的高清实拍图直接存图发抖音！碰到紫金鼎宝还能闪光定身它 2.8 秒！'
      },
      {
        name: '蜜雪干饭同学', title: '菁12楼下蜜雪冰城门口', x: 22.8, z: 14, rotY: -Math.PI / 2,
        gender: 'F', glasses: false, coat: 0xd46a7e, pants: 0x2a2f3d, hair: 0x241918, pack: true,
        dialog: '哈哈哈！每次下课必冲咱们菁12楼下的蜜雪冰城！¥4 一杯冰鲜柠檬水喝完直接回满 100% 体力！后面的菁12宿舍楼就是标准的四人间上床下桌带独立阳台，可以直接走进去参观哦！'
      },
      {
        name: '琴湖夜跑学长', title: '琴湖景观拱桥北口', x: -3.2, z: 2.2, rotY: 0.35,
        gender: 'M', glasses: false, coat: 0x226894, pants: 0x1a202c, hair: 0x171616, pack: false,
        dialog: '站在琴湖拱桥上看开元图书馆的玻璃幕墙和晚霞，真的绝美！不过小心点，刚才看见紫金鼎宝在东边日新路上巡逻呢！'
      },
      {
        name: '嘉园汉服学姐', title: '文科1-2号楼 · 嘉园路口', x: -21, z: -46, rotY: Math.PI / 2,
        gender: 'F', glasses: false, coat: 0x8b3a6e, pants: 0x3b2338, hair: 0x1a1416, pack: false,
        dialog: '嘉园毗邻小北门，住的大多是文科、经管、法学同学！洛阳牡丹文化节快到了，校园里藏着 4 枚发光的【洛阳河洛印记】（龙门石窟、牡丹、应天门、牛肉汤），集齐移速飙升 20%！'
      },
      {
        name: '乾园牛肉汤搭子', title: '乾园地下商业街口', x: 24, z: 40, rotY: -Math.PI / 2,
        gender: 'M', glasses: true, coat: 0x9c422c, pants: 0x212630, hair: 0x191716, pack: true,
        dialog: '刚在乾园地下商业街干完一碗洛阳牛肉汤配焦香饼丝！乾园这边有经典六人间上下铺宿舍样板，直接走进去就能看到双层铁架床！'
      },
      {
        name: '图书馆考研学霸', title: '开元图书馆主馆门口', x: 4.5, z: -7.5, rotY: -0.3,
        gender: 'F', glasses: true, coat: 0x2e5e4e, pants: 0x1f242c, hair: 0x1c1717, pack: true,
        dialog: '咱们开元图书馆可是 6.9 万平方米的超级大馆，还挂着洛阳市科技图书馆的牌子！一楼大厅展示台上有第 3 枚保险丝哦！'
      },
      {
        name: '信息学院代码大神', title: '工科2号楼方向', x: -22, z: 14, rotY: Math.PI / 2,
        gender: 'M', glasses: true, coat: 0x2a3b5c, pants: 0x181c24, hair: 0x151517, pack: true,
        dialog: '工科2号楼是我们信息工程学院和人工智能学院的大本营！写代码写累了就去琴湖边吹吹风，千万别把我们和西苑老校区搞混啦！'
      },
      {
        name: '菁园临床医学生', title: '农医教 · 菁11菜鸟驿站旁', x: 22.8, z: 22, rotY: -Math.PI / 2,
        gender: 'F', glasses: false, coat: 0xe6eaf0, pants: 0x283040, hair: 0x1e1a1a, pack: true,
        dialog: '刚在菁11楼下菜鸟驿站取完《系统解剖学》快递！这边农医教和菁园连成一片，买东西取快递都超方便！'
      },
      {
        name: '洛阳文旅向导', title: '开元大道263号', x: 4.8, z: -34, rotY: -0.6,
        gender: 'F', glasses: false, coat: 0xa64632, pants: 0x242228, hair: 0x1a1514, pack: false,
        dialog: '走出河科大开元北大门，沿着开元大道就直通洛阳博物馆、隋唐城遗址植物园、应天门和龙门石窟！欢迎全国各地的同学来十三朝古都洛阳游玩！'
      },
      {
        name: '数统学院助教', title: '工科4号楼总闸旁', x: -21, z: 36, rotY: Math.PI / 2,
        gender: 'M', glasses: true, coat: 0x3b4d44, pants: 0x1c2026, hair: 0x201d1c, pack: false,
        dialog: '工科4号楼是数学与统计学院，全校总配电闸箱就在我身后！集齐 4 枚保险丝赶紧过来合闸，合完闸立刻一路狂奔回正北【开元北大门】！'
      }
    ];

    const shoeMat = new THREE.MeshStandardMaterial({ color: 0x1d2026, roughness: 0.8 });
    const packMat = new THREE.MeshStandardMaterial({ color: 0x2a2733, roughness: 0.78 });
    const legGeo = new THREE.CylinderGeometry(0.072, 0.058, 0.78, 10);
    const shoeGeo = new THREE.BoxGeometry(0.115, 0.075, 0.23);
    const torsoGeo = new THREE.BoxGeometry(0.42, 0.58, 0.23);
    const collarGeo = new THREE.CylinderGeometry(0.07, 0.085, 0.1, 10);
    const armGeo = new THREE.CylinderGeometry(0.052, 0.044, 0.52, 10);
    const handGeo = new THREE.SphereGeometry(0.045, 8, 8);
    const headGeo = new THREE.SphereGeometry(0.138, 16, 14);
    const hairGeo = new THREE.SphereGeometry(0.146, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.55);
    const packGeo = new THREE.BoxGeometry(0.3, 0.4, 0.15);
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xebbfa2, roughness: 0.7 });

    crowdList.forEach((cfg) => {
      const coatMat = new THREE.MeshStandardMaterial({ color: cfg.coat, roughness: 0.76 });
      const pantsMat = new THREE.MeshStandardMaterial({ color: cfg.pants, roughness: 0.84 });
      const hairMat = new THREE.MeshStandardMaterial({ color: cfg.hair, roughness: 0.88 });
      const faceMat = new THREE.MeshStandardMaterial({
        map: createAnimeRealisticFaceTexture(cfg.gender, cfg.glasses),
        roughness: 0.65
      });

      const container = new THREE.Group();
      container.position.set(cfg.x, 0, cfg.z);
      container.rotation.y = cfg.rotY;

      for (const s of [-1, 1]) {
        const leg = new THREE.Mesh(legGeo, pantsMat);
        leg.position.set(s * 0.1, 0.44, 0);
        const shoe = new THREE.Mesh(shoeGeo, shoeMat);
        shoe.position.set(s * 0.1, 0.038, 0.04);
        container.add(leg, shoe);
      }

      const torso = new THREE.Mesh(torsoGeo, coatMat);
      torso.position.set(0, 1.12, 0);
      const neck = new THREE.Mesh(collarGeo, skinMat);
      neck.position.set(0, 1.44, 0);
      container.add(torso, neck);

      for (const s of [-1, 1]) {
        const arm = new THREE.Mesh(armGeo, coatMat);
        arm.position.set(s * 0.255, 1.1, 0);
        arm.rotation.z = s * 0.07;
        const hand = new THREE.Mesh(handGeo, skinMat);
        hand.position.set(s * 0.275, 0.83, 0);
        container.add(arm, hand);
      }

      if (cfg.pack) {
        const pack = new THREE.Mesh(packGeo, packMat);
        pack.position.set(0, 1.14, -0.18);
        container.add(pack);
      }

      // 旋转头模使五官面部贴图精准朝向正前方 (+Z)
      const head = new THREE.Mesh(headGeo, faceMat);
      head.position.set(0, 1.59, 0);
      head.rotation.y = -Math.PI / 2;
      const hair = new THREE.Mesh(hairGeo, hairMat);
      hair.position.set(0, 1.61, -0.01);
      container.add(head, hair);

      const shadow = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9), shadowMat);
      shadow.rotation.x = -Math.PI / 2;
      shadow.position.y = 0.02;
      container.add(shadow);

      const plate = createNameplateSprite(cfg.name, cfg.title);
      plate.position.set(0, 2.08, 0);
      container.add(plate);

      const hit = new THREE.Mesh(
        new THREE.BoxGeometry(0.85, 1.9, 0.85),
        new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
      );
      hit.position.y = 0.95;
      container.add(hit);
      hit.userData.interactable = { type: 'npc', npcData: cfg, getPrompt: () => `[E] 与【${cfg.name}】对话` };
      this.interactables.push(hit);

      this.scene.add(container);
      this.npcEntities.push({ container, baseYaw: cfg.rotY, x: cfg.x, z: cfg.z });
      this.walls.push({ minX: cfg.x - 0.3, maxX: cfg.x + 0.3, minZ: cfg.z - 0.3, maxZ: cfg.z + 0.3 });
    });
  }

  getFloorHeightAt(x, z, currentY = 0) {
    // 走上琴湖景观拱桥时略微抬升 0.26m，模拟真踏上汉白玉拱桥的起伏感！
    if (Math.abs(x) <= 2.2 && z >= 2.5 && z <= 19.5) {
      const t = 1 - Math.abs(z - 11) / 8.5;
      return Math.max(0, t * 0.28);
    }
    return 0;
  }

  collides3D(x, y, z, radius = 0.42) {
    return this.collides(x, z, radius, false);
  }

  collides(x, z, radius = 0.42) {
    for (const w of this.walls) {
      const cx = Math.max(w.minX, Math.min(x, w.maxX));
      const cz = Math.max(w.minZ, Math.min(z, w.maxZ));
      const dx = x - cx;
      const dz = z - cz;
      if (dx * dx + dz * dz < radius * radius) return true;
    }
    return false;
  }

  hasLineOfSight(posA, posB) {
    const dist = Math.hypot(posB.x - posA.x, posB.z - posA.z);
    const steps = Math.max(4, Math.ceil(dist / 1.2));
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const x = posA.x + (posB.x - posA.x) * t;
      const z = posA.z + (posB.z - posA.z) * t;
      if (this.collides(x, z, 0.15)) return false;
    }
    return true;
  }

  isTileCell() {
    return false;
  }

  /**
   * 开放校园道路寻路：直接提供平滑路点导航（零 A* 卡顿，紫金鼎宝在宽阔大道上丝滑巡逻追击！）
   */
  findPath(startPos, endPos) {
    if (this.hasLineOfSight(startPos, endPos)) {
      return [new THREE.Vector3(endPos.x, 0, endPos.z)];
    }
    // 若中间隔着建筑，通过最近的主干道交叉口中转
    const hubs = [
      new THREE.Vector3(0, 0, -2),
      new THREE.Vector3(-17, 0, -2),
      new THREE.Vector3(17, 0, -2),
      new THREE.Vector3(-17, 0, 26),
      new THREE.Vector3(17, 0, 26),
      new THREE.Vector3(0, 0, 26)
    ];
    let bestHub = hubs[0];
    let bestScore = Infinity;
    for (const h of hubs) {
      const d = startPos.distanceTo(h) + h.distanceTo(endPos);
      if (d < bestScore) {
        bestScore = d;
        bestHub = h;
      }
    }
    return [bestHub, new THREE.Vector3(endPos.x, 0, endPos.z)];
  }

  update(dt, time, emergencyMode = false, entityNearFactor = 0, focusPos = null) {
    if (!focusPos) return;
    // 全部 14 位校园 NPC：玩家走近 6m 内自然缓缓转身面向玩家
    for (const n of this.npcEntities) {
      const dx = focusPos.x - n.x;
      const dz = focusPos.z - n.z;
      const distSq = dx * dx + dz * dz;
      const targetYaw = distSq < 36 ? Math.atan2(dx, dz) : n.baseYaw;
      let diff = targetYaw - n.container.rotation.y;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      n.container.rotation.y += diff * Math.min(1, dt * 3.5);
    }

    // 动态启用离玩家最近的 6 盏高亮度真实路灯（合闸狂暴逃生时切换诡异暗红应急警示光，绝不闪烁！）
    this.cullTimer -= dt;
    if (this.cullTimer <= 0 && this.ceilingLights.length > 0) {
      this.cullTimer = 0.16;
      const sorted = this.ceilingLights
        .map((c) => {
          const dx = c.x - focusPos.x;
          const dz = c.z - focusPos.z;
          c._d = dx * dx + dz * dz;
          return c;
        })
        .sort((a, b) => a._d - b._d);

      for (let i = 0; i < sorted.length; i++) {
        const c = sorted[i];
        const active = i < 6 && c._d < 38 * 38;
        c.light.visible = active;
        if (!active) continue;
        if (emergencyMode) {
          c.light.color.setHex(0xd93636);
          c.light.intensity = c.baseIntensity * 0.88;
        } else {
          c.light.color.copy(c.baseColor);
          c.light.intensity = c.baseIntensity;
        }
      }
    }
  }
}
