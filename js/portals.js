import { box, group, sign, rod, bake } from './kit.js';

// Local building axes: x east, z south. Only the named doors below come from
// the player. Offsets, widths and all unconfirmed entrances are game estimates.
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
  const plans={
    菁园餐厅:[south,east,north], 嘉园餐厅:[east,south],
    乾园餐厅:[make('西北门','N',-a+10),south,north],
    文科一号楼:[east,make('西门','W')],
    文科二号楼:[make('南门东','S',a*.49),make('南门西','S',-a*.49),make('北侧小门','N',0,1.65)],
  };
  q.entries=plans[n]||[make('入口','N')];
  q.confirmed=!!plans[n];
  return q.entries;
}

// One source for the wall mesh, collision, stair apron, animated doors and map.
export function frontageWalls(w,g,q,entrance,material,dorm=false) {
  const {x,y,z,a,b,n}=q;
  const entries=doorPlan(q);
  for (const face of ['N','S','E','W']) {
    const side=face==='E'||face==='W', far=face==='S'||face==='E'?1:-1;
    let start=side?-b:-a;
    const wall=end=>{
      if (end-start<.01) return;
      const m=(end+start)/2, length=end-start;
      const u=side?far*a:m,v=side?m:far*b, width=side?.2:length,depth=side?length:.2;
      material(u,v,width,depth);
      w.block(x+u,z+v,width,depth);
    };
    for(const d of [...entries,...(q.retailDoors||[])].filter(t=>t.face===face).sort((s,t)=>s.at-t.at)) {
      wall(d.at-d.half);
      start=d.at+d.half;
      w.block(d.x,d.z,side?.22:2*d.half,side?2*d.half:.22,y+3.48+100,y+3.48);
    }
    wall(side?b:a);
  }
  for (const [i,d] of entries.entries()) {
    const {dx,dz,yaw}=d;
    if (q.confirmed) {
      const frame=group(w.scene,d.x,y,d.z,yaw);
      entrance(w,frame,0,0,n,false,d);
      w.chunks.push([bake(frame),d.x,d.z,125]);
    } else entrance(w,g,0,-b,n,dorm);
    const pos={x:d.x+dx*3.5,z:d.z+dz*3.5,yaw};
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
      if(Math.abs(p.x-s.x)>s.half-.29||Math.abs(p.y-s.y)>.28) continue;
      const t=(p.z-s.z)*s.dir;
      if(t<-.65||t>.4||(t<0&&forward*s.dir<=0)) continue;
      p.escalator={s,t};
      p.vx=p.vz=p.vy=p.windup=p.gait=0;
      p.yaw=s.dir>0?0:Math.PI;
      break;
    }
  }
  const a=p.escalator;
  if(!a) return false;
  const {s}=a;
  a.t=Math.min(s.run+.93,a.t+dt*2.25);
  p.x+=(s.x-p.x)*Math.min(1,dt*6);
  p.z=s.z+a.t*s.dir;
  p.y=s.y+Math.max(0,Math.min(4,a.t*.5));
  if(a.t>=s.run+.93) p.escalator=null;
  return true;
}
