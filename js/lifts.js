import { T, group, box, sign, bake, clamp } from './kit.js';
import { cue } from './sound.js';

// One rule for the library, dining hall and normal halls. Absolute elevations
// let a low dormitory keep its 4 m lobby without raising its measured roof.
export function register(w,q,cab,x,z,a,depth,levels) {
  const y=levels[0], L = {
    x,z,a,depth,base:y,y,target:y,levels,cab,name:q.n,
    step:levels[1]-y,floors:levels.length,open:1,speed:0,
    index(h) {
      let i=0;
      while(i+1<levels.length && h>=(levels[i]+levels[i+1])/2) i++;
      return i;
    },
    inside(p) {
      return Math.abs(p.x-x)<a-.08 && Math.abs(p.z-z)<depth-.14;
    },
    request(i) {
      if(L.target!==L.y || !Number.isFinite(levels[i])) return;
      L.target=levels[i];
      cue('liftButton',.47,1,.14);
      if(L.y!==L.target || L.open<1) w.running.add(L);
    },
  };
  w.lifts.push(L);
  (q.lifts??=[]).push(L);
  for(let i=Math.floor((x-a-2)/16);i<=Math.floor((x+a+2)/16);i++)
    for(let j=Math.floor((z-depth-5)/16);j<=Math.floor((z+depth+5)/16);j++) {
      const key=i+256*j;
      if(!w.shafts.has(key)) w.shafts.set(key,[]);
      w.shafts.get(key).push(L);
    }
  return L;
}

export function nearbyLift(w,p) {
  if(p.flying || p.ride || p.swim || p.board) return;
  return w.shafts.get(Math.floor(p.x/16)+256*Math.floor(p.z/16))?.find(L=>
    L.inside(p) || (Math.abs(p.x-L.x)<L.a+.97 && Math.abs((p.z-L.z)*(L.approach??1)+L.depth+.95)<1.89));
}

export function shaftBlocked(w,x,z,r,y) {
  const lifts=w.shafts.get(Math.floor(x/16)+256*Math.floor(z/16));
  if(!lifts) return false;
  for(const L of lifts) {
    const u=Math.abs(x-L.x),v=(z-L.z)*(L.approach??1);
    if(u>L.a+.13+r || Math.abs(v)>L.depth+.11+r) continue;
    if (u>L.a-.10-r || v>L.depth-.12-r) return true;
    // Closed landing doors guard the entire empty shaft, not only its lip.
    if(Math.abs(L.y-y)>.43 || L.open<.9 || L.target!==L.y) {
      if(Math.abs(y-L.y)>.43 || v<=-L.depth+.1+r) return true;
    }
    if(v<=-L.depth+.1+r && u>(L.clearance??L.a)-r) return true;
  }
  return false;
}

export function moveLifts(w,p,dt) {
  for (const L of w.running) {
    const passenger=L.inside(p) && Math.abs(p.y-L.y)<.47;
    const audible=passenger || (Math.abs(p.y-L.y)<2.3 && Math.hypot(L.x-p.x,L.z-p.z)<7);
    if(L.y!==L.target) {
      const dir=L.approach??1,offset=(p.z-L.z)*dir;
      if(passenger && offset<.56-L.depth) p.z=L.z+dir*Math.min(.56-L.depth,offset+dt*2);
      const was=L.open;
      L.open=Math.max(0,L.open-dt*1.8);
      if(audible&&was===1&&L.open<1) cue('gateClose',.37,.85,.13);
      if(!L.open) {
        if(audible&&!L.speed) cue('liftStart',.56,1,.23);
        const delta=L.target-L.y;
        L.speed=Math.min(3.1,Math.sqrt(8*Math.abs(delta)),L.speed+4*dt);
        L.y+=clamp(delta,-dt*L.speed,dt*L.speed);
        if(Math.abs(L.target-L.y)<.001) {
          L.y=L.target;
          L.speed=0;
          if(passenger || (Math.abs(p.y-L.y)<2.3 && Math.hypot(L.x-p.x,L.z-p.z)<7)) cue('liftArrive',.61,1,.23);
        }
      }
    } else {
      if(audible&&!L.open) cue('gateOpen',.38,.91,.14);
      L.open=Math.min(1,L.open+dt*1.9);
      if(L.open===1) w.running.delete(L);
    }
    L.cab.position.y=L.y;
    if(passenger) {
      p.y=L.y;
      p.air=false; p.vy=p.windup=0;
    }
  }
}

// Split each intersecting floor panel around the shaft. Never drive a
// passenger, ceiling or third-person camera through a solid floor mesh.
export function slab(g,q,color,left,front,right,back,top) {
  const part=(l,f,r,b)=>{
    if(r-l>.001 && b-f>.001) box(g,color,(l+r)/2,top-.13,(b+f)/2,r-l,.26,b-f);
  };
  let regions=[[left,front,right,back]];
  for(const L of [...(q.lifts||[]), ...(q.openings||[]).filter(o=>o.top===top)]) {
    const u=L.x-q.x,v=L.z-q.z;
    regions=regions.flatMap(([l,f,r,b])=>{
      const x0=Math.max(l,u-L.a), x1=Math.min(r,u+L.a);
      const z0=Math.max(f,v-L.depth), z1=Math.min(b,v+L.depth);
      if(x0>=x1 || z0>=z1) return [[l,f,r,b]];
      return [[l,f,x0,b],[x1,f,r,b],[x0,f,x1,z0],[x0,z1,x1,b]];
    });
  }
  for(const rect of regions) part(...rect);
}

