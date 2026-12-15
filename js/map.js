import * as THREE from '../vendor/three.module.min.js';
import { mergeGeometries } from '../vendor/BufferGeometryUtils.js';
import {
  createSignMaterial,
  createCampusGuideMaterial,
  createHaustBrickMaterial,
  createBlackboardMaterial,
  createBloodDecalMaterial
} from './assets.js';

export const CELL = 2.6;
export const WALL_H = 3.25;

// 19列 x 17行 废弃疗养院 B2 封存区
export const LEVEL_GRID = [
  '###################',
  '#tttt#.......#tttt#',
  '#ttttD.......Dtttt#',
  '#tttt#.#####.#tttt#',
  '######.#ttt#.######',
  '#tttt#.#ttt#.#tttt#',
  '#ttttD.DtttD.Dtttt#',
  '#tttt#.#####.#tttt#',
  '######.......######',
  '#tttt#.#####.#tttt#',
  '#ttttD.#ttt#.Dtttt#',
  '#tttt#.DtttD.#tttt#',
  '######.#ttt#.#tttt#',
  '#....#.#####.######',
  '#....D.......D....#',
  '#....#.......#....#',
  '###################'
];

export const ROOMS_META = [
  { id: 'breaker', name: '工科4-6配电', x1: 1, z1: 1, x2: 4, z2: 3, floor: 'rust', wall: 'concrete' },
  { id: 'archive', name: '公教3档案室', x1: 14, z1: 1, x2: 17, z2: 3, floor: 'wood', wall: 'concrete' },
  { id: 'ward402', name: '工科1-3号楼', x1: 1, z1: 5, x2: 4, z2: 7, floor: 'tile', wall: 'plaster' },
  { id: 'ward401', name: '公教2-5号楼', x1: 8, z1: 4, x2: 10, z2: 6, floor: 'tile', wall: 'plaster' },
  { id: 'ward403', name: '工科5图书室', x1: 14, z1: 5, x2: 17, z2: 7, floor: 'tile', wall: 'concrete' },
  { id: 'obs', name: '文科1-2号楼', x1: 1, z1: 9, x2: 4, z2: 11, floor: 'concrete', wall: 'plaster' },
  { id: 'sterile', name: '农医教', x1: 8, z1: 10, x2: 10, z2: 12, floor: 'tile', wall: 'plaster' },
  { id: 'ward404', name: '校史馆404', x1: 14, z1: 9, x2: 17, z2: 12, floor: 'concrete', wall: 'ward404' },
  { id: 'lobby', name: '公教1楼值班', x1: 1, z1: 13, x2: 4, z2: 15, floor: 'wood', wall: 'plaster' },
  { id: 'east_bay', name: '工科6后勤间', x1: 14, z1: 14, x2: 17, z2: 15, floor: 'rust', wall: 'concrete' }
];

// 每扇门精准绑定的河南科技大学【开元校区】官方建筑与真实学院归属（严格区分开元与西苑校区！）
const DOOR_CONFIGS = {
  '5,2': { title: '工科4号楼·数统/配电', sub: '数学与统计学院 · 206报告厅/总闸', bg: '#3b1c5a', lockType: null },
  '13,2': { title: '公教3楼·教务档案室', sub: 'GONGJIAO 3 · 需【教务处钥匙】', bg: '#351954', lockType: 'key_archive' },
  '5,6': { title: '工科1-3号楼(材/信/土)', sub: '材料·信息·土木学院 · 需【撬棍】', bg: '#2f194a', lockType: 'crowbar' },
  '7,6': { title: '公教2-5号楼', sub: 'GONGJIAO 2-5 (双门互通)', bg: '#331c52', lockType: null },
  '11,6': { title: '公教2-5号楼', sub: 'GONGJIAO 2-5 (双门互通)', bg: '#331c52', lockType: null },
  '13,6': { title: '工科5号楼·化工学院', sub: '化学化工学院112厅 · 需【一卡通】', bg: '#2c1952', lockType: 'card_403' },
  '5,10': { title: '文科1-2号楼', sub: '人文·经管·法学·外语学院', bg: '#311b4e', lockType: null },
  '7,11': { title: '农医教·医农林护', sub: '医学/护理/农/林/动科院 (双门)', bg: '#2e1b4d', lockType: null },
  '11,11': { title: '农医教·医农林护', sub: '医学/护理/农/林/动科院 (双门)', bg: '#2e1b4d', lockType: null },
  '13,10': { title: '校史馆 404 厅', sub: '紫金鼎宝厅 · 需建校4位密码', bg: '#4e1334', lockType: 'keypad_404' },
  '5,14': { title: '公教1楼·安全值班室', sub: '开元校区专属 · 绝对安全屋', bg: '#243447', lockType: null },
  '13,14': { title: '工科6号楼·乾园商街', sub: '综合教学楼 · 后勤工具间', bg: '#361f47', lockType: null }
};

// 河南科技大学建校年份：1952！
export const KEYPAD_CODE = '1952';

export const NOTES_DATA = [
  {
    id: 'note_1',
    code: '河南科技大学 · 开元校区午夜值班通告',
    date: '洛阳开元大道263号 · 00:15',
    title: '开元校区教学楼群午夜断电通知',
    body:
      '【河南科技大学保卫处紧急通告】今晚开元校区公教1-5楼、农医教、工科1-6号楼及文科1-2号楼突发总闸跳闸，公教1楼防爆出口闸门已自动反锁！想要恢复供电离开教学楼群，必须集齐散落在【公教3楼档案室】【工科1-3号楼】【工科5号楼典藏室】【校史馆404厅】的【4 枚校园总闸保险丝】，前往西北角【工科4-6号楼·配电房】合闸。\n\n' +
      '重要线索：\n' +
      '·【教务处钥匙】落在中央双门通道的【公教2-5号楼】；\n' +
      '·【工科1-3号楼】大门被施工木板钉死了，需先去东南角【工科6号楼·后勤间】拿撬棍；\n' +
      '· 校史馆里的校徽紫金吉祥物【鼎宝】今晚突然苏醒在楼群里巡查！记住：【公教1楼安全值班室】是绝对安全屋它进不来；在外面撞见它立刻按 [F] 关掉手电筒隐身，它看不到光就会转身去别栋楼巡查！'
  },
  {
    id: 'note_2',
    code: '河科大公教3楼 · 校史馆密码备忘（上）',
    date: '公教3楼教务档案室 · 封存',
    title: '校史馆 404 门禁密码（前两位）',
    body:
      '校史馆 404 紫金鼎宝展厅的电子密码锁，采用的是咱们河南科技大学的【建校年份】（4位数字）。\n\n' +
      '备忘录前两位已确认：\n\n' +
      '【 1 9 】\n\n' +
      '另外两位数字记录在【工科5号楼·典藏室】陈老师保管的校史年鉴里（刷河科大一卡通即可进入）。'
  },
  {
    id: 'note_3',
    code: '河科大工科5号楼 · 校史年鉴摘录（下）',
    date: '工科5号楼典藏室 · 珍藏',
    title: '校史馆 404 门禁密码（后两位）',
    body:
      '校训：明德博学，日新笃行。\n' +
      '校徽主色：河科大紫（紫气东来，厚重典雅）。\n' +
      '校歌：滔滔黄河，巍巍嵩岳，桃李芬芳，根在河洛。\n\n' +
      '河南科技大学肇始于【1952】年！因此校史馆 404 电子门禁密码的后两位为【 5 2 】，完整密码为【 1952 】。\n\n' +
      '提示：最后一枚校园总闸保险丝就封存在校史馆 404 紫金鼎宝厅里，拿完立刻小心撤离！'
  },
  {
    id: 'note_4',
    code: '校史馆 404 · 紫金鼎宝铭文考据手记',
    date: '校史馆 404 · 绝密',
    title: '关于“紫金鼎宝午夜巡查”的真相',
    body:
      '【手记背面留着校史馆李教授的亲笔字迹】\n\n' +
      '“每当开元校区午夜突发断电，镇守校史馆的紫色大鼎化身【鼎宝】就会苏醒，在公教1-5楼、农医教、工科1-6号楼与文科1-2号楼之间逐间巡查滞留未归的学子。\n\n' +
      '拿上最后一枚保险丝去西北角【工科4-6号楼·配电房】合闸吧！合闸声会立刻吸引鼎宝赶来，记住善用关手电 [F] 隐身和静步 [Alt/C] 听它的重脚步，安全跑回【公教1楼·安全值班室】拉闸离开！”'
  }
];

// 4 位不同真实穿搭的河科大教职工 3D NPC（东亚写实人物，各自不同服装）
export const NPCS_DATA = [
  {
    id: 'npc_1',
    modelKey: 'npc_1',
    name: '保卫处 · 赵处长',
    title: '河南科技大学保卫处（公教1楼值班）',
    height: 1.79,
    gx: 4,
    gz: 14,
    ox: -0.35,
    oz: -0.65,
    rotY: -Math.PI * 0.72,
    dialog:
      '同学！总算看到活人了，别慌——这间【公教1楼·安全值班室】是绝对安全屋，外面那个苏醒过来的紫色大鼎【鼎宝】永远进不来！\n\n' +
      '今晚开元校区公教1-5楼、农医教、工科1-6号楼和文科1-2号楼突然全线断电，出口防爆门自动锁死了……要想离开，必须集齐 4 枚保险丝去西北角【工科4-6号楼·配电房】合闸。\n\n' +
      '保命口诀记牢：紫金鼎宝已经在东北角开始满楼群巡查推门了！在外面撞见它，立刻按 [F] 关手电筒隐身，它看不到光就会环绕走开；也可以按住 [Alt / C] 静步听它的沉重脚步声！'
  },
  {
    id: 'npc_2',
    modelKey: 'npc_2',
    name: '教务处 · 张主任',
    title: '河南科技大学教务处（公教2-5号楼）',
    height: 1.66,
    gx: 9,
    gz: 6,
    ox: 0.45,
    oz: 0.45,
    rotY: Math.PI,
    dialog:
      '哎呀同学，这么晚还在公教2-5楼连廊自习呢？我刚才从公教4楼下来，差点被活过来的紫金【鼎宝】追上，赶紧躲进这间双门教室了！\n\n' +
      '【教务处钥匙】就在这间公教楼北侧的展示台上，你拿去开东北角的【公教3楼·教务档案室】，里面有第 1 枚保险丝和校史馆密码线索。\n\n' +
      '另外，东南角【工科6号楼·后勤间】有把撬棍，能撬开被施工木板封死的【工科1-3号楼】！路过【农医教】和【文科1-2号楼】时也要小心听脚步啊！'
  },
  {
    id: 'npc_3',
    modelKey: 'npc_3',
    name: '材料学院 · 李教授',
    title: '开元校区工科1号楼（材料/信息/土木组团）',
    height: 1.77,
    gx: 2,
    gz: 5,
    ox: 0.5,
    oz: 0.35,
    rotY: Math.PI * 0.25,
    dialog:
      '你居然用撬棍把工科1-3号楼的封门木板撬开了！这里可是咱们开元校区核心工科组团：工科1号楼是材料科学与工程学院、工科2号楼是信息工程学院、工科3号楼是土木建筑学院（机电学院老楼在西苑校区，咱可不能搞混！）。\n\n' +
      '我把【河科大校园一卡通】和第 2 枚保险丝放在旁边的展示台上了，你拿去刷开东侧的【工科5号楼（化学化工学院）】。\n\n' +
      '对了，二楼空中连廊已经打通，上去还能看到咱们开元宿舍的真实样板间，快去工科5号楼找陈老师核对暗号吧！'
  },
  {
    id: 'npc_4',
    modelKey: 'npc_4',
    name: '化工与校史 · 陈老师',
    title: '开元校区工科5号楼（化学化工学院）',
    height: 1.67,
    gx: 16,
    gz: 5,
    ox: 0.35,
    oz: -0.25,
    rotY: -Math.PI * 0.25,
    hasAnthemQuiz: true,
    dialog:
      '总算等到你来了！我从农医教一路退守到工科5号楼（化学化工学院）112报告厅旁，路过菁12楼下蜜雪冰城时差点被紫金鼎宝撞见！\n\n' +
      '第 3 枚保险丝就在展示台上。不过在告诉你【校史馆 404 厅】的终极秘密和送上校友体力加持之前，先对一句咱们河科大的校园文化暗号，确认你是本校同学！'
  }
];

export function gridToWorld(gx, gz) {
  return new THREE.Vector3((gx + 0.5) * CELL, 0, (gz + 0.5) * CELL);
}

export function worldToGrid(x, z) {
  return {
    gx: Math.floor(x / CELL),
    gz: Math.floor(z / CELL)
  };
}

export function getRoomAtGrid(gx, gz) {
  for (const r of ROOMS_META) {
    if (gx >= r.x1 && gx <= r.x2 && gz >= r.z1 && gz <= r.z2) {
      return r;
    }
  }
  return null;
}

export class LevelMap {
  constructor(scene, assets) {
    this.scene = scene;
    this.assets = assets;
    this.rows = LEVEL_GRID.length;
    this.cols = LEVEL_GRID[0].length;

    this.walls = [];
    this.doors = [];
    this.doorGridMap = new Map(); // O(1) 网格门查询，让 A* 寻路提速 10 倍！
    this.lockers = [];
    this.interactables = [];
    this.ceilingLights = [];
    this.cullableProps = [];
    this.npcMixers = [];
    this.npcEntities = []; // 4 位 3A 写实西装 NPC（原地沉稳站立，不挥手；玩家靠近时自然缓缓转身面向你）
    this.cullTimer = 0;
    this.spookyWheelchair = null;
    this.breakerBox = null;
    this.exitGate = null;
    this.exitIndicatorMat = null;
    this.stairRamps = [];
    this.upperWalkZones = [];

    this.buildGeometry();
    this.buildOpenCampusSkyAndLandmarks();
    this.buildWalkableSecondFloorAndSkybridges();
    this.buildCampusShopsAndDorms();
    this.buildDoors();
    this.buildLockers();
    this.buildLighting();
    this.buildPropsAndObjectives();
    this.buildNPCs();
    this.buildCampusCrowdNPCs();
    this.buildLuoyangRelics();
    this.buildWallDecals();
  }

