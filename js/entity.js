import * as THREE from '../vendor/three.module.min.js';
import { gridToWorld } from './map.js';

// 巡逻与主动进房搜查目标点：包含走廊关键节点 + 所有可进入的房间内部中心！
const CORRIDOR_WAYPOINTS = [
  [6, 2],
  [12, 2],
  [12, 8],
  [6, 8],
  [6, 14],
  [12, 14]
];

const ROOM_CHECK_WAYPOINTS = [
  { gx: 9, gz: 5, doorKey: null },       // 401 病房内部
  { gx: 9, gz: 11, doorKey: null },      // 消毒室内部
  { gx: 2, gz: 10, doorKey: null },      // 西侧观察室内部
  { gx: 2, gz: 2, doorKey: null },       // 配电房内部
  { gx: 15, gz: 14, doorKey: null },     // 东侧维修间内部
  { gx: 15, gz: 2, doorKey: '13,2' },    // 档案室内部（解锁后进房搜查）
  { gx: 3, gz: 6, doorKey: '5,6' },      // 402 观察室内部（撬开后进房搜查）
  { gx: 15, gz: 6, doorKey: '13,6' },    // 403 诊疗室内部（刷卡后进房搜查）
  { gx: 15, gz: 10, doorKey: '13,10' }   // 404 禁闭室内部（密码解锁后进房搜查）
  // 注：入口值班大厅 (1..4, 13..15) 为绝对安全屋，怪物永远不会进入！
];

export class StalkerEntity {
  constructor(scene, assets, levelMap, audio) {
    this.scene = scene;
    this.assets = assets;
    this.map = levelMap;
    this.audio = audio;

    this.root = new THREE.Group();
    this.modelPivot = new THREE.Group();
    this.root.add(this.modelPivot);

    this.mixer = null;
    this.animAction = null;
    this.faceLight = null;
    this.auraLight = null;
    this.modelHeight = 2.18;
    this.bones = {};
    this.walkPhase = 0;
    this.lastStepSign = 1;
    this.groundSnapFrame = 0;
    this._tmpVecL = new THREE.Vector3();
    this._tmpVecR = new THREE.Vector3();

    this.buildRealMonsterModel();
    this.scene.add(this.root);

    this.reset();
  }

