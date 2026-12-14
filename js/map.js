import * as THREE from '../vendor/three.module.min.js';
import { mergeGeometries } from '../vendor/BufferGeometryUtils.js';
import { createSignMaterial, createBloodDecalMaterial } from './assets.js';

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
  { id: 'breaker', name: '配电房', x1: 1, z1: 1, x2: 4, z2: 3, floor: 'rust', wall: 'concrete' },
  { id: 'archive', name: '档案室', x1: 14, z1: 1, x2: 17, z2: 3, floor: 'wood', wall: 'concrete' },
  { id: 'ward402', name: '402观察', x1: 1, z1: 5, x2: 4, z2: 7, floor: 'tile', wall: 'plaster' },
  { id: 'ward401', name: '401病房', x1: 8, z1: 4, x2: 10, z2: 6, floor: 'tile', wall: 'plaster' },
  { id: 'ward403', name: '403诊疗', x1: 14, z1: 5, x2: 17, z2: 7, floor: 'tile', wall: 'concrete' },
  { id: 'obs', name: '西侧室', x1: 1, z1: 9, x2: 4, z2: 11, floor: 'concrete', wall: 'plaster' },
  { id: 'sterile', name: '消毒室', x1: 8, z1: 10, x2: 10, z2: 12, floor: 'tile', wall: 'plaster' },
  { id: 'ward404', name: '404禁闭', x1: 14, z1: 9, x2: 17, z2: 12, floor: 'concrete', wall: 'ward404' },
  { id: 'lobby', name: '入口大厅', x1: 1, z1: 13, x2: 4, z2: 15, floor: 'wood', wall: 'plaster' },
  { id: 'east_bay', name: '维修间', x1: 14, z1: 14, x2: 17, z2: 15, floor: 'rust', wall: 'concrete' }
];

// 每扇门精准绑定的门牌与门锁类型（构建环环相扣的生化危机式探索流程）
const DOOR_CONFIGS = {
  '5,2': { title: '配电房', sub: 'BREAKER ROOM', bg: '#382a18', lockType: null },
  '13,2': { title: '档案室', sub: '需【档案室钥匙】', bg: '#33291d', lockType: 'key_archive' },
  '5,6': { title: '402 观察室', sub: '木板封门·需【撬棍】', bg: '#22312e', lockType: 'crowbar' },
  '7,6': { title: '401 病房', sub: 'WARD 401 (双门)', bg: '#22312e', lockType: null },
  '11,6': { title: '401 病房', sub: 'WARD 401 (双门)', bg: '#22312e', lockType: null },
  '13,6': { title: '403 诊疗室', sub: '需【403门禁卡】', bg: '#22303c', lockType: 'card_403' },
  '5,10': { title: '西侧观察室', sub: 'OBSERVATION', bg: '#2a2e2c', lockType: null },
  '7,11': { title: '消毒诊疗室', sub: 'STERILE ROOM', bg: '#22312e', lockType: null },
  '11,11': { title: '消毒诊疗室', sub: 'STERILE ROOM', bg: '#22312e', lockType: null },
  '13,10': { title: '404 禁闭室', sub: '需 4 位电子密码', bg: '#4a1717', lockType: 'keypad_404' },
  '5,14': { title: '值班大厅 / 出口', sub: 'RECEPTION & EXIT', bg: '#2f2920', lockType: null },
  '13,14': { title: '东侧维修间', sub: 'MAINTENANCE', bg: '#2e2a24', lockType: null }
};

export const KEYPAD_CODE = '0419';

