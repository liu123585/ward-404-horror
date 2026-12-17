import { T, box, cyl, sign, put, orb, group, bake, canvas, tile } from './kit.js';
import { bell, tone } from './sound.js';
import { station } from './venues.js';

// Road 328 surrounds the large rectangular field north of 体育馆. The
// individual pitches, stands and orientation within the sports area are estimates.
export const fields = [
  { x:-903,z:476,a:55,b:96,n:'田径场',kind:'track' },
  // Adjacent clear pads leave the south end of the main track for the 35 courts.
  { x:-791,z:556,a:10,b:18,n:'网球场',kind:'tennis' },
  { x:-767,z:556,a:9,b:15,n:'排球场',kind:'volley' },
];
const iron=0x344958, cream=0xf7f1dd, blue=0x246994;
const radius=36.5, half=(400-2*Math.PI*(radius+.3))/4;
const line=(c,x,z,u,v)=>{ c.beginPath();c.moveTo(x,z);c.lineTo(u,v);c.stroke(); };
function mark(c,x,z,r,start=0,end=2*Math.PI) {
  c.beginPath(); c.arc(x,z,r,start,end); c.stroke();
}
function paint(g,q,draw) {
  const tex=canvas(q.kind==='track'?1380:710,q.kind==='track'?2400:1200,(c,W,H)=>{
    c.translate(W/2,H/2);c.scale(W/(2*q.a),H/(2*q.b));
    c.strokeStyle='#fffae9';c.lineWidth=.095;
    draw(c);
  });
  const m=put(g,new T.PlaneGeometry(2*q.a,2*q.b),tex,0,.028,0);
  m.rotation.x=-Math.PI/2;
  m.castShadow=false;
}
function net(g,width,height,depth) {
  for(const s of [-1,1]) cyl(g,cream,s*width/2,height/2,0,.057,height);
  box(g,cream,0,height,0,width,.065,.078);
  const t=canvas(320,128,(c,W,H)=>{
    c.strokeStyle='#e6eedda0';c.lineWidth=2;
    for(let x=0;x<W;x+=10) line(c,x,0,x,H);
    for(let z=0;z<H;z+=12) line(c,0,z,W,z);
  });
  const material=new T.MeshBasicMaterial({map:t,side:T.DoubleSide,transparent:true,depthWrite:false});
  const panel=(w,h,x,y,z,angle)=>{put(g,new T.PlaneGeometry(w,h),material,x,y,z).rotation.y=angle;};
  if(depth) {
    for(const s of [-1,1])panel(depth,height,s*width/2,height/2,depth/2,Math.PI/2);
    panel(width,height,0,height/2,depth,0);
    put(g,new T.PlaneGeometry(width,depth),material,0,height,depth/2).rotation.x=-Math.PI/2;
  } else panel(width,Math.min(1,height),0,height-Math.min(1,height)/2,0,0);
}

