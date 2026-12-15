import * as THREE from '../vendor/three.module.min.js';
import { mergeGeometries } from '../vendor/BufferGeometryUtils.js';
import { createSignMaterial, createBuildingFacadeMaterial } from './assets.js';

export const WORLD_HALF = 390;

/**
 * 精准手工构建真实多边形建筑墙体（彻底解决 ExtrudeGeometry 侧面 UV 歪斜拉伸变糊的致命问题！）：
 * 每一面外墙严格按世界真实长度 u = len/14.4、真实楼高 v = h/13.2 铺设 UV，
 * 保证 192 栋真实测绘建筑的每一层楼腰线、窗户、玻璃都 100% 横平竖直如摄影实景！
 */
function buildCrispBuildingWallGeometry(pts, height) {
  const positions = [];
  const normals = [];
  const uvs = [];
  const U_SCALE = 1 / 14.4;
  const V_SCALE = 1 / 13.2;

  for (let i = 0; i < pts.length; i++) {
    const [x1, z1] = pts[i];
    const [x2, z2] = pts[(i + 1) % pts.length];
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    if (len < 0.25) continue;

    // 墙面外法线（顺逆时针双面渲染保底，法线指向垂直墙面）
    const nx = dz / len;
    const nz = -dx / len;
    const uMax = len * U_SCALE;
    const vMax = height * V_SCALE;

    // 两个三角形组成一面完美竖直外墙 (x1,0,z1) -> (x2,0,z2) -> (x2,h,z2) -> (x1,h,z1)
    positions.push(
      x1, 0, z1,
      x2, 0, z2,
      x2, height, z2,
      x1, 0, z1,
      x2, height, z2,
      x1, height, z1
    );
    for (let k = 0; k < 6; k++) normals.push(nx, 0, nz);
    uvs.push(
      0, 0,
      uMax, 0,
      uMax, vMax,
      0, 0,
      uMax, vMax,
      0, vMax
    );
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  return geo;
}

function createAnimeRealisticFaceTexture(gender = 'M', glasses = false) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  const grad = ctx.createRadialGradient(128, 128, 20, 128, 128, 130);
  grad.addColorStop(0, '#f5d2b8');
  grad.addColorStop(1, '#e0b698');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  ctx.fillStyle = gender === 'F' ? 'rgba(235, 130, 140, 0.25)' : 'rgba(205, 125, 110, 0.14)';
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

function createNameplateSprite(name, role = '', bg = 'rgba(255, 255, 255, 0.92)', border = '#4c1d95', textCol = '#1e1b4b') {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.roundRect(14, 14, 484, 100, 18);
  ctx.fill();
  ctx.strokeStyle = border;
  ctx.lineWidth = 5;
  ctx.stroke();

  ctx.fillStyle = textCol;
  const fs = name.length > 9 ? 28 : 34;
  ctx.font = `bold ${fs}px "Microsoft YaHei", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(name, 256, role ? 48 : 64);

  if (role) {
    ctx.fillStyle = '#5b21b6';
    ctx.font = 'bold 21px "Microsoft YaHei", sans-serif';
    ctx.fillText(role, 256, 88);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sp = new THREE.Sprite(mat);
  sp.scale.set(role ? 2.2 : 8.2, role ? 0.55 : 2.0, 1);
  return sp;
}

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

    this.walls = [];
    this.buildingPolys = [];
    this.interactables = [];
    this.npcEntities = [];
    this.lampCoords = [];
    this.treeCoords = [];
    this.eScooter = null; // 河科大校园共享小电驴（GTA 罪恶都市 F 键上下车！）

    // 玩家出生在开元校区中心宽阔主干道（阳光明媚，正对开元广场与共享小电驴！）
    this.spawnPos = new THREE.Vector3(12, 0, -24);

    this.buildSunnyDaySkyAndGround();
    this.buildCrispRealOSMBuildingsAndRoads();
    this.buildRealCampusShopsAndDingPlaza();
    this.buildTreesAndStreetLamps();
    this.buildCampusEScooter();
    this.buildLuoyangCheckpoints();
    this.buildDetailedCampusNPCs();
  }

  /**
   * 1. 阳光明媚大白天蔚蓝晴空 + 柔和日光 + 翠绿校园草坪（彻底告别黑漆漆！）
   */
  buildSunnyDaySkyAndGround() {
    const skyCanvas = document.createElement('canvas');
    skyCanvas.width = 32;
    skyCanvas.height = 256;
    const sctx = skyCanvas.getContext('2d');
    const sg = sctx.createLinearGradient(0, 0, 0, 256);
    sg.addColorStop(0.0, '#2b6cb0'); // 清澈蔚蓝天顶
    sg.addColorStop(0.45, '#63b3ed'); // 晴朗蓝天
    sg.addColorStop(0.82, '#bee3f8'); // 明亮浅蓝天际
    sg.addColorStop(1.0, '#ebf8ff'); // 阳光地平线
    sctx.fillStyle = sg;
    sctx.fillRect(0, 0, 32, 256);
    const skyTex = new THREE.CanvasTexture(skyCanvas);
    skyTex.colorSpace = THREE.SRGBColorSpace;
    const skyDome = new THREE.Mesh(
      new THREE.SphereGeometry(560, 24, 16),
      new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false })
    );
    this.scene.add(skyDome);

    // 温暖太阳与柔和蓝天环境光（建筑红砖、白色腰线、绿树、小电驴色彩鲜活逼真！）
    const sun = new THREE.Mesh(
      new THREE.SphereGeometry(14, 18, 18),
      new THREE.MeshBasicMaterial({ color: 0xfffbe6, fog: false })
    );
    sun.position.set(160, 220, -180);
    this.scene.add(sun);

    const hemi = new THREE.HemisphereLight(0xe6f4ff, 0x6b8e5e, 1.15);
    this.scene.add(hemi);

    const sunDir = new THREE.DirectionalLight(0xfff6e5, 1.55);
    sunDir.position.set(140, 200, -160);
    this.scene.add(sunDir);

    const backDir = new THREE.DirectionalLight(0xb8dcff, 0.55);
    backDir.position.set(-120, 90, 140);
    this.scene.add(backDir);

    // 920m × 920m 明亮翠绿校园草坪
    const grassMat = new THREE.MeshStandardMaterial({ color: 0x5c9452, roughness: 0.92, metalness: 0.02 });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(940, 940), grassMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.05;
    this.scene.add(ground);
  }

  /**
   * 2. 100% 真实卫星测绘 + 手写精准垂直 UV 建筑墙体：
   *    每一面墙窗户 100% 横平竖直、绝不拉伸糊墙！
   */
  buildCrispRealOSMBuildingsAndRoads() {
    // 白天模式清爽大学立面（关掉夜间自发光，保留清晰红砖、灰白腰线、明亮蓝玻璃窗反射！）
    const redFacadeMat = createBuildingFacadeMaterial('brick', true);
    const stoneFacadeMat = createBuildingFacadeMaterial('stone', true);
    redFacadeMat.side = THREE.DoubleSide;
    stoneFacadeMat.side = THREE.DoubleSide;

    const roofMat = new THREE.MeshStandardMaterial({ color: 0x8e959e, roughness: 0.85, metalness: 0.05 });
    const roadMat = new THREE.MeshStandardMaterial({ color: 0x525864, roughness: 0.84, metalness: 0.04 });
    const sidewalkMat = new THREE.MeshStandardMaterial({ color: 0xd0cbc2, roughness: 0.88 });
    const waterMat = new THREE.MeshStandardMaterial({
      color: 0x3898d4,
      emissive: 0x124b75,
      emissiveIntensity: 0.25,
      roughness: 0.12,
      metalness: 0.55
    });

    const brickSideGeos = [];
    const stoneSideGeos = [];
    const roofGeos = [];
    const roadGeos = [];
    const walkGeos = [];
    const waterGeos = [];

    // A. 192 栋真实测绘大楼（手写精准 UV 墙面 + 干净屋顶顶盖！）
    for (const b of this.realData.buildings || []) {
      if (!b.pts || b.pts.length < 3) continue;
      let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
      for (const [x, z] of b.pts) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (z < minZ) minZ = z;
        if (z > maxZ) maxZ = z;
      }
      if (Math.hypot(b.cx - this.spawnPos.x, b.cz - this.spawnPos.z) < 8) continue;

      try {
        const h = b.h || 13.2;
        const wallGeo = buildCrispBuildingWallGeometry(b.pts, h);
        if (b.style === 'stone') stoneSideGeos.push(wallGeo);
        else brickSideGeos.push(wallGeo);

        const shape = new THREE.Shape();
        shape.moveTo(b.pts[0][0], -b.pts[0][1]);
        for (let i = 1; i < b.pts.length; i++) shape.lineTo(b.pts[i][0], -b.pts[i][1]);
        shape.closePath();
        const cap = new THREE.ShapeGeometry(shape);
        cap.rotateX(-Math.PI / 2);
        cap.translate(0, h + 0.03, 0);
        const capNonIdx = cap.index ? cap.toNonIndexed() : cap;
        capNonIdx.computeVertexNormals();
        roofGeos.push(capNonIdx);

        this.buildingPolys.push({ minX, maxX, minZ, maxZ, pts: b.pts });

        if (b.name) {
          const sp = createNameplateSprite(b.name, '', 'rgba(255, 255, 255, 0.92)', '#5b21b6', '#1e1b4b');
          sp.position.set(b.cx, h + 3.4, b.cz);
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

    // B. 437 条真实校园柏油大道 + 浅灰人行道边沿 + 行道树采样
    let lampAccum = 0;
    let treeAccum = 0;
    for (const r of this.realData.roads || []) {
      const pts = r.pts;
      if (!pts || pts.length < 2) continue;
      const halfW = (r.w || 3.4) / 2;

      for (let i = 0; i < pts.length - 1; i++) {
        const [x1, z1] = pts[i];
        const [x2, z2] = pts[i + 1];
        const dx = x2 - x1;
        const dz = z2 - z1;
        const len = Math.hypot(dx, dz);
        if (len < 0.6) continue;

        const ang = Math.atan2(dx, dz);
        const mx = (x1 + x2) / 2;
        const mz = (z1 + z2) / 2;

        // 浅灰人行道底边
        const sw = new THREE.PlaneGeometry((halfW + 0.85) * 2, len + halfW * 0.8);
        sw.rotateX(-Math.PI / 2);
        sw.rotateY(ang);
        sw.translate(mx, 0.008, mz);
        walkGeos.push(sw.index ? sw.toNonIndexed() : sw);

        // 柏油车行道
        const seg = new THREE.PlaneGeometry(halfW * 2, len + halfW * 0.6);
        seg.rotateX(-Math.PI / 2);
        seg.rotateY(ang);
        seg.translate(mx, 0.025, mz);
        roadGeos.push(seg.index ? seg.toNonIndexed() : seg);

        const nx = -dz / len;
        const nz = dx / len;
        lampAccum += len;
        treeAccum += len;
        if (r.w >= 2.6 && lampAccum >= 24 && this.lampCoords.length < 180) {
          lampAccum = 0;
          this.lampCoords.push([mx + nx * (halfW + 0.85), mz + nz * (halfW + 0.85)]);
        }
        if (r.w >= 2.2 && treeAccum >= 13 && this.treeCoords.length < 320) {
          treeAccum = 0;
          const tx = mx - nx * (halfW + 2.3);
          const tz = mz - nz * (halfW + 2.3);
          if (Math.hypot(tx - this.spawnPos.x, tz - this.spawnPos.z) > 10) {
            this.treeCoords.push([tx, tz]);
          }
        }
      }
    }

    if (walkGeos.length > 0) {
      const mWalk = mergeGeometries(walkGeos, false);
      walkGeos.forEach((g) => g.dispose());
      if (mWalk) this.scene.add(new THREE.Mesh(mWalk, sidewalkMat));
    }
    if (roadGeos.length > 0) {
      const mRoad = mergeGeometries(roadGeos, false);
      roadGeos.forEach((g) => g.dispose());
      if (mRoad) this.scene.add(new THREE.Mesh(mRoad, roadMat));
    }

    // C. 5 片真实湛蓝琴湖水系
    for (const w of this.realData.waters || []) {
      if (!w.pts || w.pts.length < 3) continue;
      try {
        const shape = new THREE.Shape();
        shape.moveTo(w.pts[0][0], -w.pts[0][1]);
        for (let i = 1; i < w.pts.length; i++) shape.lineTo(w.pts[i][0], -w.pts[i][1]);
        shape.closePath();
        const geo = new THREE.ShapeGeometry(shape);
        geo.rotateX(-Math.PI / 2);
        geo.translate(0, 0.05, 0);
        waterGeos.push(geo.index ? geo.toNonIndexed() : geo);
      } catch (_) {}
    }
    if (waterGeos.length > 0) {
      const mWater = mergeGeometries(waterGeos, false);
      waterGeos.forEach((g) => g.dispose());
      if (mWater) this.scene.add(new THREE.Mesh(mWater, waterMat));
    }
  }

  /**
   * 3. 真实卫星坐标处的蜜雪冰城（菁12/嘉园/乾园）、二食堂肯德基/必胜客 + 开元大鼎打卡广场
   */
  buildRealCampusShopsAndDingPlaza() {
    const mxRedMat = new THREE.MeshStandardMaterial({ color: 0xe11d2a, roughness: 0.4 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 });

    for (const poi of this.realData.pois || []) {
      const isMixue = poi.name.includes('蜜雪冰城');
      const shop = new THREE.Group();
      shop.position.set(poi.x, 0, poi.z);

      const counter = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.05, 1.3), whiteMat);
      counter.position.y = 0.525;
      const awning = new THREE.Mesh(
        new THREE.BoxGeometry(3.6, 0.85, 1.6),
        isMixue ? mxRedMat : new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.45 })
      );
      awning.position.y = 2.65;
      const sign = new THREE.Mesh(
        new THREE.PlaneGeometry(3.4, 0.78),
        createSignMaterial(
          isMixue ? '蜜雪冰城 · 开元实景店' : `${poi.name} · 开元二食堂`,
          isMixue ? '冰鲜柠檬水¥4 [E 喝一杯满活力]' : '河南科技大学开元校区真实坐标',
          isMixue ? '#e11d2a' : '#991b1b',
          '#ffffff'
        )
      );
      sign.position.set(0, 2.65, 0.82);
      const signBack = sign.clone();
      signBack.position.z = -0.82;
      signBack.rotation.y = Math.PI;
      shop.add(counter, awning, sign, signBack);

      const plate = createNameplateSprite(poi.name, isMixue ? '¥4冰鲜柠檬水打卡' : '开元实景美食', 'rgba(255,255,255,0.95)', '#dc2626', '#991b1b');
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
          getPrompt: () => `[E] 在【${poi.name}】买杯 ¥4 冰鲜柠檬水打卡！`
        };
        this.interactables.push(hit);
      }
      this.scene.add(shop);
    }

    // 开元广场石碑与标志性校门打卡牌坊（出生点正前方！）
    const hub = new THREE.Group();
    hub.position.set(this.spawnPos.x, 0, this.spawnPos.z - 8.5);
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0xe8e4dc, roughness: 0.6 });
    for (const sx of [-4.2, 4.2]) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.85, 5.2, 0.85), stoneMat);
      col.position.set(sx, 2.6, 0);
      hub.add(col);
    }
    const beam = new THREE.Mesh(new THREE.BoxGeometry(9.8, 1.35, 1.05), stoneMat);
    beam.position.set(0, 5.6, 0);
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(8.8, 1.15),
      createSignMaterial('河南科技大学 · 开元校区', '明德博学 · 日新笃行 | 按 [F] 骑上共享小电驴自由云游！', '#4c1d95', '#fef3c7')
    );
    sign.position.set(0, 5.6, 0.55);
    hub.add(beam, sign);
    this.scene.add(hub);
  }

  /**
   * 4. 320 棵阳光翠绿法桐/垂柳行道树 + 180 盏优雅校园路灯（InstancedMesh 4 Draw Call！）
   */
  buildTreesAndStreetLamps() {
    const dummy = new THREE.Object3D();
    if (this.treeCoords.length > 0) {
      const trunkGeo = new THREE.CylinderGeometry(0.14, 0.22, 3.0, 6);
      const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b4f3a, roughness: 0.9 });
      const crownGeo = new THREE.DodecahedronGeometry(1.75, 1);
      const crownMat = new THREE.MeshStandardMaterial({ color: 0x3b8744, roughness: 0.82 });
      const imTrunks = new THREE.InstancedMesh(trunkGeo, trunkMat, this.treeCoords.length);
      const imCrowns = new THREE.InstancedMesh(crownGeo, crownMat, this.treeCoords.length);
      this.treeCoords.forEach(([tx, tz], i) => {
        dummy.position.set(tx, 1.5, tz);
        dummy.rotation.set(0, i * 0.7, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        imTrunks.setMatrixAt(i, dummy.matrix);

        dummy.position.set(tx, 3.9, tz);
        dummy.scale.set(1.1, 1.25, 1.1);
        dummy.updateMatrix();
        imCrowns.setMatrixAt(i, dummy.matrix);
      });
      this.scene.add(imTrunks, imCrowns);
    }

    if (this.lampCoords.length > 0) {
      const poleGeo = new THREE.CylinderGeometry(0.06, 0.09, 5.4, 7);
      const poleMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.5, roughness: 0.45 });
      const bulbGeo = new THREE.SphereGeometry(0.24, 8, 8);
      const bulbMat = new THREE.MeshStandardMaterial({ color: 0xfefce8, roughness: 0.25 });
      const imPoles = new THREE.InstancedMesh(poleGeo, poleMat, this.lampCoords.length);
      const imBulbs = new THREE.InstancedMesh(bulbGeo, bulbMat, this.lampCoords.length);
      this.lampCoords.forEach(([x, z], i) => {
        dummy.position.set(x, 2.7, z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        imPoles.setMatrixAt(i, dummy.matrix);

        dummy.position.set(x, 5.5, z);
        dummy.updateMatrix();
        imBulbs.setMatrixAt(i, dummy.matrix);
      });
      this.scene.add(imPoles, imBulbs);
    }
  }

  /**
   * 5. 河科大学生专属灵魂载具：「校园共享小电驴」（《罪恶都市》原汁原味 F 键上下车！）
   *    包含：精致电驴车架、车头圆大灯、前车筐、双车把、皮革坐垫、前后转动轮胎 + 骑行中的 3D 学生骑手模型！
   */
  buildCampusEScooter() {
    const bike = new THREE.Group();
    bike.position.set(this.spawnPos.x + 3.2, 0, this.spawnPos.z - 1.2);

    const framePurple = new THREE.MeshStandardMaterial({ color: 0x6d28d9, roughness: 0.32, metalness: 0.45 });
    const bodyWhite = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35, metalness: 0.2 });
    const metalMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4, metalness: 0.75 });
    const seatMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 });
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.9 });
    const headLightMat = new THREE.MeshBasicMaterial({ color: 0xfffde0 });
    const tailLightMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });

    // 前后转动车轮（朝向 -Z 为车头前方）
    const wheelGeo = new THREE.TorusGeometry(0.24, 0.065, 10, 20);
    wheelGeo.rotateY(Math.PI / 2);
    const hubGeo = new THREE.CylinderGeometry(0.16, 0.16, 0.08, 12);
    hubGeo.rotateZ(Math.PI / 2);

    const makeWheel = (zPos) => {
      const wg = new THREE.Group();
      wg.position.set(0, 0.3, zPos);
      wg.add(new THREE.Mesh(wheelGeo, tireMat), new THREE.Mesh(hubGeo, metalMat));
      return wg;
    };
    const frontWheel = makeWheel(-0.62);
    const rearWheel = makeWheel(0.58);
    bike.add(frontWheel, rearWheel);

    // 脚踏底板 + 车身护板 + 皮革坐垫 + 后尾灯
    const footboard = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.82), bodyWhite);
    footboard.position.set(0, 0.32, -0.02);
    const rearBody = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.34, 0.62), framePurple);
    rearBody.position.set(0, 0.56, 0.42);
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.12, 0.52), seatMat);
    seat.position.set(0, 0.78, 0.35);
    const tailLight = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.09, 0.06), tailLightMat);
    tailLight.position.set(0, 0.68, 0.74);
    bike.add(footboard, rearBody, seat, tailLight);

    // 前叉 + 龙头立柱 + 车头仪表 + 圆大灯 + 前车筐 + 左右车把
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.86, 10), framePurple);
    stem.position.set(0, 0.72, -0.5);
    stem.rotation.x = 0.22;
    const handleBar = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.68, 8), metalMat);
    handleBar.rotation.z = Math.PI / 2;
    handleBar.position.set(0, 1.12, -0.44);
    const headLamp = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 10), headLightMat);
    headLamp.position.set(0, 0.96, -0.62);
    const basket = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.24, 0.26), metalMat);
    basket.position.set(0, 0.82, -0.72);
    bike.add(stem, handleBar, headLamp, basket);

    // GTA 第三人称骑手角色（上车后显示，下车自动隐藏！）
    const rider = new THREE.Group();
    rider.visible = false;
    const rCoat = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.72 });
    const rPants = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.84 });
    const rHair = new THREE.MeshStandardMaterial({ color: 0x1a1716, roughness: 0.88 });
    const rFace = new THREE.MeshStandardMaterial({ map: createAnimeRealisticFaceTexture('M', false), roughness: 0.65 });
    const rTorso = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.54, 0.22), rCoat);
    rTorso.position.set(0, 1.16, 0.26);
    rTorso.rotation.x = -0.22;
    const rHead = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 12), rFace);
    rHead.position.set(0, 1.56, 0.18);
    rHead.rotation.y = Math.PI / 2;
    const rCap = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.56), rHair);
    rCap.position.set(0, 1.58, 0.19);
    for (const s of [-1, 1]) {
      const rLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.055, 0.56, 8), rPants);
      rLeg.position.set(s * 0.16, 0.62, 0.12);
      rLeg.rotation.x = 0.55;
      const rArm = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.04, 0.52, 8), rCoat);
      rArm.position.set(s * 0.24, 1.22, -0.1);
      rArm.rotation.x = 1.15;
      rider.add(rLeg, rArm);
    }
    rider.add(rTorso, rHead, rCap);
    bike.add(rider);

    // 车顶清新悬浮提示牌
    const plate = createNameplateSprite('河科大共享小电驴', '按 [F] 骑车飙车云游全校', 'rgba(255,255,255,0.95)', '#6d28d9', '#4c1d95');
    plate.position.set(0, 1.95, 0);
    bike.add(plate);

    const hit = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 1.8, 2.2),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
    );
    hit.position.y = 0.9;
    bike.add(hit);
    hit.userData.interactable = {
      type: 'car',
      getPrompt: () => '[F] 骑上【河科大共享小电驴】（罪恶都市 GTA 飙车！）'
    };
    this.interactables.push(hit);

    this.scene.add(bike);
    this.eScooter = { mesh: bike, wheels: [frontWheel, rearWheel], rider, plate, yaw: 0, speed: 0 };
  }

  /**
   * 6. 河科大 × 洛阳文化打卡印记（收集解锁图鉴 + 提速！）
   */
  buildLuoyangCheckpoints() {
    const spots = [
      { id: 'relic_longmen', label: '洛阳打卡 · 龙门石窟', desc: '伊阙石刻千年，卢舍那大佛守望神都！', x: 68, z: 4, color: 0xf59e0b },
      { id: 'relic_peony', label: '洛阳打卡 · 国色牡丹', desc: '唯有牡丹真国色，花开时节动京城！', x: -68, z: -155, color: 0xec4899 },
      { id: 'relic_yingtian', label: '洛阳打卡 · 隋唐应天门', desc: '万国来朝的隋唐盛世气象！', x: 165, z: -65, color: 0x8b5cf6 },
      { id: 'relic_soup', label: '洛阳打卡 · 洛阳牛肉汤', desc: '乾园/菁园干饭人的灵魂燃料！', x: -55, z: 202, color: 0x0ea5e9 }
    ];
    spots.forEach((r) => {
      const grp = new THREE.Group();
      grp.position.set(r.x, 1.3, r.z);
      const gem = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.32, 0),
        new THREE.MeshStandardMaterial({ color: r.color, emissive: r.color, emissiveIntensity: 0.45, roughness: 0.2 })
      );
      const sp = createNameplateSprite(r.label, '洛阳文化打卡点', 'rgba(255,255,255,0.92)', '#d97706', '#92400e');
      sp.position.set(0, 1.1, 0);
      const hit = new THREE.Mesh(
        new THREE.BoxGeometry(1.1, 1.4, 1.1),
        new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
      );
      grp.add(gem, sp, hit);
      this.scene.add(grp);
      hit.userData.interactable = {
        type: 'relic',
        id: r.id,
        label: r.label,
        desc: r.desc,
        group: grp,
        collected: false,
        getPrompt: () => `[E] 打卡收集【${r.label}】`
      };
      this.interactables.push(hit);
    });
  }

  /**
   * 7. 阳光校园里的 10 位鲜活河科大教职工与同学 NPC
   */
  buildDetailedCampusNPCs() {
    const sc = document.createElement('canvas');
    sc.width = 64;
    sc.height = 64;
    const sctx = sc.getContext('2d');
    const sg = sctx.createRadialGradient(32, 32, 4, 32, 32, 30);
    sg.addColorStop(0, 'rgba(0,0,0,0.42)');
    sg.addColorStop(1, 'rgba(0,0,0,0)');
    sctx.fillStyle = sg;
    sctx.fillRect(0, 0, 64, 64);
    const shadowMat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false });

    const glbNPCs = [
      {
        modelKey: 'npc_1', name: '保卫处 · 赵处长', title: '开元校区迎宾岗',
        x: this.spawnPos.x - 3.2, z: this.spawnPos.z - 4.2, rotY: 0.4, height: 1.79,
        dialog:
          '欢迎来到【河南科技大学 · 开元校区 GTA 开放世界】！\n\n' +
          '这里 100% 按照真实卫星测绘地图还原了全校 192 栋大楼、437 条校园道路、琴湖水系、菁12/嘉园/乾园三家蜜雪冰城以及二食堂肯德基！\n\n' +
          '玩法超简单（跟《罪恶都市》一样的键位！）：\n' +
          '· 按 [F] 键（手机点 🛵 骑车）直接骑上旁边的【河科大共享小电驴】满校园自由飙车；\n' +
          '· 按 [V] 键（手机点 📷 拍照）拍下带「洛阳·开元大道263号」水印的高清实拍图直接存图发抖音！'
      },
      {
        modelKey: 'npc_2', name: '教务处 · 张主任', title: '文科一/二号楼',
        x: -64, z: -162, rotY: 0.3, height: 1.66,
        dialog: '这边是真实方位上的【文科一号楼】与【文科二号楼】，再往北就是【河南科技大学开元会议中心】！骑着共享小电驴兜风的感觉真爽吧！'
      },
      {
        modelKey: 'npc_3', name: '材料学院 · 李教授', title: '工科1-3号楼(材/信/土)',
        x: 170, z: -68, rotY: -1.2, height: 1.77,
        dialog: '这边正是开元校区东北侧的真实工科组团：工科1号楼（材料学院）、工科3号楼（土木建筑学院）、工科4号楼（数统学院）、工科5号楼（化工学院）、工科6号楼，绝不和西苑老校区搞混！'
      },
      {
        modelKey: 'npc_4', name: '化工与校史 · 陈老师', title: '博园 / 校史文化问答',
        x: 72, z: 8, rotY: -1.5, height: 1.67, hasAnthemQuiz: true,
        dialog: '你好呀同学！这里是开元校区东中轴【博园】旁！来答一道咱们河科大的校歌文化趣味题吧，答对送你加速祝福！'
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
        name: '摄影社 · 抖音学长', title: '开元广场打卡点', x: this.spawnPos.x + 5.6, z: this.spawnPos.z - 4.2, rotY: -0.6,
        gender: 'M', glasses: true, coat: 0x6d28d9, pants: 0x1e293b, hair: 0x1a1716, pack: true,
        dialog: '按 [F] 骑上河科大共享小电驴，再按 [V]（手机点 📷 拍照）就能拍下带「中国·洛阳·开元大道263号」定位水印的高清抖音打卡照！'
      },
      {
        name: '菁12蜜雪同学', title: '菁园12号楼下蜜雪冰城', x: -53, z: 204, rotY: 0.2,
        gender: 'F', glasses: false, coat: 0xe11d48, pants: 0x334155, hair: 0x241918, pack: true,
        dialog: '真的按照真实卫星地图把咱们菁12楼下的蜜雪冰城给还原出来了！旁边按 [E] 买杯 ¥4 冰鲜柠檬水，干饭人快乐加倍！'
      },
      {
        name: '二食堂肯德基搭子', title: '第二学生食堂 · 肯德基旁', x: -214, z: 18, rotY: 1.2,
        gender: 'M', glasses: false, coat: 0x0284c7, pants: 0x1e293b, hair: 0x171616, pack: false,
        dialog: '刚在开元二食堂肯德基/必胜客吃完饭，西边就是体育馆，北边是嘉园1-12号楼和嘉园餐厅！'
      },
      {
        name: '乾园干饭学长', title: '乾园食堂 · 浴池旁', x: 262, z: -24, rotY: -1.4,
        gender: 'M', glasses: true, coat: 0xd97706, pants: 0x1e293b, hair: 0x191716, pack: true,
        dialog: '这边是真实的乾园1-10号楼、乾园食堂和浴池，门口还有咱们乾园蜜雪冰城！'
      }
    ];

    const shoeMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 });
    const packMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.78 });
    const legGeo = new THREE.CylinderGeometry(0.072, 0.058, 0.78, 10);
    const shoeGeo = new THREE.BoxGeometry(0.115, 0.075, 0.23);
    const torsoGeo = new THREE.BoxGeometry(0.42, 0.58, 0.23);
    const armGeo = new THREE.CylinderGeometry(0.052, 0.044, 0.52, 10);
    const headGeo = new THREE.SphereGeometry(0.138, 16, 14);
    const hairGeo = new THREE.SphereGeometry(0.146, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.55);
    const packGeo = new THREE.BoxGeometry(0.3, 0.4, 0.15);

    crowdList.forEach((cfg) => {
      const coatMat = new THREE.MeshStandardMaterial({ color: cfg.coat, roughness: 0.72 });
      const pantsMat = new THREE.MeshStandardMaterial({ color: cfg.pants, roughness: 0.82 });
      const hairMat = new THREE.MeshStandardMaterial({ color: cfg.hair, roughness: 0.86 });
      const faceMat = new THREE.MeshStandardMaterial({ map: createAnimeRealisticFaceTexture(cfg.gender, cfg.glasses), roughness: 0.62 });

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

  update(dt, time, emergencyMode = false, entityNearFactor = 0, focusPos = null) {
    if (!focusPos) return;
    for (const n of this.npcEntities) {
      const dx = focusPos.x - n.x;
      const dz = focusPos.z - n.z;
      if (dx * dx + dz * dz < 49) {
        const targetYaw = Math.atan2(dx, dz);
        let diff = targetYaw - n.container.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        n.container.rotation.y += diff * Math.min(1, dt * 3.5);
      }
    }
  }
}
