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
    this.stunTimer = 0;

    this.buildDingbaoBoss();
    this.scene.add(this.root);

    this.reset();
  }

  /**
   * 构建河南科技大学专属「校徽紫 · 紫金鼎宝」超高精细度 3D Boss：
   * - 河科大标志性皇家紫铜（#4b2178）+ 精工鎏金（#d9b667）+ 1024px 凹凸浮雕贴图
   * - 商周方鼎比例（三层阶梯折沿 + 弧形收腹 + 八条立体齿状扉棱 + ExtrudeGeometry 圆角镂空双立耳）
   * - 精致五指关节拟人紫金双臂 + 云纹护肩护膝 + 兽蹄纹战靴鼎足（严格 y=0 踩实地面，自然步态！）
   */
  buildDingbaoBoss() {
    const rustNormal = this.assets.materials.rustMetal?.normalMap || null;
    const faceTex = createBronzeDingTexture(true);
    const sideTex = createBronzeDingTexture(false);

    // 河科大校徽紫铜高浮雕材质
    const purpleFaceMat = new THREE.MeshStandardMaterial({
      map: faceTex.map,
      bumpMap: faceTex.bumpMap,
      bumpScale: 0.032,
      normalMap: rustNormal,
      normalScale: new THREE.Vector2(0.45, 0.45),
      roughness: 0.36,
      metalness: 0.72
    });
    const purpleSideMat = new THREE.MeshStandardMaterial({
      map: sideTex.map,
      bumpMap: sideTex.bumpMap,
      bumpScale: 0.032,
      normalMap: rustNormal,
      normalScale: new THREE.Vector2(0.45, 0.45),
      roughness: 0.38,
      metalness: 0.72
    });
    const purpleMetalMat = new THREE.MeshStandardMaterial({
      color: 0x4b2178,
      normalMap: rustNormal,
      normalScale: new THREE.Vector2(0.55, 0.55),
      roughness: 0.34,
      metalness: 0.78
    });
    const deepPurpleMat = new THREE.MeshStandardMaterial({
      color: 0x2c114d,
      normalMap: rustNormal,
      normalScale: new THREE.Vector2(0.5, 0.5),
      roughness: 0.42,
      metalness: 0.74
    });
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xd9b667,
      normalMap: rustNormal,
      normalScale: new THREE.Vector2(0.35, 0.35),
      roughness: 0.28,
      metalness: 0.88
    });
    const darkCavityMat = new THREE.MeshStandardMaterial({
      color: 0x100718,
      roughness: 0.92,
      metalness: 0.12
    });
    const furnaceGlowMat = new THREE.MeshBasicMaterial({
      color: 0x8b5cf6
    });

    // === 1. 商周方鼎主躯干（多层次收腹结构，彻底告别单一方块感！） ===
    const torsoMaterials = [
      purpleSideMat, // +X
      purpleSideMat, // -X
      deepPurpleMat, // +Y
      deepPurpleMat, // -Y
      purpleFaceMat, // +Z 正面
      purpleSideMat  // -Z 背面
    ];
    // 主鼎腹
    const dingBody = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.84, 0.72), torsoMaterials);
    dingBody.position.set(0, 1.26, 0);
    this.bodyGroup.add(dingBody);

    // 底部弧形收腰鼎腹底座（让方鼎呈现上宽下敛的真实青铜重器轮廓）
    const lowerBelly = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.14, 0.64), deepPurpleMat);
    lowerBelly.position.set(0, 0.79, 0);
    this.bodyGroup.add(lowerBelly);

    const bellyTrim = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.045, 0.76), goldMat);
    bellyTrim.position.set(0, 0.85, 0);
    this.bodyGroup.add(bellyTrim);

    // 鼎腹四角垂饰小兽足铆钉（呼应传统四足方鼎结构）
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const stub = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.04, 0.16, 10), goldMat);
        stub.position.set(sx * 0.38, 0.77, sz * 0.28);
        this.bodyGroup.add(stub);
      }
    }

    // 三层阶梯式外翻鎏金折沿鼎口
    const collar1 = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.06, 0.78), purpleMetalMat);
    collar1.position.set(0, 1.69, 0);
    const collar2 = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.055, 0.86), goldMat);
    collar2.position.set(0, 1.745, 0);
    const collar3 = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.045, 0.92), purpleMetalMat);
    collar3.position.set(0, 1.795, 0);
    this.bodyGroup.add(collar1, collar2, collar3);

    // 鼎口内部幽深凹槽 + 恒定微弱紫色校徽灵火内衬（绝不闪烁）
    const innerHollow = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.03, 0.62), darkCavityMat);
    innerHollow.position.set(0, 1.815, 0);
    const innerCore = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.015, 0.4), furnaceGlowMat);
    innerCore.position.set(0, 1.824, 0);
    this.bodyGroup.add(innerHollow, innerCore);

    // 八条商周青铜重器标志性立体「齿状扉棱」（四角 + 两侧中脊，精雕细节感拉满）
    const addFlange = (x, z, rotY) => {
      const flange = new THREE.Group();
      flange.position.set(x, 1.26, z);
      flange.rotation.y = rotY;
      const spine = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.82, 0.055), goldMat);
      flange.add(spine);
      // 扉棱上的 7 枚锯齿凸起
      for (let i = -3; i <= 3; i++) {
        const notch = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.065, 0.088), goldMat);
        notch.position.set(0, i * 0.11, 0.02);
        flange.add(notch);
      }
      this.bodyGroup.add(flange);
    };
    addFlange(-0.46, 0.36, -Math.PI / 4);
    addFlange(0.46, 0.36, Math.PI / 4);
    addFlange(-0.46, -0.36, (-Math.PI * 3) / 4);
    addFlange(0.46, -0.36, (Math.PI * 3) / 4);
    addFlange(-0.47, 0, -Math.PI / 2);
    addFlange(0.47, 0, Math.PI / 2);

    // 精雕镂空圆角双立耳（使用 ExtrudeGeometry 打造圆润饱满的博物馆级鼎耳！）
    const createSculptedEar = (xSign) => {
      const outer = new THREE.Shape();
      const w = 0.22;
      const h = 0.34;
      const r = 0.065;
      outer.moveTo(-w + r, 0);
      outer.lineTo(w - r, 0);
      outer.quadraticCurveTo(w, 0, w, r);
      outer.lineTo(w, h - r);
      outer.quadraticCurveTo(w, h, w - r, h);
      outer.lineTo(-w + r, h);
      outer.quadraticCurveTo(-w, h, -w, h - r);
      outer.lineTo(-w, r);
      outer.quadraticCurveTo(-w, 0, -w + r, 0);

      const hole = new THREE.Path();
      const hw = 0.115;
      const hh = 0.19;
      const hy = 0.065;
      hole.moveTo(-hw, hy);
      hole.lineTo(hw, hy);
      hole.lineTo(hw, hy + hh);
      hole.lineTo(-hw, hy + hh);
      hole.closePath();
      outer.holes.push(hole);

      const earGeo = new THREE.ExtrudeGeometry(outer, {
        depth: 0.075,
        bevelEnabled: true,
        bevelThickness: 0.016,
        bevelSize: 0.014,
        bevelSegments: 3
      });
      earGeo.center();

      const earGroup = new THREE.Group();
      earGroup.position.set(xSign * 0.44, 1.98, 0);
      earGroup.rotation.y = Math.PI / 2;

      const earMesh = new THREE.Mesh(earGeo, purpleMetalMat);
      earGroup.add(earMesh);

      // 立耳顶部鎏金浮雕冠饰条
      const earCrest = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.035, 0.105), goldMat);
      earCrest.position.y = 0.175;
      earGroup.add(earCrest);

      return earGroup;
    };
    this.bodyGroup.add(createSculptedEar(-1), createSculptedEar(1));

    // === 2. 鼎宝午夜觉醒威严面孔（立体鎏金云纹眉骨 + 双层眼眶 + 发光河科大紫金瞳孔 + 精雕大口） ===
    this.eyeMat = new THREE.MeshBasicMaterial({ color: 0xc084fc });
    const createEye = (xSign) => {
      const eyeGroup = new THREE.Group();
      eyeGroup.position.set(xSign * 0.21, 1.43, 0.368);

      // 外圈鎏金眼眶 + 内圈深紫眼窝
      const outerRing = new THREE.Mesh(new THREE.TorusGeometry(0.102, 0.022, 12, 24), goldMat);
      const innerRing = new THREE.Mesh(new THREE.TorusGeometry(0.078, 0.012, 10, 20), purpleMetalMat);
      innerRing.position.z = 0.01;
      const sclera = new THREE.Mesh(new THREE.CircleGeometry(0.088, 20), darkCavityMat);
      sclera.position.z = 0.005;
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.044, 14, 14), this.eyeMat);
      pupil.position.z = 0.024;

      // 威严倾斜鎏金眉骨
      const brow = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.036, 0.055), goldMat);
      brow.position.set(xSign * 0.01, 0.125, 0.02);
      brow.rotation.z = -xSign * 0.22;

      eyeGroup.add(outerRing, innerRing, sclera, pupil, brow);
      return eyeGroup;
    };
    this.bodyGroup.add(createEye(-1), createEye(1));

    // 立体青铜鼻梁饰件
    const noseBridge = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.18, 0.048), goldMat);
    noseBridge.position.set(0, 1.35, 0.375);
    this.bodyGroup.add(noseBridge);

    // 威严可张合紫金大口（鎏金上下唇框 + 精细尖牙）
    this.jawMesh = new THREE.Group();
    this.jawMesh.position.set(0, 1.15, 0.368);
    const mouthFrame = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.19, 0.042), goldMat);
    const mouthCavity = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.135, 0.052), darkCavityMat);
    this.jawMesh.add(mouthFrame, mouthCavity);
    for (let i = -3; i <= 3; i++) {
      const topTooth = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.048, 5), goldMat);
      topTooth.position.set(i * 0.052, 0.044, 0.022);
      topTooth.rotation.x = Math.PI;
      this.jawMesh.add(topTooth);
      if (Math.abs(i) <= 2) {
        const botTooth = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.038, 5), goldMat);
        botTooth.position.set(i * 0.062, -0.046, 0.022);
        this.jawMesh.add(botTooth);
      }
    }
    this.bodyGroup.add(this.jawMesh);

    // === 3. 精致紫金战甲风拟人双臂（云纹护肩 + 上臂 + 鎏金臂环 + 肘甲 + 护腕 + 真实五指手掌） ===
    const createArm = (xSign) => {
      const shoulder = new THREE.Group();
      shoulder.position.set(xSign * 0.56, 1.47, 0.02);

      // 球形肩关节 + 层叠云纹护肩甲
      const shoulderBall = new THREE.Mesh(new THREE.SphereGeometry(0.115, 14, 14), purpleMetalMat);
      const pauldron = new THREE.Mesh(
        new THREE.SphereGeometry(0.155, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52),
        goldMat
      );
      pauldron.position.set(xSign * 0.02, 0.04, 0);
      pauldron.rotation.z = -xSign * 0.35;
      shoulder.add(shoulderBall, pauldron);

      const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.07, 0.4, 14), purpleMetalMat);
      upperArm.position.y = -0.2;
      const armBand = new THREE.Mesh(new THREE.TorusGeometry(0.078, 0.014, 8, 16), goldMat);
      armBand.rotation.x = Math.PI / 2;
      armBand.position.y = -0.22;
      shoulder.add(upperArm, armBand);

      const elbow = new THREE.Group();
      elbow.position.y = -0.4;
      const elbowJoint = new THREE.Mesh(new THREE.SphereGeometry(0.076, 12, 12), goldMat);
      elbow.add(elbowJoint);

      const foreArm = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.056, 0.36, 14), deepPurpleMat);
      foreArm.position.y = -0.18;
      const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.064, 0.07, 14), goldMat);
      cuff.position.y = -0.32;
      elbow.add(foreArm, cuff);

      // 精致五指手掌（掌心 + 拇指 + 四根分节手指）
      const handGroup = new THREE.Group();
      handGroup.position.set(0, -0.39, 0.015);
      const palm = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.1, 0.055), purpleMetalMat);
      handGroup.add(palm);

      for (let f = 0; f < 4; f++) {
        const finger = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.008, 0.085, 8), goldMat);
        finger.position.set((f - 1.5) * 0.026, -0.075, 0.018);
        finger.rotation.x = 0.25;
        handGroup.add(finger);
      }
      const thumb = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.01, 0.068, 8), goldMat);
      thumb.position.set(-xSign * 0.062, -0.025, 0.028);
      thumb.rotation.z = xSign * 0.55;
      handGroup.add(thumb);

      elbow.add(handGroup);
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

    // === 4. 拟人化紫金战甲双腿（髋 y=0.78 -> 大腿 0.36 -> 鎏金护膝 y=0.42 -> 小腿胫甲 0.32 -> 战靴鼎足底严格 y=0.00！） ===
    const createLeg = (xSign) => {
      const hip = new THREE.Group();
      hip.position.set(xSign * 0.25, 0.78, 0);

      const hipJoint = new THREE.Mesh(new THREE.SphereGeometry(0.105, 12, 12), deepPurpleMat);
      const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.088, 0.36, 14), purpleMetalMat);
      thigh.position.y = -0.18;
      const thighRing = new THREE.Mesh(new THREE.TorusGeometry(0.098, 0.014, 8, 16), goldMat);
      thighRing.rotation.x = Math.PI / 2;
      thighRing.position.y = -0.18;
      hip.add(hipJoint, thigh, thighRing);

      const knee = new THREE.Group();
      knee.position.y = -0.36;
      const kneeCap = new THREE.Mesh(new THREE.SphereGeometry(0.092, 12, 12), goldMat);
      const kneeGuard = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.11, 0.05), goldMat);
      kneeGuard.position.set(0, 0, 0.075);
      knee.add(kneeCap, kneeGuard);

      const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.086, 0.074, 0.32, 14), deepPurpleMat);
      shin.position.y = -0.16;
      const ankleCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.096, 0.06, 14), goldMat);
      ankleCollar.position.y = -0.3;
      knee.add(shin, ankleCollar);

      // 厚实雕刻兽蹄纹紫金战靴（底面严格 y = 0.78 - 0.36 - 0.37 - 0.05 = 0.00m，100% 实打实踩地！）
      const bootBody = new THREE.Mesh(new THREE.BoxGeometry(0.175, 0.1, 0.29), purpleMetalMat);
      bootBody.position.set(0, -0.37, 0.055);
      const toeCap = new THREE.Mesh(
        new THREE.SphereGeometry(0.088, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.5),
        goldMat
      );
      toeCap.position.set(0, -0.415, 0.175);
      toeCap.scale.set(1.0, 0.75, 0.9);
      const sole = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.025, 0.32), goldMat);
      sole.position.set(0, -0.408, 0.06);
      knee.add(bootBody, toeCap, sole);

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
    sg.addColorStop(0, 'rgba(0, 0, 0, 0.86)');
    sg.addColorStop(0.55, 'rgba(0, 0, 0, 0.48)');
    sg.addColorStop(1, 'rgba(0, 0, 0, 0)');
    sctx.fillStyle = sg;
    sctx.fillRect(0, 0, 128, 128);
    const contactShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.5, 1.5),
      new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(shadowCanvas), transparent: true, depthWrite: false })
    );
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.y = 0.016;
    this.root.add(contactShadow);

    // 贴脸杀专用面部强光（平时强度为 0）
    this.faceLight = new THREE.PointLight(0xe0b8ff, 0, 4.4);
    this.faceLight.position.set(0, 1.42, 0.85);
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

    this.eyeMat.color.setHex(isChasing ? 0xff2626 : 0xc084fc);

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

    // 被「河科大灵视相机」闪光灯致盲定身状态（后仰捂眼震颤 2.8 秒，无法移动和抓人！）
    if (this.stunTimer > 0) {
      this.stunTimer -= dt;
      this.eyeMat.color.setHex(0xffffff);
      this.bodyGroup.rotation.x = -0.26;
      this.bodyGroup.rotation.z = Math.sin(time * 32) * 0.12;
      this.leftArm.rotation.set(-2.1, 0, -0.35);
      this.rightArm.rotation.set(-2.1, 0, 0.35);
      this.leftElbow.rotation.x = -1.1;
      this.rightElbow.rotation.x = -1.1;
      if (this.stunTimer <= 0) {
        this.bodyGroup.rotation.set(0, 0, 0);
        this.pickNextPatrol(playerInfo.position);
      }
      return { fear: 0.4, isChasing: false };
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
   * 独家创意机制：玩家使用「河科大灵视相机」闪光灯拍中前方 12.5m 内的紫金鼎宝时，
   * 瞬间致盲定身 2.8 秒，制造绝境反杀逃生的高燃抖音名场面！
   */
  stunByCameraFlash(playerPos, camForward) {
    if (this.state === 'DORMANT' || this.state === 'JUMPSCARE') return false;
    const toBoss = new THREE.Vector3().subVectors(this.root.position, playerPos);
    toBoss.y = 0;
    const dist = toBoss.length();
    if (dist > 12.5) return false;
    toBoss.normalize();
    const fwd2D = new THREE.Vector3(camForward.x, 0, camForward.z).normalize();
    if (toBoss.dot(fwd2D) < 0.42) return false;
    if (!this.map.hasLineOfSight(playerPos, this.root.position)) return false;

    this.stunTimer = 2.8;
    this.state = 'PATROL';
    this.path = [];
    this.audio.playDistantBang(this.root.position);
    return true;
  }

  /**
   * 鼎宝终极贴脸杀：0.48m 极近距离巨脸怼屏 + 猩红/惨白爆闪 + 双爪猛扑 + 锯齿巨口吞噬！
   */
  updateJumpscarePose(camera, dt, progress) {
    this.animateWalk(false, true, progress * 16, true);

    const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);

    // 极速前扑到离镜头仅 0.48 米，整张紫金巨脸与张开的利齿占满屏幕！
    const lunge = Math.min(1, progress * 2.2);
    const dist = 0.96 - lunge * 0.48;
    const shakeX = (Math.random() - 0.5) * 0.14;
    const shakeY = (Math.random() - 0.5) * 0.14;

    this.root.visible = true;
    this.root.position
      .copy(camera.position)
      .addScaledVector(forward, dist)
      .addScaledVector(right, shakeX)
      .addScaledVector(up, -1.38 + shakeY);

    this.root.lookAt(camera.position.x, this.root.position.y, camera.position.z);
    // 猩红与惨白高频交替爆闪打光，窒息恐怖感拉满！
    const flashRed = Math.floor(progress * 26) % 2 === 0;
    this.faceLight.color.setHex(flashRed ? 0xff1624 : 0xfff0f5);
    this.faceLight.intensity = flashRed ? 48 : 34;
  }
}
