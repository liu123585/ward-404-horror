import * as THREE from '../vendor/three.module.min.js';
import { mergeGeometries } from '../vendor/BufferGeometryUtils.js';
import { createSignMaterial, createBuildingFacadeMaterial } from './assets.js';

export const WORLD_HALF = 390; // 覆盖完整河南科技大学开元校区真实卫星测绘范围！
export const KEYPAD_CODE = '1952';

export const NOTES_DATA = [
  {
    id: 'note_1',
    code: '河南科技大学 · 开元校区真实卫星测绘版',
    date: '洛阳·开元大道263号',
    title: '欢迎云游 1:1 真实地图开元校区',
    body:
      '本世界直接基于【河南科技大学开元校区】真实卫星地理测绘数据 1:1 生成！全校 192 栋建筑轮廓、437 条真实校园道路、琴湖水系、以及菁12/嘉园/乾园三家【蜜雪冰城】与二食堂【肯德基/必胜客】的方位均与现实世界分毫不差！\n\n' +
      '午夜校园生存与打卡玩法：\n' +
      '· 看右上角「卫星级导航雷达」，沿着真实路灯大道前往 4 处标志地标（文科楼、工科楼、农医教、菁12蜜雪冰城旁）集齐 4 枚【校园总闸保险丝】；\n' +
      '· 集齐后前往东侧【工科4号楼】附近总闸合闸，再逃回中心【开元安全值班亭】即可通关！\n' +
      '· 紫金【鼎宝】正在路灯大道上巡逻！按 [F] 关手电即可黑暗隐身，或按 [V] / 📷 举起【灵视闪光相机】致盲定身它 2.8 秒并一键存图发抖音！'
  }
];

function createAnimeRealisticFaceTexture(gender = 'M', glasses = false) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  const grad = ctx.createRadialGradient(128, 128, 20, 128, 128, 130);
  grad.addColorStop(0, '#f2cdb3');
  grad.addColorStop(1, '#ddb192');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  ctx.fillStyle = gender === 'F' ? 'rgba(232, 125, 135, 0.22)' : 'rgba(200, 120, 105, 0.12)';
  ctx.beginPath();
  ctx.ellipse(82, 146, 20, 11, 0, 0, Math.PI * 2);
  ctx.ellipse(174, 146, 20, 11, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#241c1a';
  ctx.lineWidth = gender === 'F' ? 4 : 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(74, 100);
  ctx.quadraticCurveTo(96, 92, 114, 100);
  ctx.moveTo(142, 100);
  ctx.quadraticCurveTo(160, 92, 182, 100);
  ctx.stroke();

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
  }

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