  isWallCell(gx, gz) {
    if (gz < 0 || gz >= this.rows || gx < 0 || gx >= this.cols) return true;
    return LEVEL_GRID[gz][gx] === '#';
  }

  isTileCell(gx, gz) {
    if (gz < 0 || gz >= this.rows || gx < 0 || gx >= this.cols) return false;
    return LEVEL_GRID[gz][gx] === 't';
  }

  getFloorMaterialForCell(x, z) {
    const mats = this.assets.materials;
    const room = getRoomAtGrid(x, z);
    if (room) {
      if (room.floor === 'wood') return mats.floorWood;
      if (room.floor === 'rust') return mats.floorRust;
      if (room.floor === 'tile') return mats.floorTile;
      return mats.floorConcrete;
    }
    return mats.floorConcrete;
  }

  getWallMaterialForCell(x, z) {
    const mats = this.assets.materials;
    const neighbors = [
      [x + 1, z],
      [x - 1, z],
      [x, z + 1],
      [x, z - 1]
    ];
    for (const [nx, nz] of neighbors) {
      const r = getRoomAtGrid(nx, nz);
      if (r) {
        if (r.wall === 'ward404') return mats.wallWard404;
        if (r.wall === 'concrete') return mats.wallConcrete;
      }
    }
    return mats.wallPlaster;
  }

  buildGeometry() {
    const mats = this.assets.materials;
    const baseWallGeo = new THREE.BoxGeometry(CELL, WALL_H, CELL);
    const baseBoardGeo = new THREE.BoxGeometry(CELL + 0.04, 0.22, CELL + 0.04);
    const baseFloorGeo = new THREE.PlaneGeometry(CELL, CELL);
    baseFloorGeo.rotateX(-Math.PI / 2);
    const baseCeilGeo = new THREE.PlaneGeometry(CELL, CELL);
    baseCeilGeo.rotateX(Math.PI / 2);

    const buckets = new Map();
    const pushGeo = (mat, protoGeo, x, y, z) => {
      if (!buckets.has(mat)) buckets.set(mat, []);
      const g = protoGeo.clone();
      g.translate(x, y, z);
      buckets.get(mat).push(g);
    };

    for (let z = 0; z < this.rows; z++) {
      for (let x = 0; x < this.cols; x++) {
        const ch = LEVEL_GRID[z][x];
        const wx = (x + 0.5) * CELL;
        const wz = (z + 0.5) * CELL;

        if (ch === '#') {
          const wMat = this.getWallMaterialForCell(x, z);
          pushGeo(wMat, baseWallGeo, wx, WALL_H / 2, wz);
          pushGeo(mats.baseboard, baseBoardGeo, wx, 0.11, wz);

          this.walls.push({
            minX: x * CELL,
            maxX: (x + 1) * CELL,
            minZ: z * CELL,
            maxZ: (z + 1) * CELL
          });
        } else {
          pushGeo(this.getFloorMaterialForCell(x, z), baseFloorGeo, wx, 0, wz);
          // 仅室内房间与门洞铺设天花板；室外校园主干道与广场直接向洛阳午夜星空敞开，实现真·校园云游！
          const isIndoor = ch === 'D' || Boolean(getRoomAtGrid(x, z));
          if (isIndoor) {
            pushGeo(mats.ceilingConcrete, baseCeilGeo, wx, WALL_H, wz);
          }
        }
      }
    }

    const staticGroup = new THREE.Group();
    for (const [mat, geos] of buckets.entries()) {
      const merged = mergeGeometries(geos, false);
      geos.forEach((g) => g.dispose());
      if (merged) {
        staticGroup.add(new THREE.Mesh(merged, mat));
      }
    }
    baseWallGeo.dispose();
    baseBoardGeo.dispose();
    baseFloorGeo.dispose();
    baseCeilGeo.dispose();

    this.scene.add(staticGroup);
  }

  /**
   * 借鉴《网页版罪恶都市》开放世界合批架构（InstancedMesh + 共享材质）：
   * 1:1 方位还原河南科技大学开元校区室外夜空、多层教学楼天际线、楼顶发光大字招牌、
   * 开元北大门牌坊、大鼎广场雕塑、琴湖月色水系，以及全校园批量合批路灯与行道树！
   */
  buildOpenCampusSkyAndLandmarks() {
    const campusGroup = new THREE.Group();

    // 1. 洛阳午夜深紫星穹与高悬清冷满月
    const moon = new THREE.Mesh(
      new THREE.SphereGeometry(2.4, 20, 20),
      new THREE.MeshBasicMaterial({ color: 0xe9ddff, fog: false })
    );
    moon.position.set(24, 28, -14);
    campusGroup.add(moon);

    const moonHalo = new THREE.Mesh(
      new THREE.RingGeometry(2.6, 4.8, 28),
      new THREE.MeshBasicMaterial({
        color: 0x7c3aed,
        transparent: true,
        opacity: 0.22,
        side: THREE.DoubleSide,
        fog: false
      })
    );
    moonHalo.position.copy(moon.position);
    moonHalo.lookAt(24, 1.6, 22);
    campusGroup.add(moonHalo);

    // 星空点阵（单次 Points Draw Call）
    const starPositions = [];
    for (let i = 0; i < 240; i++) {
      const ang = Math.random() * Math.PI * 2;
      const rad = 22 + Math.random() * 55;
      starPositions.push(24 + Math.cos(ang) * rad, 14 + Math.random() * 26, 22 + Math.sin(ang) * rad);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starPositions, 3));
    campusGroup.add(
      new THREE.Points(
        starGeo,
        new THREE.PointsMaterial({ color: 0xddd6fe, size: 0.22, transparent: true, opacity: 0.78, fog: false })
      )
    );

    // 2. 1:1 复刻现实中河南科技大学开元校区外立面配色与真实高校层高：
    //    公教/农医教/文科：学院红砖外墙 (#7c3932) + 灰白石材柱廊腰线 (#cbc6bd)
    //    工科1-6号楼：沉稳灰白石材主立面 (#8c929a) + 学院红砖装饰线
    //    开元图书馆主馆：6层 21m 宏伟体量 + 灰白石材框架 + 大面积深蓝玻璃幕墙！
    const redBrickMat = createHaustBrickMaterial('#7c3932', '#bcb6ac', 5, 4);
    const greyStoneMat = createHaustBrickMaterial('#858b93', '#bfc2c6', 4, 4);
    const pillarWhiteMat = new THREE.MeshStandardMaterial({ color: 0xc8c4bc, roughness: 0.72, metalness: 0.08 });
    const libGlassMat = new THREE.MeshStandardMaterial({
      color: 0x1d3b5c,
      emissive: 0x0b1a2b,
      emissiveIntensity: 0.45,
      roughness: 0.14,
      metalness: 0.82
    });
    const roofTrimMat = new THREE.MeshStandardMaterial({ color: 0x4b1d7a, roughness: 0.55, metalness: 0.32 });
    const winLitMat = new THREE.MeshBasicMaterial({ color: 0xffe4a8 });
    const winDarkMat = new THREE.MeshStandardMaterial({ color: 0x161f2e, roughness: 0.2, metalness: 0.72 });

    // 真实高校层数（含1楼，每层标准 3.25m）：公教5层(16.25m)、图书馆6层(19.5m)、工科5层(16.25m)、农医教4层(13m)
    const bldgHeights = {
      breaker: { floors: 4, style: 'gongke', label: '工科4-6号楼', sub: 'GONGKE BLDG 4-6 · 5F' },
      archive: { floors: 4, style: 'gongjiao', label: '公教3楼 · 嘉园', sub: 'GONGJIAO 3 · 5F' },
      ward402: { floors: 4, style: 'gongke', open2F: true, label: '工科1-3号楼', sub: 'GONGKE 1-3 · 二楼可入' },
      ward401: { floors: 5, style: 'library', open2F: true, label: '开元图书馆 · 公教2-5', sub: 'HAUST LIBRARY 6F · 二楼可入' },
      ward403: { floors: 4, style: 'gongke', open2F: true, label: '工科5号楼 · 典藏', sub: 'GONGKE 5 · 二楼可入' },
      obs: { floors: 3, style: 'gongjiao', label: '文科1-2号楼', sub: 'WENKE BLDG 1-2 · 4F' },
      sterile: { floors: 3, style: 'gongjiao', label: '农医教 · 菁园', sub: 'NONGYI TEACHING · 4F' },
      ward404: { floors: 3, style: 'gongjiao', label: '校史馆404 · 乾园', sub: 'MUSEUM 404 · 4F' },
      lobby: { floors: 3, style: 'gongjiao', label: '公教1楼 · 开元南门', sub: 'GONGJIAO 1 · SAFE HOUSE' },
      east_bay: { floors: 3, style: 'gongke', label: '工科6号楼 · 乾园商街', sub: 'GONGKE 6 · 4F' }
    };

    const litWinMatrices = [];
    const darkWinMatrices = [];
    const dummy = new THREE.Object3D();

    ROOMS_META.forEach((r) => {
      const spec = bldgHeights[r.id] || { floors: 3, style: 'gongjiao', label: r.name, sub: 'HAUST KAIYUAN' };
      const bw = (r.x2 - r.x1 + 1) * CELL;
      const bd = (r.z2 - r.z1 + 1) * CELL;
      const cx = ((r.x1 + r.x2 + 1) / 2) * CELL;
      const cz = ((r.z1 + r.z2 + 1) / 2) * CELL;

      // 若该楼二楼已打通为可自由走进去探索的室内教室，则实心上层建筑体从 3 楼 (y = WALL_H * 2) 开始起建！
      const startFloorY = spec.open2F ? WALL_H * 2 : WALL_H;
      const solidFloors = spec.open2F ? Math.max(1, spec.floors - 1) : spec.floors;
      const upperH = solidFloors * WALL_H;
      const topY = startFloorY + upperH;

      const facadeMat = spec.style === 'library' ? greyStoneMat : spec.style === 'gongke' ? greyStoneMat : redBrickMat;
      const upperBox = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.16, upperH, bd + 0.16), facadeMat);
      upperBox.position.set(cx, startFloorY + upperH / 2, cz);
      campusGroup.add(upperBox);

      // 开元图书馆主馆标志性大面积通透玻璃幕墙
      if (spec.style === 'library') {
        const glassFront = new THREE.Mesh(new THREE.PlaneGeometry(bw * 0.78, upperH * 0.84), libGlassMat);
        glassFront.position.set(cx, startFloorY + upperH / 2, cz + bd / 2 + 0.12);
        const glassBack = glassFront.clone();
        glassBack.position.z = cz - bd / 2 - 0.12;
        glassBack.rotation.y = Math.PI;
        campusGroup.add(glassFront, glassBack);
      }

