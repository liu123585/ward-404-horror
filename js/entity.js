import * as THREE from '../vendor/three.module.min.js';
import { gridToWorld } from './map.js';
import { createBronzeDingTexture } from './assets.js';

const CORRIDOR_WAYPOINTS = [
  [6, 2],
  [12, 2],
  [12, 8],
  [6, 8],
  [6, 14],
  [12, 14]
];

const ROOM_CHECK_WAYPOINTS = [
  { gx: 9, gz: 5, doorKey: null },       // 公教一楼 101
  { gx: 9, gz: 11, doorKey: null },      // 农医实验楼
  { gx: 2, gz: 10, doorKey: null },      // 琴湖自习室
  { gx: 2, gz: 2, doorKey: null },       // 开元总配电房
  { gx: 15, gz: 14, doorKey: null },     // 后勤维修间
  { gx: 15, gz: 2, doorKey: '13,2' },    // 教务处档案室（解锁后进房）
  { gx: 3, gz: 6, doorKey: '5,6' },      // 工科一号楼（撬开后进房）
  { gx: 15, gz: 6, doorKey: '13,6' },    // 图书馆典藏室（刷一卡通后进房）
  { gx: 15, gz: 10, doorKey: '13,10' }   // 校史馆 404（密码解锁后进房）
  // 开元门卫室 (1..4, 13..15) 为绝对安全屋，鼎宝永远无法踏入！
];

export class StalkerEntity {
  constructor(scene, assets, levelMap, audio) {
    this.scene = scene;
    this.assets = assets;
    this.map = levelMap;
    this.audio = audio;

    this.root = new THREE.Group();
    this.bodyGroup = new THREE.Group();
    this.root.add(this.bodyGroup);

    // 青铜鼎宝拟人四肢与表情部位引用
    this.leftLeg = null;
    this.rightLeg = null;
    this.leftKnee = null;
    this.rightKnee = null;
    this.leftArm = null;
    this.rightArm = null;
    this.leftElbow = null;
    this.rightElbow = null;
    this.jawMesh = null;
    this.eyeMat = null;
    this.faceLight = null;

    this.walkPhase = 0;
    this.lastStepSign = 1;

    this.buildDingbaoBoss();
    this.scene.add(this.root);

    this.reset();
  }

