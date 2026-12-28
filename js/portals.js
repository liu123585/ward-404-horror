import { box, group, sign, rod, bake } from './kit.js';

// Local building axes: x east, z south. Only the named doors below come from
// the player. Offsets, widths and all unconfirmed entrances are game estimates.
// Player places the south door at the southwest corner. The 5.6 m inset is game scale.
export const qianSouthOffset = halfWidth => -halfWidth + 5.6;

export function doorPlan(q) {
  const {n,a,b}=q;
  const make=(name,face,at=0,half=3)=>{
    const side=face==='E'||face==='W', dir=face==='S'||face==='E'?1:-1;
    const u=side?dir*a:at, v=side?at:dir*b;
    const yaw={N:0,E:-Math.PI/2,S:Math.PI,W:Math.PI/2}[face];
    const x=q.x+u,z=q.z+v,dx=side?dir:0,dz=side?0:dir;
    return {name,face,at,half,u,v,x,z,dx,dz,yaw,side};
  };
  const north=make('北门','N'), south=make('南门','S'), east=make('东门','E');
  const short=(name,face,at)=>({...make(name,face,at,1.82),stair:true});
  const plans={
    公教1号楼:[make('东主门','E',0,4.15),make('北门（最西）','N',-a+5.8,2.17),make('南小门','S',a-7.8,1.75)],
    公教2号楼:[make('北主门','N',0,4.1),make('南门 · 中路','S',6,3.06),make('东小门','E',-5.8,1.68)],
    公教3号楼:[make('东主门','E',0,4.15),short('南楼梯门','S',-19),short('北楼梯门','N',-19)],
    公教4号楼:[make('北主门','N',0,4.05),make('西小门','W',0,1.72),make('东小门','E',0,1.72),make('南小门','S',-a+9,1.7)],
    公教5号楼:[make('东主门','E',0,4.2),make('北门 · 中路','N',-30,3.06),south,make('西小门','W',0,1.68)],
    农医教学楼:[make('北主门','N',0,5.25),{...make('东南门','E',b*.75,2.74),label:'东南门',labelWidth:4.85},
      make('中东门','E',0,3.02),make('南西门','W',b*.74,2.72),
      {...make('东侧中北开放门框','E',-b*.39,2.32),open:true},
      {...make('西侧中北开放门框','W',-b*.39,2.32),open:true},
      make('最北东门','E',-b+4.15,2.03)],
    博园:[{...south,name:'南主门',label:'博园 · 南主门'}],
    菁园餐厅:[south,east,north], 嘉园餐厅:[east,south],
    乾园餐厅:[make('西北门','N',-a+10),{...make('南门','S',qianSouthOffset(a)),
      label:'乾园餐厅 · 西南角南门',labelWidth:6.2},north],
    工科2号楼:[make('西侧入口（游戏示意）','W',0,3.2)],
    文科一号楼:[make('东主门','E',0,4.35),make('西门','W',0,3.15),make('北小门（游戏）','N',-a*.59,1.72)],
    文科二号楼:[make('南门东','S',a*.49,4.2),make('南门西','S',-a*.49,4.2),make('北侧小门','N',0,1.85),make('西小门（游戏）','W',0,1.65),make('东翼内门','S',a-6.05,2.04)],
  };
  // A supplied layout is rendered as doors in the game, not asserted as a surveyed corridor.
  const learned=q.academic&&a>=9&&b>=6.5?[make('北主门（游戏）','N',0,4.05),
    make('东小门（游戏）','E',0,1.68),make('西小门（游戏）','W',0,1.68)]:null;
  const qian=q.qianLink?[make('东侧楼门','E',0,2.65)]:null;
  const jia=/^嘉园\d+号楼$/.test(n)?[make('南门','S',0,n==='嘉园2号楼'?1.68:2.55),north]:null;
  q.entries=plans[n]||jia||learned||qian||[make('入口','N')];
  q.confirmed=!!(plans[n]||jia||learned||qian);
  return q.entries;
}

