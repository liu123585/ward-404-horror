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
    over = km > 20,
    bike = v.kind === 'cycle',
    ev = v.kind === 'ev',
    energy = bike || ev,
    low = ev && v.energy < 20,
    boost = v.boost || v.charging;
  const key = [
    v.name,
    km.toFixed(1),
    Math.floor(v.energy),
    boost,
    boost || over ? Math.floor(t * 45) : 0,
    speed < 0,
  ].join();
  if (key === last) return;
  last = key;
  const accent = over ? '#ff7545' : '#71e4ff',
    power = low ? '#ff5e55' : ev ? '#5ff5a4' : '#ffdd62',
    n = Math.min(1, km / 80);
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
  arc(228, 1, 4, over ? '#ff583e' : '#66909b');
  arc(215, 1, 12, '#294957');
  if (n) arc(215, n, 12, accent);
  for (let i = 0; i <= 40; i++) {
    let a = start + (i * span) / 40;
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
  if (energy) {
    arc(126, 1, 8, '#40505b');
    if (v.energy > 0) {
      c.shadowBlur = 13;
      c.shadowColor = power;
      arc(126, v.energy / 100, 8, power);
      if (boost) {
        let a = ((t % 1) * v.energy) / 100;
        arc(126, Math.min(a + 0.09, v.energy / 100), 8, 'white', a);
      }
      c.shadowBlur = 0;
    }
    text(
      (bike ? (v.boost ? '猛蹬' : '体力') : v.charging ? '充电中' : '电量') +
        ' ' +
        Math.floor(v.energy) +
        '%',
      122,
      24,
      power,
    );
  }
  text(over ? '超速' : '限速 20', 181, 22, accent);
  limit.textContent = over ? '校内限速 20km/h！' : low ? '低电量 · 请回宿舍充电棚' : '';
  limit.style.opacity = over ? 0.82 + 0.18 * Math.sin(t * 6) : 1;
  c.restore();
}
