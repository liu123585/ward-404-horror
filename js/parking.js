import { T, box, group, sign, bake, canvas, put, rod } from './kit.js';

// 施工单⑩: 108 / 28 are game capacities. The stall IDs and layout are
// schematic, not measurements or representations of real parking infrastructure.
const half = 35, garageLength = 66, height = 3;
const pitch = 3.2, centerLane = 4.4;
const sides = [-1, 1], white = 0xf1f4e7, yellow = 0xf8b632, metal = 0x344956;
// The player confirmed relative placement. The lawn mouth, paved approach,
// depth and underground shape are playable estimates, not a campus survey.
export const garageSites = [
  {x:-349,z:112,yaw:-Math.PI/2,depth:6.10,run:36,name:'图书馆'},
];

export function parkingLevels(w) {
  w.parkingDecks = garageSites.map(({x,z,yaw,depth,run,name}) => {
    const c=Math.cos(yaw),s=Math.sin(yaw),grade=w.land(x,z);
    const at=(u,v)=>[x+c*u+s*v,z-s*u+c*v];
    const local=(a,b)=>[c*(a-x)-s*(b-z),s*(a-x)+c*(b-z)];
    return {x,z,yaw,depth,grade,name,at,local,front:run,rear:run+garageLength,floor:grade-depth,bays:[],barriers:[]};
  });
  w.parkingAt = (x, z, y) => {
    for (const d of w.parkingDecks) {
      if (y < d.floor-.5 || y >= d.floor+2.6 || !Number.isFinite(y)) continue;
      const [u,v]=d.local(x,z);
      if(Math.abs(u)<=half&&v>=d.front-1e-6&&v<=d.rear) return d;
    }
  };
  const rampAt=(x,z,edge=0)=>{
    for(const d of w.parkingDecks){
      const [u,v]=d.local(x,z);
      if(v>=-1e-7&&v<d.front+edge&&Math.abs(u)<4+edge)return [d,Math.max(0,v)];
    }
  };
  w.garageCut=(x,z)=>!!rampAt(x,z);
  w.garageVerge=(x,z,margin=0)=>w.parkingDecks.some(d=>{
    const [u,v]=d.local(x,z);
    return Math.abs(u)<5.5+margin&&v>-6-margin&&v<d.front+1+margin;
  });
  w.ramp = (x, z, y = Infinity) => {
    const r=rampAt(x,z);
    if(r) return r[0].grade-r[0].depth*r[1]/r[0].front-w.land(x,z);
    const deck=w.parkingAt(x,z,y);
    return deck ? deck.floor-w.land(x,z) : 0;
  };
  w.parkingBlocked = (d, x, z, r) => {
    const [a,b]=d.local(x,z);
    return d.barriers.some(([u,v,A,B])=>
      Math.abs(a-u)<A+r&&Math.abs(b-v)<B+(r>=.9&&A>4?2.37:r));
  };
}

export function garageChargeBay(deck,x,y,z,yaw) {
  if(!deck||Math.abs(Math.cos(yaw-deck.yaw))<.94)return null;
  const [u,v]=deck.local(x,z);
  return deck.bays.find(b=>b.ev&&Math.abs(u-b.u)<=.78&&Math.abs(v-b.v)<=1.1&&Math.abs(y-b.y)<=1.5)??null;
}