// One source for the wall mesh, collision, stair apron, animated doors and map.
export function frontageWalls(w,g,q,entrance,material,dorm=false) {
  const {x,y,z,a,b,n}=q;
  const entries=doorPlan(q);
  if(q.publicDoorSizes) for(const [i,d] of entries.entries()) {
    d.half=Math.max(d.half,i===0?4.2:3.25);
  }
  for (const face of ['N','S','E','W']) {
    const side=face==='E'||face==='W', far=face==='S'||face==='E'?1:-1;
    let start=side?-b:-a;
    const wall=end=>{
      if (end-start<.01) return;
      const m=(end+start)/2, length=end-start;
      const u=side?far*a:m,v=side?m:far*b, width=side?.2:length,depth=side?length:.2;
      material(u,v,width,depth);
      if(n==='嘉园2号楼'&&face==='S')w.block(x+u,z+v,width,depth,y+3.67);
      else if(face==='S'&&q.jingDecks&&start>0){
        w.block(x+u,z+v,width,depth,y+3.64);
        for(const d of q.jingDecks){
          for(const [l,r] of [[start,d.v-1.6],[d.v+1.6,end]])
            w.block(x+(l+r)/2,z+v,r-l,depth,d.y+3.64,d.y-.36);
          w.block(d.x,z+v,3.2,.2,d.y+3.64,d.y+2.62);
        }
      }else if(face==='S'&&q.southDeck&&start<q.southDeck.v&&end>q.southDeck.v){
        const m=q.southDeck.v;
        w.block(x+u,z+v,width,depth,y+3.64);
        w.block(x+u,z+v,width,depth,null,y+6.64);
        for(const [l,r] of [[start,m-1.6],[m+1.6,end]])
          w.block(x+(l+r)/2,z+v,r-l,depth,y+6.64,y+3.64);
      }else if(face==='W' && q.decks){
        w.block(x+u,z+v,width,depth,y+3.65);
        for(const d of q.decks){
          for(const [lo,hi] of [[start,d.v-1.6],[d.v+1.6,end]])
            w.block(x+u,z+(lo+hi)/2,width,hi-lo,d.y+3.65,d.y-.35);
          w.block(x+u,d.z,width,3.2,d.y+3.65,d.y+2.58);
        }
      }else if(q.academic) w.block(x+u,z+v,width,depth,y+3.68);
      else w.block(x+u,z+v,width,depth);
    };
    for(const d of [...entries,...(q.retailDoors||[]),...(q.passageDoors||[])].filter(t=>t.face===face).sort((s,t)=>s.at-t.at)) {
      wall(d.at-d.half);
      start=d.at+d.half;
      if(!q.academic) w.block(d.x,d.z,side?.22:2*d.half,side?2*d.half:.22,y+3.48+100,y+3.48);
    }
    wall(side?b:a);
  }
  for (const [i,d] of entries.entries()) {
    const {dx,dz,yaw}=d;
    const high=q.farmNorthStair&&d.name==='北主门'?q.farmNorthStair:null;
    if (q.confirmed) {
      const frame=group(w.scene,d.x,high?.doorY??y+(d.stair ? .48 : 0),d.z,yaw);
      if(high){
        frame.scale.y=.95;
        w.block(d.x,d.z,2*d.half,.22,high.doorY-.035,y-.34);
      }
      entrance(w,frame,0,0,n,false,d);
      w.chunks.push([bake(frame),d.x,d.z,125]);
    } else entrance(w,g,0,-b,n,dorm);
    const run=high?d.z-high.start+.44:d.stair?4.7:n==='博园'?1.34:3.5;
    const pos={x:d.x+dx*run,z:d.z+dz*run,yaw};
    if(!i) w.routes.push({...pos,name:n});
    if(q.confirmed) w.routes.push({...pos,name:n+' · '+d.name});
  }
}

export function threshold(w,d,y,n,g) {
  const {x,z,yaw,dx,dz,half}=d;
  if(w.lake(x+dx*1.6,z+dz*1.6)!=null) return;
  const p=group(g,x,y,z,yaw), width=half*2-.32, ramp=width*.31;
  for(let j=0;j<2;j++) {
    const h=.07*(j+1);
    box(p,0xc0b8a4,-ramp/2,h/2-.04,-1.35+j*.9,width-ramp,h+.08,.9);
    box(p,0xd8ae61,-ramp/2,h+.007,-1.72+j*.9,width-ramp,.014,.07);
  }
  box(p,0x8a9594,(width-ramp)/2,.012,-.9,ramp,.116,Math.hypot(1.8,.14)).rotation.x=-Math.atan(.14/1.8);
  // Flush joints and recessed drainage, kept within the existing step footprint.
  const walk=width-ramp;
  for(let j=0;j<2;j++){
    const h=.07*(j+1),z=-1.35+j*.9;
    for(let k=1;k<Math.ceil(walk/1.1);k++)
      box(p,0x857f75,-width/2+k*walk/Math.ceil(walk/1.1),h+.002,z+.04,.014,.005,.77);
    box(p,0x655e52,-ramp/2,h-.022,z-.451,walk,.022,.012);
  }
  box(p,0x464d4f,-ramp/2,.076,-1.55,walk-.064,.012,.112);
  for(let k=0;k<Math.floor(walk/.14);k++)
    box(p,0x919691,-width/2+.07+k*.14,.084,-1.55,.041,.009,.105);
  for(let j=0;j<10;j++){
    const t=(j+.5)/10;
    box(p,0x606968,(width-ramp)/2,.075+.14*t,-1.8+1.8*t,ramp*.91,.012,.021);
  }
  w.aprons.push({x,z,y,n,dx,dz,half:width/2,ramp});
}

