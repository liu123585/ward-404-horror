import { T, box, group, sign, bake, canvas, put, rod } from './kit.js';

// 施工单⑩: 216 / 55 are game capacities. The split, stall IDs and layout are
// schematic, not measurements or representations of real parking infrastructure.
const half = 35, front = 28, rear = 94, height = 3;
const pitch = 3.2, centerLane = 4.4;
const sides = [-1, 1], white = 0xf1f4e7, yellow = 0xf8b632, metal = 0x344956;
const names = ['图书馆', '工科'];

export function parkingLevels(w) {
  w.garageDepth = 4.2;
  w.parkingDecks = w.garages.map(([x, z], i) => ({
    x, z, name: names[i], floor: w.land(x,z) - w.garageDepth, bays: [], barriers: [],
  }));
  w.parkingAt = (x, z, y) => {
    for (const d of w.parkingDecks) {
      if (y >= d.floor - .5 && y < d.floor + 2.6 &&
          Math.abs(x - d.x) <= half && z >= d.z + front && z <= d.z + rear) return d;
    }
  };
  // Only the 8 x 28 m ramp cuts through the visible terrain. Keep the B1 slab
  // level under hills, outdoor steps, trees and planters, even beyond the old pad.
  w.ramp = (x, z, y = Infinity) => {
    for (const [a,b] of w.garages) {
      const v = z - b;
      if (v >= 0 && v < front && Math.abs(x - a) < 4) return -w.garageDepth * v / front;
    }
    return w.parkingAt(x,z,y) ? -w.garageDepth : 0;
  };
  w.parkingBlocked = (d, x, z, r) => d.barriers.some(([u,v,a,b]) =>
    Math.abs(x-u) < a+r && Math.abs(z-v) < b + (r >= .9 && a > 4 ? 2.37 : r));
}

// One compact lettering atlas per deck rather than 216 sign materials/draws.
function enamel(bays) {
  const map = canvas(1536, 576, (g, W, H) => {
    const a = W/12, b = H/9;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = 'bold ' + b*.62 + 'px sans-serif';
    for (const [i,bay] of bays.entries()) {
      const u = i%12*a, v = Math.floor(i/12)*b;
      g.fillStyle = bay.ev ? '#118267' : '#344e65';
      g.fillRect(u, v, a, b);
      g.fillStyle = '#f6fffe';
      g.fillText(bay.id, u + a/2, v + b*.53, a*.9);
    }
  });
  return new T.MeshBasicMaterial({map});
}

