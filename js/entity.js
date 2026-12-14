import * as THREE from '../vendor/three.module.min.js';
import { gridToWorld } from './map.js';

const PATROL_WAYPOINTS = [
  [6, 2],
  [12, 2],
  [12, 8],
  [6, 8],
  [9, 5],
  [6, 14],
  [12, 14],
  [9, 11],
  [15, 6],
  [3, 6]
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

    // 贴脸杀专用面部强光（移除常驻 auraLight 省掉 1 盏全屏动态点光源，进一步提帧！）
    this.faceLight = new THREE.PointLight(0xffe0d6, 0, 4.2);
    this.faceLight.position.set(0, 1.85, 0.62);
    this.root.add(this.faceLight);
  }

  /**
   * 实时脚底贴地校正（无累积漂移 + 严格范围钳制，彻底杜绝怪物模型飞天/遁地消失 Bug！）
   */
  snapFeetToGround() {
    const b = this.bones;
    const footL = b.L_toes_06 || b.L_foot_05;
    const footR = b.R_toes_011 || b.R_foot_010;
    if (!footL || !footR) return;

    this.modelPivot.position.y = 0;
    this.root.updateMatrixWorld(true);
    footL.getWorldPosition(this._tmpVecL);
    footR.getWorldPosition(this._tmpVecR);
    const minFootY = Math.min(this._tmpVecL.y, this._tmpVecR.y);
    if (Number.isFinite(minFootY)) {
      const offset = THREE.MathUtils.clamp(0.03 - minFootY, -1.2, 1.2);
      this.modelPivot.position.y = offset;
    }
  }

  /**
   * 叠加《生化危机》经典丧尸迈步与上半身姿态：
   * - 真实大腿迈步 + 膝盖弯曲 + 重心一瘸一拐起伏（彻底告别滑行飘移！）
   * - 脊柱佝偻前倾 + 双臂前伸抬起 + 双手手腕无力耷拉摆动
   * - 头部诡异歪斜抽搐 + 下巴张开血盆大口嘶吼
   */
  applyResidentEvilPose(time, isMoving, isChasing, isJumpscare = false) {
    const b = this.bones;
    const stride = isMoving ? Math.sin(this.walkPhase) : 0;
    const strideCos = isMoving ? Math.cos(this.walkPhase) : 0;
    const sway = Math.sin(time * (isChasing ? 7.5 : 3.2));
    const sway2 = Math.cos(time * (isChasing ? 6.2 : 2.6));

    // 1. 真实双腿迈步 + 膝盖自然弯曲（一瘸一拐的丧尸蹒跚步幅）
    if (isMoving && !isJumpscare) {
      const legAmp = isChasing ? 0.68 : 0.48;
      if (b.L_leg_02) b.L_leg_02.rotation.x = stride * legAmp;
      if (b.L_knee_03) b.L_knee_03.rotation.x = Math.max(0.08, -strideCos * 0.65 + 0.15);
      if (b.R_leg_07) b.R_leg_07.rotation.x = -stride * legAmp * 0.88; // 右腿略瘸，步态更真实诡异
      if (b.R_knee_08) b.R_knee_08.rotation.x = Math.max(0.08, strideCos * 0.55 + 0.15);
    }

    if (b.spine_012) {
      b.spine_012.rotation.x += isChasing ? 0.24 : 0.16;
      b.spine_012.rotation.z += (isMoving ? stride * 0.11 : sway * 0.05);
    }
    if (b.chest_013) {
      b.chest_013.rotation.x += isChasing ? 0.16 : 0.12;
    }

    // 2. 左臂前伸 + 肘微弯 + 手腕无力向下耷拉
    if (b.L_arm_015) {
      b.L_arm_015.rotation.x = (isChasing ? -1.18 : -0.92) - stride * 0.18;
      b.L_arm_015.rotation.y = 0.22;
      b.L_arm_015.rotation.z = 0.18 + sway2 * 0.08;
    }
    if (b.L_elbow_016) {
      b.L_elbow_016.rotation.x = isChasing ? -0.45 : -0.68;
      b.L_elbow_016.rotation.z = -0.15;
    }
    if (b.L_wrist_017) {
      b.L_wrist_017.rotation.x = 0.68 + sway2 * 0.18;
    }

    // 3. 右臂前伸 + 肘微弯 + 手腕无力向下耷拉
    if (b.R_arm_039) {
      b.R_arm_039.rotation.x = (isChasing ? -1.24 : -0.86) + stride * 0.18;
      b.R_arm_039.rotation.y = -0.22;
      b.R_arm_039.rotation.z = -0.18 - sway2 * 0.08;
    }
    if (b.R_elbow_040) {
      b.R_elbow_040.rotation.x = isChasing ? -0.4 : -0.74;
      b.R_elbow_040.rotation.z = 0.15;
    }
    if (b.R_wrist_041) {
      b.R_wrist_041.rotation.x = 0.74 - sway2 * 0.18;
    }

    // 4. 头部诡异歪斜与抽搐
    if (b.head_062) {
      const twitch = (isChasing || isJumpscare) && Math.random() < 0.25 ? (Math.random() - 0.5) * 0.45 : 0;
      b.head_062.rotation.z = 0.26 + sway * 0.08 + twitch;
      b.head_062.rotation.x = isChasing ? -0.18 : -0.06;
    }

    // 5. 下巴张开血盆大口嘶吼
    if (b.jaw_065) {
      b.jaw_065.rotation.x = isJumpscare
        ? 0.58 + Math.sin(time * 40) * 0.14
        : isChasing
          ? 0.42 + Math.abs(sway) * 0.14
          : 0.18 + Math.abs(sway2) * 0.08;
    }

    // 6. 非贴脸状态下，每帧将脚底精准贴死在地面 y=0，彻底杜绝飘在空中！
    if (!isJumpscare) {
      this.snapFeetToGround();
    }
  }

  reset() {
    const start = gridToWorld(12, 2);
    this.root.position.set(start.x, 0, start.z);
    this.root.visible = false;
    this.faceLight.intensity = 0;

    this.state = 'DORMANT';
    this.aggressiveness = 0;
    this.path = [];
    this.pathTimer = 0;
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
      this.pickNextPatrol();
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

  pickFarPatrolWaypoint(avoidPos) {
    const scored = PATROL_WAYPOINTS.map(([gx, gz], idx) => {
      const wp = gridToWorld(gx, gz);
      const d = Math.hypot(wp.x - avoidPos.x, wp.z - avoidPos.z);
      return { idx, wp, d };
    }).sort((a, b) => b.d - a.d);

    const pick = scored[Math.floor(Math.random() * Math.min(3, scored.length))];
    this.currentWaypointIdx = pick.idx;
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
    this.currentWaypointIdx = (this.currentWaypointIdx + 1 + Math.floor(Math.random() * 3)) % PATROL_WAYPOINTS.length;
    const [gx, gz] = PATROL_WAYPOINTS[this.currentWaypointIdx];
    const target = gridToWorld(gx, gz);
    this.path = this.map.findPath(this.root.position, target);
  }

  update(dt, time, playerInfo, onCatchPlayer) {
    if (this.phantomTimer > 0) {
      if (this.mixer && this.root.visible) {
        this.mixer.update(dt * 2.2);
        this.applyResidentEvilPose(time, false, true, true);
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

    // 关手电筒 = 绝对隐身无敌，怪物无法看见、无法抓捕，且会环绕走远
    const playerHiddenInDark = !playerInfo.flashlightOn || playerInfo.isHiding;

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

    // 随着阶段推进，怪物追逐速度更有压迫感
    const speedBase =
      this.state === 'CHASE'
        ? 4.0 + this.aggressiveness * 0.32
        : this.state === 'INVESTIGATE'
          ? 2.6
          : 2.15;

    let moving = false;
    if (this.path.length > 0) {
      const next = this.path[0];
      const dx = next.x - pos.x;
      const dz = next.z - pos.z;
      const d = Math.hypot(dx, dz);

      const blockingDoor = this.map.doors.find(
        (door) => !door.isOpen && !door.lockType && Math.hypot(door.wx - pos.x, door.wz - pos.z) < 1.35
      );

      if (blockingDoor) {
        this.doorBreakTimer += dt;
        this.modelPivot.rotation.x = Math.sin(time * 26) * 0.14;
        if (this.doorBreakTimer >= (this.state === 'CHASE' ? 0.6 : 0.95)) {
          this.doorBreakTimer = 0;
          this.modelPivot.rotation.x = 0;
          blockingDoor.isOpen = true;
          blockingDoor.targetAngle = Math.PI * 0.56;
          this.audio.playDistantBang(pos);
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
      const animSpeed = this.state === 'CHASE' ? 1.8 : 0.9;
      this.mixer.update(dt * animSpeed);
      this.applyResidentEvilPose(time, moving, this.state === 'CHASE', false);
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
      this.applyResidentEvilPose(progress * 10, false, true, true);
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