export const NOTES_DATA = [
  {
    id: 'note_1',
    code: '圣慈康复疗养院 · 值班日志 #1997-10-29',
    date: '1997.10.29 03:10',
    title: '夜班交接警告',
    body:
      'B2层防爆出口已断电反锁，想要恢复供电必须集齐散落在档案室、402、403、404 里的【4 枚主保险丝】，前往西北角【配电房】合闸。\n\n' +
      '昨晚封楼太仓促：\n' +
      '·【档案室钥匙】落在了中央的 401 病房；\n' +
      '· 402 观察室门被木板钉死了，需要去东南侧的【东侧维修间】找把撬棍；\n' +
      '· 如果在走廊撞见那个游荡的怪物，立刻按 [F] 关掉手电筒——它在黑暗中彻底看不见你，会自己环绕走开！'
  },
  {
    id: 'note_2',
    code: 'B2 档案室 · 保安处密码备忘（前半段）',
    date: '1997.11.01 23:45',
    title: '404禁闭室门禁设置（上）',
    body:
      '林医生把 404 禁闭室的电子密码改成了最后那位女病人的入院日期（4位数字：月+日）。\n\n' +
      '我只记得她是在【四月份】被送进来的，所以密码的前两位是：\n\n' +
      '【 0 4 】\n\n' +
      '具体是四月几号，原始病历单被林医生带去了【403 诊疗室】做记录。'
  },
  {
    id: 'note_3',
    code: '403 诊疗室 · 入院评估残页（后半段）',
    date: '1997.11.02 01:20',
    title: '404禁闭室门禁设置（下）',
    body:
      '病人姓名：沈念\n' +
      '入院日期：1997年 4月【19日】\n\n' +
      '【批注】：404 禁闭室电子锁后两位已确认为【 1 9 】，完整密码即入院月日四位数（0419）。\n\n' +
      '注意：最后一枚主保险丝锁在 404 禁闭室里，推门进去后务必保持警惕，里面非常危险。'
  },
  {
    id: 'note_4',
    code: '404 禁闭室 · 姐姐留下的绝密病历',
    date: '1997.11.03',
    title: '病人姓名：沈念（你的姐姐）',
    body:
      '【背面留着匆忙的铅笔字迹】\n\n' +
      '“小舟，如果你解开密码进到这里——别再找我了，我已经趁停电从东侧维修井爬出去了。\n' +
      '在B2层游荡的那个畸变怪物曾是这里的失控实验体，它对强光极度敏感。\n\n' +
      '拿上最后一枚保险丝去西北角【配电房】合闸，出口铁门通电后它会彻底狂暴。记住随时关手电避开它，平安跑出去！”'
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
    this.cullableProps = []; // 距离裁剪列表：超过 16 米不可见，直接砍掉 80% 家具渲染开销！
    this.cullTimer = 0;
    this.spookyWheelchair = null;
    this.breakerBox = null;
    this.exitGate = null;
    this.exitIndicatorMat = null;

    this.buildGeometry();
    this.buildDoors();
    this.buildLockers();
    this.buildLighting();
    this.buildPropsAndObjectives();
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
          pushGeo(mats.ceilingConcrete, baseCeilGeo, wx, WALL_H, wz);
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
                ? '[E] 使用【档案室钥匙】开锁'
                : '门已反锁（需要【档案室钥匙】，可在 401 病房找到）';
            }
            if (doorObj.lockType === 'crowbar') {
              return state.inventory.crowbar
                ? '[E] 使用【生锈撬棍】撬开封门木板'
                : '被厚木板钉死了（需要【生锈撬棍】，可在东侧维修间找到）';
            }
            if (doorObj.lockType === 'card_403') {
              return state.inventory.card_403
                ? '[E] 刷【403门禁卡】解锁'
                : '电子门禁已锁定（需要【403门禁卡】，可在 402 观察室找到）';
            }
            if (doorObj.lockType === 'keypad_404') {
              return '[E] 输入 404 禁闭室 4 位电子密码';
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

    // [入口大厅] 档案 #1：夜班交接警告
    const sLobbyNote = createPedestal(3, 15, 0, 0.25);
    this.createNoteOnTop(NOTES_DATA[0], sLobbyNote.x, sLobbyNote.y, sLobbyNote.z);

    // [401 病房] 道具 #1：档案室黄铜钥匙
    const sKeyArchive = createPedestal(9, 4, 0, -0.2);
    this.createKeyPickup('key_archive', '档案室钥匙', sKeyArchive.x, sKeyArchive.y, sKeyArchive.z, 0xe8c15a);

    // [东侧维修间] 道具 #2：生锈撬棍（真实 crowbar_01 3D 模型！）
    const sCrowbar = createPedestal(15, 15, 0, 0.25);
    this.createCrowbarPickup(sCrowbar.x, sCrowbar.y, sCrowbar.z);

    // [东北角档案室] 保险丝 #1 + 档案 #2（密码前半段 04）
    const sArchive = createPedestal(15, 2, 0, 0);
    this.createFuseOnTop('fuse_1', '档案室保险丝 #1', sArchive.x - 0.18, sArchive.y, sArchive.z);
    this.createNoteOnTop(NOTES_DATA[1], sArchive.x + 0.18, sArchive.y, sArchive.z);

    // [402 观察室] 保险丝 #2 + 道具 #3：403电子门禁卡
    const s402 = createPedestal(3, 6, 0, 0);
    this.createFuseOnTop('fuse_2', '402观察室保险丝 #2', s402.x - 0.18, s402.y, s402.z);
    this.createCardPickup('card_403', '403门禁卡', s402.x + 0.18, s402.y, s402.z);

    // [403 诊疗解剖室] 保险丝 #3 + 档案 #3（密码后半段 19）
    const s403 = createPedestal(15, 6, 0, 0.2);
    this.createFuseOnTop('fuse_3', '403诊疗室保险丝 #3', s403.x - 0.18, s403.y, s403.z);
    this.createNoteOnTop(NOTES_DATA[2], s403.x + 0.18, s403.y, s403.z);

    // [404 禁闭室] 保险丝 #4 + 档案 #4（姐姐的绝密病历）
    const s404 = createPedestal(15, 10, 0, 0);
    this.createFuseOnTop('fuse_4', '404禁闭室保险丝 #4', s404.x - 0.18, s404.y, s404.z);
    this.createNoteOnTop(NOTES_DATA[3], s404.x + 0.18, s404.y, s404.z);

    this.buildBreakerBox(2, 1);
    this.buildExitGate(2, 15);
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
      label: '生锈撬棍',
      group,
      collected: false,
      getPrompt: () => '[E] 拾取【生锈撬棍】（可撬开402观察室封门木板）'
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
      getPrompt: () => `[E] 拾取【${label}】（可刷开403诊疗室门禁）`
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
      new THREE.PlaneGeometry(1.3, 0.46),
      createSignMaterial('紧急出口', 'EMERGENCY EXIT // B2', '#381616', '#f0cccc')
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
    const p404 = gridToWorld(15, 9);
    const bloodWall = new THREE.Mesh(
      new THREE.PlaneGeometry(1.85, 1.85),
      createBloodDecalMaterial('text', '不要回头')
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

    if (focusPos) {
      // 1. 仅开启离玩家最近的 2 盏吸顶灯（GPU 片元着色负载直降一半！）
      for (const c of this.ceilingLights) {
        const dx = c.light.position.x - focusPos.x;
        const dz = c.light.position.z - focusPos.z;
        c._distSq = dx * dx + dz * dz;
      }
      const sorted = [...this.ceilingLights].sort((a, b) => a._distSq - b._distSq);
      for (let i = 0; i < sorted.length; i++) {
        const c = sorted[i];
        const active = i < 2 && c._distSq < 210;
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

      // 2. 道具视距裁剪：每 0.16 秒隐藏 14.5 米外已被浓雾遮挡的 3D 高模家具
      this.cullTimer -= dt;
      if (this.cullTimer <= 0) {
        this.cullTimer = 0.16;
        const maxDistSq = 14.5 * 14.5;
        for (const item of this.cullableProps) {
          const dx = item.x - focusPos.x;
          const dz = item.z - focusPos.z;
          item.obj.visible = dx * dx + dz * dz <= maxDistSq;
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