const steel=0x526470, pale=0xdedbd0, gold=0xdda75e;
export function cabin(w,q,u,v,levels,panoramic=false,southDoor=false) {
  const x=q.x+u, z=q.z+v, a=1.57, depth=1.56;
  const high=Math.min(...levels.slice(1).map((y,i)=>y-levels[i]))-.24;
  const cab=group(w.scene,x,q.y,z), frame=group(w.scene,x,q.y,z), doors=[];
  const L=register(w,q,cab,x,z,a,depth,levels);
  L.clearance=.88;
  L.approach=southDoor?-1:1;
  if(southDoor)cab.rotation.y=frame.rotation.y=Math.PI;
  const window=panoramic?new T.MeshPhongMaterial({color:0x79bace,transparent:true,opacity:.24,depthWrite:false,shininess:90}):null;
  box(cab,0x747b82,0,-.065,0,2*a,.15,2*depth);
  box(cab,pale,0,high,0,2*a,.08,2*depth);
  box(cab,0xfff3ca,0,high-.06,0,1.86,.06,.83);
  box(cab,0xbfad99,0,high/2,depth-.08,2*a,high,.09);
  box(cab,steel,0,.96,depth-.18,2*a,.08,.085);
  box(cab,steel,.98,1.48,depth-.15,.34,.73,.05);
  for(let i=0;i<levels.length;i++)
    box(cab,gold,.91+i%2*.14,1.25+Math.floor(i/2)*.085,depth-.19,.067,.055,.03);
  for(const s of [-1,1]) {
    box(cab,window??0xa5b1ba,s*(a-.075),high/2,0,.08,high,2*depth);
    box(cab,gold,s*(a-.15),1,0,.08,.08,2*depth);
  }
  bake(cab);
  for(const [i,Y] of levels.entries()) {
    const h=Y-q.y, pitch=(levels[i+1]??(Y+high+.24))-Y;
    for(const s of [-1,1]) {
      box(frame,window??steel,s*a,h+pitch/2,0,.095,pitch,2*depth);
      box(frame,steel,s*(a+.88)/2,h+pitch/2,-depth,(a-.88),pitch,.14);
      const door=box(frame.parent,0xb0bcc4,x+s*.44,Y+1.07,z-depth*L.approach,.88,2.14,.08);
      doors.push({door,i,s});
    }
    box(frame,steel,0,h+pitch/2+1.07,-depth,1.76,pitch-2.14,.14);
    box(frame,steel,0,h+pitch/2,depth,2*a,pitch,.12);
    box(frame,gold,1.18,h+1.24,-depth-.09,.17,.28,.04);
    sign(frame,'电梯  '+(i+1)+' F',0,h+2.39,-depth-.085,1.64,.37,'#ffe3a5','#233546');
  }
  bake(frame);
  w.chunks.push([frame,x,z,82]);
  w.anim.push((px,pz)=>{
    const near=Math.abs(px-x)<65 && Math.abs(pz-z)<65;
    cab.visible=near && (panoramic||Math.abs(w.eye-L.y)<6);
    if(!near && L.hidden) return;
    L.hidden=!near;
    for(const {door,i,s} of doors) {
      door.visible=near && Math.abs(w.eye-levels[i])<6;
      if (door.visible) door.position.x=x+s*(.44+(levels[i]===L.y?L.open*.88:0));
    }
  });
  return L;
}

export function upperLevels(w,b,g,q,teach,skin) {
  const {x,y,z,a,b:h}=q;
  const count=b.floors || Math.max(2,Math.round(b.h/3.7));
  const step=(b.h-4)/(count-1);
  const levels=Array.from({length:count},(_,i)=>i ? y+4+step*(i-1) : y);
  q.levels=count; q.step=step;
  const k=teach ? (/^公教[13]/.test(q.n)?1:-1) : 1;
  const primary=cabin(w,q,q.singleLift?.u??k*(a-3.1),q.singleLift?.v??h-2.25,levels);
  if(!teach&&!q.singleLift) cabin(w,q,-(a-3.1),h-2.25,levels);
  q.heightAt=p=>{const i=primary.index(p.y);return i===0?4:step;};
  if(!teach) q.floorAt=p=>levels[primary.index(p.y)];
  w.routes.push({name:q.n+' · 电梯',x:primary.x,y,z:primary.z-3.3});
  for(let i=teach?3:1;i<count;i++) {
    const floor=levels[i]-y;
    slab(g,q,pale,-a,-h,a,h,floor);
    for(const s of [-1,1]) {
      if(!q.academic) {
        box(g,skin,s*a,floor+step/2,0,.19,step,2*h);
        if(!q.dormStyle)box(g,skin,0,floor+step/2,s*h,2*a,step,.15);
      }
      box(g,0xf8efcb,s*(a-3.1),floor+step-.34,h-6,2.6,.08,.29);
    }
    if(!q.courts)box(g,0x997951,0,floor+.016,0,2*a-.3,.02,.16);
    sign(g,(i+1)+' F   /   '+q.n,0,floor+1.64,-h+.16,Math.min(a,8),.83,'#ffe5ad','#344955',0);
  }
  if(!q.academic) w.block(x,z-h,6,.23,y+b.h,y+3.5);
}