// Enter from the existing hardstanding at the library's west edge. The
// entire approach stays north of the new crescent forecourt; the final
// tangent is exactly east-west and touches only the actual garage mouth.
export function garageDriveway(w,d) {
  const axis=[[-236,77],[-303,77]];
  for(let i=1;i<=24;i++){
    const t=i/24,u=1-t;
    axis.push([
      u*u*u*-303+3*u*u*t*-318+3*u*t*t*(d.x+16)+t*t*t*d.x,
      u*u*u*77+3*u*u*t*77+3*u*t*t*d.z+t*t*t*d.z,
    ]);
  }
  w.garageApproach=axis;
  w.roads.push({name:'图书馆地下车库引道（示意）',w:7.7,guideOnly:true,pts:axis});
  for(let j=1;j<axis.length;j++)w.segments.push([...axis[j-1],...axis[j],3.85]);
  const samples=[];
  for(let j=1;j<axis.length;j++){
    const [x,z]=axis[j-1],[u,v]=axis[j],N=Math.max(1,Math.ceil(Math.hypot(u-x,v-z)));
    for(let k=0;k<N;k++)samples.push([x+(u-x)*k/N,z+(v-z)*k/N]);
  }
  samples.push(axis.at(-1));
  const build=(a,b,raise,color)=>{
    const pos=[],idx=[];
    for(const [i,[x,z]] of samples.entries()){
      const [u,v]=samples[Math.max(0,i-1)],[U,V]=samples[Math.min(samples.length-1,i+1)],n=Math.hypot(U-u,V-v);
      const tx=-(V-v)/n,tz=(U-u)/n;
      for(const f of [a,b]){
        const X=x+tx*f,Z=z+tz*f;
        pos.push(X,w.land(X,Z)+raise,Z);
      }
      if(i){const j=2*i;idx.push(j-2,j,j-1,j-1,j,j+1);}
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setIndex(idx);geo.computeVertexNormals();
    const obj=put(w.scene,geo,new T.MeshLambertMaterial({color,side:T.DoubleSide}),0,0,0);
    obj.name='图书馆地下车库 · 校内引道';obj.castShadow=false;
    w.chunks.push([obj,-288,91,265]);
  };
  build(-3.86,3.86,.045,0x5e6570);
  for(const s of sides)build(s*3.38-.065,s*3.38+.065,.056,0xf1e7c8);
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
  for (const deck of w.parkingDecks) {
    const {x,z,yaw,at,depth,front,rear,floor,grade,bays,barriers} = deck;
    const g=group(w.scene,x,grade,z,yaw), b=group(g,0,-depth,0);
    g.name=deck.name+' · 地下停车场与引道';
    garageDriveway(w,deck);
    function solid(color,u,h,v,A,H,B) {
      box(b,color,u,h,v,A,H,B);
      barriers.push([u,v,A/2,B/2]);
    }
    // Use one ramp/normal frame for the sloping surface, terrain cut, side
    // barriers and B1 floor. The yellow upper lip belongs only to ground level.
    const tilt=Math.atan2(depth,front), slope=depth/front;
    const tc=Math.cos(tilt),ts=Math.sin(tilt);
    box(g,0x606973,0,-depth/2-.105*tc,front/2-.105*ts,8,.21,Math.hypot(front,depth)+.048).rotation.x=tilt;
    for(const s of sides){
      for(let j=1;j<front;j+=2){
        const tread=Math.min(2.02,2*(front-j));
        box(g,j%4===1?metal:yellow,s*3.85,.41-slope*j,j,.10,.42,tread).rotation.x=tilt;
      }
      box(g,metal,s*4,(-depth+1.1)/2,front/2,.24,depth+1.3,front);
      w.oriented(...at(s*4,front/2),yaw,.24,front,grade+.90,floor-.14);
      box(g,metal,s*3.9,.50,front,.18,1,.20);
      box(g,metal,3.92*s,1.50,0,.21,3,.22);
    }
    box(g,yellow,0,.92,front,8,.16,.20);
    const addLip=(v,a,b,y)=>{
      const [u,z]=at(0,v);
      (w.propTops??=[]).push({pose:[u,z,a,b,Math.cos(yaw),Math.sin(yaw)],top:y});
    };
    addLip(front,4,.10,grade+1);
    // The high clearance stripe sits directly below the canopy; no headroom.
    w.oriented(...at(0,front),yaw,8,.20,grade+1,grade-.25);
    box(g,metal,0,3,2,9,.23,6);
    for(let j=-8;j<8;j++)box(g,j%2?yellow:metal,j*.5+.25,2.31,0,.5,.20,.14);
    for(let j=0;j<front;j++)box(g,0x969b98,0,-slope*j+.01,j,7.9,.028,.13).rotation.x=tilt;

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
          const ev=n%4===1 || n===108;
          const [X,Z]=at(u,v),[portX,portZ]=at(u,tail),localYaw=row<0?0:Math.PI;
          const bay={id:'A'+String(n).padStart(3,'0'),x:X,y:floor,z:Z,u,v,portX,portZ,
            yaw:yaw+localYaw,localYaw,poleZ:row*3.15,ev};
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
      const label=put(b,geo,atlas,bay.u,.031,bay.v-Math.sign(bay.poleZ)*2.36);
      label.rotation.set(-Math.PI/2,bay.localYaw,0,'YXZ');
      label.castShadow=false;
    }
    const count=bays.filter(q=>q.ev).length;
    sign(g,'P  '+deck.name+'地下停车场  ↓  限高 2.2 m',0,3,-1.2,8,.81,'white','#175d9a');
    sign(g,'游戏示意  ·  '+bays.length+' 位  /  '+count+' 充电位',0,3.69,-1.2,7,.55,'white','#177464');
    const [entryX,entryZ]=at(0,-7.1);
    const guide={name:deck.name+'车库 · 入口 / B1 充电（示意）',x:entryX,z:entryZ,y:w.land(entryX,entryZ),yaw};
    deck.guide=guide; w.routes.push(guide);
    const [cx,cz]=at(0,front+16);w.chunks.push([bake(g),cx,cz,270]);
  }
}
