export class HorrorAudio {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.reverbNode = null;
    this.buffers = {};
    this.volume = 0.85;
    this.ready = false;

    // 持续环境音与追逐音频节点
    this.ambientGain = null;
    this.chaseGain = null;
    this.heartbeatTimer = 0;
  }

  async init() {
    if (this.ready) {
      if (this.ctx.state === 'suspended') await this.ctx.resume();
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AudioCtx();

    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.volume;

    // 柔和防削波压缩器，确保贴脸重击震撼但不破音
    const compressor = this.ctx.createDynamicsCompressor();
    compressor.threshold.value = -10;
    compressor.knee.value = 18;
    compressor.ratio.value = 6;
    compressor.attack.value = 0.003;
    compressor.release.value = 0.2;

    this.masterGain.connect(compressor);
    compressor.connect(this.ctx.destination);

    // 轻量化室内混响（0.65s 脉冲，降低 75% 音频线程 CPU 开销，彻底消除首次开关门卡顿！）
    this.reverbNode = this.ctx.createConvolver();
    this.reverbNode.buffer = this.createHallImpulse(0.65, 2.4);
    const reverbGain = this.ctx.createGain();
    reverbGain.gain.value = 0.28;
    this.reverbNode.connect(reverbGain);
    reverbGain.connect(this.masterGain);

    await this.loadRealSamples();
    this.startAmbientBed();
    this.ready = true;
  }

  setVolume(v) {
    this.volume = v;
    if (this.masterGain) {
      this.masterGain.gain.setTargetAtTime(v, this.ctx.currentTime, 0.05);
    }
  }

  createHallImpulse(duration, decay) {
    const rate = this.ctx.sampleRate;
    const len = Math.floor(rate * duration);
    const buf = this.ctx.createBuffer(2, len, rate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        const env = Math.pow(1 - i / len, decay);
        data[i] = (Math.random() * 2 - 1) * env;
      }
    }
    return buf;
  }

  async loadRealSamples() {
    const files = [];
    for (let i = 0; i <= 5; i++) {
      files.push([`step_tile_${i}`, `./assets/audio/step_tile_${i}.ogg`]);
      files.push([`step_boot_${i}`, `./assets/audio/step_boot_${i}.ogg`]);
      files.push([`step_metal_${i}`, `./assets/audio/step_metal_${i}.ogg`]);
      files.push([`step_bone_${i}`, `./assets/audio/step_bone_${i}.ogg`]);
    }
    for (let i = 1; i <= 3; i++) {
      files.push([`hit_bass_${i}`, `./assets/audio/hit_bass_${i}.wav`]);
      files.push([`hit_high_${i}`, `./assets/audio/hit_high_${i}.wav`]);
    }

    await Promise.all(
      files.map(async ([key, url]) => {
        try {
          const res = await fetch(url);
          if (!res.ok) return;
          const arr = await res.arrayBuffer();
          this.buffers[key] = await this.ctx.decodeAudioData(arr);
        } catch (e) {
          console.warn(`音频加载失败: ${key}`, e);
        }
      })
    );
  }

  /**
   * 地下室低频通风管嗡鸣 + 极微弱电流声 + 追逐紧张底层音床
   */
  startAmbientBed() {
    const now = this.ctx.currentTime;
    this.ambientGain = this.ctx.createGain();
    this.ambientGain.gain.value = 0.24;
    this.ambientGain.connect(this.masterGain);

    // 地下风机低频
    const drone1 = this.ctx.createOscillator();
    drone1.type = 'sawtooth';
    drone1.frequency.value = 46;
    const lp1 = this.ctx.createBiquadFilter();
    lp1.type = 'lowpass';
    lp1.frequency.value = 105;
    const g1 = this.ctx.createGain();
    g1.gain.value = 0.42;
    drone1.connect(lp1).connect(g1).connect(this.ambientGain);
    drone1.start(now);

    // 极微弱次声波压迫感（缓慢调制）
    const drone2 = this.ctx.createOscillator();
    drone2.type = 'triangle';
    drone2.frequency.value = 61.5;
    const lfo = this.ctx.createOscillator();
    lfo.frequency.value = 0.14;
    const lfoGain = this.ctx.createGain();
    lfoGain.gain.value = 3.5;
    lfo.connect(lfoGain).connect(drone2.frequency);
    const g2 = this.ctx.createGain();
    g2.gain.value = 0.16;
    drone2.connect(g2).connect(this.ambientGain);
    drone2.start(now);
    lfo.start(now);

    // 追逐紧张不协和弦乐底层（平时静音，追逐时渐强）
    this.chaseGain = this.ctx.createGain();
    this.chaseGain.gain.value = 0.0001;
    this.chaseGain.connect(this.masterGain);

    const freqs = [110, 116.54, 233.08, 311.13]; // 小二度+三全音不协和恐怖和声
    freqs.forEach((f, idx) => {
      const osc = this.ctx.createOscillator();
      osc.type = idx % 2 === 0 ? 'sawtooth' : 'triangle';
      osc.frequency.value = f;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = f * 2.2;
      bp.Q.value = 2.4;
      const g = this.ctx.createGain();
      g.gain.value = 0.11;
      osc.connect(bp).connect(g).connect(this.chaseGain);
      osc.start(now);
    });
  }

  updateListener(pos, forward, up) {
    if (!this.ready || !this.ctx.listener) return;
    const l = this.ctx.listener;
    const t = this.ctx.currentTime;
    if (l.positionX) {
      l.positionX.setValueAtTime(pos.x, t);
      l.positionY.setValueAtTime(pos.y, t);
      l.positionZ.setValueAtTime(pos.z, t);
      l.forwardX.setValueAtTime(forward.x, t);
      l.forwardY.setValueAtTime(forward.y, t);
      l.forwardZ.setValueAtTime(forward.z, t);
      l.upX.setValueAtTime(up.x, t);
      l.upY.setValueAtTime(up.y, t);
      l.upZ.setValueAtTime(up.z, t);
    }
  }

  playBuffer(key, { volume = 0.8, rate = 1.0, reverb = 0.35, pos = null, maxDist = 26 } = {}) {
    if (!this.ready || !this.buffers[key]) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.buffers[key];
    src.playbackRate.value = rate;

    const gain = this.ctx.createGain();
    gain.gain.value = volume;

    let lastNode = gain;
    src.connect(gain);

    if (pos) {
      const panner = this.ctx.createPanner();
      panner.panningModel = 'HRTF';
      panner.distanceModel = 'inverse';
      panner.refDistance = 5.5;
      panner.maxDistance = maxDist;
      panner.rolloffFactor = 0.85;
      panner.positionX.value = pos.x;
      panner.positionY.value = pos.y;
      panner.positionZ.value = pos.z;
      gain.connect(panner);
      lastNode = panner;
    }

    lastNode.connect(this.masterGain);
    if (reverb > 0 && this.reverbNode) {
      const send = this.ctx.createGain();
      send.gain.value = reverb;
      lastNode.connect(send);
      send.connect(this.reverbNode);
    }

    src.start();
  }

  playPlayerFootstep(surface = 'tile', sprinting = false, crouched = false) {
    const idx = Math.floor(Math.random() * 6);
    const prefix = surface === 'concrete' ? 'step_boot' : 'step_tile';
    const vol = crouched ? 0.14 : sprinting ? 0.56 : 0.32;
    const rate = (sprinting ? 1.12 : crouched ? 0.85 : 0.98) + (Math.random() - 0.5) * 0.14;
    this.playBuffer(`${prefix}_${idx}`, { volume: vol, rate, reverb: 0.42 });
  }

  /**
   * 怪物沉重震地脚步声（3D 左右耳空间听声辨位，24米内清晰可辨远近与方位！）
   */
  playEntityFootstep(pos, chasing = false) {
    if (!this.ready) return;
    const idx = Math.floor(Math.random() * 6);
    // 1. 放大真实靴子重踏录音并压低音调
    this.playBuffer(`step_boot_${idx}`, {
      volume: chasing ? 2.6 : 2.1,
      rate: chasing ? 0.76 : 0.58,
      reverb: 0.72,
      pos,
      maxDist: 34
    });
    // 2. 伴随骨节错位咔哒声
    const bIdx = Math.floor(Math.random() * 6);
    this.playBuffer(`step_bone_${bIdx}`, {
      volume: chasing ? 1.4 : 1.0,
      rate: 0.72 + Math.random() * 0.22,
      reverb: 0.55,
      pos,
      maxDist: 26
    });
    // 3. 叠加 3D 空间定位的“咚！”低频震地重踏，隔墙隔走廊都能清晰听见脚步逼近！
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(chasing ? 78 : 64, now);
    osc.frequency.exponentialRampToValueAtTime(28, now + 0.14);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(chasing ? 1.35 : 0.95, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

    const panner = this.ctx.createPanner();
    panner.panningModel = 'HRTF';
    panner.distanceModel = 'inverse';
    panner.refDistance = 5.5;
    panner.maxDistance = 32;
    panner.rolloffFactor = 0.85;
    panner.positionX.value = pos.x;
    panner.positionY.value = pos.y;
    panner.positionZ.value = pos.z;

    osc.connect(g).connect(panner).connect(this.masterGain);
    if (this.reverbNode) {
      const send = this.ctx.createGain();
      send.gain.value = 0.55;
      panner.connect(send).connect(this.reverbNode);
    }
    osc.start(now);
    osc.stop(now + 0.2);
  }

  /**
   * 远处诡异金属撞击/敲门声（心理压迫事件）
   */
  playDistantBang(pos) {
    const idx = 1 + Math.floor(Math.random() * 3);
    this.playBuffer(`hit_bass_${idx}`, { volume: 0.72, rate: 0.82, reverb: 0.85, pos, maxDist: 40 });
    const mIdx = Math.floor(Math.random() * 6);
    this.playBuffer(`step_metal_${mIdx}`, { volume: 0.9, rate: 0.6, reverb: 0.8, pos, maxDist: 36 });
  }

  /**
   * 怪物发现玩家时的撕裂尖啸
   */
  playSpotScream(pos) {
    this.playBuffer('hit_high_2', { volume: 1.0, rate: 0.92, reverb: 0.7, pos, maxDist: 36 });
    this.playBuffer('hit_bass_1', { volume: 0.95, rate: 0.85, reverb: 0.6, pos, maxDist: 36 });
  }

  /**
   * 贴脸杀（Jumpscare）终极爆裂音效：叠加真实低频重击 + 高频撕裂重击 + 失真高频噪波
   */
  playJumpscare(fatal = true) {
    if (!this.ready) return;
    const vol = fatal ? 1.35 : 0.92;
    this.playBuffer('hit_bass_2', { volume: vol, rate: 0.92, reverb: 0.35 });
    this.playBuffer('hit_high_1', { volume: vol, rate: 1.08, reverb: 0.25 });
    this.playBuffer('hit_high_3', { volume: vol * 0.85, rate: 0.78, reverb: 0.3 });

    // 补充一层短促撕裂高频金属刮擦与低频撞击脉冲
    const now = this.ctx.currentTime;
    const noiseLen = Math.floor(this.ctx.sampleRate * (fatal ? 1.1 : 0.4));
    const nBuf = this.ctx.createBuffer(1, noiseLen, this.ctx.sampleRate);
    const data = nBuf.getChannelData(0);
    for (let i = 0; i < noiseLen; i++) {
      const env = Math.pow(1 - i / noiseLen, 1.4);
      data[i] = (Math.random() * 2 - 1) * env;
    }
    const nSrc = this.ctx.createBufferSource();
    nSrc.buffer = nBuf;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1650, now);
    bp.frequency.exponentialRampToValueAtTime(620, now + (fatal ? 1.0 : 0.35));
    bp.Q.value = 1.6;
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(fatal ? 0.65 : 0.42, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + (fatal ? 1.05 : 0.38));
    nSrc.connect(bp).connect(ng).connect(this.masterGain);
    nSrc.start(now);
  }

  /**
   * 门开关吱呀声 / 铁柜开关声 / 手电开关声 / 拾取声
   */
  playDoorSound(open = true, pos = null) {
    const mIdx = Math.floor(Math.random() * 6);
    this.playBuffer(`step_metal_${mIdx}`, { volume: 0.52, rate: open ? 0.68 : 0.55, reverb: 0.5, pos });
    if (!this.ready) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(open ? 195 : 260, now);
    osc.frequency.linearRampToValueAtTime(open ? 310 : 145, now + 0.32);
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 480;
    bp.Q.value = 6;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.09, now + 0.05);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
    osc.connect(bp).connect(g).connect(this.reverbNode || this.masterGain);
    osc.start(now);
    osc.stop(now + 0.38);
  }

  playClick(pitch = 1.0) {
    if (!this.ready) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'square';
    osc.frequency.setValueAtTime(820 * pitch, now);
    osc.frequency.exponentialRampToValueAtTime(190 * pitch, now + 0.035);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.16, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
    osc.connect(g).connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.045);
  }

  playPowerSwitch(success = true) {
    this.playBuffer(success ? 'hit_bass_3' : 'step_metal_2', { volume: success ? 0.95 : 0.5, rate: 0.9, reverb: 0.7 });
  }

  /**
   * 动态心跳与追逐紧张度更新（fearLevel: 0 ~ 1）
   */
  updateTension(dt, fearLevel, isChasing) {
    if (!this.ready) return;
    const now = this.ctx.currentTime;
    const targetChase = isChasing ? 0.58 : fearLevel * 0.22;
    this.chaseGain.gain.setTargetAtTime(Math.max(0.0001, targetChase), now, 0.25);

    if (fearLevel > 0.15) {
      const interval = Math.max(0.34, 1.05 - fearLevel * 0.68);
      this.heartbeatTimer -= dt;
      if (this.heartbeatTimer <= 0) {
        this.heartbeatTimer = interval;
        this.playHeartbeatPulse(0.18 + fearLevel * 0.52);
      }
    }
  }

  playHeartbeatPulse(vol) {
    const now = this.ctx.currentTime;
    [0, 0.16].forEach((offset, i) => {
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(i === 0 ? 64 : 52, now + offset);
      osc.frequency.exponentialRampToValueAtTime(30, now + offset + 0.12);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, now + offset);
      g.gain.linearRampToValueAtTime(vol * (i === 0 ? 1.0 : 0.7), now + offset + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.16);
      osc.connect(g).connect(this.masterGain);
      osc.start(now + offset);
      osc.stop(now + offset + 0.18);
    });
  }
}