      // 灰白色石材楼层腰线与顶檐（高度还原河科大开元校区红砖配灰白框架建筑美学！）
      for (let f = 0; f <= solidFloors; f++) {
        const belt = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.34, 0.22, bd + 0.34), pillarWhiteMat);
        belt.position.set(cx, startFloorY + f * WALL_H, cz);
        campusGroup.add(belt);
      }
      const trim = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.6, 0.38, bd + 0.6), roofTrimMat);
      trim.position.set(cx, topY + 0.22, cz);
      campusGroup.add(trim);

      // 楼顶面向校园主干道的高清河科大紫色大招牌
      const roofSignMat = createSignMaterial(spec.label, spec.sub, '#3b1569', '#fef3c7');
      const roofSign = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(bw, 5.4), 1.65), roofSignMat);
      const faceEast = r.x2 <= 4;
      const faceWest = r.x1 >= 14;
      if (faceEast) {
        roofSign.position.set(cx + bw / 2 + 0.2, topY - 1.2, cz);
        roofSign.rotation.y = Math.PI / 2;
      } else if (faceWest) {
        roofSign.position.set(cx - bw / 2 - 0.2, topY - 1.2, cz);
        roofSign.rotation.y = -Math.PI / 2;
      } else {
        roofSign.position.set(cx, topY - 1.2, cz + bd / 2 + 0.2);
      }
      campusGroup.add(roofSign);

      // 收集高层窗户矩阵，统一 InstancedMesh 批量绘制
      for (let f = 0; f < solidFloors; f++) {
        const wy = startFloorY + 1.55 + f * WALL_H;
        const winCountZ = Math.max(2, Math.floor(bd / 2.2));
        for (let i = 0; i < winCountZ; i++) {
          const wz = cz - bd / 2 + 1.1 + i * 2.1;
          const sides = faceEast ? [1] : faceWest ? [-1] : [-1, 1];
          for (const s of sides) {
            dummy.position.set(cx + s * (bw / 2 + 0.14), wy, wz);
            dummy.rotation.set(0, s > 0 ? Math.PI / 2 : -Math.PI / 2, 0);
            dummy.scale.set(1, 1, 1);
            dummy.updateMatrix();
            if ((f + i + r.x1) % 3 === 0) litWinMatrices.push(dummy.matrix.clone());
            else darkWinMatrices.push(dummy.matrix.clone());
          }
        }
      }
    });

    const winGeo = new THREE.PlaneGeometry(1.15, 1.3);
    if (litWinMatrices.length > 0) {
      const imLit = new THREE.InstancedMesh(winGeo, winLitMat, litWinMatrices.length);
      litWinMatrices.forEach((m, i) => imLit.setMatrixAt(i, m));
      campusGroup.add(imLit);
    }
    if (darkWinMatrices.length > 0) {
      const imDark = new THREE.InstancedMesh(winGeo, winDarkMat, darkWinMatrices.length);
      darkWinMatrices.forEach((m, i) => imDark.setMatrixAt(i, m));
      campusGroup.add(imDark);
    }

    // 3. 正北「河南科技大学 · 开元北大门牌坊」与「大鼎广场」景观雕塑 (gx=9, gz=1..2)
    const gatePos = gridToWorld(9, 1);
    const gateSign = new THREE.Mesh(
      new THREE.PlaneGeometry(6.8, 1.8),
      createSignMaterial('河南科技大学 · 开元校区', '洛阳开元大道263号 · 明德博学 日新笃行', '#3b1569', '#fde68a')
    );
    gateSign.position.set(gatePos.x, 4.4, gatePos.z - CELL / 2 + 0.12);
    campusGroup.add(gateSign);

    // 广场石基小大鼎景观（位于北广场靠北边，不挡主干道）
    const plazaDing = new THREE.Group();
    plazaDing.position.set(gatePos.x, 0, gatePos.z - 0.55);
    const baseStone = new THREE.Mesh(
      new THREE.CylinderGeometry(0.75, 0.9, 0.55, 12),
      new THREE.MeshStandardMaterial({ color: 0x4b4658, roughness: 0.78 })
    );
    baseStone.position.y = 0.275;
    const dingStatue = new THREE.Mesh(
      new THREE.BoxGeometry(0.75, 0.65, 0.6),
      new THREE.MeshStandardMaterial({ color: 0x5b21b6, roughness: 0.35, metalness: 0.8 })
    );
    dingStatue.position.y = 0.92;
    plazaDing.add(baseStone, dingStatue);
    campusGroup.add(plazaDing);

    // 4. 中央大道「琴湖」月色水系景观池 (gx=9, gz=8，贴地微抬不挡通行，月光泛波！)
    const lakePos = gridToWorld(9, 8);
    const lakeWater = new THREE.Mesh(
      new THREE.PlaneGeometry(4.8, 1.35),
      new THREE.MeshStandardMaterial({
        color: 0x163856,
        emissive: 0x0b2238,
        emissiveIntensity: 0.8,
        roughness: 0.12,
        metalness: 0.78
      })
    );
    lakeWater.rotation.x = -Math.PI / 2;
    lakeWater.position.set(lakePos.x, 0.025, lakePos.z);
    campusGroup.add(lakeWater);

    const lakeBorderMat = new THREE.MeshStandardMaterial({ color: 0x8f8a9c, roughness: 0.65 });
    const lakeBorderN = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.12, 0.14), lakeBorderMat);
    lakeBorderN.position.set(lakePos.x, 0.06, lakePos.z - 0.72);
    const lakeBorderS = lakeBorderN.clone();
    lakeBorderS.position.z = lakePos.z + 0.72;
    campusGroup.add(lakeBorderN, lakeBorderS);

    // 5. 全校园 InstancedMesh 批量合批：高杆校园路灯 + 法桐/垂柳行道树（4 Draw Call 渲染整片校园！）
    const lampCoords = [
      [6, 1], [12, 1], [6, 4], [12, 4], [6, 7], [12, 7],
      [6, 10], [12, 10], [6, 13], [12, 13], [8, 2], [10, 2], [8, 14], [10, 14]
    ];
    const poleGeo = new THREE.CylinderGeometry(0.045, 0.065, 3.6, 8);
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x2e2a38, metalness: 0.6, roughness: 0.45 });
    const bulbGeo = new THREE.SphereGeometry(0.16, 10, 10);
    const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffe4ad });

    const imPoles = new THREE.InstancedMesh(poleGeo, poleMat, lampCoords.length);
    const imBulbs = new THREE.InstancedMesh(bulbGeo, bulbMat, lampCoords.length);
    lampCoords.forEach(([gx, gz], idx) => {
      const p = gridToWorld(gx, gz);
      const ox = gx === 6 ? -1.02 : gx === 12 ? 1.02 : 0;
      const oz = gz === 1 ? -0.95 : gz === 14 ? 0.95 : 0;
      dummy.position.set(p.x + ox, 1.8, p.z + oz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      imPoles.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(p.x + ox, 3.65, p.z + oz);
      dummy.updateMatrix();
      imBulbs.setMatrixAt(idx, dummy.matrix);
    });
    campusGroup.add(imPoles, imBulbs);

    const treeCoords = [
      [7, 1], [11, 1], [7, 8], [11, 8], [7, 15], [11, 15], [6, 5], [12, 5], [6, 12], [12, 12]
    ];
    const trunkGeo = new THREE.CylinderGeometry(0.11, 0.16, 2.2, 7);
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x3b2c22, roughness: 0.92 });
    const foliageGeo = new THREE.DodecahedronGeometry(0.95, 1);
    const foliageMat = new THREE.MeshStandardMaterial({ color: 0x1c3b2c, roughness: 0.88 });

    const imTrunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCoords.length);
    const imFoliage = new THREE.InstancedMesh(foliageGeo, foliageMat, treeCoords.length);
    treeCoords.forEach(([gx, gz], idx) => {
      const p = gridToWorld(gx, gz);
      const ox = gx <= 7 ? -1.05 : 1.05;
      const oz = gz === 1 ? -1.0 : gz === 15 ? 1.0 : 0;
      dummy.position.set(p.x + ox, 1.1, p.z + oz);
      dummy.rotation.set(0, idx * 0.7, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      imTrunks.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(p.x + ox, 2.75, p.z + oz);
      dummy.scale.set(1.05, 1.2, 1.05);
      dummy.updateMatrix();
      imFoliage.setMatrixAt(idx, dummy.matrix);
    });
    campusGroup.add(imTrunks, imFoliage);

    this.scene.add(campusGroup);
  }

  /**
   * 1:1 真实可走进去探索的二楼教学楼室内教室 + 河科大标志性「空中风雨连廊 (Skybridge)」+ 实体步进楼梯！
   * 玩家可从校园大道踏上 3D 楼梯直接走进公教2-5号楼二楼大教室、工科1-3号楼二楼、工科5号楼二楼，
   * 凭栏俯瞰脚下琴湖月色与一楼巡逻的紫金鼎宝！
   */
  buildWalkableSecondFloorAndSkybridges() {
    const grp = new THREE.Group();
    const floorMat = this.assets.materials.floorTile || new THREE.MeshStandardMaterial({ color: 0x8e9699, roughness: 0.7 });
    const bridgeFloorMat = new THREE.MeshStandardMaterial({ color: 0x7b787e, roughness: 0.75 });
    const glassRailMat = new THREE.MeshStandardMaterial({
      color: 0xaad4f5,
      transparent: true,
      opacity: 0.28,
      roughness: 0.12,
      metalness: 0.5,
      side: THREE.DoubleSide
    });
    const metalRailMat = new THREE.MeshStandardMaterial({ color: 0xd0ccd6, metalness: 0.72, roughness: 0.3 });
    const stairStepMat = new THREE.MeshStandardMaterial({ color: 0x9c9892, roughness: 0.8 });
    const deskMat = new THREE.MeshStandardMaterial({ color: 0x6e4d32, roughness: 0.72 });
    const pillarMat = new THREE.MeshStandardMaterial({ color: 0xcbc6bd, roughness: 0.68 });

    const y2 = WALL_H; // 二楼地面精确高度 3.25m

    // 工具：铺设一片二楼可步行平台（带碰撞登记 + 可选玻璃护栏与屋顶）
    const addUpperDeck = (minX, maxX, minZ, maxZ, { mat = floorMat, roof = true, railN = false, railS = false, railW = false, railE = false } = {}) => {
      const w = maxX - minX;
      const d = maxZ - minZ;
      const cx = (minX + maxX) / 2;
      const cz = (minZ + maxZ) / 2;

      const slab = new THREE.Mesh(new THREE.BoxGeometry(w, 0.16, d), mat);
      slab.position.set(cx, y2 - 0.08, cz);
      grp.add(slab);

      if (roof) {
        const ceil = new THREE.Mesh(new THREE.BoxGeometry(w, 0.16, d), pillarMat);
        ceil.position.set(cx, y2 + WALL_H - 0.08, cz);
        grp.add(ceil);
      }

      const railH = 1.05;
      const addRail = (rw, rd, rx, rz) => {
        const glass = new THREE.Mesh(new THREE.BoxGeometry(rw, railH, rd), glassRailMat);
        glass.position.set(rx, y2 + railH / 2, rz);
        const topBar = new THREE.Mesh(new THREE.BoxGeometry(rw + 0.04, 0.06, rd + 0.04), metalRailMat);
        topBar.position.set(rx, y2 + railH, rz);
        grp.add(glass, topBar);
      };
      if (railN) addRail(w, 0.05, cx, minZ + 0.04);
      if (railS) addRail(w, 0.05, cx, maxZ - 0.04);
      if (railW) addRail(0.05, d, minX + 0.04, cz);
      if (railE) addRail(0.05, d, maxX - 0.04, cz);

      this.upperWalkZones.push({ minX, maxX, minZ, maxZ });
    };

    // 1. 中央「公教2-5号楼 / 开元图书馆 二楼大教室」(x: 8..10, z: 4..6)
    const cMinX = 8 * CELL;
    const cMaxX = 11 * CELL;
    const cMinZ = 4 * CELL;
    const cMaxZ = 7 * CELL;
    addUpperDeck(cMinX, cMaxX, cMinZ, cMaxZ, { mat: floorMat, roof: true, railN: true, railS: true });

    // 二楼教室立柱（四角支撑3楼以上建筑体）
    for (const px of [cMinX + 0.25, cMaxX - 0.25]) {
      for (const pz of [cMinZ + 0.25, cMaxZ - 0.25]) {
        const col = new THREE.Mesh(new THREE.BoxGeometry(0.35, WALL_H, 0.35), pillarMat);
        col.position.set(px, y2 + WALL_H / 2, pz);
        grp.add(col);
      }
    }

    // 二楼教室正面超大墨绿粉笔黑板（写着河科大真实《高等数学》板书！）
    const bbMat = createBlackboardMaterial('《高等数学》· 河南科技大学公教2楼201教室', [
      '1. 洛必达法则：lim f(x)/g(x) = lim f\'(x)/g\'(x)',
      '2. 泰勒展开：e^x = 1 + x + x²/2! + x³/3! + ...',
      '3. 开元校区早八考勤提醒：明德博学，日新笃行',
      '★ 提示：站在空中连廊玻璃窗前可俯瞰琴湖与紫金鼎宝！'
    ]);
    const blackboard = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 1.8), bbMat);
    blackboard.position.set((cMinX + cMaxX) / 2, y2 + 1.75, cMinZ + 0.14);
    grp.add(blackboard);

    // 教室讲台 + 整齐排布的 2 排课桌（InstancedMesh 合批）
    const podium = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.92, 0.65), deskMat);
    podium.position.set((cMinX + cMaxX) / 2, y2 + 0.46, cMinZ + 1.05);
    grp.add(podium);

    const deskGeo = new THREE.BoxGeometry(1.25, 0.72, 0.52);
    const deskIm = new THREE.InstancedMesh(deskGeo, deskMat, 8);
    const dummy = new THREE.Object3D();
    let dIdx = 0;
    for (let row = 0; row < 2; row++) {
      for (let col = 0; col < 4; col++) {
        dummy.position.set(cMinX + 1.2 + col * 1.75, y2 + 0.36, cMinZ + 2.8 + row * 1.85);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        deskIm.setMatrixAt(dIdx++, dummy.matrix);
      }
    }
    grp.add(deskIm);

    // 2. 西侧「工科1-3号楼 二楼机电实验室廊」(x: 1..4, z: 5..7)
    const wMinX = 1 * CELL;
    const wMaxX = 5 * CELL;
    const wMinZ = 5 * CELL;
    const wMaxZ = 8 * CELL;
    addUpperDeck(wMinX, wMaxX, wMinZ, wMaxZ, { mat: floorMat, roof: true, railN: true, railS: true, railW: true });

    const labBoard = new THREE.Mesh(
      new THREE.PlaneGeometry(3.8, 1.5),
      createBlackboardMaterial('工科1-3号楼 · 开元工科组团 (2F)', [
        '· 工科1号楼：材料科学与工程学院（金属磨损国重）',
        '· 工科2号楼：信息工程学院 / 人工智能学院',
        '· 工科3号楼：土木建筑学院（力学与结构实验）'
      ])
    );
    labBoard.position.set((wMinX + wMaxX) / 2, y2 + 1.7, wMinZ + 0.14);
    grp.add(labBoard);

    // 3. 东侧「工科5号楼 二楼化学化工学院 & 宿舍体验区」(x: 14..17, z: 5..7)
    const eMinX = 14 * CELL;
    const eMaxX = 18 * CELL;
    const eMinZ = 5 * CELL;
    const eMaxZ = 8 * CELL;
    addUpperDeck(eMinX, eMaxX, eMinZ, eMaxZ, { mat: floorMat, roof: true, railN: true, railS: true, railE: true });

    const libBoard = new THREE.Mesh(
      new THREE.PlaneGeometry(3.8, 1.5),
      createBlackboardMaterial('工科5号楼 · 化学化工学院 (2F)', [
        '· 化学化工学院 112 报告厅 & 235 行政办公室',
        '· 工科4号楼：数学与统计学院 | 工科6号楼：综合教学',
        '· 严格区分开元校区(洛龙区)与西苑老校区(涧西区)！'
      ])
    );
    libBoard.position.set((eMinX + eMaxX) / 2, y2 + 1.7, eMinZ + 0.14);
    grp.add(libBoard);

    // 4. 河科大标志性「东西向二楼空中风雨连廊 (Skybridge)」横跨东西主干大道！
    // 西连廊：连接 工科1-3号楼(5*CELL) <-> 公教2-5号楼(8*CELL)
    addUpperDeck(5 * CELL, 8 * CELL, 5.45 * CELL, 6.55 * CELL, {
      mat: bridgeFloorMat,
      roof: true,
      railN: true,
      railS: false // 南侧接楼梯口
    });
    // 东连廊：连接 公教2-5号楼(11*CELL) <-> 工科5号楼(14*CELL)
    addUpperDeck(11 * CELL, 14 * CELL, 5.45 * CELL, 6.55 * CELL, {
      mat: bridgeFloorMat,
      roof: true,
      railN: true,
      railS: false // 南侧接楼梯口
    });

    // 5. 建造 2 座真实可步行的宽敞 3D 阶梯楼梯（从一楼大道无缝走上二楼空中连廊！）
    const buildStaircase = (centerX, zBottom, zTop, width = 1.65) => {
      const steps = 16;
      const len = zBottom - zTop; // 玩家从南向北(zBottom -> zTop)上楼
      const stepH = y2 / steps;
      const stepD = len / steps;

      for (let i = 0; i < steps; i++) {
        const h = (i + 1) * stepH;
        const step = new THREE.Mesh(new THREE.BoxGeometry(width, stepH, stepD + 0.03), stairStepMat);
        step.position.set(centerX, h - stepH / 2, zBottom - (i + 0.5) * stepD);
        grp.add(step);
      }

      // 楼梯两侧倾斜金属扶手
      const diagLen = Math.hypot(len, y2);
      const slopeAng = Math.atan2(y2, len);
      for (const s of [-1, 1]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, diagLen), metalRailMat);
        rail.position.set(centerX + s * (width / 2), y2 / 2 + 0.95, (zBottom + zTop) / 2);
        rail.rotation.x = slopeAng;
        grp.add(rail);
      }

      // 楼梯口醒目紫色指引牌「↑ 二楼教室 / 空中连廊」
      const stairSign = new THREE.Mesh(
        new THREE.PlaneGeometry(1.5, 0.52),
        createSignMaterial('↑ 二楼教室 · 连廊', 'UPSTAIRS 2F SKYBRIDGE', '#4c1d95', '#fef3c7')
      );
      stairSign.position.set(centerX, 2.35, zBottom + 0.08);
      grp.add(stairSign);

      this.stairRamps.push({
        minX: centerX - width / 2,
        maxX: centerX + width / 2,
        minZ: zTop,
        maxZ: zBottom,
        zStart: zBottom,
        zEnd: zTop,
        yStart: 0,
        yEnd: y2
      });
    };

    // 西大道主楼梯 (gx=6.4, 从 z=8.15 上到 z=6.55 接西空中连廊)
    buildStaircase(6.45 * CELL, 8.15 * CELL, 6.55 * CELL, 1.55);
    // 东大道主楼梯 (gx=12.55, 从 z=8.15 上到 z=6.55 接东空中连廊)
    buildStaircase(12.55 * CELL, 8.15 * CELL, 6.55 * CELL, 1.55);

    this.scene.add(grp);
  }

  /**
   * 1:1 复刻河科大开元校区真实校园小店与生活细节：
   * 1) 菁12楼下「蜜雪冰城」红白发光实体小店（按 E 点冰鲜柠檬水瞬间回满 100% 体力！）
   * 2) 「菁11 菜鸟驿站」「乾园地下商业街」「嘉园12号楼快递中心」真实小店招牌
   * 3) 二楼东西两侧实景搭建河科大两种真实宿舍床铺样板：「四人间(上床下桌+阳台)」vs「六人间(上下铺+阳台)」！
   */
  buildCampusShopsAndDorms() {
    const grp = new THREE.Group();

    // === 1. 菁12楼下「蜜雪冰城」实体小店（位于东大道农医教/菁园旁 gx=12, gz=12 靠东侧） ===
    const mxPos = gridToWorld(12, 12);
    const shop = new THREE.Group();
    shop.position.set(mxPos.x + 0.72, 0, mxPos.z);
    shop.rotation.y = -Math.PI / 2;

    const redMat = new THREE.MeshStandardMaterial({ color: 0xd9232e, roughness: 0.45 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf7f5f2, roughness: 0.55 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0xffeef0, emissive: 0x5c2b2e, emissiveIntensity: 0.5, roughness: 0.15 });

    // 店面柜台与红白门头
    const counter = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.05, 0.75), whiteMat);
    counter.position.set(0, 0.525, 0);
    const windowPanel = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.1, 0.12), glassMat);
    windowPanel.position.set(0, 1.55, -0.22);
    const awning = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.65, 0.92), redMat);
    awning.position.set(0, 2.38, 0.06);
    const mxSign = new THREE.Mesh(
      new THREE.PlaneGeometry(2.14, 0.56),
      createSignMaterial('蜜雪冰城 · 菁12楼下店', '冰鲜柠檬水¥4 · 摩天脆脆¥3 [E补满体力]', '#d9232e', '#ffffff')
    );
    mxSign.position.set(0, 2.38, 0.53);
    shop.add(counter, windowPanel, awning, mxSign);

    const mxHit = new THREE.Mesh(
      new THREE.BoxGeometry(2.1, 2.2, 1.1),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
    );
    mxHit.position.set(0, 1.1, 0.1);
    shop.add(mxHit);
    mxHit.userData.interactable = {
      type: 'mixue',
      getPrompt: () => '[E] 在【菁12楼下·蜜雪冰城】喝杯冰鲜柠檬水（瞬间回满体力！）'
    };
    this.interactables.push(mxHit);
    grp.add(shop);

    // 校园其他真实小店/驿站墙面招牌：「菁11菜鸟驿站」「乾园地下商业街」「嘉园12号楼快递中心」
    const mountShopSign = (gx, gz, ox, oz, rotY, title, sub, bg) => {
      const p = gridToWorld(gx, gz);
      const sign = new THREE.Mesh(
        new THREE.PlaneGeometry(1.85, 0.62),
        createSignMaterial(title, sub, bg, '#fef3c7')
      );
      sign.position.set(p.x + ox, 2.05, p.z + oz);
      sign.rotation.y = rotY;
      grp.add(sign);
    };
    mountShopSign(12, 13, 1.24, 0, -Math.PI / 2, '乾园地下商业街 · 浴池', '牛肉汤·炒凉粉·打印店·超市', '#5b21b6');
    mountShopSign(11, 11, 0.1, 1.24, Math.PI, '菁11楼下 · 菜鸟驿站', '河科大菁园快递收发中心', '#1d4ed8');
    mountShopSign(6, 2, -1.24, 0, Math.PI / 2, '嘉园12号楼 · 快递中心', '毗邻小北门 · 文科生活区', '#0f766e');

    // === 2. 二楼真实宿舍床铺样板间（精准区分：四人间上床下桌有阳台 vs 六人间上下铺有阳台） ===
    const y2 = WALL_H;
    const frameMat = new THREE.MeshStandardMaterial({ color: 0xd6d3ce, metalness: 0.45, roughness: 0.45 });
    const woodMat = new THREE.MeshStandardMaterial({ color: 0xb0895e, roughness: 0.72 });
    const quiltBlue = new THREE.MeshStandardMaterial({ color: 0x3b6ea5, roughness: 0.88 });
    const quiltPink = new THREE.MeshStandardMaterial({ color: 0xa64d79, roughness: 0.88 });

    // 样板 A（二楼西侧工科1-3二楼南侧）：河科大【四人间 · 上床下桌 + 独立阳台】
    const dorm4Pos = new THREE.Vector3(2.8 * CELL, y2, 6.85 * CELL);
    const buildUpperBedDesk = (x, z, rotY, quiltMat) => {
      const unit = new THREE.Group();
      unit.position.set(x, y2, z);
      unit.rotation.y = rotY;
      // 四根立柱
      for (const sx of [-0.9, 0.9]) {
        for (const sz of [-0.45, 0.45]) {
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.05, 0.06), frameMat);
          post.position.set(sx, 1.025, sz);
          unit.add(post);
        }
      }
      // 上铺床板 + 被褥 + 护栏
      const bed = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.08, 0.94), woodMat);
      bed.position.set(0, 1.68, 0);
      const quilt = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.14, 0.82), quiltMat);
      quilt.position.set(-0.1, 1.79, 0);
      const rail = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.24, 0.04), frameMat);
      rail.position.set(-0.2, 1.88, 0.46);
      // 下方书桌 + 衣柜
      const desk = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.05, 0.65), woodMat);
      desk.position.set(-0.28, 0.76, -0.1);
      const wardrobe = new THREE.Mesh(new THREE.BoxGeometry(0.54, 1.64, 0.68), woodMat);
      wardrobe.position.set(0.62, 0.82, -0.1);
      // 爬梯
      const ladder = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.68, 0.05), frameMat);
      ladder.position.set(0.3, 0.84, 0.46);
      unit.add(bed, quilt, rail, desk, wardrobe, ladder);
      grp.add(unit);
    };
    buildUpperBedDesk(dorm4Pos.x - 1.15, dorm4Pos.z, 0, quiltBlue);
    buildUpperBedDesk(dorm4Pos.x + 1.15, dorm4Pos.z, 0, quiltPink);
    const dorm4Sign = new THREE.Mesh(
      new THREE.PlaneGeometry(2.4, 0.72),
      createSignMaterial('开元四人间 · 上床下桌', '独立书桌衣柜 + 独立阳台 + 空调独卫', '#3b1569', '#fef3c7')
    );
    dorm4Sign.position.set(dorm4Pos.x, y2 + 2.42, dorm4Pos.z - 0.55);
    grp.add(dorm4Sign);

    // 样板 B（二楼东侧工科5号楼二楼南侧）：河科大【六人间 · 经典上下铺 + 公共长桌 + 阳台】
    const dorm6Pos = new THREE.Vector3(16.0 * CELL, y2, 6.85 * CELL);
    const buildBunkBed = (x, z, quiltMat) => {
      const unit = new THREE.Group();
      unit.position.set(x, y2, z);
      for (const sx of [-0.9, 0.9]) {
        for (const sz of [-0.45, 0.45]) {
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.0, 0.06), frameMat);
          post.position.set(sx, 1.0, sz);
          unit.add(post);
        }
      }
      // 下铺 + 上铺双层床板与被褥
      for (const by of [0.46, 1.56]) {
        const bed = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.08, 0.94), woodMat);
        bed.position.set(0, by, 0);
        const quilt = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.14, 0.82), quiltMat);
        quilt.position.set(-0.1, by + 0.11, 0);
        unit.add(bed, quilt);
      }
      const rail = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.24, 0.04), frameMat);
      rail.position.set(-0.2, 1.76, 0.46);
      unit.add(rail);
      grp.add(unit);
    };
    buildBunkBed(dorm6Pos.x - 1.15, dorm6Pos.z, quiltBlue);
    buildBunkBed(dorm6Pos.x + 1.15, dorm6Pos.z, quiltPink);
    const dorm6Sign = new THREE.Mesh(
      new THREE.PlaneGeometry(2.4, 0.72),
      createSignMaterial('开元六人间 · 经典上下铺', '上下双层床 + 阳台空调（乾/菁/嘉园）', '#4c1d95', '#fef3c7')
    );
    dorm6Sign.position.set(dorm6Pos.x, y2 + 2.42, dorm6Pos.z - 0.55);
    grp.add(dorm6Sign);

    this.scene.add(grp);
  }

  buildDoors() {
    const mats = this.assets.materials;
    const frameMat = mats.rustMetal;
    const doorMat = mats.woodDoor;
    const handleMat = new THREE.MeshStandardMaterial({ color: 0x9b9380, metalness: 0.78, roughness: 0.32 });

    for (let z = 0; z < this.rows; z++) {
      for (let x = 0; x < this.cols; x++) {
        if (LEVEL_GRID[z][x] !== 'D') continue;
        const wx = (x + 0.5) * CELL;
        const wz = (z + 0.5) * CELL;

        const horizontalPass = this.isWallCell(x, z - 1) && this.isWallCell(x, z + 1);
        const doorW = CELL - 0.36;
        const doorH = 2.48;
        const doorT = 0.11;

        const container = new THREE.Group();
        container.position.set(wx, 0, wz);
        if (horizontalPass) {
          container.rotation.y = Math.PI / 2;
        }

        const lintel = new THREE.Mesh(new THREE.BoxGeometry(CELL, WALL_H - doorH, 0.28), mats.wallPlaster);
        lintel.position.set(0, doorH + (WALL_H - doorH) / 2, 0);
        container.add(lintel);

        const cfg = DOOR_CONFIGS[`${x},${z}`] || null;
        if (cfg) {
          const signMat = createSignMaterial(cfg.title, cfg.sub, cfg.bg);
          const signGeo = new THREE.PlaneGeometry(1.24, 0.42);
          const frontSign = new THREE.Mesh(signGeo, signMat);
          frontSign.position.set(0, doorH + 0.38, 0.148);
          const backSign = new THREE.Mesh(signGeo, signMat);
          backSign.position.set(0, doorH + 0.38, -0.148);
          backSign.rotation.y = Math.PI;
          container.add(frontSign, backSign);
        }

        const postGeo = new THREE.BoxGeometry(0.18, doorH, 0.24);
        const leftPost = new THREE.Mesh(postGeo, frameMat);
        leftPost.position.set(-CELL / 2 + 0.09, doorH / 2, 0);
        const rightPost = new THREE.Mesh(postGeo, frameMat);
        rightPost.position.set(CELL / 2 - 0.09, doorH / 2, 0);
        container.add(leftPost, rightPost);

        const pivot = new THREE.Group();
        pivot.position.set(-doorW / 2, 0, 0);
        container.add(pivot);

        const panel = new THREE.Mesh(new THREE.BoxGeometry(doorW, doorH, doorT), doorMat);
        panel.position.set(doorW / 2, doorH / 2, 0);
        pivot.add(panel);

        const handle = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.04, 0.16), handleMat);
        handle.position.set(doorW - 0.22, 1.05, 0);
        pivot.add(handle);

        // 如果是木板封门（402观察室），在门板上真实钉上两根斜木条（用撬棍撬开后移除！）
        let barricadeGroup = null;
        if (cfg?.lockType === 'crowbar') {
          barricadeGroup = new THREE.Group();
          const plankGeo = new THREE.BoxGeometry(doorW + 0.18, 0.16, 0.24);
          const p1 = new THREE.Mesh(plankGeo, mats.woodDoor);
          p1.position.set(0, 1.48, 0);
          p1.rotation.z = 0.12;
          const p2 = new THREE.Mesh(plankGeo, mats.woodDoor);
          p2.position.set(0, 0.96, 0);
          p2.rotation.z = -0.1;
          barricadeGroup.add(p1, p2);
          container.add(barricadeGroup);
        }

        // 如果是电子门禁（403/404），在门框旁安装真实红/绿指示灯盒
        let lockLightMat = null;
        if (cfg?.lockType === 'card_403' || cfg?.lockType === 'keypad_404') {
          lockLightMat = new THREE.MeshStandardMaterial({
            color: 0xcc2222,
            emissive: 0xcc2222,
            emissiveIntensity: 1.4
          });
          const pad = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.24, 0.28), mats.rustMetal);
          pad.position.set(CELL / 2 - 0.09, 1.35, 0);
          const led = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.04, 0.3), lockLightMat);
          led.position.set(CELL / 2 - 0.09, 1.42, 0);
          container.add(pad, led);
        }

        // 覆盖整个门洞的隐形交互热区（原地即可开关门，无需扭头找门板）
        const hitZone = new THREE.Mesh(
          new THREE.BoxGeometry(doorW + 0.12, doorH, 0.72),
          new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
        );
        hitZone.position.set(0, doorH / 2, 0);
        container.add(hitZone);

        this.scene.add(container);

        const initialLock = cfg?.lockType || null;
        const doorObj = {
          type: 'door',
          gx: x,
          gz: z,
          wx,
          wz,
          horizontalPass,
          pivot,
          panel,
          hitZone,
          barricadeGroup,
          lockLightMat,
          initialLock,
          lockType: initialLock,
          isOpen: false,
          angle: 0,
          targetAngle: 0,
          getPrompt: (state) => {
            if (doorObj.lockType === 'key_archive') {
              return state.inventory.key_archive
                ? '[E] 使用【教务处钥匙】开锁'
                : '门已反锁（需要【教务处钥匙】，可在公教一楼 101 找到）';
            }
            if (doorObj.lockType === 'crowbar') {
              return state.inventory.crowbar
                ? '[E] 使用【后勤撬棍】撬开封门木板'
                : '被施工木板钉死了（需要【后勤撬棍】，可在后勤维修间找到）';
            }
            if (doorObj.lockType === 'card_403') {
              return state.inventory.card_403
                ? '[E] 刷【河科大一卡通】解锁图书馆'
                : '电子门禁已锁定（需要【河科大一卡通】，可在工科一号楼找到）';
            }
            if (doorObj.lockType === 'keypad_404') {
              return '[E] 输入校史馆 404 建校 4 位密码';
            }
            return doorObj.isOpen ? '[E] 关上门' : '[E] 打开门';
          }
        };

        panel.userData.interactable = doorObj;
        hitZone.userData.interactable = doorObj;
        this.doors.push(doorObj);
        this.doorGridMap.set(`${x},${z}`, doorObj);
        this.interactables.push(hitZone, panel);
      }
    }
  }

  buildLockers() {
    const mats = this.assets.materials;
    const specs = [
      { gx: 1, gz: 1, rotY: 0, label: '配电房铁皮柜' },
      { gx: 17, gz: 1, rotY: 0, label: '档案室铁皮柜' },
      { gx: 1, gz: 5, rotY: Math.PI / 2, label: '402病房铁皮柜' },
      { gx: 1, gz: 11, rotY: Math.PI / 2, label: '西侧观察室铁皮柜' }
    ];

    const darkInteriorMat = new THREE.MeshStandardMaterial({ color: 0x090b0c, roughness: 0.95 });

    specs.forEach((s, idx) => {
      const pos = gridToWorld(s.gx, s.gz);
      const group = new THREE.Group();
      const offsetX = s.rotY === Math.PI / 2 ? -0.78 : 0;
      const offsetZ = s.rotY === 0 ? -0.78 : 0;
      group.position.set(pos.x + offsetX, 0, pos.z + offsetZ);
      group.rotation.y = s.rotY;

      const body = new THREE.Mesh(new THREE.BoxGeometry(0.95, 2.25, 0.72), mats.rustMetal);
      body.position.set(0, 1.125, 0);
      group.add(body);

      // 铁皮柜加入真实物理碰撞盒（不可穿模）
      group.updateMatrixWorld(true);
      const lBox = new THREE.Box3().setFromObject(body);
      this.walls.push({
        minX: lBox.min.x + 0.04,
        maxX: lBox.max.x - 0.04,
        minZ: lBox.min.z + 0.04,
        maxZ: lBox.max.z - 0.04
      });

      for (let i = 0; i < 4; i++) {
        const slit = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.04, 0.04), darkInteriorMat);
        slit.position.set(0, 1.65 + i * 0.1, 0.365);
        group.add(slit);
      }

      const handle = new THREE.Mesh(
        new THREE.BoxGeometry(0.05, 0.22, 0.06),
        new THREE.MeshStandardMaterial({ color: 0xb2a58c, metalness: 0.8, roughness: 0.3 })
      );
      handle.position.set(0.32, 1.15, 0.37);
      group.add(handle);

      this.scene.add(group);

      const forward = new THREE.Vector3(0, 0, 1).applyAxisAngle(new THREE.Vector3(0, 1, 0), s.rotY);
      const hidePos = group.position.clone().addScaledVector(forward, 0.05);
      hidePos.y = 1.6;
      const exitPos = group.position.clone().addScaledVector(forward, 1.05);

      const lockerObj = {
        type: 'locker',
        id: `locker_${idx}`,
        gx: s.gx,
        gz: s.gz,
        mesh: body,
        hidePos,
        exitPos,
        lookYaw: s.rotY,
        getPrompt: () => '[E] 躲进铁皮柜'
      };
      body.userData.interactable = lockerObj;
      this.lockers.push(lockerObj);
      this.interactables.push(body);
    });
  }

  buildLighting() {
    // 适度提升基础环境底光：关手电筒隐身时依然昏暗有压迫感，但能清晰看清墙面、门和家具轮廓，不再一片死黑
    const hemi = new THREE.HemisphereLight(0x4b5c63, 0x1a1f22, 0.64);
    this.scene.add(hemi);
    const ambient = new THREE.AmbientLight(0x2e393f, 0.36);
    this.scene.add(ambient);

    const lightSpots = [
      { gx: 2, gz: 14, color: 0xffe0b2, intensity: 6.5, emergency: false },
      { gx: 6, gz: 14, color: 0xc2d8cc, intensity: 5.5, emergency: true },
      { gx: 12, gz: 14, color: 0xc2d8cc, intensity: 5.2, emergency: true },
      { gx: 6, gz: 8, color: 0xc2d8cc, intensity: 5.6, emergency: true },
      { gx: 12, gz: 8, color: 0xc2d8cc, intensity: 5.4, emergency: true },
      { gx: 6, gz: 2, color: 0xbed4c8, intensity: 5.2, emergency: true },
      { gx: 12, gz: 2, color: 0xbed4c8, intensity: 5.0, emergency: true },
      { gx: 2, gz: 2, color: 0xffb36b, intensity: 6.4, emergency: true },
      { gx: 16, gz: 2, color: 0xedd6b4, intensity: 5.5, emergency: false },
      { gx: 9, gz: 5, color: 0xaad4cc, intensity: 5.0, emergency: false },
      { gx: 2, gz: 6, color: 0xbaccc2, intensity: 4.8, emergency: false },
      { gx: 16, gz: 6, color: 0xdcecff, intensity: 6.0, emergency: false },
      { gx: 16, gz: 10, color: 0xd93030, intensity: 7.2, emergency: true },
      { gx: 15, gz: 15, color: 0xebd2a9, intensity: 5.2, emergency: false }
    ];

    lightSpots.forEach((spot, idx) => {
      const p = gridToWorld(spot.gx, spot.gz);
      const modelId = idx % 2 === 0 ? 'mounted_fluorescent_lights' : 'caged_hanging_light';
      const lamp = this.assets.cloneProp(modelId, modelId === 'caged_hanging_light' ? 0.55 : 0.16);
      lamp.position.set(p.x, WALL_H - (modelId === 'caged_hanging_light' ? 0.55 : 0.16), p.z);
      this.scene.add(lamp);
      this.cullableProps.push({ obj: lamp, x: p.x, z: p.z });

      const pl = new THREE.PointLight(spot.color, spot.intensity, 15.5, 1.2);
      pl.position.set(p.x, WALL_H - 0.45, p.z);
      this.scene.add(pl);

      this.ceilingLights.push({
        light: pl,
        baseIntensity: spot.intensity,
        baseColor: new THREE.Color(spot.color),
        isEmergencyCapable: spot.emergency
      });
    });
  }

  /**
   * 精准摆放家具与所有拾取物：
   * 每个拾取物/档案纸条都严格放置在无遮挡的独立展示台顶面（y 精确贴合），绝不浮空、绝不被家具压住！
   */
  buildPropsAndObjectives() {
    const SOLID_PROPS = new Set([
      'WoodenTable_01',
      'drawer_cabinet',
      'old_bed_frame',
      'wheelchair_01',
      'steel_frame_shelves_01',
      'wooden_bookshelf_worn',
      'Barrel_01',
      'ArmChair_01',
      'SchoolChair_01',
      'covered_body'
    ]);

    const placeProp = (modelId, gx, gz, height, rotY = 0, ox = 0, oz = 0, oy = 0) => {
      const p = gridToWorld(gx, gz);
      const m = this.assets.cloneProp(modelId, height);
      m.position.set(p.x + ox, oy, p.z + oz);
      m.rotation.y = rotY;
      this.scene.add(m);
      this.cullableProps.push({ obj: m, x: p.x + ox, z: p.z + oz });

      // 为所有落地实体家具自动生成真实物理碰撞盒（微缩 0.06m 保证过道顺滑不卡脚，但绝对无法穿透！）
      if (oy === 0 && SOLID_PROPS.has(modelId)) {
        m.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(m);
        if (!box.isEmpty()) {
          const pad = 0.06;
          if (box.max.x - box.min.x > pad * 2 && box.max.z - box.min.z > pad * 2) {
            this.walls.push({
              minX: box.min.x + pad,
              maxX: box.max.x - pad,
              minZ: box.min.z + pad,
              maxZ: box.max.z - pad
            });
          }
        }
      }
      return m;
    };

    // 专属干净展示方台（带真实物理碰撞盒，玩家只能靠近查看/拾取，无法穿台而过！）
    const createPedestal = (gx, gz, ox = 0, oz = 0) => {
      const p = gridToWorld(gx, gz);
      const h = 0.8;
      const w = 0.76;
      const d = 0.58;
      const stand = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), this.assets.materials.woodDoor);
      stand.position.set(p.x + ox, h / 2, p.z + oz);
      this.scene.add(stand);

      this.walls.push({
        minX: p.x + ox - w / 2,
        maxX: p.x + ox + w / 2,
        minZ: p.z + oz - d / 2,
        maxZ: p.z + oz + d / 2
      });
      return { x: p.x + ox, y: h, z: p.z + oz };
    };

    // 1. 入口值班大厅（暖黄灯光 + 家具群 + 独立记录台）
    placeProp('WoodenTable_01', 1, 13, 0.78, 0, -0.1, -0.35);
    placeProp('desk_lamp_arm_01', 1, 13, 0.45, 0.6, -0.35, -0.35, 0.78);
    placeProp('SchoolChair_01', 1, 13, 0.85, 0.4, -0.1, 0.45);
    placeProp('ArmChair_01', 4, 13, 0.92, -Math.PI * 0.75, 0.25, -0.25);
    placeProp('drawer_cabinet', 4, 15, 0.98, Math.PI, 0.3, 0.55);
    placeProp('vintage_radio_transceiver', 4, 15, 0.32, Math.PI - 0.35, 0.3, 0.55, 0.98);
    placeProp('medical_box', 1, 15, 0.34, 0.5, -0.55, 0.6);
    placeProp('wall_clock', 3, 13, 0.44, 0, 0, -CELL / 2 + 0.06, 2.05);

    // 2. B2 配电房（西北角）
    placeProp('steel_frame_shelves_01', 4, 1, 1.95, 0, 0.2, -0.65);
    placeProp('steel_frame_shelves_01', 4, 3, 1.95, Math.PI, 0.2, 0.65);
    placeProp('Barrel_01', 1, 3, 0.92, 0.2, -0.5, 0.45);
    placeProp('Barrel_01', 2, 3, 0.92, 1.1, -0.6, 0.55);
    placeProp('cardboard_box_01', 3, 1, 0.5, 0.5, 0.2, -0.55);

    // 3. B2 档案室（东北角：成排铁架 + 书架 + 独立道具台）
    placeProp('steel_frame_shelves_01', 15, 1, 1.95, 0, 0, -0.65);
    placeProp('steel_frame_shelves_01', 16, 1, 1.95, 0, 0, -0.65);
    placeProp('wooden_bookshelf_worn', 14, 1, 1.92, Math.PI / 2, -0.62, 0.1);
    placeProp('drawer_cabinet', 17, 3, 0.98, -Math.PI / 2, 0.55, 0.3);
    placeProp('cardboard_box_01', 14, 3, 0.48, 0.4, -0.5, 0.55);

    // 4. 401 病房（中央北，双门穿行）
    placeProp('old_bed_frame', 8, 4, 1.15, Math.PI / 2, 0.05, 0.05);
    this.spookyWheelchair = placeProp('wheelchair_01', 10, 5, 1.02, -Math.PI / 2, 0.25, 0.05);
    placeProp('wooden_bookshelf_worn', 8, 5, 1.85, Math.PI / 2, -0.65, 0);
    placeProp('medical_box', 10, 4, 0.34, -0.4, 0.45, -0.45);

    // 5. 402 观察室（西中）
    placeProp('old_bed_frame', 2, 7, 1.15, 0, -0.25, 0.2);
    placeProp('drawer_cabinet', 4, 5, 0.98, -Math.PI / 2, 0.55, -0.2);
    placeProp('ArmChair_01', 2, 5, 0.92, 0.4, 0.1, -0.35);
    placeProp('wooden_bookshelf_worn', 1, 7, 1.85, Math.PI / 2, -0.65, 0.1);
    placeProp('SchoolChair_01', 4, 7, 0.85, -1.2, 0.35, 0.35);

    // 6. 403 诊疗解剖室（东中，惨白冷光）
    placeProp('covered_body', 15, 5, 0.72, 0.25, 0.15, -0.15);
    placeProp('drawer_cabinet', 17, 5, 0.98, -Math.PI / 2, 0.55, -0.1);
    placeProp('marble_bust_01', 17, 5, 0.58, -Math.PI / 2 - 0.2, 0.55, -0.1, 0.98);
    placeProp('steel_frame_shelves_01', 17, 7, 1.95, -Math.PI / 2, 0.55, 0.2);
    placeProp('Barrel_01', 14, 7, 0.9, 0.3, -0.5, 0.5);
    placeProp('SchoolChair_01', 16, 7, 0.85, -0.6, 0.2, 0.45);

    // 7. 404 禁闭室（东南，血红灯光）
    placeProp('old_bed_frame', 16, 12, 1.15, Math.PI, 0.2, 0.25);
    placeProp('drawer_cabinet', 17, 9, 0.98, Math.PI, 0.3, -0.55);
    placeProp('old_gas_mask', 17, 9, 0.28, -0.7, 0.3, -0.55, 0.98);
    placeProp('ArmChair_01', 14, 12, 0.92, 0.8, -0.3, 0.2);
    placeProp('steel_frame_shelves_01', 17, 11, 1.95, -Math.PI / 2, 0.6, 0.0);
    placeProp('Barrel_01', 14, 9, 0.9, 0.4, -0.5, -0.45);

    // 8. 西侧观察室
    placeProp('wheelchair_01', 3, 9, 1.02, 0.9, 0.1, -0.2);
    placeProp('steel_frame_shelves_01', 1, 9, 1.95, Math.PI / 2, -0.65, -0.2);
    placeProp('WoodenTable_01', 3, 11, 0.78, Math.PI, 0.1, 0.4);
    placeProp('desk_lamp_arm_01', 3, 11, 0.45, -1.8, -0.2, 0.4, 0.78);
    placeProp('ArmChair_01', 4, 9, 0.92, -2.3, 0.25, -0.2);

    // 9. 中央消毒室
    placeProp('steel_frame_shelves_01', 9, 10, 1.95, 0, 0, -0.6);
    placeProp('WoodenTable_01', 9, 12, 0.78, 0, 0, 0.35);
    placeProp('medical_box', 9, 12, 0.34, 0.2, 0.25, 0.35, 0.78);
    placeProp('Barrel_01', 10, 10, 0.9, 0.1, 0.45, -0.45);

    // 10. 东侧维修间（东南下）
    placeProp('steel_frame_shelves_01', 17, 14, 1.95, -Math.PI / 2, 0.6, -0.1);
    placeProp('Barrel_01', 16, 14, 0.92, 0.4, 0.1, -0.4);
    placeProp('Barrel_01', 17, 15, 0.92, 1.3, 0.4, 0.4);
    placeProp('cardboard_box_01', 14, 15, 0.48, 0.3, -0.4, 0.5);

    // 走廊拐角氛围点缀
    placeProp('Barrel_01', 6, 1, 0.9, 0.2, -0.75, -0.75);
    placeProp('cardboard_box_01', 12, 1, 0.45, 0.6, 0.75, -0.75);

    // =========================================================================
    // 全部关键拾取物与档案纸条：严格放在各自干净独立的展示方台正中心顶面（绝对零浮空、零遮挡！）
    // =========================================================================

    // [开元门卫室] 档案 #1：开元教学楼午夜断电通知
    const sLobbyNote = createPedestal(3, 15, 0, 0.25);
    this.createNoteOnTop(NOTES_DATA[0], sLobbyNote.x, sLobbyNote.y, sLobbyNote.z);

    // [公教一楼 101] 道具 #1：教务处钥匙
    const sKeyArchive = createPedestal(9, 4, 0, -0.2);
    this.createKeyPickup('key_archive', '教务处钥匙', sKeyArchive.x, sKeyArchive.y, sKeyArchive.z, 0xe8c15a);

    // [后勤维修间] 道具 #2：后勤撬棍（真实 crowbar_01 3D 模型）
    const sCrowbar = createPedestal(15, 15, 0, 0.25);
    this.createCrowbarPickup(sCrowbar.x, sCrowbar.y, sCrowbar.z);

    // [教务处档案室] 保险丝 #1 + 档案 #2（密码前半段 19）
    const sArchive = createPedestal(15, 2, 0, 0);
    this.createFuseOnTop('fuse_1', '教务档案室保险丝 #1', sArchive.x - 0.18, sArchive.y, sArchive.z);
    this.createNoteOnTop(NOTES_DATA[1], sArchive.x + 0.18, sArchive.y, sArchive.z);

    // [工科一号楼] 保险丝 #2 + 道具 #3：河科大一卡通
    const s402 = createPedestal(3, 6, 0, 0);
    this.createFuseOnTop('fuse_2', '工科一号楼保险丝 #2', s402.x - 0.18, s402.y, s402.z);
    this.createCardPickup('card_403', '河科大一卡通', s402.x + 0.18, s402.y, s402.z);

    // [图书馆典藏室] 保险丝 #3 + 档案 #3（密码后半段 52）
    const s403 = createPedestal(15, 6, 0, 0.2);
    this.createFuseOnTop('fuse_3', '图书馆保险丝 #3', s403.x - 0.18, s403.y, s403.z);
    this.createNoteOnTop(NOTES_DATA[2], s403.x + 0.18, s403.y, s403.z);

    // [校史馆 404] 保险丝 #4 + 档案 #4（鼎宝青铜铭文考据手记）
    const s404 = createPedestal(15, 10, 0, 0);
    this.createFuseOnTop('fuse_4', '校史馆404保险丝 #4', s404.x - 0.18, s404.y, s404.z);
    this.createNoteOnTop(NOTES_DATA[3], s404.x + 0.18, s404.y, s404.z);

    this.buildBreakerBox(2, 1);
    this.buildExitGate(2, 15);
    this.buildCampusGuideBoards();
  }

  /**
   * 在公教1楼安全屋及东西主干连廊墙面悬挂「河南科技大学 · 开元校区官方建筑群导览牌」
   */
  buildCampusGuideBoards() {
    const guideMat = createCampusGuideMaterial(
      '河南科技大学 · 开元校区楼宇与学院导览',
      'KAIYUAN CAMPUS ONLY (洛龙区开元大道263号 · 严禁与西苑老校区混淆)',
      [
        ['公教1-5楼', '公教1楼(安全值班) · 公教2-5楼(公共教学/二楼空中连廊)'],
        ['工科1-3楼', '工科1(材料学院) · 工科2(信息学院) · 工科3(土木建筑学院)'],
        ['工科4-6楼', '工科4(数学与统计) · 工科5(化学化工) · 工科6(综合教学)'],
        ['农医/文科', '农医教(医学/护理/农林动科) · 文科1-2楼(人文经管法外)'],
        ['乾菁嘉园', '菁12蜜雪冰城 · 菁11菜鸟驿站 · 乾园商街 · 四人上床下桌/六人上下铺']
      ]
    );
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x3b1c5a, roughness: 0.45, metalness: 0.5 });

    const mountBoard = (x, y, z, rotY) => {
      const grp = new THREE.Group();
      grp.position.set(x, y, z);
      grp.rotation.y = rotY;
      const frame = new THREE.Mesh(new THREE.BoxGeometry(2.14, 1.44, 0.045), frameMat);
      const face = new THREE.Mesh(new THREE.PlaneGeometry(2.04, 1.34), guideMat);
      face.position.z = 0.025;
      grp.add(frame, face);
      this.scene.add(grp);
    };

    // 1. 入口安全屋（公教1楼）北墙内侧，进游戏抬头可见官方校园导览牌！
    const lobbyNorth = gridToWorld(3, 13);
    mountBoard(lobbyNorth.x, 1.78, lobbyNorth.z - CELL / 2 + 0.04, 0);

    // 2. 西侧主干连廊北端墙面
    const westCorr = gridToWorld(6, 1);
    mountBoard(westCorr.x + 1.1, 1.85, westCorr.z - CELL / 2 + 0.04, 0);

    // 3. 中央北走廊南面墙体
    const midCorr = gridToWorld(9, 8);
    mountBoard(midCorr.x, 1.85, midCorr.z - CELL / 2 + 0.04, 0);
  }

  /**
   * 摆放 4 位不同真实穿搭的河科大教职工 3D NPC（东亚写实人物，各自独立服装贴图，绝不浮空、绝不坐姿、绝不挥手！）
   */
  buildNPCs() {
    const sc = document.createElement('canvas');
    sc.width = 64;
    sc.height = 64;
    const sctx = sc.getContext('2d');
    const sg = sctx.createRadialGradient(32, 32, 4, 32, 32, 30);
    sg.addColorStop(0, 'rgba(0,0,0,0.78)');
    sg.addColorStop(1, 'rgba(0,0,0,0)');
    sctx.fillStyle = sg;
    sctx.fillRect(0, 0, 64, 64);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: new THREE.CanvasTexture(sc),
      transparent: true,
      depthWrite: false
    });

    NPCS_DATA.forEach((cfg) => {
      const gltf = this.assets.gltfRaw[cfg.modelKey];
      if (!gltf || !gltf.scene) return;

      const model = gltf.scene;

      // 完整保留每个 NPC 自身的高精写实穿搭贴图，仅微调粗糙度与金属度让布料在手电光下更真实自然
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

      // 将标准 A-Pose 双臂自然放松垂于身侧，呈现沉稳站立的真实人物姿态（绝对不傻挥手！）
      const lArm = model.getObjectByName('LeftArm');
      const rArm = model.getObjectByName('RightArm');
      const lFore = model.getObjectByName('LeftForeArm');
      const rFore = model.getObjectByName('RightForeArm');
      if (lArm) lArm.rotation.x += 0.14;
      if (rArm) rArm.rotation.x += 0.14;
      if (lFore) lFore.rotation.x += 0.12;
      if (rFore) rFore.rotation.x += 0.12;

      // 精确按真人身高归一化，并将鞋底最低点严格对齐地面 y = 0.00m（绝不浮空、绝不陷地！）
      model.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(model);
      const size = new THREE.Vector3();
      box.getSize(size);

      const targetH = cfg.height || 1.75;
      const scale = size.y > 0.001 ? targetH / size.y : 1.0;
      model.scale.setScalar(scale);

      model.updateMatrixWorld(true);
      const box2 = new THREE.Box3().setFromObject(model);
      const center2 = new THREE.Vector3();
      box2.getCenter(center2);
      model.position.set(-center2.x, -box2.min.y, -center2.z);

      const p = gridToWorld(cfg.gx, cfg.gz);
      const container = new THREE.Group();
      container.position.set(p.x + cfg.ox, 0, p.z + cfg.oz);
      container.rotation.y = cfg.rotY;
      container.add(model);

      const shadow = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.92), shadowMat);
      shadow.rotation.x = -Math.PI / 2;
      shadow.position.y = 0.015;
      container.add(shadow);

      const hitBox = new THREE.Mesh(
        new THREE.BoxGeometry(0.75, 1.85, 0.75),
        new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
      );
      hitBox.position.y = 0.95;
      container.add(hitBox);

      const npcObj = {
        type: 'npc',
        npcData: cfg,
        getPrompt: () => `[E] 与【${cfg.name}】对话`
      };
      hitBox.userData.interactable = npcObj;
      this.interactables.push(hitBox);

      this.scene.add(container);
      this.npcEntities.push({
        container,
        baseYaw: cfg.rotY,
        x: container.position.x,
        z: container.position.z
      });
      this.cullableProps.push({ obj: container, x: container.position.x, z: container.position.z, maxDistSq: 16 * 16 });

      this.walls.push({
        minX: container.position.x - 0.3,
        maxX: container.position.x + 0.3,
        minZ: container.position.z - 0.3,
        maxZ: container.position.z + 0.3
      });
    });
  }

  /**
   * 额外 8 位河科大 × 洛阳本土特色校园生态 NPC（加上 4 位核心教职工 = 全校共 12 位可互动 NPC！）
   * 共享轻量几何体与材质，零骨骼蒙皮开销，双脚严格贴地 y=0 配阴影，让开元校区充满鲜活校园烟火气！
   */
  buildCampusCrowdNPCs() {
    const crowdSpecs = [
      {
        id: 'crowd_1',
        name: '摄影社 · 抖音学长',
        title: '河科大新媒体摄影社（公教1楼门口）',
        gx: 3, gz: 15, ox: 0.35, oz: -0.3, rotY: Math.PI * 0.85,
        coat: 0x3b2a5c, pants: 0x1b1e28, hair: 0x161414, pack: true,
        dialog:
          '学弟/学妹！我正在拍《子夜云游河南科技大学》的抖音爆款素材呢，结果全校突然断电了！\n\n' +
          '送你一个独家保命神器：按 [V] 键（手机点右下角 📷 相机按钮）可以随时切出【河科大灵视相机】，按快门拍下带「洛阳·开元大道263号」定位水印的实拍照片！\n\n' +
          '最绝的是：相机闪光灯可以瞬间【致盲定身紫金鼎宝 2.5 秒】！被追到绝境时回头给它拍一张“死亡自拍”，直接丝滑逃生！'
      },
      {
        id: 'crowd_2',
        name: '乾园 · 干饭同学',
        title: '河科大乾园生活区（东南大道）',
        gx: 11, gz: 14, ox: 0.45, oz: 0.55, rotY: -Math.PI * 0.5,
        coat: 0x7c3424, pants: 0x222630, hair: 0x1a1715, pack: true,
        dialog:
          '救命啊！我刚从乾园地下商业街喝完一碗热腾腾的【洛阳牛肉汤】配饼丝回来，准备回宿舍睡觉，怎么开元校区全黑了？！\n\n' +
          '刚才看到一个两米高的紫色大鼎迈着大步从校史馆那边走过去，我还以为自己熬夜看花眼了……前面工科6号楼后勤间有撬棍，你快去看看！'
      },
      {
        id: 'crowd_3',
        name: '琴湖 · 夜跑学长',
        title: '河科大体育学院（琴湖湖畔）',
        gx: 8, gz: 8, ox: -0.35, oz: 0.72, rotY: 0.25,
        coat: 0x1d4f6e, pants: 0x171b22, hair: 0x141313, pack: false,
        dialog:
          '呼……本来想趁着凉快绕着咱们【琴湖】跑个五公里，月光洒在湖面上多好看啊！\n\n' +
          '结果跑到一半听见身后传来哐哐的金属脚步声，回头一看居然是校徽上的【紫金鼎宝】活了！记住：撞见它千万别跑直线，按 [F] 关手电或者直接用灵视相机闪光灯定住它！'
      },
      {
        id: 'crowd_4',
        name: '嘉园 · 文科汉服学姐',
        title: '河科大文科1-2号楼（人文学院）',
        gx: 2, gz: 10, ox: 0.45, oz: -0.35, rotY: Math.PI * 0.4,
        coat: 0x6b2f5c, pants: 0x2b1d2e, hair: 0x191416, pack: false,
        dialog:
          '晚上好呀同学～明天洛阳牡丹文化节就要开幕了，我刚在文科1-2号楼和社团排练完应天门汉服走秀。\n\n' +
          '听说校园里散落着 4 枚发光的【洛阳河洛印记】（龙门石窟、国色牡丹、隋唐应天门、洛阳牛肉汤），集齐它们不仅能点亮洛阳文化图鉴，还能获得移速祝福哦！'
      },
      {
        id: 'crowd_5',
        name: '菁园 · 临床医学生',
        title: '河科大农医教（医学院）',
        gx: 9, gz: 11, ox: -0.45, oz: -0.35, rotY: Math.PI * 0.2,
        coat: 0xd9dde6, pants: 0x202630, hair: 0x181718, pack: true,
        dialog:
          '别提了，在【农医教】背《系统解剖学》背到零点，正准备回菁园宿舍呢，灯“啪”一下全灭了！\n\n' +
          '这栋农医教左右两扇门互通东西大道，被紫金鼎宝追的时候可以穿楼绕桩甩开它，特别好用！'
      },
      {
        id: 'crowd_6',
        name: '图书馆 · 考研学霸',
        title: '河科大开元图书馆（北广场）',
        gx: 8, gz: 2, ox: -0.45, oz: -0.45, rotY: Math.PI * 0.15,
        coat: 0x2a4538, pants: 0x1a1e24, hair: 0x151414, pack: true,
        dialog:
          '嘘——再让我背完这页肖四！哪怕紫金鼎宝在北大门大鼎广场巡逻，也不能耽误我一战上岸！\n\n' +
          '对了，西北角【工科4-6号楼·配电房】就在左边不远，等你集齐 4 枚保险丝就冲过去合闸！'
      },
      {
        id: 'crowd_7',
        name: '洛阳文旅 · 志愿向导',
        title: '神都洛阳 · 高校志愿服务队',
        gx: 10, gz: 2, ox: 0.45, oz: -0.45, rotY: -Math.PI * 0.15,
        coat: 0x8a3b2c, pants: 0x1e222a, hair: 0x191514, pack: false,
        dialog:
          '欢迎云游古都洛阳 · 河南科技大学开元校区！走出咱们开元北大门，沿着开元大道往东就是洛阳博物馆、隋唐城遗址植物园，往南直通【龙门石窟】和【关林】！\n\n' +
          '这座城市有十三朝古都的厚重，也有咱们河科大 1952 年一路走来的硬核工科底蕴！祝你今晚顺利脱险！'
      },
      {
        id: 'crowd_8',
        name: '北门 · 夜班保安大叔',
        title: '开元大道263号值班岗',
        gx: 7, gz: 14, ox: -0.35, oz: 0.65, rotY: -Math.PI * 0.85,
        coat: 0x1a2842, pants: 0x131824, hair: 0x2a292b, pack: false,
        dialog:
          '同学，大半夜还在开元大道溜达呢？赶紧回【公教1楼·安全值班室】或者快点找齐 4 枚保险丝合闸！\n\n' +
          '我在这守门十年了，头一回见校史馆那尊紫色大鼎自己长腿出来查寝——不过只要你关了手电筒，它眼神不好使，绝对看不见你！'
      }
    ];

    const skinMat = new THREE.MeshStandardMaterial({ color: 0xe2b89b, roughness: 0.72 });
    const shoeMat = new THREE.MeshStandardMaterial({ color: 0x17181c, roughness: 0.85 });
    const packMat = new THREE.MeshStandardMaterial({ color: 0x26242b, roughness: 0.8 });

    const sc = document.createElement('canvas');
    sc.width = 64;
    sc.height = 64;
    const sctx = sc.getContext('2d');
    const sg = sctx.createRadialGradient(32, 32, 4, 32, 32, 30);
    sg.addColorStop(0, 'rgba(0,0,0,0.75)');
    sg.addColorStop(1, 'rgba(0,0,0,0)');
    sctx.fillStyle = sg;
    sctx.fillRect(0, 0, 64, 64);
    const shadowMat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false });

    const legGeo = new THREE.CylinderGeometry(0.068, 0.056, 0.78, 8);
    const shoeGeo = new THREE.BoxGeometry(0.11, 0.07, 0.22);
    const torsoGeo = new THREE.BoxGeometry(0.4, 0.58, 0.22);
    const armGeo = new THREE.CylinderGeometry(0.05, 0.042, 0.52, 8);
    const headGeo = new THREE.SphereGeometry(0.125, 12, 10);
    const hairGeo = new THREE.SphereGeometry(0.132, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.56);
    const packGeo = new THREE.BoxGeometry(0.28, 0.38, 0.14);

    crowdSpecs.forEach((cfg) => {
      const coatMat = new THREE.MeshStandardMaterial({ color: cfg.coat, roughness: 0.78 });
      const pantsMat = new THREE.MeshStandardMaterial({ color: cfg.pants, roughness: 0.84 });
      const hairMat = new THREE.MeshStandardMaterial({ color: cfg.hair, roughness: 0.9 });

      const container = new THREE.Group();
      const p = gridToWorld(cfg.gx, cfg.gz);
      container.position.set(p.x + cfg.ox, 0, p.z + cfg.oz);
      container.rotation.y = cfg.rotY;

      // 双脚与双腿（严格贴地 y = 0）
      for (const s of [-1, 1]) {
        const leg = new THREE.Mesh(legGeo, pantsMat);
        leg.position.set(s * 0.095, 0.44, 0);
        const shoe = new THREE.Mesh(shoeGeo, shoeMat);
        shoe.position.set(s * 0.095, 0.035, 0.04);
        container.add(leg, shoe);
      }

      // 上身外套 + 双臂自然下垂
      const torso = new THREE.Mesh(torsoGeo, coatMat);
      torso.position.set(0, 1.12, 0);
      container.add(torso);

      for (const s of [-1, 1]) {
        const arm = new THREE.Mesh(armGeo, coatMat);
        arm.position.set(s * 0.24, 1.09, 0);
        arm.rotation.z = s * 0.06;
        container.add(arm);
      }

      if (cfg.pack) {
        const pack = new THREE.Mesh(packGeo, packMat);
        pack.position.set(0, 1.12, -0.17);
        container.add(pack);
      }

      // 头部 + 发型
      const head = new THREE.Mesh(headGeo, skinMat);
      head.position.set(0, 1.56, 0);
      const hair = new THREE.Mesh(hairGeo, hairMat);
      hair.position.set(0, 1.57, -0.01);
      container.add(head, hair);

      const shadow = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 0.85), shadowMat);
      shadow.rotation.x = -Math.PI / 2;
      shadow.position.y = 0.015;
      container.add(shadow);

      const hitBox = new THREE.Mesh(
        new THREE.BoxGeometry(0.72, 1.75, 0.72),
        new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
      );
      hitBox.position.y = 0.9;
      container.add(hitBox);

      hitBox.userData.interactable = {
        type: 'npc',
        npcData: cfg,
        getPrompt: () => `[E] 与【${cfg.name}】对话`
      };
      this.interactables.push(hitBox);
      this.scene.add(container);

      this.npcEntities.push({ container, baseYaw: cfg.rotY, x: container.position.x, z: container.position.z });
      this.cullableProps.push({ obj: container, x: container.position.x, z: container.position.z, maxDistSq: 15 * 15 });
      this.walls.push({
        minX: container.position.x - 0.28,
        maxX: container.position.x + 0.28,
        minZ: container.position.z - 0.28,
        maxZ: container.position.z + 0.28
      });
    });
  }

  /**
   * 4 枚「神都洛阳 · 河洛印记」地标文化彩蛋（龙门石窟、国色牡丹、隋唐应天门、洛阳牛肉汤）
   */
  buildLuoyangRelics() {
    const relics = [
      {
        id: 'relic_longmen',
        label: '洛阳印记 · 龙门石窟',
        desc: '伊阙两岸石刻千年，奉先寺卢舍那大佛微笑守望神都洛阳！已激活【河洛祝福：移速小幅提升】！',
        gx: 9, gz: 2, ox: 0, oz: 0.45, color: 0xf59e0b
      },
      {
        id: 'relic_peony',
        label: '洛阳印记 · 国色牡丹',
        desc: '“唯有牡丹真国色，花开时节动京城！”来自河科大文科楼与王城公园的春日牡丹印记！',
        gx: 3, gz: 10, ox: 0, oz: 0, color: 0xec4899
      },
      {
        id: 'relic_yingtian',
        label: '洛阳印记 · 隋唐应天门',
        desc: '隋唐洛阳城宫城正南门，万国来朝的盛世气象！解锁河洛古都图鉴！',
        gx: 10, gz: 8, ox: 0.65, oz: -0.65, color: 0xa855f7
      },
      {
        id: 'relic_soup',
        label: '洛阳印记 · 洛阳牛肉汤',
        desc: '清晨一碗热气腾腾的洛阳牛肉汤配焦香饼丝——河科大学生乾园干饭人的灵魂燃料！',
        gx: 10, gz: 11, ox: 0.35, oz: 0.2, color: 0x38bdf8
      }
    ];

    relics.forEach((r) => {
      const p = gridToWorld(r.gx, r.gz);
      const grp = new THREE.Group();
      grp.position.set(p.x + r.ox, 0.92, p.z + r.oz);

      const gem = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.16, 0),
        new THREE.MeshStandardMaterial({
          color: r.color,
          emissive: r.color,
          emissiveIntensity: 0.85,
          roughness: 0.2,
          metalness: 0.6
        })
      );
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.24, 0.018, 8, 20),
        new THREE.MeshBasicMaterial({ color: 0xfef3c7 })
      );
      ring.rotation.x = Math.PI / 2;

      const hit = new THREE.Mesh(
        new THREE.BoxGeometry(0.45, 0.55, 0.45),
        new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
      );
      grp.add(gem, ring, hit);
      this.scene.add(grp);

      const obj = {
        type: 'relic',
        id: r.id,
        label: r.label,
        desc: r.desc,
        group: grp,
        collected: false,
        getPrompt: () => `[E] 收集【${r.label}】`
      };
      hit.userData.interactable = obj;
      this.interactables.push(hit);
    });
  }

  createFuseOnTop(id, label, x, topY, z) {
    const group = new THREE.Group();
    // 圆柱半径 0.055，中心放在 topY + 0.055，底面 100% 紧贴桌面零浮空！
    group.position.set(x, topY + 0.055, z);

    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.055, 0.24, 14),
      new THREE.MeshStandardMaterial({
        color: 0xe6b553,
        emissive: 0x7a4a08,
        emissiveIntensity: 1.0,
        metalness: 0.72,
        roughness: 0.25
      })
    );
    body.rotation.z = Math.PI / 2;
    group.add(body);
    this.scene.add(group);

    const obj = {
      type: 'fuse',
      id,
      label,
      group,
      collected: false,
      getPrompt: () => `[E] 拾取 ${label}`
    };
    body.userData.interactable = obj;
    this.interactables.push(body);
  }

  createKeyPickup(id, label, x, topY, z, colorHex) {
    const group = new THREE.Group();
    group.position.set(x, topY + 0.025, z);

    const mat = new THREE.MeshStandardMaterial({
      color: colorHex,
      emissive: 0x664912,
      emissiveIntensity: 0.9,
      metalness: 0.85,
      roughness: 0.22
    });
    const bow = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.015, 8, 16), mat);
    bow.rotation.x = Math.PI / 2;
    bow.position.x = -0.07;
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.02, 0.024), mat);
    shaft.position.x = 0.04;
    const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.02, 0.05), mat);
    tooth.position.set(0.09, 0, 0.025);
    // 扩大一点不可见交互热区方便瞄准拾取
    const hit = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.16, 0.24),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
    );
    group.add(bow, shaft, tooth, hit);
    this.scene.add(group);

    const obj = {
      type: 'item',
      id,
      label,
      group,
      collected: false,
      getPrompt: () => `[E] 拾取【${label}】`
    };
    hit.userData.interactable = obj;
    this.interactables.push(hit);
  }

  createCrowbarPickup(x, topY, z) {
    const group = new THREE.Group();
    group.position.set(x, topY + 0.02, z);

    const prop = this.assets.cloneProp('crowbar_01', 0.16);
    prop.rotation.x = Math.PI / 2;
    prop.rotation.z = 0.35;
    group.add(prop);

    const hit = new THREE.Mesh(
      new THREE.BoxGeometry(0.55, 0.2, 0.35),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
    );
    hit.position.y = 0.06;
    group.add(hit);
    this.scene.add(group);

    const obj = {
      type: 'item',
      id: 'crowbar',
      label: '后勤撬棍',
      group,
      collected: false,
      getPrompt: () => '[E] 拾取【后勤撬棍】（可撬开工科1-3号楼封门木板）'
    };
    hit.userData.interactable = obj;
    this.interactables.push(hit);
  }

  createCardPickup(id, label, x, topY, z) {
    const group = new THREE.Group();
    group.position.set(x, topY + 0.012, z);

    const card = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.014, 0.12),
      new THREE.MeshStandardMaterial({
        color: 0x3b8ec4,
        emissive: 0x123e5e,
        emissiveIntensity: 0.95,
        roughness: 0.35,
        metalness: 0.2
      })
    );
    const hit = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.14, 0.24),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
    );
    group.add(card, hit);
    this.scene.add(group);

    const obj = {
      type: 'item',
      id,
      label,
      group,
      collected: false,
      getPrompt: () => `[E] 拾取【${label}】（可刷开工科5号楼典藏室门禁）`
    };
    hit.userData.interactable = obj;
    this.interactables.push(hit);
  }

  createNoteOnTop(noteData, x, topY, z) {
    const paper = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.014, 0.36),
      new THREE.MeshStandardMaterial({
        color: 0xe0d5bc,
        emissive: 0x2e281d,
        emissiveIntensity: 0.55,
        roughness: 0.88
      })
    );
    // 底面严格贴合在 topY，绝不浮空
    paper.position.set(x, topY + 0.008, z);
    paper.rotation.y = (Math.random() - 0.5) * 0.25;
    this.scene.add(paper);

    const obj = {
      type: 'note',
      noteData,
      getPrompt: () => `[E] 阅读档案：${noteData.title}`
    };
    paper.userData.interactable = obj;
    this.interactables.push(paper);
  }

  buildBreakerBox(gx, gz) {
    const p = gridToWorld(gx, gz);
    const group = new THREE.Group();
    group.position.set(p.x, 1.45, gz * CELL + 0.14);

    const box = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.25, 0.28), this.assets.materials.rustMetal);
    group.add(box);

    const lampMat = new THREE.MeshStandardMaterial({
      color: 0xb92222,
      emissive: 0xb92222,
      emissiveIntensity: 1.5
    });
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 12), lampMat);
    lamp.position.set(0.28, 0.42, 0.15);
    group.add(lamp);

    this.scene.add(group);

    this.breakerBox = {
      type: 'breaker',
      gx,
      gz,
      activated: false,
      lampMat,
      worldPos: group.position.clone(),
      getPrompt: (state) => {
        if (this.breakerBox.activated) return '配电总闸已合闸（紧急出口已通电！）';
        if (state.fuses < 4) return `配电总箱（缺少保险丝：当前 ${state.fuses}/4）`;
        return '[E] 装入 4 枚保险丝并拉下紧急合闸！';
      }
    };
    box.userData.interactable = this.breakerBox;
    this.interactables.push(box);
  }

  buildExitGate(gx, gz) {
    const p = gridToWorld(gx, gz);
    const group = new THREE.Group();
    group.position.set(p.x, 0, (gz + 1) * CELL - 0.1);

    const gate = new THREE.Mesh(new THREE.BoxGeometry(1.9, 2.65, 0.18), this.assets.materials.rustMetal);
    gate.position.y = 1.325;
    group.add(gate);

    this.exitIndicatorMat = new THREE.MeshStandardMaterial({
      color: 0xaa1d1d,
      emissive: 0xaa1d1d,
      emissiveIntensity: 1.5
    });
    const ind = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.14, 0.08), this.exitIndicatorMat);
    ind.position.set(0, 2.82, -0.1);
    group.add(ind);

    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(1.45, 0.48),
      createSignMaterial('开元教学楼出口', 'HAUST EXIT // 1952', '#381616', '#f0cccc')
    );
    sign.position.set(0, 2.22, -0.105);
    sign.rotation.y = Math.PI;
    group.add(sign);

    this.scene.add(group);

    this.exitGate = {
      type: 'exit',
      gx,
      gz,
      worldPos: group.position.clone(),
      getPrompt: (state) =>
        state.powerRestored
          ? '[E] 拉开防爆铁门，逃出地下二层！'
          : '紧急出口铁门已断电反锁（需在配电房装齐 4 枚保险丝合闸）'
    };
    gate.userData.interactable = this.exitGate;
    this.interactables.push(gate);
  }

  buildWallDecals() {
    // 开元门卫室北墙挂上河南科技大学校训牌「明德博学 · 日新笃行」
    const pMotto = gridToWorld(2, 13);
    const mottoSign = new THREE.Mesh(
      new THREE.PlaneGeometry(1.9, 0.62),
      createSignMaterial('明德博学 · 日新笃行', '河南科技大学 · HAUST 1952', '#1d3247', '#f0dfb4')
    );
    mottoSign.position.set(pMotto.x, 2.25, 13 * CELL + 0.02);
    this.scene.add(mottoSign);

    const p404 = gridToWorld(15, 9);
    const bloodWall = new THREE.Mesh(
      new THREE.PlaneGeometry(1.85, 1.85),
      createBloodDecalMaterial('text', '鼎宝来了')
    );
    bloodWall.position.set(p404.x + 0.5, 1.65, 9 * CELL + 0.015);
    this.scene.add(bloodWall);

    const bloodFloorSpots = [
      [15, 10],
      [12, 10],
      [15, 5],
      [9, 5],
      [6, 8]
    ];
    const splatterMat = createBloodDecalMaterial('splatter');
    bloodFloorSpots.forEach(([gx, gz]) => {
      const p = gridToWorld(gx, gz);
      const decal = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 1.75), splatterMat);
      decal.rotation.x = -Math.PI / 2;
      decal.rotation.z = Math.random() * Math.PI * 2;
      decal.position.set(p.x, 0.012, p.z);
      this.scene.add(decal);
    });
  }

  update(dt, time, emergencyMode = false, entityNearFactor = 0, focusPos = null) {
    for (const d of this.doors) {
      d.angle += (d.targetAngle - d.angle) * Math.min(1, dt * 8);
      d.pivot.rotation.y = d.angle;
    }

    // 3A 风格自然 NPC 行为：仅对可见且 3.8m 内的 NPC 平滑转身（不可见直接跳过，省 CPU）
    if (focusPos && this.npcEntities.length > 0) {
      for (const n of this.npcEntities) {
        if (!n.container.visible) continue;
        const dx = focusPos.x - n.x;
        const dz = focusPos.z - n.z;
        const distSq = dx * dx + dz * dz;
        const targetYaw = distSq < 14.5 ? Math.atan2(dx, dz) : n.baseYaw;
        let diff = targetYaw - n.container.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        n.container.rotation.y += diff * Math.min(1, dt * 3.5);
      }
    }

    if (focusPos) {
      // 合并光源裁剪 + 道具/高模 NPC 视距裁剪：每 0.18 秒执行一次，零数组分配、零 GC 抖动！
      this.cullTimer -= dt;
      if (this.cullTimer <= 0) {
        this.cullTimer = 0.18;

        // 1. 启用离玩家最近的 4 盏吸顶灯，立体光影更通透细腻
        const sorted = this.ceilingLights
          .map((c) => {
            const dx = c.light.position.x - focusPos.x;
            const dz = c.light.position.z - focusPos.z;
            c._distSq = dx * dx + dz * dz;
            return c;
          })
          .sort((a, b) => a._distSq - b._distSq);
        for (let i = 0; i < sorted.length; i++) {
          const c = sorted[i];
          const active = i < 4 && c._distSq < 260;
          c.light.visible = active;
          if (!active) continue;
          if (emergencyMode) {
            if (c.isEmergencyCapable) {
              c.light.color.setHex(0xc42020);
              c.light.intensity = c.baseIntensity * 0.78;
            } else {
              c.light.intensity = 0.45;
            }
          } else {
            c.light.color.copy(c.baseColor);
            c.light.intensity = c.baseIntensity;
          }
        }

        // 2. 高清大视距裁剪（普通家具 18m，骨骼蒙皮 NPC 16m）
        const defaultMaxSq = 18 * 18;
        for (const item of this.cullableProps) {
          const dx = item.x - focusPos.x;
          const dz = item.z - focusPos.z;
          const limitSq = item.maxDistSq || defaultMaxSq;
          item.obj.visible = dx * dx + dz * dz <= limitSq;
        }
      }
    }
  }

  pushOutOfDoor(door, pos, radius = 0.42) {
    const safeDist = 0.22 + radius;
    if (door.horizontalPass) {
      const dx = pos.x - door.wx;
      if (Math.abs(dx) < safeDist && Math.abs(pos.z - door.wz) < CELL / 2) {
        const dir = dx >= 0 ? 1 : -1;
        const nx = door.wx + dir * safeDist;
        if (!this.collides(nx, pos.z, 0.34, true)) {
          pos.x = nx;
        } else if (!this.collides(door.wx - dir * safeDist, pos.z, 0.34, true)) {
          pos.x = door.wx - dir * safeDist;
        }
      }
    } else {
      const dz = pos.z - door.wz;
      if (Math.abs(dz) < safeDist && Math.abs(pos.x - door.wx) < CELL / 2) {
        const dir = dz >= 0 ? 1 : -1;
        const nz = door.wz + dir * safeDist;
        if (!this.collides(pos.x, nz, 0.34, true)) {
          pos.z = nz;
        } else if (!this.collides(pos.x, door.wz - dir * safeDist, 0.34, true)) {
          pos.z = door.wz - dir * safeDist;
        }
      }
    }
  }

  /**
   * 计算玩家在 (x, z) 处的真实物理地面高度（0m 一楼地面 <-> 3.25m 二楼教室与空中连廊）
   */
  getFloorHeightAt(x, z, currentY = 0) {
    // 1. 若正走在某座 3D 楼梯上，按前后位置丝滑线性插值脚底高度！
    for (const s of this.stairRamps) {
      if (x >= s.minX - 0.12 && x <= s.maxX + 0.12 && z >= s.minZ - 0.15 && z <= s.maxZ + 0.15) {
        const t = THREE.MathUtils.clamp((s.zStart - z) / (s.zStart - s.zEnd), 0, 1);
        return s.yStart + (s.yEnd - s.yStart) * t;
      }
    }
    // 2. 若玩家已在二楼高度，保持在二楼地板高度 y = WALL_H
    if (currentY >= WALL_H * 0.6) {
      for (const z2 of this.upperWalkZones) {
        if (x >= z2.minX - 0.25 && x <= z2.maxX + 0.25 && z >= z2.minZ - 0.25 && z <= z2.maxZ + 0.25) {
          return WALL_H;
        }
      }
    }
    return 0;
  }

  /**
   * 3D 立体多层碰撞检测：
   * - 一楼 (y < 1.8m) 走原有墙体/门/家具碰撞；
   * - 楼梯与二楼 (y >= 1.8m) 严格限制在二楼室内教室、玻璃护栏空中连廊与楼梯扶手内，绝不穿墙、绝不掉下楼！
   */
  collides3D(x, y, z, radius = 0.36) {
    // 位于楼梯中上段或二楼平台时，检查目标点是否落在二楼可步行区或楼梯范围内
    if (y >= 1.65) {
      for (const z2 of this.upperWalkZones) {
        if (x >= z2.minX + radius && x <= z2.maxX - radius && z >= z2.minZ + radius && z <= z2.maxZ - radius) {
          return false;
        }
      }
      for (const s of this.stairRamps) {
        if (x >= s.minX + 0.18 && x <= s.maxX - 0.18 && z >= s.minZ - 0.45 && z <= s.maxZ + 0.35) {
          return false;
        }
      }
      return true;
    }
    // 位于楼梯下半段时，左右受楼梯扶手约束，前后畅通
    for (const s of this.stairRamps) {
      if (z >= s.minZ && z <= s.maxZ && x >= s.minX - 0.1 && x <= s.maxX + 0.1) {
        if (x < s.minX + 0.18 || x > s.maxX - 0.18) return true;
        return false;
      }
    }
    return this.collides(x, z, radius, false);
  }

  collides(x, z, radius = 0.38, ignoreDoors = false) {
    for (const w of this.walls) {
      const cx = Math.max(w.minX, Math.min(x, w.maxX));
      const cz = Math.max(w.minZ, Math.min(z, w.maxZ));
      const dx = x - cx;
      const dz = z - cz;
      if (dx * dx + dz * dz < radius * radius) return true;
    }
    if (!ignoreDoors) {
      for (const d of this.doors) {
        if (d.isOpen) continue;
        const halfW = d.horizontalPass ? 0.16 : CELL / 2 - 0.1;
        const halfD = d.horizontalPass ? CELL / 2 - 0.1 : 0.16;
        const cx = Math.max(d.wx - halfW, Math.min(x, d.wx + halfW));
        const cz = Math.max(d.wz - halfD, Math.min(z, d.wz + halfD));
        const dx = x - cx;
        const dz = z - cz;
        if (dx * dx + dz * dz < radius * radius) return true;
      }
    }
    return false;
  }

  hasLineOfSight(posA, posB) {
    const dist = Math.hypot(posB.x - posA.x, posB.z - posA.z);
    const steps = Math.max(4, Math.ceil(dist / 0.35));
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const x = posA.x + (posB.x - posA.x) * t;
      const z = posA.z + (posB.z - posA.z) * t;
      const { gx, gz } = worldToGrid(x, z);
      if (this.isWallCell(gx, gz)) return false;
      for (const d of this.doors) {
        if (!d.isOpen && d.gx === gx && d.gz === gz) return false;
      }
    }
    return true;
  }

  findPath(startPos, endPos) {
    const s = worldToGrid(startPos.x, startPos.z);
    const e = worldToGrid(endPos.x, endPos.z);
    if (this.isWallCell(e.gx, e.gz)) return [];

    const key = (x, z) => `${x},${z}`;
    const open = [{ gx: s.gx, gz: s.gz, g: 0, f: Math.abs(s.gx - e.gx) + Math.abs(s.gz - e.gz) }];
    const cameFrom = new Map();
    const gScore = new Map([[key(s.gx, s.gz), 0]]);
    const closed = new Set();
    const dirs = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1]
    ];

    let iter = 0;
    while (open.length > 0 && iter++ < 320) {
      // O(N) 直接找最小 f 值，避免每次循环做完整 sort() 造成主线程卡顿
      let bestIdx = 0;
      for (let i = 1; i < open.length; i++) {
        if (open[i].f < open[bestIdx].f) bestIdx = i;
      }
      const cur = open.splice(bestIdx, 1)[0];
      const ck = key(cur.gx, cur.gz);
      if (cur.gx === e.gx && cur.gz === e.gz) {
        const path = [];
        let k = ck;
        while (cameFrom.has(k)) {
          const [px, pz] = k.split(',').map(Number);
          path.unshift(gridToWorld(px, pz));
          k = cameFrom.get(k);
        }
        return path;
      }
      closed.add(ck);

      for (const [dx, dz] of dirs) {
        const nx = cur.gx + dx;
        const nz = cur.gz + dz;
        const nk = key(nx, nz);
        if (closed.has(nk) || this.isWallCell(nx, nz)) continue;
        // 入口值班大厅 (x <= 5, z >= 13) 为绝对安全屋，怪物寻路永远无法踏入！
        if (nx <= 5 && nz >= 13) continue;
        let stepCost = 1;
        const door = this.doorGridMap.get(nk);
        if (door && door.lockType) continue;
        if (door && !door.isOpen) stepCost = 1.1;

        const tentativeG = cur.g + stepCost;
        if (tentativeG < (gScore.get(nk) ?? Infinity)) {
          cameFrom.set(nk, ck);
          gScore.set(nk, tentativeG);
          const h = Math.abs(nx - e.gx) + Math.abs(nz - e.gz);
          const existing = open.find((o) => o.gx === nx && o.gz === nz);
          if (existing) {
            existing.g = tentativeG;
            existing.f = tentativeG + h;
          } else {
            open.push({ gx: nx, gz: nz, g: tentativeG, f: tentativeG + h });
          }
        }
      }
    }
    return [];
  }
}