function stadium(w,q,g) {
  paint(g,q,c=>{
    c.fillStyle='#537e49'; c.fillRect(-55,-96,110,192);
    for(let i=8;i>=0;i--) {
      const r=radius+1.22*i;
      c.beginPath();c.arc(0,-half,r,Math.PI,2*Math.PI);
      c.arc(0,half,r,0,Math.PI);c.closePath();
      c.fillStyle=!i?'#529149':i%2?'#ba523a':'#b34c37';
      c.fill(); c.stroke();
    }
    for(let i=0;i<8;i++) {
      const x=radius+1.22*(i+.5);
      c.fillStyle='#fff4df'; c.font='bold .86px sans-serif';
      c.textAlign='center';c.fillText(String(i+1),x,1.3);
      const lead=i*1.22*Math.PI*2;
      if(lead<half)line(c,x-.61,-lead,x+.61,-lead);
      else {
        const t=(lead-half)/x;
        line(c,(x-.61)*Math.cos(t),-half-(x-.61)*Math.sin(t),
          (x+.61)*Math.cos(t),-half-(x+.61)*Math.sin(t));
      }
    }
    line(c,radius,0,radius+1.22*8,0);
    for(let i=0;i<6;i++){ c.fillStyle='#5b9a51';c.fillRect(-31,-51+i*17,62,8.5); }
    c.lineWidth=.16;c.strokeRect(-31,-51,62,102);line(c,-31,0,31,0);mark(c,0,0,9.15);
    for(let i=0;i<2;i++) {
      c.rotate(Math.PI);
      c.strokeRect(-20.16,34.5,40.32,16.5);c.strokeRect(-9.16,45.5,18.32,5.5);
      mark(c,0,40,.18);mark(c,0,40,9.15,-2.49,-.65);
    }
  });
  for(const s of [-1,1]) {
    net(group(g,0,.03,51*s,s>0?0:Math.PI),7.32,2.44,2);
    for(const t of [-1,1]) w.block(q.x+t*3.66,q.z+s*52,.12,2);
    w.block(q.x,q.z+s*53,7.32,.10);
    for(const end of [-1,1]) {
      // The university confirms the stands (cwyzcglb.haust.edu.cn/info/1461/40761.htm).
      // Seating blocks, aisle positions and colours are an in-game layout only.
      const stand=group(g,0,0,end*22), center=q.z+end*22;
      const label='主体育场 · '+(s<0?'西':'东')+'看台 '+(end<0?'A':'B')+' 区';
      const yaw=-s*Math.PI/2;
      w.routes.push({name:label+'（示意）',x:q.x+47.48*s,z:center,yaw:-yaw});
      sign(stand,label,46.99*s,6.25,0,12,.82,'#fff','#174969',yaw);
      sign(stand,'中间上台阶 · 靠座位按 E 观赛',53.92*s,2.18,0,7,.58,'#fff','#175855',yaw);
      for (const t of [-1,1]) {
        // Keep the three-metre central staircase and both end aisles clear.
        w.block(q.x+51*s,center+8*t,5.68,12.84);
      }
      for(let row=0;row<6;row++) {
        const x=s*(48.5+row),y=(row+1)*.22;
        box(stand,0xb1aca1,x,y/2,0,1.01,y,31);
        w.steps.push([q.x+x,center,.501,15.5,y]);
        box(stand,0xf9cd58,x-s*.438,y+.008,0,.095,.016,3.03);
        for (const t of [-1,1]) {
          station(w,q.x+x,q.y+y,center+t*1.06,label+' · 第'+(row+1)+'排坐下观赛','grandstand',
            {site:label,radius:.83,chairX:q.x+x,chairZ:center+t*2,yaw});
        }
        for(let k=-14;k<=14;k++) if(Math.abs(k)>1) {
          const color=(row===3 || Math.abs(k)===8) ? cream : row%2?blue:0x4795b7;
          box(stand,iron,x,y+.17,k,.23,.34,.4);
          box(stand,color,x,y+.4,k,.61,.16,.84);
          box(stand,color,x+s*.29,y+.64,k,.09,.56,.84);
        }
      }
      box(stand,iron,54*s,1.36,0,.11,2.78,31);
      w.block(q.x+54*s,q.z+end*22,.11,31);
      for(const t of [-1,1]) {
        cyl(stand,iron,53.7*s,3.3,t*13,.16,6.6);
        cyl(stand,iron,52*s,6.6,t*13,.14,3.7).rotation.z=Math.PI/2;
      }
      box(stand,cream,51*s,6.65,0,8,.22,32).rotation.z=s*.085;
    }
    for(const t of [-1,1]) {
      const x=s*47,z=t*58;
      cyl(g,iron,x,8.5,z,.135,17);
      box(g,iron,x,17,z,3.45,1.74,.16);
      for(let i=-2;i<=2;i++)for(const j of [-1,1])
        box(g,0xffedbd,x+i*.64,17+j*.39,z-t*.13,.51,.59,.16);
      w.block(q.x+x,q.z+z,.27,.27);
    }
  }
  sign(g,'主体育场   /   田径场 8 道   ·   足球点球练习',0,2.4,-93,18,1.5);
  for(const s of [-1,1])box(g,iron,s*8,1.15,-93,.12,2.3,.12);
  w.routes.push({name:'田径场 · 跑道起点',x:q.x+37.1,z:q.z,yaw:Math.PI},
    {name:'足球场 · 点球',x:q.x,z:q.z-40,yaw:Math.PI});
}
function racquet(w,q,g) {
  const tennis=q.kind==='tennis',a=tennis?5.485:4.5,b=tennis?11.885:9;
  paint(g,q,c=>{
    c.fillStyle=tennis?'#347565':'#3b8583';c.fillRect(-q.a,-q.b,2*q.a,2*q.b);
    c.fillStyle=tennis?'#3477a3':'#d77e4a';c.fillRect(-a,-b,2*a,2*b);
    c.strokeRect(-a,-b,2*a,2*b);line(c,-a,0,a,0);
    for(const s of [-1,1]) {
      if(tennis) {
        line(c,4.115*s,-b,4.115*s,b);line(c,-4.115,6.4*s,4.115,6.4*s);line(c,0,0,0,6.4*s);
      } else line(c,-a,3*s,a,3*s);
    }
  });
  const width=tennis?12.8:10;
  net(g,width,tennis?1.04:2.43,0);
  w.block(q.x,q.z,width,.09);
  for(const s of [-1,1]) {
    box(g,iron,s*(q.a-.8),.53,0,.82,.17,4.5);
    box(g,blue,s*(q.a-.51),.8,0,.13,.7,4.5);
    w.block(q.x+s*(q.a-.8),q.z,.82,4.5);
  }
  sign(g,q.n+'   /   对准另一侧发球',0,2.2,-q.b+.2,9,1);
  for(const s of [-1,1]) box(g,iron,4.3*s,1.1,-q.b+.2,.11,2.2,.11);
  w.routes.push({name:q.n+' · 发球',x:q.x,z:q.z-b});
}
export function athletics(w) {
  w.fields=fields.map(p=>({...p,y:w.land(p.x,p.z)}));
  for(const q of w.fields) {
    const g=group(w.scene,q.x,q.y,q.z);
    if(q.kind==='track') stadium(w,q,g);
    else racquet(w,q,g);
    g.name=q.n;
    w.chunks.push([bake(g),q.x,q.z,505]);
  }
  const gym=w.zones.find(q=>q.n==='体育馆');
  const {x,z,y,b}=gym;
  const apron=group(w.scene,x,y,z-b-8);
  tile(apron,0xc6bea8,0,.048,0,54,14);
  for(const s of [-1,1]) {
    box(apron,iron,s*14,.42,0,7,.23,1);
    box(apron,0x947455,s*14,.58,0,7,.13,1.1);
    w.block(x+s*14,z-b-8,7,1.1);
    for(const i of [-1,1]) cyl(apron,iron,s*14+i*3,.18,0,.11,.35);
  }
  sign(apron,'体育馆   /   田径场 · 网球 · 排球 ↑',0,2.45,-5,14,1.17,'white','#275658',0);
  for(const s of [-1,1])box(apron,iron,6.75*s,1.22,-5,.12,2.44,.12);
  w.chunks.push([bake(apron),x,z,350]);
}
export function fieldGames(w,P,view,notify) {
  const games=w.fields.map(q=>{
    const soccer=q.kind==='track', tennis=q.kind==='tennis';
    const radius=tennis ? .055:.112;
    const ball=orb(w.scene,soccer?0xf6f5e9:tennis?0xeaff3d:0xffb23c,0,0,0,radius,radius,radius);
    ball.visible=false;
    return {q,soccer,tennis,ball,score:0};
  });
  let shot;
  const near=({q,soccer,tennis})=>{
    const u=P.x-q.x,v=Math.abs(P.z-q.z);
    return !P.ride && !P.flying && !P.swim && Math.abs(P.y-q.y)<.65 &&
      (soccer ? Math.hypot(u,v-40)<3.4 : Math.abs(u)<(tennis?5.7:4.8) && v>1 && v<(tennis?13:10.5));
  };
  function nearby() {
    const game=games.find(near);
    if(!game)return null;
    const {q,soccer,tennis}=game;
    return {name:(soccer?'面向球门射点球':tennis?'网球 · 向对面发球':'排球 · 向对面发球')+' · 命中 '+game.score+' 次',
      enter(){
        if(shot)return;
        const side=P.z>q.z?1:-1;
        const target=q.z+side*(soccer?51:tennis?-4.9:-6);
        const d=Math.abs(target-P.z), arc=soccer ? .88:tennis?1.54:3.68;
        const startY=soccer ? .16:tennis?2.1:2.4;
        const dx=d*Math.sin(view()),dz=d*Math.cos(view());
        const t=(q.z-P.z)/dz;
        const h=t=>startY*(1-t)+arc*4*t*(1-t)+(soccer?1.12:.14)*t;
        const hit=soccer ? (Math.abs(P.x+dx-q.x)<3.5 && Math.abs(P.z+dz-target)<.74)
          : t>0 && t<1 && h(t)>(tennis?1.1:2.55) && Math.abs(P.x+dx-q.x)<(tennis?4.11:4.5)
          && Math.abs(P.z+dz-q.z)<(tennis?6.4:9);
        shot={game,x:P.x,z:P.z,dx,dz,h,t:0,hit};
        tone(tennis?410:174,58,0,.16,.12);
      }};
  }
  function tick(dt) {
    for(const game of games) {
      const {q,ball,soccer}=game;
      ball.visible=near(game)||shot?.game===game;
      if(!ball.visible)continue;
      if(shot?.game!==game)ball.position.set(soccer?q.x:P.x+.19,q.y+(soccer ? .15:1.23),soccer?q.z+40*Math.sign(P.z-q.z):P.z);
    }
    if(!shot)return;
    const {game,x,z,dx,dz,h,hit}=shot;
    if(!near(game)){shot=null;return;}
    const t=shot.t=Math.min(1,shot.t+dt/.98);
    game.ball.position.set(x+t*dx,game.q.y+h(t),z+t*dz);
    if(t===1) {
      if(hit)game.score++;
      notify((hit?(game.soccer?'进球！':'发球成功！'):'偏啦，再试一次')+' · 命中 '+game.score+' 次');
      bell(hit);shot=null;
    }
  }
  return {nearby,tick};
}