export function parking(w) {
  const strip = new T.MeshBasicMaterial({ color: 0xfff8de });
  w.garageBays = [];
  w.garagePorts = [];
  for (const [i,deck] of w.parkingDecks.entries()) {
    const {x,z,floor,bays,barriers} = deck;
    const grade = floor + w.garageDepth, g = group(w.scene,x,grade,z);
    const b = group(g,0,-w.garageDepth,0);
    function solid(color,u,h,v,A,H,B) {
      box(b,color,u,h,v,A,H,B);
      barriers.push([x+u,z+v,A/2,B/2]);
    }
    // Retain both original open ramps, their side rails and the separate
    // grade-level lip. The barrier above the ramp is NOT a B1 collision.
    box(g, 0x606973, 0, -2.21, 14, 8, .21, 28.35).rotation.x = .149;
    for (const s of sides) {
      for (let j = 1; j < 28; j += 2)
        box(g, j % 4 === 1 ? metal : yellow, s*3.85, .41 - .15*j, j, .1, .42, 2.04).rotation.x = .149;
      box(g, metal, s*4, -1.7, 14, .24, 5.8, 28);
      w.block(x+s*4, z+14, .24, 28);
      box(g, metal, s*3.9, .5, 28, .18, 1, .2);
      box(g, metal, 3.92*s, 1.5, 0, .21, 3, .22);
    }
    box(g, yellow, 0, .92, 28, 8, .16, .2);
    w.block(x,z+28,8,.2,grade+1,grade-.25);
    box(g, metal, 0, 3, 2, 9, .23, 6);
    for (let j=-8;j<8;j++) box(g,j%2?yellow:metal,j*.5+.25,2.31,0,.5,.2,.14);
    for (let j=0;j<28;j++) box(g,0x969b98,0,-.15*j+.01,j,7.9,.028,.13);

    const mid = (front+rear)/2, deep = rear-front;
    box(b,0x53686b,0,-.13,mid,2*half,.26,deep);
    box(b,0xd7dfdc,0,height+.05,mid,2*half,.1,deep);
    box(b,0x889499,0,height+.57,front,8,1.14,.2);
    for (const s of sides) {
      solid(white,s*half,height/2,mid,.24,height,deep);
      solid(white,s*(half+4)/2,height/2,front,half-4,height,.22);
      box(b,0x20756c,s*(half-.13),1.16,mid,.035,.73,deep);
    }
    solid(white,0,height/2,rear,half*2,height,.22);
    sign(b,'出口  ↑',0,2.62,front+.14,4.6,.56,'white','#00705d',0);
    sign(b,'B1   /   两侧停车    ·    绿位停稳自动充电',0,1.9,rear-.13,8,.94,'white','#156457');

    // Three cross aisles, each serving two rows of 9 + 9 stalls. Leave the
    // north-south through lane and every turn into the three aisles unobstructed.
    for (let lane=0;lane<3;lane++) {
      const cross = front+11+22*lane;
      const band = [0x276d96,0x218370,0xd58038][lane];
      for (const side of sides) {
        box(b,band,side*(half-.16),1.16,cross,.04,.78,8);
        sign(b,'B1  ·  '+(lane+1)+' 区',side*(half-.2),1.2,cross,3.3,.61,'#fff','#263f50',-side*Math.PI/2);
      }
      for (let k=-3;k<=3;k++) for(const s of sides) {
        box(b,metal,k*10,height-.06,cross+s*3.25,4.3,.1,.46);
        box(b,strip,k*10,height-.125,cross+s*3.25,4.1,.05,.33);
      }
      for (const row of sides) for (const side of sides) {
        const v = cross + row*7.2, tail = v + row*3.15;
        // Low continuous wheel stop. Charge posts are in this strip, not in the aisle.
        solid(0x344956,side*(centerLane+pitch*4.5),.13,tail,pitch*9,.26,.55);
        for (let col=0;col<=9;col++) {
          const edge=side*(centerLane+col*pitch);
          box(b,white,edge,.019,v,.091,.016,6.12);
          if (col===0 || col===9) {
            solid(white,edge,1.5,tail,.49,3,.52);
            box(b,band,edge,1.18,tail,.52,.75,.56);
          }
          if (col===9) break;
          const u=edge+side*pitch/2, n=bays.length+1;
          const ev=n%4===1 || (i===0 && n===108);
          const bay={id:(i?'B':'A')+String(n).padStart(3,'0'),x:x+u,y:floor,z:z+v,
            aisle:z+cross, yaw:row<0?0:Math.PI, poleZ:row*3.15,ev};
          bays.push(bay);
          w.garageBays.push(bay);
          box(b,yellow,u,.27,tail,1.88,.035,.53);
          box(b,white,u,.019,v+row*2.77,pitch,.018,.09);
          if (!ev) continue;
          w.garagePorts.push(bay);
          box(b,0x26836d,u,.008,v,pitch-.14,.008,5.46);
          box(b,metal,u,1.01,tail,.86,2,.49);
          box(b,0xd2e6df,u,1.18,tail-row*.238,.76,1.55,.034);
          for(const [a,c] of [[[.34,1.12],[.62,.56]],[[.62,.56],[.79,.63]],[[.79,.63],[.76,1.23]],[[.76,1.23],[.38,1.48]]])
            rod(b,0x273640,[u+a[0],a[1],tail-row*.14],[u+c[0],c[1],tail-row*.14],.034);
          box(b,0x126a61,u,1.43,tail-row*.266,.64,.57,.04);
          box(b,0x71ffe1,u,1.49,tail-row*.302,.42,.18,.03);
          box(b,0x44dda7,u,2.02,tail,.86,.12,.52);
          sign(b,'EV',u,.91,tail-row*.26,.53,.25,'white','#16786a',row<0?0:Math.PI);
        }
      }
    }
    const atlas=enamel(bays);
    for (const [n,bay] of bays.entries()) {
      const geo=new T.PlaneGeometry(1.48,.66), uv=geo.attributes.uv;
      for(let j=0;j<uv.count;j++) uv.setXY(j,(n%12+.025+uv.getX(j)*.95)/12,
        (8-Math.floor(n/12)+.04+uv.getY(j)*.92)/9);
      const label=put(b,geo,atlas,bay.x-x,.031,bay.z-z-Math.sign(bay.poleZ)*2.36);
      label.rotation.set(-Math.PI/2,bay.yaw,0,'YXZ');
      label.castShadow=false;
    }
    const count=bays.filter(q=>q.ev).length;
    sign(g,'P  '+deck.name+'地下停车场  ↓  限高 2.2 m',0,3,-1.2,8,.81,'white','#175d9a');
    sign(g,'游戏示意  ·  '+bays.length+' 位  /  '+count+' 充电位',0,3.69,-1.2,7,.55,'white','#177464');
    w.routes.push({name:deck.name+'车库 · B1 充电位（示意）',x,y:grade,z:z-8,yaw:0});
    w.chunks.push([bake(g),x,z+43,236]);
  }
}