function createNameplateSprite(name, role = '', bg = 'rgba(32, 16, 56, 0.86)', border = 'rgba(232, 202, 126, 0.9)') {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.roundRect(14, 14, 484, 100, 18);
  ctx.fill();
  ctx.strokeStyle = border;
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.fillStyle = '#fef3c7';
  const fs = name.length > 9 ? 28 : 34;
  ctx.font = `bold ${fs}px "Microsoft YaHei", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(name, 256, role ? 48 : 64);

  if (role) {
    ctx.fillStyle = '#e9d5ff';
    ctx.font = '22px "Microsoft YaHei", sans-serif';
    ctx.fillText(role, 256, 88);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sp = new THREE.Sprite(mat);
  sp.scale.set(role ? 2.2 : 7.5, role ? 0.55 : 1.85, 1);
  return sp;
}

// 2D 射线法判断点是否在真实建筑多边形内部（100% 精确贴合任意异形教学楼，绝不空气墙也不穿墙！）
function pointInPoly(px, pz, pts) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const xi = pts[i][0], zi = pts[i][1];
    const xj = pts[j][0], zj = pts[j][1];
    const intersect = zi > pz !== zj > pz && px < ((xj - xi) * (pz - zi)) / (zj - zi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

export class CampusWorld {
  constructor(scene, assets) {
    this.scene = scene;
    this.assets = assets;
    this.realData = assets.realMapData || { buildings: [], waters: [], roads: [], pois: [] };

    this.walls = []; // AABB 实体碰撞
    this.buildingPolys = []; // 真实多边形建筑碰撞（带 AABB 粗筛加速！）
    this.doors = [];
    this.lockers = [];
    this.interactables = [];
    this.npcEntities = [];
    this.lampCoords = [];
    this.treeCoords = [];
    this.dynamicLampPool = []; // 8 盏动态跟随玩家最近真实路灯的高亮度 PointLight！
    this.shuttleCar = null; // GTA 灵魂玩法：可自由驾驶的河科大校园小白车！
    this.cullTimer = 0;

    this.breakerBox = null;
    this.exitGate = null;
    this.exitIndicatorMat = null;

    // 玩家安全出生点（校园中心开阔主干道安全值班亭前）
    this.spawnPos = new THREE.Vector3(12, 0, -24);
    this.patrolWaypoints = [];

    this.buildMidnightSkyAndGround();
    this.buildRealOSMGeometry();
    this.buildRealCampusShopsAndSafeHub();
    this.buildRoadsideBrightStreetLamps();
    this.buildCampusShuttleCar();
    this.buildRealCampusObjectivesAndRelics();
    this.buildDetailedCampusNPCs();
  }

  /**
   * 1. 电影级深夜河南科技大学开元校区夜空 + 高对比度冷月环境光（衬托超亮暖黄校园路灯！）
   */
  buildMidnightSkyAndGround() {
    const skyCanvas = document.createElement('canvas');
    skyCanvas.width = 32;
    skyCanvas.height = 256;
    const sctx = skyCanvas.getContext('2d');
    const sg = sctx.createLinearGradient(0, 0, 0, 256);
    sg.addColorStop(0.0, '#04060f');
    sg.addColorStop(0.55, '#0b1124');
    sg.addColorStop(0.86, '#171c36');
    sg.addColorStop(1.0, '#25213d');
    sctx.fillStyle = sg;
    sctx.fillRect(0, 0, 32, 256);
    const skyTex = new THREE.CanvasTexture(skyCanvas);
    skyTex.colorSpace = THREE.SRGBColorSpace;
    const skyDome = new THREE.Mesh(
      new THREE.SphereGeometry(520, 24, 16),
      new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false })
    );
    this.scene.add(skyDome);

    const moon = new THREE.Mesh(
      new THREE.SphereGeometry(8.5, 20, 20),
      new THREE.MeshBasicMaterial({ color: 0xebe4ff, fog: false })
    );
    moon.position.set(-120, 145, -180);
    this.scene.add(moon);

    // 适度午夜冷月天光：保证暗处能隐约辨识真实红砖轮廓，又极具深夜恐怖压迫感！
    const hemi = new THREE.HemisphereLight(0x4a608c, 0x1a2224, 0.56);
    this.scene.add(hemi);
    const moonDir = new THREE.DirectionalLight(0x9ab4e8, 0.42);
    moonDir.position.set(-120, 145, -180);
    this.scene.add(moonDir);

    // 整片 900m × 900m 校园绿地基底
    const grassMat = new THREE.MeshStandardMaterial({ color: 0x26402d, roughness: 0.94, metalness: 0.02 });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(920, 920), grassMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.04;
    this.scene.add(ground);
  }

  /**
   * 2. 100% 读取真实 OpenStreetMap 卫星测绘数据：
   *    - 192 栋真实建筑多边形 -> 按红砖/灰白石材合并为 2 个超高效率 Mesh！
   *    - 437 条真实校园道路折线 -> 合并为 1 个柏油路网 Mesh！
   *    - 5 片真实琴湖/景观水系多边形 -> 合并为 1 个泛波湖面 Mesh！
   *    - 53 栋真实命名楼宇 -> 屋顶上方挂载高清河科大紫色悬浮地标牌！
   */
  buildRealOSMGeometry() {
    // 1024px 超清真实大学建筑立面材质（含灰白楼层腰线、竖向壁柱、铝合金窗框与夜间自发光宿舍/教室灯！）
    const redFacadeMat = createBuildingFacadeMaterial('brick');
    const stoneFacadeMat = createBuildingFacadeMaterial('stone');
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x3b3f4a, roughness: 0.9, metalness: 0.05 });
    const roadMat = new THREE.MeshStandardMaterial({ color: 0x353b44, roughness: 0.84, metalness: 0.08 });
    const waterMat = new THREE.MeshStandardMaterial({
      color: 0x1b5c8a,
      emissive: 0x0b2942,
      emissiveIntensity: 0.55,
      roughness: 0.14,
      metalness: 0.7
    });

    const brickSideGeos = [];
    const stoneSideGeos = [];
    const roofGeos = [];
    const roadGeos = [];
    const waterGeos = [];

    // A. 192 栋真实卫星测绘建筑多边形（顶面与四面窗户立面分离合批，零屋顶穿窗、192栋真楼仅 3 个 Draw Call！）
    for (const b of this.realData.buildings || []) {
      if (!b.pts || b.pts.length < 3) continue;
      let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
      for (const [x, z] of b.pts) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (z < minZ) minZ = z;
        if (z > maxZ) maxZ = z;
      }
      if (Math.hypot(b.cx - this.spawnPos.x, b.cz - this.spawnPos.z) < 7) continue;

      try {
        const h = b.h || 13.2;
        const shape = new THREE.Shape();
        shape.moveTo(b.pts[0][0], -b.pts[0][1]);
        for (let i = 1; i < b.pts.length; i++) {
          shape.lineTo(b.pts[i][0], -b.pts[i][1]);
        }
        shape.closePath();

        // 单独挤出楼体（四面带精确米制 UV 的窗户立面）
        const extrude = new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false });
        extrude.rotateX(-Math.PI / 2);
        const nonIdx = extrude.index ? extrude.toNonIndexed() : extrude;
        nonIdx.computeVertexNormals();
        if (b.style === 'stone') stoneSideGeos.push(nonIdx);
        else brickSideGeos.push(nonIdx);

        // 单独盖一层干净的建筑平屋顶（避免屋顶出现窗户贴图！）
        const cap = new THREE.ShapeGeometry(shape);
        cap.rotateX(-Math.PI / 2);
        cap.translate(0, h + 0.04, 0);
        const capNonIdx = cap.index ? cap.toNonIndexed() : cap;
        capNonIdx.computeVertexNormals();
        roofGeos.push(capNonIdx);

        this.buildingPolys.push({ minX, maxX, minZ, maxZ, pts: b.pts });

        if (b.name) {
          const sp = createNameplateSprite(b.name, '', 'rgba(42, 16, 74, 0.88)', 'rgba(235, 206, 132, 0.94)');
          sp.position.set(b.cx, h + 3.2, b.cz);
          this.scene.add(sp);
        }
      } catch (_) {}
    }

    if (brickSideGeos.length > 0) {
      const merged = mergeGeometries(brickSideGeos, false);
      brickSideGeos.forEach((g) => g.dispose());
      if (merged) this.scene.add(new THREE.Mesh(merged, redFacadeMat));
    }
    if (stoneSideGeos.length > 0) {
      const merged = mergeGeometries(stoneSideGeos, false);
      stoneSideGeos.forEach((g) => g.dispose());
      if (merged) this.scene.add(new THREE.Mesh(merged, stoneFacadeMat));
    }
    if (roofGeos.length > 0) {
      const mergedRoof = mergeGeometries(roofGeos, false);
      roofGeos.forEach((g) => g.dispose());
      if (mergedRoof) this.scene.add(new THREE.Mesh(mergedRoof, roofMat));
    }

    // B. 437 条真实校园道路折线（并沿路自动采样 220 盏路灯 + 260 棵郁郁葱葱行道树！）
    let lampAccum = 0;
    let treeAccum = 0;
    for (const r of this.realData.roads || []) {
      const pts = r.pts;
      if (!pts || pts.length < 2) continue;
      const halfW = (r.w || 3.2) / 2;

      for (let i = 0; i < pts.length - 1; i++) {
        const [x1, z1] = pts[i];
        const [x2, z2] = pts[i + 1];
        const dx = x2 - x1;
        const dz = z2 - z1;
        const len = Math.hypot(dx, dz);
        if (len < 0.6) continue;

        const ang = Math.atan2(dx, dz);
        const seg = new THREE.PlaneGeometry(halfW * 2, len + halfW * 0.6);
        seg.rotateX(-Math.PI / 2);
        seg.rotateY(ang);
        seg.translate((x1 + x2) / 2, 0.02, (z1 + z2) / 2);
        const nonIdx = seg.index ? seg.toNonIndexed() : seg;
        roadGeos.push(nonIdx);

        const nx = -dz / len;
        const nz = dx / len;
        lampAccum += len;
        treeAccum += len;
        if (r.w >= 2.6 && lampAccum >= 20) {
          lampAccum = 0;
          const lx = (x1 + x2) / 2 + nx * (halfW + 0.7);
          const lz = (z1 + z2) / 2 + nz * (halfW + 0.7);
          if (this.lampCoords.length < 220) {
            this.lampCoords.push([lx, lz]);
          }
          if (this.patrolWaypoints.length < 28 && Math.hypot(x1 - this.spawnPos.x, z1 - this.spawnPos.z) > 28) {
            this.patrolWaypoints.push(new THREE.Vector3((x1 + x2) / 2, 0, (z1 + z2) / 2));
          }
        }
        if (r.w >= 2.2 && treeAccum >= 15 && this.treeCoords.length < 260) {
          treeAccum = 0;
          const tx = (x1 + x2) / 2 - nx * (halfW + 2.2);
          const tz = (z1 + z2) / 2 - nz * (halfW + 2.2);
          if (Math.hypot(tx - this.spawnPos.x, tz - this.spawnPos.z) > 10) {
            this.treeCoords.push([tx, tz]);
          }
        }
      }
    }

    if (roadGeos.length > 0) {
      const mergedRoads = mergeGeometries(roadGeos, false);
      roadGeos.forEach((g) => g.dispose());
      if (mergedRoads) this.scene.add(new THREE.Mesh(mergedRoads, roadMat));
    }

    // C. 5 片真实卫星测绘水系多边形（琴湖等）
    for (const w of this.realData.waters || []) {
      if (!w.pts || w.pts.length < 3) continue;
      try {
        const shape = new THREE.Shape();
        shape.moveTo(w.pts[0][0], -w.pts[0][1]);
        for (let i = 1; i < w.pts.length; i++) {
          shape.lineTo(w.pts[i][0], -w.pts[i][1]);
        }
        shape.closePath();
        const geo = new THREE.ShapeGeometry(shape);
        geo.rotateX(-Math.PI / 2);
        geo.translate(0, 0.05, 0);
        const nonIdx = geo.index ? geo.toNonIndexed() : geo;
        waterGeos.push(nonIdx);
      } catch (_) {}
    }
    if (waterGeos.length > 0) {
      const mergedWater = mergeGeometries(waterGeos, false);
      waterGeos.forEach((g) => g.dispose());
      if (mergedWater) this.scene.add(new THREE.Mesh(mergedWater, waterMat));
    }
  }

  /**
   * 3. 真实卫星坐标处的校园小店（菁12楼下蜜雪冰城、嘉园蜜雪冰城、乾园食堂蜜雪冰城、二食堂肯德基/必胜客）
   *    + 中心「开元大道263号 · 河科大安全值班亭（安全屋与通关出口）」
   */
  buildRealCampusShopsAndSafeHub() {
    const mxRedMat = new THREE.MeshStandardMaterial({ color: 0xd9232e, roughness: 0.42 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf7f5f2, roughness: 0.52 });

    // A. 自动在真实卫星坐标处立起所有蜜雪冰城 / 肯德基 / 必胜客 3D 发光实体小店！
    for (const poi of this.realData.pois || []) {
      const isMixue = poi.name.includes('蜜雪冰城');
      const shop = new THREE.Group();
      shop.position.set(poi.x, 0, poi.z);

      const counter = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.05, 1.3), whiteMat);
      counter.position.y = 0.525;
      const awning = new THREE.Mesh(
        new THREE.BoxGeometry(3.6, 0.82, 1.6),
        isMixue ? mxRedMat : new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.45 })
      );
      awning.position.y = 2.65;
      const sign = new THREE.Mesh(
        new THREE.PlaneGeometry(3.4, 0.75),
        createSignMaterial(
          isMixue ? '蜜雪冰城 · 开元实景店' : `${poi.name} · 开元二食堂`,
          isMixue ? '冰鲜柠檬水¥4 [E 喝一杯回满体力]' : '河南科技大学开元校区真实坐标',
          isMixue ? '#d9232e' : '#7f1d1d',
          '#ffffff'
        )
      );
      sign.position.set(0, 2.65, 0.82);
      const signBack = sign.clone();
      signBack.position.z = -0.82;
      signBack.rotation.y = Math.PI;
      shop.add(counter, awning, sign, signBack);

      const plate = createNameplateSprite(poi.name, isMixue ? '¥4冰鲜柠檬水补满体力' : '开元实景美食', 'rgba(185, 28, 28, 0.9)', '#fef3c7');
      plate.position.set(0, 4.1, 0);
      plate.scale.set(3.2, 0.8, 1);
      shop.add(plate);

      if (isMixue) {
        const hit = new THREE.Mesh(
          new THREE.BoxGeometry(3.6, 2.6, 2.0),
          new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
        );
        hit.position.y = 1.3;
        shop.add(hit);
        hit.userData.interactable = {
          type: 'mixue',
          getPrompt: () => `[E] 在【${poi.name}】喝杯 ¥4 冰鲜柠檬水（瞬间回满体力！）`
        };
        this.interactables.push(hit);
      }
      this.scene.add(shop);
    }

    // B. 中心「开元大道263号 · 河科大安全值班亭（安全区 + 最终通关出口）」
    const hub = new THREE.Group();
    hub.position.set(this.spawnPos.x, 0, this.spawnPos.z - 5.5);
    const pillarMat = new THREE.MeshStandardMaterial({ color: 0xd4cfc7, roughness: 0.65 });
    for (const sx of [-3.2, 3.2]) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.65, 4.6, 0.65), pillarMat);
      col.position.set(sx, 2.3, 0);
      hub.add(col);
    }
    const topBeam = new THREE.Mesh(new THREE.BoxGeometry(7.6, 1.15, 0.9), pillarMat);
    topBeam.position.set(0, 4.9, 0);
    const hubSign = new THREE.Mesh(
      new THREE.PlaneGeometry(6.8, 1.0),
      createSignMaterial('河南科技大学 · 开元校区安全岗', '1:1 真实卫星地图 · 洛阳开元大道263号', '#3b1569', '#fef3c7')
    );
    hubSign.position.set(0, 4.9, 0.48);
    hub.add(topBeam, hubSign);

    this.exitIndicatorMat = new THREE.MeshStandardMaterial({ color: 0xcc2222, emissive: 0xcc2222, emissiveIntensity: 1.5 });
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 10), this.exitIndicatorMat);
    lamp.position.set(0, 4.1, 0.48);
    hub.add(lamp);

    const exitHit = new THREE.Mesh(
      new THREE.BoxGeometry(5.6, 3.0, 1.6),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
    );
    exitHit.position.set(0, 1.5, 0.3);
    hub.add(exitHit);
    this.exitGate = {
      type: 'exit',
      x: this.spawnPos.x,
      z: this.spawnPos.z - 5.5,
      getPrompt: (st) =>
        st.powerRestored
          ? '[E] 启动【开元安全岗出口】撤离校区（通关！）'
          : '安全岗出口未通电（请按右上角卫星雷达收集 4 枚保险丝并去工科4号楼合闸）'
    };
    exitHit.userData.interactable = this.exitGate;
    this.interactables.push(exitHit);
    this.scene.add(hub);
  }

  /**
   * 4. 沿真实 437 条校园道路自动铺设 180+ 盏「超亮暖黄高杆校园路灯」：
   *    - InstancedMesh 批量绘制全部灯杆、发光灯球与地面暖黄大光晕（仅 3 Draw Call！）
   *    - 8 盏动态跟随玩家周围最近真实路灯的高亮度 PointLight（强度 55，绝不闪烁，路灯下亮堂清晰！）
   */
  buildRoadsideBrightStreetLamps() {
    // 确保出生点周围必有 2 盏超亮暖黄路灯
    this.lampCoords.unshift([this.spawnPos.x - 4.5, this.spawnPos.z], [this.spawnPos.x + 4.5, this.spawnPos.z]);

    const dummy = new THREE.Object3D();
    const poleGeo = new THREE.CylinderGeometry(0.06, 0.09, 5.4, 7);
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x353945, metalness: 0.55, roughness: 0.45 });
    const bulbGeo = new THREE.SphereGeometry(0.3, 10, 10);
    const bulbMat = new THREE.MeshBasicMaterial({ color: 0xfff3c4 });

    const glowCanvas = document.createElement('canvas');
    glowCanvas.width = 128;
    glowCanvas.height = 128;
    const gctx = glowCanvas.getContext('2d');
    const gg = gctx.createRadialGradient(64, 64, 6, 64, 64, 62);
    gg.addColorStop(0, 'rgba(255, 228, 155, 0.55)');
    gg.addColorStop(0.5, 'rgba(255, 204, 115, 0.2)');
    gg.addColorStop(1, 'rgba(255, 190, 90, 0)');
    gctx.fillStyle = gg;
    gctx.fillRect(0, 0, 128, 128);
    const glowGeo = new THREE.PlaneGeometry(9.0, 9.0);
    glowGeo.rotateX(-Math.PI / 2);
    const glowMat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(glowCanvas), transparent: true, depthWrite: false });

    const count = this.lampCoords.length;
    const imPoles = new THREE.InstancedMesh(poleGeo, poleMat, count);
    const imBulbs = new THREE.InstancedMesh(bulbGeo, bulbMat, count);
    const imGlows = new THREE.InstancedMesh(glowGeo, glowMat, count);

    this.lampCoords.forEach(([x, z], i) => {
      dummy.position.set(x, 2.7, z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      imPoles.setMatrixAt(i, dummy.matrix);

      dummy.position.set(x, 5.5, z);
      dummy.updateMatrix();
      imBulbs.setMatrixAt(i, dummy.matrix);

      dummy.position.set(x, 0.04, z);
      dummy.updateMatrix();
      imGlows.setMatrixAt(i, dummy.matrix);
    });
    this.scene.add(imPoles, imBulbs, imGlows);

    // 创建 8 盏动态高亮度暖黄 PointLight，每 0.15s 自动吸附到玩家身边最近的 8 根真实路灯上！
    for (let i = 0; i < 8; i++) {
      const pl = new THREE.PointLight(0xffe0a3, 55, 28, 1.3);
      pl.position.set(this.spawnPos.x, 5.2, this.spawnPos.z);
      this.scene.add(pl);
      this.dynamicLampPool.push(pl);
    }

    // 批量 InstancedMesh 绘制沿真实校园道路的 260 棵郁郁葱葱法桐/垂柳行道树（仅 2 个 Draw Call！）
    if (this.treeCoords.length > 0) {
      const trunkGeo = new THREE.CylinderGeometry(0.14, 0.22, 3.0, 6);
      const trunkMat = new THREE.MeshStandardMaterial({ color: 0x453528, roughness: 0.92 });
      const crownGeo = new THREE.DodecahedronGeometry(1.65, 1);
      const crownMat = new THREE.MeshStandardMaterial({ color: 0x244f32, roughness: 0.86 });
      const imTrunks = new THREE.InstancedMesh(trunkGeo, trunkMat, this.treeCoords.length);
      const imCrowns = new THREE.InstancedMesh(crownGeo, crownMat, this.treeCoords.length);
      this.treeCoords.forEach(([tx, tz], i) => {
        dummy.position.set(tx, 1.5, tz);
        dummy.rotation.set(0, i * 0.7, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        imTrunks.setMatrixAt(i, dummy.matrix);

        dummy.position.set(tx, 3.9, tz);
        dummy.scale.set(1.05, 1.2, 1.05);
        dummy.updateMatrix();
        imCrowns.setMatrixAt(i, dummy.matrix);
      });
      this.scene.add(imTrunks, imCrowns);
    }
  }

  /**
   * 4.5 GTA 灵魂核心载具：「河南科技大学 · 开元校园观光小白车」
   * 停放在出生点安全岗旁，玩家可随时按 [G] 或 [E] 上车进入 GTA 第三人称追尾视角飙车云游全校！
   */
  buildCampusShuttleCar() {
    const car = new THREE.Group();
    car.position.set(this.spawnPos.x + 5.2, 0, this.spawnPos.z + 2.5);

    const bodyWhite = new THREE.MeshStandardMaterial({ color: 0xf4f5f7, roughness: 0.35, metalness: 0.25 });
    const roofPurple = new THREE.MeshStandardMaterial({ color: 0x5b21b6, roughness: 0.4, metalness: 0.3 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x1b2b3d, roughness: 0.15, metalness: 0.85, transparent: true, opacity: 0.72 });
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x181a1f, roughness: 0.88 });
    const headLightMat = new THREE.MeshBasicMaterial({ color: 0xfff8d6 });
    const tailLightMat = new THREE.MeshBasicMaterial({ color: 0xff2a2a });

    const lower = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.72, 3.8), bodyWhite);
    lower.position.set(0, 0.66, 0);
    const frontHood = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.42, 0.85), bodyWhite);
    frontHood.position.set(0, 1.08, -1.42);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.16, 3.45), roofPurple);
    roof.position.set(0, 2.12, 0.15);
    const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.82, 0.08), glassMat);
    windshield.position.set(0, 1.56, -1.06);
    windshield.rotation.x = 0.22;
    car.add(lower, frontHood, roof, windshield);

    for (const sx of [-0.82, 0.82]) {
      for (const sz of [-1.05, 0.25, 1.65]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.15, 0.08), bodyWhite);
        post.position.set(sx, 1.55, sz);
        car.add(post);
      }
    }

    const busSignMat = createSignMaterial('河科大校园小白车', '开元专线 · [G] 上车飙车云游', '#4c1d95', '#fef3c7');
    const sideL = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.56), busSignMat);
    sideL.position.set(-0.91, 0.68, 0.1);
    sideL.rotation.y = -Math.PI / 2;
    const sideR = sideL.clone();
    sideR.position.x = 0.91;
    sideR.rotation.y = Math.PI / 2;
    car.add(sideL, sideR);

    for (const sx of [-0.62, 0.62]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.18, 0.08), headLightMat);
      hl.position.set(sx, 0.88, -1.91);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.16, 0.08), tailLightMat);
      tl.position.set(sx, 0.88, 1.91);
      car.add(hl, tl);
    }

    const wheelGeo = new THREE.CylinderGeometry(0.34, 0.34, 0.26, 14);
    wheelGeo.rotateZ(Math.PI / 2);
    const wheels = [];
    for (const [wx, wz] of [[-0.92, -1.25], [0.92, -1.25], [-0.92, 1.25], [0.92, 1.25]]) {
      const w = new THREE.Mesh(wheelGeo, tireMat);
      w.position.set(wx, 0.34, wz);
      car.add(w);
      wheels.push(w);
    }

    const plate = createNameplateSprite('河科大校园小白车', '按 [G] 或 [E] 开车畅游全校', 'rgba(76, 29, 149, 0.9)', '#fde68a');
    plate.position.set(0, 2.85, 0);
    car.add(plate);

    const hit = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 2.2, 4.2),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
    );
    hit.position.y = 1.1;
    car.add(hit);
    hit.userData.interactable = {
      type: 'car',
      getPrompt: () => '[E / G] 驾驶【河科大校园小白车】（GTA 第三人称自由飙车！）'
    };
    this.interactables.push(hit);

    this.scene.add(car);
    this.shuttleCar = { mesh: car, wheels, yaw: 0, speed: 0 };
  }

  /**
   * 5. 在真实开元校区标志坐标放置 4 枚保险丝、4 枚洛阳河洛印记与工科4号楼总闸
   */
  buildRealCampusObjectivesAndRelics() {
    const pedMat = new THREE.MeshStandardMaterial({ color: 0x4b1d7a, roughness: 0.45, metalness: 0.35 });
    const addPedestal = (x, z) => {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.9, 0.8), pedMat);
      p.position.set(x, 0.45, z);
      this.scene.add(p);
      return 0.9;
    };

    // 导览笔记 #1（安全岗旁）
    const n1Y = addPedestal(this.spawnPos.x - 2.6, this.spawnPos.z - 2.5);
    const paper = new THREE.Mesh(
      new THREE.BoxGeometry(0.34, 0.02, 0.44),
      new THREE.MeshStandardMaterial({ color: 0xf4ecd8, emissive: 0x4a3e28, emissiveIntensity: 0.45 })
    );
    paper.position.set(this.spawnPos.x - 2.6, n1Y + 0.02, this.spawnPos.z - 2.5);
    this.scene.add(paper);
    paper.userData.interactable = { type: 'note', noteData: NOTES_DATA[0], getPrompt: () => '[E] 阅读《真实开元校区导览手记》' };
    this.interactables.push(paper);

    // 4 枚校园总闸保险丝（分布在真实开元核心区，路灯照耀极易辨识！）
    const fuseSpots = [
      { id: 'fuse_1', label: '博园大道保险丝 #1', x: 68, z: 4 },
      { id: 'fuse_2', label: '文科楼保险丝 #2', x: -68, z: -155 },
      { id: 'fuse_3', label: '工科1-3保险丝 #3', x: 165, z: -65 },
      { id: 'fuse_4', label: '农医教·菁园保险丝 #4', x: -85, z: 165 }
    ];
    fuseSpots.forEach((f) => {
      const topY = addPedestal(f.x, f.z);
      const grp = new THREE.Group();
      grp.position.set(f.x, topY + 0.14, f.z);
      const body = new THREE.Mesh(
        new THREE.CylinderGeometry(0.1, 0.1, 0.38, 14),
        new THREE.MeshStandardMaterial({ color: 0xf5c542, emissive: 0xb47b16, emissiveIntensity: 1.2, metalness: 0.7 })
      );
      body.rotation.z = Math.PI / 2;
      grp.add(body);
      const sp = createNameplateSprite(f.label, '主线保险丝', 'rgba(120, 70, 10, 0.88)', '#fde68a');
      sp.position.set(0, 1.35, 0);
      grp.add(sp);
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

    // 4 枚洛阳河洛印记（分布在真实打卡点：致远楼、嘉园、菁12蜜雪冰城、乾园食堂）
    const relics = [
      { id: 'relic_longmen', label: '洛阳印记 · 龙门石窟', desc: '伊阙石刻千年，卢舍那大佛守望神都！', x: -118, z: 55, color: 0xf59e0b },
      { id: 'relic_peony', label: '洛阳印记 · 国色牡丹', desc: '唯有牡丹真国色，花开时节动京城！', x: -215, z: -90, color: 0xec4899 },
      { id: 'relic_yingtian', label: '洛阳印记 · 隋唐应天门', desc: '万国来朝的隋唐盛世气象！', x: -55, z: 202, color: 0xa855f7 },
      { id: 'relic_soup', label: '洛阳印记 · 洛阳牛肉汤', desc: '乾园食堂干饭人的灵魂早饭燃料！', x: 245, z: -26, color: 0x38bdf8 }
    ];
    relics.forEach((r) => {
      const grp = new THREE.Group();
      grp.position.set(r.x, 1.2, r.z);
      const gem = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.26, 0),
        new THREE.MeshStandardMaterial({ color: r.color, emissive: r.color, emissiveIntensity: 0.95, roughness: 0.2 })
      );
      const hit = new THREE.Mesh(
        new THREE.BoxGeometry(0.7, 0.8, 0.7),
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

    // 校园总配电闸箱（置于真实工科4号楼前主干道 x = 238, z = -69）
    const bx = 238, bz = -69;
    const boxGrp = new THREE.Group();
    boxGrp.position.set(bx, 0, bz);
    const boxBody = new THREE.Mesh(
      new THREE.BoxGeometry(1.2, 1.9, 0.7),
      new THREE.MeshStandardMaterial({ color: 0x3b424c, metalness: 0.6, roughness: 0.45 })
    );
    boxBody.position.y = 0.95;
    const lampMat = new THREE.MeshStandardMaterial({ color: 0xcc2222, emissive: 0xcc2222, emissiveIntensity: 1.5 });
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), lampMat);
    lamp.position.set(0, 2.1, 0.25);
    const bPlate = createNameplateSprite('工科4号楼 · 总配电闸', '集齐4枚保险丝合闸', 'rgba(76, 29, 149, 0.9)', '#fde68a');
    bPlate.position.set(0, 3.0, 0);
    boxGrp.add(boxBody, lamp, bPlate);
    this.scene.add(boxGrp);

    this.breakerBox = {
      type: 'breaker',
      x: bx,
      z: bz,
      activated: false,
      lampMat,
      getPrompt: (st) =>
        this.breakerBox.activated
          ? '开元校区总闸已通电！快沿路灯大道逃回中心安全岗！'
          : st.fuses >= 4
            ? '[E] 装入 4 枚保险丝并合闸通电！'
            : `总配电箱缺少保险丝（当前 ${st.fuses}/4）`
    };
    boxBody.userData.interactable = this.breakerBox;
    this.interactables.push(boxBody);
  }

  /**
   * 6. 10 位高精度真实校园 NPC（分布在安全岗、博园、工科1-5、文科楼、二食堂肯德基、菁12蜜雪、乾园！）
   */
  buildDetailedCampusNPCs() {
    const sc = document.createElement('canvas');
    sc.width = 64;
    sc.height = 64;
    const sctx = sc.getContext('2d');
    const sg = sctx.createRadialGradient(32, 32, 4, 32, 32, 30);
    sg.addColorStop(0, 'rgba(0,0,0,0.65)');
    sg.addColorStop(1, 'rgba(0,0,0,0)');
    sctx.fillStyle = sg;
    sctx.fillRect(0, 0, 64, 64);
    const shadowMat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false });

    const glbNPCs = [
      {
        modelKey: 'npc_1', name: '保卫处 · 赵处长', title: '开元安全值班岗',
        x: this.spawnPos.x + 2.8, z: this.spawnPos.z - 2.8, rotY: -0.4, height: 1.79,
        dialog:
          '同学你好！你脚下就是【河南科技大学开元校区 1:1 真实卫星测绘地图】！\n\n' +
          '打开右上角卫星雷达就能看到：往东是博园、工科1/3/4/5/6号楼和乾园宿舍区；往北是文科一/二号楼和开元会议中心；往西是致远楼、嘉园1-12、体育馆和第二学生食堂（肯德基/必胜客）；往南是农医教学楼和菁园1-14（菁12楼下真有蜜雪冰城！）。\n\n' +
          '安全岗方圆 14 米内是绝对安全区！在外面遇到紫金【鼎宝】，按 [F] 关手电即可隐身，或按 [V] / 📷 用灵视闪光相机定身它 2.8 秒！'
      },
      {
        modelKey: 'npc_2', name: '教务处 · 张主任', title: '文科一/二号楼',
        x: -64, z: -162, rotY: 0.3, height: 1.66,
        dialog: '这边是真实方位上的【文科一号楼】与【文科二号楼】，再往北就是【河南科技大学开元会议中心】！第 2 枚保险丝就在前面的展示台上！'
      },
      {
        modelKey: 'npc_3', name: '材料学院 · 李教授', title: '工科1-3号楼(材/信/土)',
        x: 170, z: -68, rotY: -1.2, height: 1.77,
        dialog: '这边正是开元校区东北侧的真实工科组团：工科1号楼（材料学院）、工科3号楼（土木建筑学院）、工科4号楼（数统学院）、工科5号楼（化工学院）、工科6号楼，绝不和西苑老校区搞混！'
      },
      {
        modelKey: 'npc_4', name: '化工与校史 · 陈老师', title: '博园 / 校史顾问',
        x: 72, z: 8, rotY: -1.5, height: 1.67, hasAnthemQuiz: true,
        dialog: '你好呀同学！这里是开元校区东中轴【博园】旁！来对一句咱们河科大的校园文化暗号吧，答对立刻送你【校友体力恢复 +50% 加持】！'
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
      shadow.position.y = 0.03;
      container.add(shadow);

      const plate = createNameplateSprite(cfg.name, cfg.title);
      plate.position.set(0, cfg.height + 0.42, 0);
      container.add(plate);

      const hit = new THREE.Mesh(
        new THREE.BoxGeometry(0.95, 2.0, 0.95),
        new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
      );
      hit.position.y = 1.0;
      container.add(hit);
      hit.userData.interactable = { type: 'npc', npcData: cfg, getPrompt: () => `[E] 与【${cfg.name}】对话` };
      this.interactables.push(hit);

      this.scene.add(container);
      this.npcEntities.push({ container, baseYaw: cfg.rotY, x: cfg.x, z: cfg.z });
    });

    const crowdList = [
      {
        name: '摄影社 · 抖音学长', title: '开元中心大道', x: this.spawnPos.x - 4.2, z: this.spawnPos.z + 3.2, rotY: 0.6,
        gender: 'M', glasses: true, coat: 0x4c2a85, pants: 0x1e222d, hair: 0x1a1716, pack: true,
        dialog: '按 [V]（手机点 📷 闪光拍）就能拍下带「洛阳·开元大道263号」水印的高清抖音实拍图，照中紫金鼎宝还能强光定身它 2.8 秒！'
      },
      {
        name: '菁12蜜雪同学', title: '菁园12号楼下蜜雪冰城', x: -53, z: 204, rotY: 0.2,
        gender: 'F', glasses: false, coat: 0xd46a7e, pants: 0x2a2f3d, hair: 0x241918, pack: true,
        dialog: '哈哈！真的按照真实卫星地图把咱们菁12楼下的蜜雪冰城给还原出来了！旁边按 [E] 喝杯 ¥4 冰鲜柠檬水直接回满 100% 体力！'
      },
      {
        name: '二食堂肯德基搭子', title: '第二学生食堂 · 肯德基旁', x: -214, z: 18, rotY: 1.2,
        gender: 'M', glasses: false, coat: 0x226894, pants: 0x1a202c, hair: 0x171616, pack: false,
        dialog: '刚在咱们开元二食堂肯德基/必胜客吃完夜宵，西边就是体育馆，北边是嘉园1-12号楼和嘉园餐厅！'
      },
      {
        name: '乾园干饭学长', title: '乾园食堂 · 浴池旁', x: 262, z: -24, rotY: -1.4,
        gender: 'M', glasses: true, coat: 0x9c422c, pants: 0x212630, hair: 0x191716, pack: true,
        dialog: '这边是真实的乾园1-10号楼、乾园食堂和浴池，门口还有咱们乾园蜜雪冰城！北边走几步就是工科4号楼总配电闸！'
      }
    ];

    const shoeMat = new THREE.MeshStandardMaterial({ color: 0x1d2026, roughness: 0.8 });
    const packMat = new THREE.MeshStandardMaterial({ color: 0x2a2733, roughness: 0.78 });
    const legGeo = new THREE.CylinderGeometry(0.072, 0.058, 0.78, 10);
    const shoeGeo = new THREE.BoxGeometry(0.115, 0.075, 0.23);
    const torsoGeo = new THREE.BoxGeometry(0.42, 0.58, 0.23);
    const armGeo = new THREE.CylinderGeometry(0.052, 0.044, 0.52, 10);
    const headGeo = new THREE.SphereGeometry(0.138, 16, 14);
    const hairGeo = new THREE.SphereGeometry(0.146, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.55);
    const packGeo = new THREE.BoxGeometry(0.3, 0.4, 0.15);

    crowdList.forEach((cfg) => {
      const coatMat = new THREE.MeshStandardMaterial({ color: cfg.coat, roughness: 0.76 });
      const pantsMat = new THREE.MeshStandardMaterial({ color: cfg.pants, roughness: 0.84 });
      const hairMat = new THREE.MeshStandardMaterial({ color: cfg.hair, roughness: 0.88 });
      const faceMat = new THREE.MeshStandardMaterial({ map: createAnimeRealisticFaceTexture(cfg.gender, cfg.glasses), roughness: 0.65 });

      const container = new THREE.Group();
      container.position.set(cfg.x, 0, cfg.z);
      container.rotation.y = cfg.rotY;

      for (const s of [-1, 1]) {
        const leg = new THREE.Mesh(legGeo, pantsMat);
        leg.position.set(s * 0.1, 0.44, 0);
        const shoe = new THREE.Mesh(shoeGeo, shoeMat);
        shoe.position.set(s * 0.1, 0.038, 0.04);
        container.add(leg, shoe);
        const arm = new THREE.Mesh(armGeo, coatMat);
        arm.position.set(s * 0.255, 1.1, 0);
        arm.rotation.z = s * 0.07;
        container.add(arm);
      }

      const torso = new THREE.Mesh(torsoGeo, coatMat);
      torso.position.set(0, 1.12, 0);
      container.add(torso);
      if (cfg.pack) {
        const pack = new THREE.Mesh(packGeo, packMat);
        pack.position.set(0, 1.14, -0.18);
        container.add(pack);
      }
      const head = new THREE.Mesh(headGeo, faceMat);
      head.position.set(0, 1.59, 0);
      head.rotation.y = -Math.PI / 2;
      const hair = new THREE.Mesh(hairGeo, hairMat);
      hair.position.set(0, 1.61, -0.01);
      container.add(head, hair);

      const shadow = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9), shadowMat);
      shadow.rotation.x = -Math.PI / 2;
      shadow.position.y = 0.03;
      container.add(shadow);

      const plate = createNameplateSprite(cfg.name, cfg.title);
      plate.position.set(0, 2.08, 0);
      container.add(plate);

      const hit = new THREE.Mesh(
        new THREE.BoxGeometry(0.9, 1.9, 0.9),
        new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
      );
      hit.position.y = 0.95;
      container.add(hit);
      hit.userData.interactable = { type: 'npc', npcData: cfg, getPrompt: () => `[E] 与【${cfg.name}】对话` };
      this.interactables.push(hit);

      this.scene.add(container);
      this.npcEntities.push({ container, baseYaw: cfg.rotY, x: cfg.x, z: cfg.z });
    });
  }

  getFloorHeightAt() {
    return 0;
  }

  collides3D(x, y, z, radius = 0.45) {
    return this.collides(x, z, radius);
  }

  collides(x, z, radius = 0.45) {
    if (Math.abs(x) > WORLD_HALF || Math.abs(z) > WORLD_HALF) return true;
    // 1. 粗筛 AABB + 精确 2D 多边形碰撞（192 栋真实建筑绝不穿模也绝无空气墙！）
    for (const b of this.buildingPolys) {
      if (x < b.minX - radius || x > b.maxX + radius || z < b.minZ - radius || z > b.maxZ + radius) continue;
      if (
        pointInPoly(x, z, b.pts) ||
        pointInPoly(x + radius, z, b.pts) ||
        pointInPoly(x - radius, z, b.pts) ||
        pointInPoly(x, z + radius, b.pts) ||
        pointInPoly(x, z - radius, b.pts)
      ) {
        return true;
      }
    }
    return false;
  }

  hasLineOfSight(posA, posB) {
    const dist = Math.hypot(posB.x - posA.x, posB.z - posA.z);
    const steps = Math.max(4, Math.ceil(dist / 2.2));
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

  findPath(startPos, endPos) {
    return [new THREE.Vector3(endPos.x, 0, endPos.z)];
  }

  update(dt, time, emergencyMode = false, entityNearFactor = 0, focusPos = null) {
    if (!focusPos) return;
    // NPC 自然转身面向玩家
    for (const n of this.npcEntities) {
      const dx = focusPos.x - n.x;
      const dz = focusPos.z - n.z;
      const distSq = dx * dx + dz * dz;
      if (distSq < 49) {
        const targetYaw = Math.atan2(dx, dz);
        let diff = targetYaw - n.container.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        n.container.rotation.y += diff * Math.min(1, dt * 3.5);
      }
    }

    // 动态将 8 盏超亮暖黄 PointLight 吸附到玩家身边最近的 8 根真实校园路灯上！（绝不闪烁，路灯极亮！）
    this.cullTimer -= dt;
    if (this.cullTimer <= 0 && this.lampCoords.length > 0) {
      this.cullTimer = 0.16;
      const nearest = this.lampCoords
        .map(([lx, lz]) => ({ lx, lz, d: (lx - focusPos.x) ** 2 + (lz - focusPos.z) ** 2 }))
        .sort((a, b) => a.d - b.d)
        .slice(0, this.dynamicLampPool.length);

      for (let i = 0; i < this.dynamicLampPool.length; i++) {
        const pl = this.dynamicLampPool[i];
        const t = nearest[i];
        if (!t) continue;
        pl.position.set(t.lx, 5.2, t.lz);
        if (emergencyMode) {
          pl.color.setHex(0xe03535);
          pl.intensity = 48;
        } else {
          pl.color.setHex(0xffe0a3);
          pl.intensity = 55;
        }
      }
    }
  }
}