// Escalators have their own continuous floor opening. Enter from the lower
// landing; the fixed physics step conveys the player, not a teleport shortcut.
export function escalator(w,q,title,u,v,dir,i=0) {
  const x=q.x+u,z=q.z+v,y=q.y+4*i,run=8,half=1.21;
  const track={x,y,z,dir,run,half,title:q.n+' · '+title+'扶梯',floor:i+2};
  (w.escalators??=[]).push(track);
  (q.openings??=[]).push({x,z:z+dir*run/2,a:half,depth:run/2,top:(i+1)*4});
  const g=group(w.scene,x,y,z,dir>0?0:Math.PI);
  for(let j=0;j<24;j++) {
    const h=(j+1)/6;
    box(g,0x515e64,0,h/2,(j+.5)/3,2*half,h,.336);
    box(g,0xe5c559,0,h+.008,(j+.04)/3,2*half,.015,.046);
  }
  for(const s of [-1,1]) {
    const k=s*half;
    box(g,0x96b8bc,k,2.48,4,.11,.92,Math.hypot(run,4)).rotation.x=-Math.atan(.5);
    rod(g,0x233b48,[k,1,0],[k,5,run],.086);
    w.block(x+k,z+dir*4,.12,run,y+7.5,y-.45);
  }
  w.block(x,z,half*2,.1,y+7.5,y+3.6);
  w.block(x,z+dir*run,half*2,.1,y+3.5,y-.4);
  sign(g,title+' ↑ '+(i+2)+'F',0,2.7,0,2.4,.46,'#fff','#215c5f');
  box(g,0x289675,0,.03,-.51,2*half,.04,.89);
  sign(g,'上行  ↑',0,.063,-.52,1.9,.56,'#fff','#277961').rotation.set(-Math.PI/2,0,Math.PI);
  w.chunks.push([bake(g),x,z,95]);
  w.routes.push({name:track.title+' ↑ '+(i+2)+'F',x,y,z:z-dir*1.45,yaw:dir>0?0:Math.PI});
}

export function takeEscalator(w,p,dt,forward,strafe) {
  if(!p.escalator) {
    if(p.air||p.swim||p.ride||p.flying||p.climb||p.board) return false;
    for(const s of w.escalators) {
      if(Math.abs(s.axisX?p.z-s.z:p.x-s.x)>s.half-.29||Math.abs(p.y-s.y)>.28) continue;
      const t=(s.axisX?p.x-s.x:p.z-s.z)*s.dir;
      if(t<-.65||t>.4||(t<0&&(s.axisX?strafe:forward)*s.dir<=0)) continue;
      p.escalator={s,t};
      p.vx=p.vz=p.vy=p.windup=p.gait=0;
      p.yaw=s.axisX?s.dir*Math.PI/2:s.dir>0?0:Math.PI;
      break;
    }
  }
  const a=p.escalator;
  if(!a) return false;
  const {s}=a;
  a.t=Math.min(s.run+.93,a.t+dt*2.25);
  if(s.axisX){
    p.z+=(s.z-p.z)*Math.min(1,dt*6);
    p.x=s.x+a.t*s.dir;
  }else{
    p.x+=(s.x-p.x)*Math.min(1,dt*6);
    p.z=s.z+a.t*s.dir;
  }
  p.y=s.y+(s.rise??4)*Math.max(0,Math.min(1,a.t/s.run));
  if(a.t>=s.run+.93) p.escalator=null;
  return true;
}