  /**
   * 构建河南科技大学专属「青铜鼎宝」3D Boss：
   * - 商周青铜方鼎身躯 + 鎏金饕餮云雷纹与“河科大·鼎宝”铭文 + 顶部标志性双立耳
   * - 正面午夜觉醒版铜铃大眼（平时幽青、追逐血红）与可张合青铜大口
   * - 两侧强健青铜双臂 + 下方精准贴地 y=0 的双腿双脚（正常迈步走路，绝不浮空、绝不倒立！）
   */
  buildDingbaoBoss() {
    const rustNormal = this.assets.materials.rustMetal?.normalMap || null;
    const faceTex = createBronzeDingTexture(true);
    const sideTex = createBronzeDingTexture(false);

    const bronzeFaceMat = new THREE.MeshStandardMaterial({
      map: faceTex,
      normalMap: rustNormal,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughness: 0.44,
      metalness: 0.72
    });
    const bronzeSideMat = new THREE.MeshStandardMaterial({
      map: sideTex,
      normalMap: rustNormal,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughness: 0.46,
      metalness: 0.72
    });
    const bronzeLimbMat = new THREE.MeshStandardMaterial({
      color: 0x324b3f,
      normalMap: rustNormal,
      normalScale: new THREE.Vector2(0.9, 0.9),
      roughness: 0.42,
      metalness: 0.78
    });
    const bronzeGoldMat = new THREE.MeshStandardMaterial({
      color: 0xa98d52,
      normalMap: rustNormal,
      roughness: 0.34,
      metalness: 0.86
    });
    const darkMouthMat = new THREE.MeshStandardMaterial({
      color: 0x110808,
      roughness: 0.9,
      metalness: 0.1
    });

    // === 1. 青铜方鼎主躯干（中心位于 y = 1.24m，高 0.92m，总身高约 2.05m 压迫感十足！） ===
    const torsoMaterials = [
      bronzeSideMat, // +X
      bronzeSideMat, // -X
      bronzeLimbMat, // +Y 鼎口顶面
      bronzeLimbMat, // -Y 鼎底
      bronzeFaceMat, // +Z 正面（朝向移动前方）
      bronzeSideMat  // -Z 背面
    ];
    const dingBody = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.92, 0.72), torsoMaterials);
    dingBody.position.set(0, 1.24, 0);
    this.bodyGroup.add(dingBody);

    // 鼎口加厚鎏金折沿（标志性方鼎上沿）
    const rim = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.11, 0.86), bronzeGoldMat);
    rim.position.set(0, 1.72, 0);
    this.bodyGroup.add(rim);

    // 鼎口内部幽暗凹槽
    const innerHollow = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.04, 0.56), darkMouthMat);
    innerHollow.position.set(0, 1.77, 0);
    this.bodyGroup.add(innerHollow);

    // 两侧标志性上翘青铜方环「双鼎耳」（一眼认出是鼎宝！）
    const createEar = (xSign) => {
      const ear = new THREE.Group();
      ear.position.set(xSign * 0.42, 1.88, 0);
      const leftBar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.32, 0.08), bronzeGoldMat);
      leftBar.position.set(0, 0, -0.14);
      const rightBar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.32, 0.08), bronzeGoldMat);
      rightBar.position.set(0, 0, 0.14);
      const topBar = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.38), bronzeGoldMat);
      topBar.position.set(0, 0.14, 0);
      ear.add(leftBar, rightBar, topBar);
      return ear;
    };
    this.bodyGroup.add(createEar(-1), createEar(1));

    // === 2. 鼎宝午夜觉醒面孔（大眼眶 + 发光铜铃瞳孔 + 可张合青铜巨口） ===
    this.eyeMat = new THREE.MeshBasicMaterial({ color: 0x9cf0cf });
    const createEye = (xSign) => {
      const eyeGroup = new THREE.Group();
      eyeGroup.position.set(xSign * 0.21, 1.4, 0.37);
      const socket = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.026, 10, 20), bronzeGoldMat);
      const sclera = new THREE.Mesh(new THREE.CircleGeometry(0.088, 16), darkMouthMat);
      sclera.position.z = 0.005;
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.046, 12, 12), this.eyeMat);
      pupil.position.z = 0.02;
      eyeGroup.add(socket, sclera, pupil);
      return eyeGroup;
    };
    this.bodyGroup.add(createEye(-1), createEye(1));

    // 诡异张合青铜大口 + 锯齿状铜牙
    this.jawMesh = new THREE.Group();
    this.jawMesh.position.set(0, 1.12, 0.37);
    const mouthCavity = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, 0.05), darkMouthMat);
    this.jawMesh.add(mouthCavity);
    for (let i = -3; i <= 3; i++) {
      const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.055, 4), bronzeGoldMat);
      tooth.position.set(i * 0.055, 0.05, 0.02);
      tooth.rotation.x = Math.PI;
      this.jawMesh.add(tooth);
    }
    this.bodyGroup.add(this.jawMesh);

    // === 3. 拟人化强健青铜双臂（肩 + 上臂 + 肘 + 前臂 + 青铜手掌） ===
    const createArm = (xSign) => {
      const shoulder = new THREE.Group();
      shoulder.position.set(xSign * 0.56, 1.46, 0.02);

      const shoulderBall = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), bronzeGoldMat);
      shoulder.add(shoulderBall);

      const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.068, 0.42, 10), bronzeLimbMat);
      upperArm.position.y = -0.21;
      shoulder.add(upperArm);

      const elbow = new THREE.Group();
      elbow.position.y = -0.42;
      const elbowJoint = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 10), bronzeGoldMat);
      elbow.add(elbowJoint);

      const foreArm = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.056, 0.38, 10), bronzeLimbMat);
      foreArm.position.y = -0.19;
      elbow.add(foreArm);

      const hand = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.15, 0.13), bronzeGoldMat);
      hand.position.set(0, -0.42, 0.02);
      elbow.add(hand);

      shoulder.add(elbow);
      return { shoulder, elbow };
    };
    const lArm = createArm(-1);
    const rArm = createArm(1);
    this.leftArm = lArm.shoulder;
    this.leftElbow = lArm.elbow;
    this.rightArm = rArm.shoulder;
    this.rightElbow = rArm.elbow;
    this.bodyGroup.add(this.leftArm, this.rightArm);

    // === 4. 拟人化青铜双腿（髋在 y=0.78 -> 大腿 0.36 -> 膝在 y=0.42 -> 小腿 0.34 -> 脚掌底精确位于 y=0.00！） ===
    const createLeg = (xSign) => {
      const hip = new THREE.Group();
      hip.position.set(xSign * 0.25, 0.78, 0);

      const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.088, 0.36, 10), bronzeLimbMat);
      thigh.position.y = -0.18;
      hip.add(thigh);

      const knee = new THREE.Group();
      knee.position.y = -0.36;
      const kneeCap = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 10), bronzeGoldMat);
      knee.add(kneeCap);

      const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.075, 0.32, 10), bronzeLimbMat);
      shin.position.y = -0.16;
      knee.add(shin);

      // 厚实青铜足底（底面严格 y = 0.78 - 0.36 - 0.37 - 0.05 = 0.00m，100% 实打实踩地绝不悬浮！）
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.1, 0.3), bronzeGoldMat);
      foot.position.set(0, -0.37, 0.06);
      knee.add(foot);

      hip.add(knee);
      return { hip, knee };
    };
    const lLeg = createLeg(-1);
    const rLeg = createLeg(1);
    this.leftLeg = lLeg.hip;
    this.leftKnee = lLeg.knee;
    this.rightLeg = rLeg.hip;
    this.rightKnee = rLeg.knee;
    this.root.add(this.leftLeg, this.rightLeg);

    // === 5. 脚底接触阴影贴片（彻底根治 3D 人物悬浮错觉） ===
    const shadowCanvas = document.createElement('canvas');
    shadowCanvas.width = 128;
    shadowCanvas.height = 128;
    const sctx = shadowCanvas.getContext('2d');
    const sg = sctx.createRadialGradient(64, 64, 10, 64, 64, 60);
    sg.addColorStop(0, 'rgba(0, 0, 0, 0.82)');
    sg.addColorStop(0.55, 'rgba(0, 0, 0, 0.45)');
    sg.addColorStop(1, 'rgba(0, 0, 0, 0)');
    sctx.fillStyle = sg;
    sctx.fillRect(0, 0, 128, 128);
    const contactShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.45, 1.45),
      new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(shadowCanvas), transparent: true, depthWrite: false })
    );
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.y = 0.016;
    this.root.add(contactShadow);

    // 贴脸杀专用面部强光
    this.faceLight = new THREE.PointLight(0xffd8c8, 0, 4.4);
    this.faceLight.position.set(0, 1.38, 0.82);
    this.root.add(this.faceLight);
  }

  /**
   * 正常自然的人形迈步走路动画（腿部前后交替迈步 + 膝盖自然弯曲 + 手臂摆动 + 鼎身沉重晃动）
   */
  animateWalk(isMoving, isChasing, time, isJumpscare = false) {
    if (isJumpscare) {
      this.eyeMat.color.setHex(0xff2020);
      this.leftArm.rotation.set(-1.55, 0, 0.25);
      this.rightArm.rotation.set(-1.55, 0, -0.25);
      this.leftElbow.rotation.x = -0.35;
      this.rightElbow.rotation.x = -0.35;
      this.jawMesh.scale.y = 1.6 + Math.sin(time * 38) * 0.4;
      this.bodyGroup.rotation.z = (Math.random() - 0.5) * 0.2;
      return;
    }

    this.eyeMat.color.setHex(isChasing ? 0xff2626 : 0x9cf0cf);

    if (isMoving) {
      const s = Math.sin(this.walkPhase);
      const c = Math.cos(this.walkPhase);
      const legAmp = isChasing ? 0.65 : 0.46;

      // 双腿正常前后交替迈步 + 膝盖抬腿弯曲
      this.leftLeg.rotation.x = s * legAmp;
      this.rightLeg.rotation.x = -s * legAmp;
      this.leftKnee.rotation.x = Math.max(0, -c * 0.55);
      this.rightKnee.rotation.x = Math.max(0, c * 0.55);

      // 双臂自然甩动（追逐时高举前扑！）
      if (isChasing) {
        this.leftArm.rotation.x = -1.25 - s * 0.28;
        this.rightArm.rotation.x = -1.25 + s * 0.28;
        this.leftElbow.rotation.x = -0.45;
        this.rightElbow.rotation.x = -0.45;
      } else {
        this.leftArm.rotation.x = -s * 0.48;
        this.rightArm.rotation.x = s * 0.48;
        this.leftElbow.rotation.x = -0.32;
        this.rightElbow.rotation.x = -0.32;
      }

      // 鼎身随重步微幅起伏与左右摇摆
      this.bodyGroup.position.y = Math.abs(s) * 0.045;
      this.bodyGroup.rotation.z = s * (isChasing ? 0.08 : 0.045);
      this.bodyGroup.rotation.x = isChasing ? 0.14 : 0.05;
      this.jawMesh.scale.y = isChasing ? 1.35 + Math.abs(s) * 0.3 : 1.0;
    } else {
      this.leftLeg.rotation.x *= 0.85;
      this.rightLeg.rotation.x *= 0.85;
      this.leftKnee.rotation.x *= 0.85;
      this.rightKnee.rotation.x *= 0.85;
      this.leftArm.rotation.x *= 0.85;
      this.rightArm.rotation.x *= 0.85;
      this.bodyGroup.position.y = Math.sin(time * 2.2) * 0.012;
      this.bodyGroup.rotation.z *= 0.85;
      this.bodyGroup.rotation.x *= 0.85;
      this.jawMesh.scale.y = 1.0;
    }
  }

  reset() {
    // 开局直接出生在最东北角走廊尽头 (12, 1)，立刻开始全图巡逻与推门进房搜查！
    const start = gridToWorld(12, 1);
    this.root.position.set(start.x, 0, start.z);
    this.root.visible = true;
    this.faceLight.intensity = 0;

    this.state = 'PATROL';
    this.aggressiveness = 1;
    this.path = [];
    this.pathTimer = 0.2;
    this.lostSightTimer = 0;
    this.investigateTarget = null;
    this.doorBreakTimer = 0;
    this.phantomTimer = 0;
    this.savedPosBeforePhantom = null;
    this.evadeCooldown = 0;
  }

  activate(level = 1) {
    this.aggressiveness = Math.max(this.aggressiveness, level);
    if (this.state === 'DORMANT') {
      this.state = 'PATROL';
      this.root.visible = true;
      this.path = [];
      this.pathTimer = 0.25;
    }
  }

  alertSound(worldPos, radius = 14, forceChase = false, playerFlashlightOn = true) {
    if (this.state === 'DORMANT' || this.state === 'JUMPSCARE') return;
    if (!playerFlashlightOn && !forceChase) return;

    const dist = this.root.position.distanceTo(worldPos);
    if (dist > radius && !forceChase) return;

    this.investigateTarget = worldPos.clone();
    this.pathTimer = Math.min(this.pathTimer, 0.08);
    if (forceChase && playerFlashlightOn) {
      this.state = 'CHASE';
      this.lostSightTimer = 8.5;
    } else if (this.state !== 'CHASE') {
      this.state = 'INVESTIGATE';
    }
  }

  onPlayerFlashlightOff(playerPos) {
    if (this.state === 'DORMANT' || this.state === 'JUMPSCARE') return false;
    const wasTracking = this.state === 'CHASE' || this.state === 'INVESTIGATE';
    const dist = Math.hypot(playerPos.x - this.root.position.x, playerPos.z - this.root.position.z);

    if (wasTracking || dist < 13.0) {
      this.state = 'PATROL';
      this.investigateTarget = null;
      this.lostSightTimer = 0;
      this.evadeCooldown = 2.5;
      this.pickFarPatrolWaypoint(playerPos);
      return wasTracking || dist < 11.5;
    }
    return false;
  }

  getAllAccessibleWaypoints() {
    const list = CORRIDOR_WAYPOINTS.map(([gx, gz]) => gridToWorld(gx, gz));
    for (const r of ROOM_CHECK_WAYPOINTS) {
      if (r.doorKey) {
        const [dx, dz] = r.doorKey.split(',').map(Number);
        const door = this.map.doorGridMap.get(`${dx},${dz}`);
        if (door && door.lockType) continue;
      }
      list.push(gridToWorld(r.gx, r.gz));
    }
    return list;
  }

  pickFarPatrolWaypoint(avoidPos) {
    const all = this.getAllAccessibleWaypoints();
    const scored = all
      .map((wp) => ({ wp, d: Math.hypot(wp.x - avoidPos.x, wp.z - avoidPos.z) }))
      .sort((a, b) => b.d - a.d);

    const pick = scored[Math.floor(Math.random() * Math.min(4, scored.length))];
    this.path = this.map.findPath(this.root.position, pick.wp);
  }

  triggerPhantomFlash(camera) {
    if (this.state === 'JUMPSCARE') return;
    this.savedPosBeforePhantom = this.root.position.clone();
    const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
    forward.y = 0;
    if (forward.lengthSq() < 0.001) forward.set(0, 0, -1);
    forward.normalize();

    this.root.visible = true;
    this.root.position.set(
      camera.position.x + forward.x * 1.15,
      0,
      camera.position.z + forward.z * 1.15
    );
    this.root.lookAt(camera.position.x, 0, camera.position.z);
    this.faceLight.intensity = 22;
    this.phantomTimer = 0.42;
    this.audio.playJumpscare(false);
  }

  pickNextPatrol(avoidPos = null) {
    if (avoidPos) {
      this.pickFarPatrolWaypoint(avoidPos);
      return;
    }
    const all = this.getAllAccessibleWaypoints();
    const roomOnly = all.slice(CORRIDOR_WAYPOINTS.length);
    const pool = Math.random() < 0.65 && roomOnly.length > 0 ? roomOnly : all;
    const target = pool[Math.floor(Math.random() * pool.length)];
    this.path = this.map.findPath(this.root.position, target);
  }

  update(dt, time, playerInfo, onCatchPlayer) {
    if (this.phantomTimer > 0) {
      this.animateWalk(false, true, time, true);
      this.phantomTimer -= dt;
      if (this.phantomTimer <= 0) {
        this.bodyGroup.rotation.z = 0;
        this.faceLight.intensity = 0;
        if (this.savedPosBeforePhantom) {
          this.root.position.copy(this.savedPosBeforePhantom);
        }
      }
      return { fear: 1.0, isChasing: false };
    }

    if (this.state === 'DORMANT' || this.state === 'JUMPSCARE') {
      return { fear: 0, isChasing: false };
    }

    const pos = this.root.position;
    const pPos = playerInfo.position;
    const distToPlayer = Math.hypot(pPos.x - pos.x, pPos.z - pos.z);
    if (this.evadeCooldown > 0) this.evadeCooldown -= dt;

    // 入口开元门卫室 (gx <= 4 && gz >= 13) 为绝对安全屋
    const pGridX = Math.floor(pPos.x / 2.6);
    const pGridZ = Math.floor(pPos.z / 2.6);
    const playerInSafeRoom = pGridX <= 4 && pGridZ >= 13;

    const playerHiddenInDark = !playerInfo.flashlightOn || playerInfo.isHiding || playerInSafeRoom;

    if (playerHiddenInDark) {
      if (this.state === 'CHASE' || this.state === 'INVESTIGATE') {
        this.state = 'PATROL';
        this.investigateTarget = null;
        this.lostSightTimer = 0;
        this.pickFarPatrolWaypoint(pPos);
      } else if (distToPlayer < 6.5 && this.evadeCooldown <= 0) {
        this.evadeCooldown = 4.0;
        this.pickFarPatrolWaypoint(pPos);
      }
    } else {
      const sightRange = 19.0;
      const canSeeDirectly = distToPlayer < sightRange && this.map.hasLineOfSight(pos, pPos);

      if (canSeeDirectly) {
        if (this.state !== 'CHASE') {
          this.state = 'CHASE';
          this.audio.playSpotScream(pos);
        }
        this.lostSightTimer = 6.0 + this.aggressiveness * 1.2;
        this.investigateTarget = pPos.clone();
      } else if (this.state === 'CHASE') {
        this.lostSightTimer -= dt;
        if (this.lostSightTimer <= 0) {
          this.state = 'INVESTIGATE';
        }
      }

      if (distToPlayer < 1.25 && (this.state === 'CHASE' || canSeeDirectly)) {
        this.state = 'JUMPSCARE';
        onCatchPlayer();
        return { fear: 1.0, isChasing: true };
      }
    }

    this.pathTimer -= dt;
    if (this.pathTimer <= 0) {
      this.pathTimer = this.state === 'CHASE' ? 0.35 : 0.85;
      if ((this.state === 'CHASE' || this.state === 'INVESTIGATE') && this.investigateTarget) {
        this.path = this.map.findPath(pos, this.investigateTarget);
      } else if (this.path.length === 0) {
        this.pickNextPatrol(playerHiddenInDark ? pPos : null);
      }
    }

    const speedBase =
      this.state === 'CHASE'
        ? 2.95 + this.aggressiveness * 0.16
        : this.state === 'INVESTIGATE'
          ? 1.85
          : 1.45;

    let moving = false;
    if (this.path.length > 0) {
      const next = this.path[0];
      const dx = next.x - pos.x;
      const dz = next.z - pos.z;
      const d = Math.hypot(dx, dz);

      const blockingDoor = this.map.doors.find(
        (door) =>
          !door.isOpen &&
          !door.lockType &&
          !(door.gx === 5 && door.gz === 14) &&
          Math.hypot(door.wx - pos.x, door.wz - pos.z) < 1.55
      );

      if (blockingDoor) {
        this.doorBreakTimer += dt;
        if (this.doorBreakTimer >= (this.state === 'CHASE' ? 0.45 : 0.6)) {
          this.doorBreakTimer = 0;
          blockingDoor.isOpen = true;
          blockingDoor.targetAngle = Math.PI * 0.56;
          if (this.state === 'CHASE') {
            this.audio.playDistantBang(pos);
          } else {
            this.audio.playDoorSound(true, pos);
          }
        }
      } else {
        this.doorBreakTimer = 0;
        if (d < 0.28) {
          this.path.shift();
          if (this.path.length === 0 && this.state === 'INVESTIGATE') {
            this.state = 'PATROL';
            this.pickNextPatrol(playerHiddenInDark ? pPos : null);
          }
        } else {
          moving = true;
          const vx = (dx / d) * speedBase;
          const vz = (dz / d) * speedBase;
          pos.x += vx * dt;
          pos.z += vz * dt;

          const targetYaw = Math.atan2(vx, vz);
          let diff = targetYaw - this.root.rotation.y;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          this.root.rotation.y += diff * Math.min(1, dt * 7);
        }
      }
    }

    if (moving) {
      const stepFreq = this.state === 'CHASE' ? 8.6 : 4.8;
      this.walkPhase += dt * stepFreq;
      const sign = Math.sin(this.walkPhase) >= 0 ? 1 : -1;
      if (sign !== this.lastStepSign) {
        this.lastStepSign = sign;
        this.audio.playEntityFootstep(pos, this.state === 'CHASE');
      }
    }

    this.animateWalk(moving, this.state === 'CHASE', time, false);

    const proximityFear = Math.max(0, 1 - distToPlayer / 16.5);
    const fear = this.state === 'CHASE' ? Math.max(0.75, proximityFear) : proximityFear * (playerHiddenInDark ? 0.45 : 0.85);
    return { fear, isChasing: this.state === 'CHASE' };
  }

  /**
   * 鼎宝贴脸杀：青铜大眼血红骤亮、青铜大口猛张扑到镜头前！
   */
  updateJumpscarePose(camera, dt, progress) {
    this.animateWalk(false, true, progress * 10, true);

    const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);

    const dist = 1.05 - Math.min(0.28, progress * 0.35);
    const shakeX = (Math.random() - 0.5) * 0.08;
    const shakeY = (Math.random() - 0.5) * 0.08;

    this.root.visible = true;
    this.root.position
      .copy(camera.position)
      .addScaledVector(forward, dist)
      .addScaledVector(right, shakeX)
      .addScaledVector(up, -1.36 + shakeY);

    this.root.lookAt(camera.position.x, this.root.position.y, camera.position.z);
    this.faceLight.color.setHex(0xffd0c4);
    this.faceLight.intensity = 26;
  }
}