  /**
   * 接入 4.45MB 写实骨骼丧尸 (zombie_real.glb) 并提取全部关键骨骼，
   * 实现《生化危机》经典“佝偻前倾 + 双手前伸耷拉摇晃 + 歪头抽搐 + 血盆大口嘶吼”姿态！
   */
  buildRealMonsterModel() {
    const gltf = this.assets.gltfRaw.zombie_real;
    if (gltf && gltf.scene) {
      const model = gltf.scene;
      model.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(model);
      const size = new THREE.Vector3();
      box.getSize(size);

      const scale = size.y > 0.001 ? this.modelHeight / size.y : 1.0;
      model.scale.setScalar(scale);

      model.updateMatrixWorld(true);
      const box2 = new THREE.Box3().setFromObject(model);
      const center2 = new THREE.Vector3();
      box2.getCenter(center2);
      model.position.set(-center2.x, -box2.min.y, -center2.z);

      const targetBones = [
        'hips_01',
        'L_leg_02',
        'L_knee_03',
        'L_ankle_04',
        'L_foot_05',
        'L_toes_06',
        'R_leg_07',
        'R_knee_08',
        'R_ankle_09',
        'R_foot_010',
        'R_toes_011',
        'spine_012',
        'chest_013',
        'L_shoulder_014',
        'L_arm_015',
        'L_elbow_016',
        'L_wrist_017',
        'R_shoulder_038',
        'R_arm_039',
        'R_elbow_040',
        'R_wrist_041',
        'neck_061',
        'head_062',
        'L_eye_063',
        'R_eye_064',
        'jaw_065'
      ];

      model.traverse((obj) => {
        if (obj.isMesh && obj.material) {
          obj.frustumCulled = false;
          // 压暗皮肤底色并增强油腻潮湿反光，在手电光下更有《生化危机》血肉腐败压迫感
          if (obj.material.color) obj.material.color.multiplyScalar(0.86);
          if (obj.material.roughness !== undefined) obj.material.roughness = 0.58;
        }
        if (targetBones.includes(obj.name)) {
          this.bones[obj.name] = obj;
        }
      });

      // 在真实眼眶骨骼上精准绑定极暗惨白混浊瞳孔微光（黑暗中远远扫到令人毛骨悚然！）
      const eyeGlowMat = new THREE.MeshBasicMaterial({ color: 0xebe6d2 });
      const eyeGeo = new THREE.SphereGeometry(0.012 / scale, 8, 8);
      if (this.bones.L_eye_063) {
        const eL = new THREE.Mesh(eyeGeo, eyeGlowMat);
        eL.position.set(0, 0, 0.018 / scale);
        this.bones.L_eye_063.add(eL);
      }
      if (this.bones.R_eye_064) {
        const eR = new THREE.Mesh(eyeGeo, eyeGlowMat);
        eR.position.set(0, 0, 0.018 / scale);
        this.bones.R_eye_064.add(eR);
      }

      this.modelPivot.add(model);

      if (gltf.animations && gltf.animations.length > 0) {
        this.mixer = new THREE.AnimationMixer(model);
        this.animAction = this.mixer.clipAction(gltf.animations[0]);
        this.animAction.play();
      }
    }

    // 脚底接触阴影贴片（Contact Shadow）：0 性能开销，但彻底消除 3D 人物“远看悬浮在空中”的视觉错觉！
    const shadowCanvas = document.createElement('canvas');
    shadowCanvas.width = 128;
    shadowCanvas.height = 128;
    const sctx = shadowCanvas.getContext('2d');
    const sg = sctx.createRadialGradient(64, 64, 8, 64, 64, 60);
    sg.addColorStop(0, 'rgba(0, 0, 0, 0.78)');
    sg.addColorStop(0.55, 'rgba(0, 0, 0, 0.42)');
    sg.addColorStop(1, 'rgba(0, 0, 0, 0)');
    sctx.fillStyle = sg;
    sctx.fillRect(0, 0, 128, 128);
    const shadowTex = new THREE.CanvasTexture(shadowCanvas);
    const contactShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.25, 1.25),
      new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })
    );
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.y = 0.018;
    this.root.add(contactShadow);

    // 贴脸杀专用面部强光（移除常驻 auraLight 省掉 1 盏全屏动态点光源，进一步提帧！）
    this.faceLight = new THREE.PointLight(0xffe0d6, 0, 4.2);
    this.faceLight.position.set(0, 1.85, 0.62);
    this.root.add(this.faceLight);
  }

  /**
   * 实时脚底贴地校正：取左右脚踝/脚掌/脚趾最低点，再扣除脚掌/鞋底厚度 (-0.09m)，
   * 让双脚结结实实踩在地板 y = 0 上，彻底消除“悬浮走路”感！
   */
  snapFeetToGround() {
    const b = this.bones;
    const candidates = [b.L_toes_06, b.L_foot_05, b.R_toes_011, b.R_foot_010].filter(Boolean);
    if (candidates.length === 0) return;

    this.modelPivot.position.y = 0;
    this.root.updateMatrixWorld(true);
    let minFootY = Infinity;
    for (const bone of candidates) {
      bone.getWorldPosition(this._tmpVecL);
      if (Number.isFinite(this._tmpVecL.y) && this._tmpVecL.y < minFootY) {
        minFootY = this._tmpVecL.y;
      }
    }
    if (Number.isFinite(minFootY)) {
      // 经 4.2m 全身实机截图精准标定：扣除 0.04m 脚掌厚度，双脚严丝合缝踩在地板表层！
      const offset = THREE.MathUtils.clamp(-minFootY - 0.04, -1.5, 1.0);
      this.modelPivot.position.y = offset;
    }
  }

  /**
   * 保留 zombie_real.glb 原生 82 轨道专业骨骼行走动画，
   * 仅使用安全相对增量 (+=) 放大迈步摆幅、佝偻摇晃与双手前伸，彻底告别站桩滑行且绝不翻腿！
   */
  applySafePoseOverlay(time, isMoving, isChasing, isJumpscare = false) {
    const b = this.bones;
    const stride = isMoving && !isJumpscare ? Math.sin(this.walkPhase) : 0;

    // 使用相对增量 (+=) 在原生正确坐标系上加大步伐与丧尸佝偻感，绝不破坏原始 Bind Pose！
    if (isMoving && !isJumpscare) {
      const amp = isChasing ? 0.36 : 0.24;
      if (b.L_leg_02) b.L_leg_02.rotation.x += stride * amp;
      if (b.R_leg_07) b.R_leg_07.rotation.x -= stride * amp;
      if (b.spine_012) {
        b.spine_012.rotation.x += isChasing ? 0.16 : 0.1;
        b.spine_012.rotation.z += stride * 0.08;
      }
      if (b.L_arm_015) b.L_arm_015.rotation.x -= (isChasing ? 0.62 : 0.38) + stride * 0.12;
      if (b.R_arm_039) b.R_arm_039.rotation.x -= (isChasing ? 0.62 : 0.38) - stride * 0.12;
    }

    if (b.jaw_065 && (isChasing || isJumpscare)) {
      b.jaw_065.rotation.x += isJumpscare ? 0.35 + Math.sin(time * 36) * 0.1 : 0.22;
    }
    if (!isJumpscare) {
      this.groundSnapFrame = (this.groundSnapFrame + 1) & 1;
      if (this.groundSnapFrame === 0) {
        this.snapFeetToGround();
      }
    }
  }

  reset() {
    // 开局直接出生在最东北角走廊尽头 (12, 1)，并立刻开始全图巡逻与推门进房搜查！
    const start = gridToWorld(12, 1);
    this.root.position.set(start.x, 0, start.z);
    this.root.visible = true;
    this.faceLight.intensity = 0;

    this.state = 'PATROL';
    this.aggressiveness = 1;
    this.path = [];
    this.pathTimer = 0.2;
    this.stepTimer = 0;
    this.lostSightTimer = 0;
    this.investigateTarget = null;
    this.doorBreakTimer = 0;
    this.currentWaypointIdx = 0;
    this.phantomTimer = 0;
    this.savedPosBeforePhantom = null;
    this.evadeCooldown = 0;
  }

  activate(level = 1) {
    this.aggressiveness = Math.max(this.aggressiveness, level);
    if (this.state === 'DORMANT') {
      this.state = 'PATROL';
      this.root.visible = true;
      // 延后到下一寻路周期再规划路径，绝不在玩家拾取钥匙/物品的同一帧跑寻路造成卡顿！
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
    // 延迟到下一更新周期计算 A* 寻路，避免在按 E 开关门同一帧造成主线程掉帧卡顿
    this.pathTimer = Math.min(this.pathTimer, 0.08);
    if (forceChase && playerFlashlightOn) {
      this.state = 'CHASE';
      this.lostSightTimer = 8.5;
    } else if (this.state !== 'CHASE') {
      this.state = 'INVESTIGATE';
    }
  }

  /**
   * 关手电筒瞬间：立刻失去目标并强制环绕巡逻走远！
   */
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
        const door = this.map.doors.find((d) => d.gx === dx && d.gz === dz);
        if (door && door.lockType) continue; // 尚未解锁的门暂不进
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
      camera.position.x + forward.x * 1.08,
      0,
      camera.position.z + forward.z * 1.08
    );
    this.root.lookAt(camera.position.x, 0, camera.position.z);
    this.faceLight.intensity = 22;
    this.faceLight.color.setHex(0xffe0d6);
    this.phantomTimer = 0.4;
    this.audio.playJumpscare(false);
  }

  pickNextPatrol(avoidPos = null) {
    if (avoidPos) {
      this.pickFarPatrolWaypoint(avoidPos);
      return;
    }
    // 65% 概率主动推门进入某个已解锁房间内部巡视搜查，35% 概率在主走廊巡游
    const all = this.getAllAccessibleWaypoints();
    const roomOnly = all.slice(CORRIDOR_WAYPOINTS.length);
    const pool = Math.random() < 0.65 && roomOnly.length > 0 ? roomOnly : all;
    const target = pool[Math.floor(Math.random() * pool.length)];
    this.path = this.map.findPath(this.root.position, target);
  }

  update(dt, time, playerInfo, onCatchPlayer) {
    if (this.phantomTimer > 0) {
      if (this.mixer && this.root.visible) {
        this.mixer.update(dt * 2.2);
        this.applySafePoseOverlay(time, false, true, true);
      }
      this.phantomTimer -= dt;
      this.modelPivot.rotation.z = (Math.random() - 0.5) * 0.16;
      if (this.phantomTimer <= 0) {
        this.modelPivot.rotation.z = 0;
        this.faceLight.intensity = 0;
        if (this.savedPosBeforePhantom) {
          this.root.position.copy(this.savedPosBeforePhantom);
        }
        if (this.state === 'DORMANT') {
          this.root.visible = false;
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

    // 判断玩家是否处于第一个房间（入口值班大厅安全屋：gx <= 4 && gz >= 13）
    const pGridX = Math.floor(pPos.x / 2.6);
    const pGridZ = Math.floor(pPos.z / 2.6);
    const playerInSafeRoom = pGridX <= 4 && pGridZ >= 13;

    // 关手电筒 或 退回入口安全屋 = 绝对安全，怪物无法看见、无法进入安全屋，且会转身环绕走远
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
      const sightRange = 19.5;
      const canSeeDirectly = distToPlayer < sightRange && this.map.hasLineOfSight(pos, pPos);

      if (canSeeDirectly) {
        if (this.state !== 'CHASE') {
          this.state = 'CHASE';
          this.audio.playSpotScream(pos);
        }
        this.lostSightTimer = 6.0 + this.aggressiveness * 1.4;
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
      this.pathTimer = this.state === 'CHASE' ? 0.32 : 0.85;
      if ((this.state === 'CHASE' || this.state === 'INVESTIGATE') && this.investigateTarget) {
        this.path = this.map.findPath(pos, this.investigateTarget);
      } else if (this.path.length === 0) {
        this.pickNextPatrol(playerHiddenInDark ? pPos : null);
      }
    }

    // 调优后的真实丧尸压迫步速（比普通步行略快，但绝不像百米飞人那样瞬间秒杀！）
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

      // 怪物走到已解锁但关闭的房门前会主动推开/撞开，但永远不会打开入口安全屋的门 (5,14)！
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
        this.modelPivot.rotation.x = 0;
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

    // 步态相位推进 + 精准踩地同步触发响亮沉重 3D 脚步声！
    if (moving) {
      const stepFreq = this.state === 'CHASE' ? 9.2 : 5.0;
      this.walkPhase += dt * stepFreq;
      const sign = Math.sin(this.walkPhase) >= 0 ? 1 : -1;
      if (sign !== this.lastStepSign) {
        this.lastStepSign = sign;
        this.audio.playEntityFootstep(pos, this.state === 'CHASE');
      }
    }

    if (this.mixer && this.root.visible) {
      const animSpeed = this.state === 'CHASE' ? 1.5 : 0.92;
      this.mixer.update(dt * animSpeed);
      this.applySafePoseOverlay(time, moving, this.state === 'CHASE', false);
    }

    const proximityFear = Math.max(0, 1 - distToPlayer / 16.5);
    const fear = this.state === 'CHASE' ? Math.max(0.75, proximityFear) : proximityFear * (playerHiddenInDark ? 0.5 : 0.88);
    return { fear, isChasing: this.state === 'CHASE' };
  }

  /**
   * 致命贴脸杀：张开血盆大口 + 耷拉双臂猛扑到镜头前 + 强光直打腐烂面孔
   */
  updateJumpscarePose(camera, dt, progress) {
    this.modelPivot.position.y = 0;
    if (this.mixer) {
      this.mixer.update(dt * 2.5);
      this.applySafePoseOverlay(progress * 10, false, true, true);
    }

    const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);

    const dist = 0.82 - Math.min(0.24, progress * 0.3);
    const shakeX = (Math.random() - 0.5) * 0.08;
    const shakeY = (Math.random() - 0.5) * 0.08;

    this.root.visible = true;
    this.root.position
      .copy(camera.position)
      .addScaledVector(forward, dist)
      .addScaledVector(right, shakeX)
      .addScaledVector(up, -1.8 + shakeY);

    this.root.lookAt(camera.position.x, this.root.position.y, camera.position.z);
    this.modelPivot.rotation.z = (Math.random() - 0.5) * 0.24;

    this.faceLight.color.setHex(0xffd4cc);
    this.faceLight.intensity = 24;
  }
}
