const el = document.getElementById('pace'),
  limit = document.getElementById('limit'),
  c = document.getElementById('dial').getContext('2d');
const pi = Math.PI,
  start = 0.74 * pi,
  span = 1.52 * pi;
function arc(r, t, width, color, offset = 0) {
  c.beginPath();
  c.strokeStyle = color;
  c.lineWidth = width;
  c.arc(0, 0, r, start + offset * span, start + span * t);
  c.stroke();
}
function text(str, y, size, color) {
  c.fillStyle = color;
  c.font = 'bold ' + size + 'px Arial, Microsoft YaHei';
  c.fillText(str, 0, y);
}
let last = '';
export function gauge(v, speed, t) {
  el.classList.toggle('active', !!v);
  if (!v) {
    last = '';
    return;
  }
  const km = Math.abs(speed) * 3.6,
    bike = v.kind === 'cycle',
    ev = v.kind === 'ev',
    battery = ev || v.electricCar,
    low = battery && v.energy < 20,
    charging = battery && v.charging,
    ticks = Math.max(v.electricCar ? 50 : v.kind==='skate' ? 20 : 40, 10 * Math.ceil((v.max || 0) * 3.6 / 20));
  const key = [
    v.name, v.passenger,
    km.toFixed(1),
    Math.floor(v.energy), ticks,
    charging,
    charging && v.energy < 100 ? Math.floor(t * 30) : 0,
    speed < 0,
  ].join();
  if (key === last) return;
  last = key;
  const accent = '#71e4ff',
    power = low ? '#ff5e55' : '#5ff5a4',
    n = Math.min(1, km / (ticks * 2));
  c.save();
  c.clearRect(0, 0, 512, 512);
  c.translate(256, 256);
  c.textAlign = 'center';
  c.lineCap = 'round';
  const grad = c.createRadialGradient(0, -50, 30, 0, 0, 241);
  grad.addColorStop(0, '#183948e8');
  grad.addColorStop(1, '#061922f7');
  c.fillStyle = grad;
  c.beginPath();
  c.arc(0, 0, 234, 0, 2 * pi);
  c.fill();
  arc(228, 1, 4, '#66909b');
  arc(215, 1, 12, '#294957');
  if (n) arc(215, n, 12, accent);
  for (let i = 0; i <= ticks; i++) {
    let a = start + (i * span) / ticks;
    let x = Math.cos(a),
      y = Math.sin(a);
    c.strokeStyle = i % 5 ? '#7694a0' : '#fff';
    c.lineWidth = i % 5 ? 2 : 5;
    c.beginPath();
    c.moveTo(x * 198, y * 198);
    c.lineTo(x * (i % 5 ? 191 : 181), y * (i % 5 ? 191 : 181));
    c.stroke();
    if (i % 5 === 0) {
      c.save();
      c.translate(159 * x, 159 * y);
      text(i * 2, 8, 23, '#d2eaf2');
      c.restore();
    }
  }
  c.save();
  c.rotate(start + n * span);
  c.fillStyle = accent;
  c.beginPath();
  c.moveTo(212, 0);
  c.lineTo(115, 10);
  c.lineTo(115, -10);
  c.fill();
  c.restore();
  text(speed < -0.05 ? 'R  倒车' : v.name, -66, 23, '#d5eef1');
  text(Math.round(km), 28, 102, 'white');
  text('km/h', 64, 25, accent);
  if (battery) {
    arc(126, 1, 8, '#40505b');
    if (v.energy > 0) {
      c.shadowBlur = 13;
      c.shadowColor = power;
      arc(126, v.energy / 100, 8, power);
      if (charging && v.energy < 100) {
        let a = ((t % 1) * v.energy) / 100;
        arc(126, Math.min(a + 0.09, v.energy / 100), 8, 'white', a);
      }
      c.shadowBlur = 0;
    }
    text(
      (charging ? v.energy >= 100 ? '已充满' : '充电中' : '电量') +
        ' ' +
        Math.floor(v.energy) +
        '%',
      122,
      24,
      power,
    );
  }
  text(v.passenger ? '副驾驶' : bike ? '自由骑行' : ev ? '校园电驴' : v.kind==='moto' ? '摩托骑行' : v.kind==='skate' ? '平衡滑行' : '自由驾驶', 181, 22, accent);
  limit.textContent = low && !charging
    ? (ev ? '低电量 · 请回宿舍充电棚' : '低电量 · 请到致远楼或地下车库充电')
    : '';
  limit.style.opacity = 1;
  c.restore();
}
