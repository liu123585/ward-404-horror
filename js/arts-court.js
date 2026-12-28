import {litInterior} from './campus-detail.js';
import {station} from './venues.js';
import {roomGlass,downlight} from './campus-light.js';
const paneGlass=roomGlass(0x416177);
import {T,group,box,rod,bake,sign,canvas} from './kit.js';
import {cabin,slab} from './lifts.js';

// The reference has four independent roof lines. Adapt the width to the street
// grid while retaining the internal open court and shared floor datum.
const stone=0xd3cfc4,metal=0x495965,glass=roomGlass(0x416073,null,true),trim=0xaaa79c;
function portico(g,u,v,width,height,count){
  const p=group(g,u,0,v);
  for(const s of [-1,1]){
    box(p,stone,s*(width/2+.28),height/2,1.04,.72,height,2.39);
    box(p,metal,s*(width/2+.28),.32,1.12,.77,.64,2.46);
  }
  box(p,trim,0,height,1.05,width+1.34,.26,2.37);
  box(p,glass,0,(height+3.45)/2,.44,width,height-3.45,.12);
  box(p,0x73909b,0,4.38,2.54,width+.4,.085,3.34);
  for(let i=0;i<=count;i++){
    const x=width*(i/count-.5);
    box(p,metal,x,(height+3.46)/2,.57,.074,height-3.46,.16);
    box(p,metal,x,4.33,2.52,.09,.11,3.42);
    rod(p,metal,[x,5.48,.54],[x,4.43,4.15],.031);
  }
  for(let j=4.4;j<height;j+=1.82)box(p,0x8196a1,0,j,.62,width,.073,.09);
  for(let j=-2;j<=2;j++)box(p,downlight,j*2.23,4.225,3.63,.62,.075,.17);
}
export function artsCourt(w,b,entrance,detail,toilets){
  const [l,f,r,d]=b.rect,x=(l+r)/2,z=(f+d)/2,y=b.level,a=(r-l)/2,h=(d-f)/2;
  const west=-a+27*(2*a/85.5),east=a-18*(2*a/85.5),north=-h+20*(h/27),south=h-16*(h/27);
  const q={n:b.name,x,y,z,a,b:h,academic:true,levels:12,step:3.85,confirmed:true,entries:[],
    courts:[{x:x+(west+east)/2,z:z+(north+south)/2,a:(east-west)/2,depth:(south-north)/2}]};
  const plan=[[-a,-h,west,h,12],[west,-h,east,north,11],[east,-h,a,h,7],[west,south,east,h,3]];
  const g=group(w.scene,x,y,z),W=(west-a)/2,C=(east+west)/2,E=(east+a)/2;
  g.name=q.n+' · 四翼与内院';
  const floor=i=>i===0?0:4+(i-1)*3.85,roof=i=>floor(i)+.83;
  const wing=(u,v)=>plan.find(([l,t,r,b])=>u>=l&&u<=r&&v>=t&&v<=b);
  b.h=roof(12);b.wingRects=plan.map(([u,v,r,d])=>[x+u,z+v,r-u,d-v]);
  b.reflectWings=plan.map(([u,v,r,d,count])=>[x+u,z+v,r-u,d-v,roof(count)]);
  q.contains=(X,Z)=>!!wing(X-x,Z-z);
  w.zones.push(q);w.artsYard={...q.courts[0],y};
  q.teachLevels=Array.from({length:12},(_,i)=>y+floor(i));
  const primary=cabin(w,q,-a+4,h-3.1,q.teachLevels);
  cabin(w,q,a-4,h-3.1,q.teachLevels.slice(0,7));
  q.floorAt=(p,X,Z)=>q.teachLevels[Math.min(primary.index(p.y),(wing(X-x,Z-z)?.[4]??1)-1)];
  q.heightAt=()=>3.85;
  // Recessed mortar and fine variation across the fired brick faces.
  const tex=canvas(512,512,(c,w,h)=>{
    c.scale(w/512,h/512);
    c.fillStyle='#705447';c.fillRect(0,0,512,512);
    for(let j=0;j<32;j++)for(let i=-1;i<16;i++){
      const k=(i+16)%16,noise=Math.sin(k*971+j*17.7)*.56+Math.cos(k*11+j*4.54)*.44;
      const tone=Math.round(153+15*noise),x=i*32+j%2*16,y=j*16;
      c.fillStyle='rgb('+tone+','+(tone-57)+','+(tone-71)+')';
      c.fillRect(x,y,30.9,14.75);
      c.fillStyle='#ffeeda35';c.fillRect(x,y+1,30,1.06);
      c.fillStyle='#2b1e162e';c.fillRect(x,y+13.4,31,1.33);
    }
  });
  tex.wrapS=tex.wrapT=T.RepeatWrapping;
  const brick=new T.MeshPhongMaterial({map:tex,bumpMap:tex,bumpScale:.027,specular:0x090807,shininess:7});
  for(const [L,F,R,D,count] of plan){
    const u=(L+R)/2,v=(F+D)/2,top=roof(count);
    box(g,stone,u,-.34,v,R-L,.7,D-F);
    for(let j=1;j<count;j++)slab(g,q,stone,L,F,R,D,floor(j));
    box(g,0x90969b,u,top-.17,v,R-L,.34,D-F);
    for(const s of [-1,1]){
      box(g,trim,u,top+.29,s<0?F:D,R-L+.15,.59,.28);
      box(g,stone,s<0?L:R,top+.29,v,.28,.59,D-F);
      box(g,metal,u,top+.62,s<0?F:D,R-L+.27,.095,.39);
    }
    if(count!==12)for(const sign of [-1,1]){
      const U=u+sign*(R-L)*.24,V=v+sign*(D-F)*.23;
      box(g,stone,U,top+.67,V,6.94,1.34,7.21);
      box(g,glass,U,top+1.39,V,6.21,.14,6.67);
      for(let i=-3;i<=3;i++)box(g,trim,U+i*.88,top+1.5,V,.087,.1,6.79);
    }
  }
  // Same door intervals drive the wall cuts, collision, moving leaves and destinations.
  function wall(axis,at,s,lo,hi,first,last,doors=[],bays=[]){
    const side=axis==='x',vec=(u,off)=>side?[at+s*off,u]:[u,at+s*off];
    const min=first?roof(first):-.28,max=roof(last);
    function panel(color,u,t,off,width,height,depth,hard=false){
      const [U,V]=vec(u,off),A=side?depth:width,B=side?width:depth;
      box(g,color,U,t,V,A,height,B);
      if(hard)w.block(x+U,z+V,A,B,y+t+height/2,y+t-height/2);
    }
    const solid=(i,j,base)=>{if(j>i)panel(brick,(i+j)/2,(base+max)/2,0,j-i,max-base,.25,true)};
    let cursor=lo;
    for(const [atDoor,label,half=2.55] of doors){
      solid(cursor,atDoor-half,min);solid(atDoor-half,atDoor+half,3.47);cursor=atDoor+half;
      const [u,v]=vec(atDoor,0),yaw=side?-s*Math.PI/2:s>0?Math.PI:0;
      const e={name:label,at:atDoor,u,v,x:x+u,z:z+v,face:side?s>0?'E':'W':s>0?'S':'N',dx:side?s:0,dz:side?0:s,side,half,yaw};
      q.entries.push(e);
      const frame=group(w.scene,e.x,y,e.z,yaw);
      entrance(w,frame,0,0,q.n,false,{...e,label:label==='南主门'?q.n:label});
      w.chunks.push([bake(frame),e.x,e.z,128]);
      const pos={x:e.x+e.dx*6,z:e.z+e.dz*6,yaw,y};
      if(q.entries.length===1)w.routes.push({...pos,name:q.n});
      w.routes.push({...pos,name:q.n+' · '+label});
    }
    solid(cursor,hi,min);
    const columns=Math.max(1,Math.round((hi-lo)/3.31)),pitch=(hi-lo)/columns;
    for(let k=first;k<last;k++){
      const t=floor(k)+2.19;
      panel(trim,(lo+hi)/2,floor(k)+.16,.127,hi-lo,.079,.1);
      for(let j=0;j<columns;j++){
        const u=lo+(j+.5)*pitch;
        if((!k&&doors.some(([m,,half=2.55])=>Math.abs(m-u)<half+1.05))||bays.some(([m,w,h])=>Math.abs(m-u)<w/2+.94&&t<h))continue;
        panel(0x384e58,u,t,.151,pitch*.625,2.19,.08);
        panel(paneGlass,u,t,.204,pitch*.59,2.073,.04);
        panel(0x84959b,u,t,.24,.068,2.12,.05);
        panel(trim,u,t+.534,.24,pitch*.62,.065,.058);
        panel(stone,u,t-1.113,.192,pitch*.68,.118,.31);
      }
    }
  }
  (w.scene.userData.porchLights??=[]).push(...[W,C].map(u=>({x:x+u,y:y+3.57,z:z+h+3.5,porch:true,frontZ:z+h,color:0xffdda9,range:10,power:22})));
  const tower=W+10.5;
  wall('z',h,1,-a,west,0,12,[[W,'南主门']],[[W,12.23,12],[tower,4.7,50]]);
  wall('z',h,1,west,east,0,3,[[C,'文科组团']],[[C,14.355,8.25]]);
  wall('z',h,1,east,a,0,7,[[E,'东翼南门']]);
  wall('z',-h,-1,-a,west,0,12,[[W,'北门']]);
  wall('z',-h,-1,west,east,0,11);wall('z',-h,-1,east,a,0,7);
  wall('x',-a,-1,-h,h,0,12,[[0,'西门']], [[-9.22,6.53,50]]);
  wall('x',a,1,-h,h,0,7,[[0,'东主门']]);
  wall('x',west,1,north,south,0,12,[[1,'西翼内院门']]);
  wall('x',east,-1,north,south,0,7,[[1,'东翼内院门']]);
  wall('z',north,1,west,east,0,11,[[C,'北翼内院门']]);
  wall('z',south,-1,west,east,0,3,[[C,'南翼内院门']]);
  for(const [u,v,low,high,s] of [[west,-h,11,12,1],[east,-h,7,11,1],[west,south,3,12,1],[east,south,3,7,-1]])
    wall('x',u,s,v,v<0?north:h,low,high);
  portico(g,W,h,12.23,11.974,8);portico(g,C,h,14.355,8.212,10);
  for(const [u,v,angle,width,count] of [[tower,h,0,4.67,12],[-a,-9.22,-Math.PI/2,6.525,12],[a,0,Math.PI/2,4.61,7]]){
    const p=group(g,u,0,v,angle),start=u===a?4.24:0,top=roof(count)+1.05;
    box(p,glass,0,(start+top)/2,.4,width,top-start,.31);
    for(let j=0;j<=4;j++)box(p,metal,(j/4-.5)*width,(start+top)/2,.62,.09,top-start,.19);
    for(let k=1;k<=count;k++)if(floor(k)>start)box(p,trim,0,floor(k),.6,width,.09,.16);
    for(const s of [-1,1])box(p,stone,s*(width/2+.16),(start+top)/2,.34,.35,top-start,.91);
    box(p,trim,0,top,.35,width+.94,.29,1.2);
  }
  box(g,0xb6b0a5,C,-.19,(north+south)/2,east-west,.39,south-north);
  for(const s of [-1,1]){
    box(g,0x8a8e7e,C+s*12,.27,1,6.4,.55,6.5);
    box(g,0x62784e,C+s*12,.63,1,6,.26,6.1);
    w.block(x+C+s*12,z+1,6.4,6.5,y+.77,y-.3);
  }
  detail(w,x+W,y,z-10,'教室',0,q.n);
  toilets(w,g,q);
  mockCourt(w,q,C,south+3);
  w.routes.push({name:q.n+' · 电梯',x:primary.x,y,z:primary.z-3.3,yaw:0});
  w.routes.push({name:q.n+' · 内院',x:x+C,z:z+1,y,yaw:Math.PI});
  bake(g);
  for(const m of g.children)if(m.material===brick){
    const {position:p,normal,uv}=m.geometry.attributes;
    for(let i=0;i<p.count;i++)uv.setXY(i,(Math.abs(normal.getX(i))>.5?p.getZ(i):p.getX(i))/4.6,p.getY(i)/3.6);
    uv.needsUpdate=true;
  }
  w.chunks.push([g,x,z,410]);
}

// Second hall has a projecting eastern bay on the south face.
export function artsSecond(w,g,q,b){
  const {a,b:h,x,z,y,n}=q,W=12.1,U=a-W/2,D=6.48;
  const F=q.lifts[0].levels;
  for(const s of [-1,1]){
    box(g,stone,U+s*W/2,b.h/2,h+D/2,.24,b.h,D);
    w.block(x+U+s*W/2,z+h+D/2,.24,D,y+b.h,y-.25);
    box(g,stone,U+s*4.34,1.88,h+D,3.42,3.76,.22);
    w.block(x+U+s*4.34,z+h+D,3.42,.22,y+3.76,y-.25);
  }
  box(g,stone,U,-.14,h+D/2,W,.32,D);
  box(g,stone,U,(b.h+3.76)/2,h+D,W,b.h-3.76,.22);
  box(g,trim,U,b.h,h+D/2,W+.34,.28,D+.2);
  for(let i=1;i<F.length;i++){
    const t=F[i]-y;
    box(g,trim,U,t,h+D+.12,W,.15,.34);
    for(let k=-1;k<=1;k++){
      box(g,paneGlass,U+3.6*k,t+1.74,h+D+.14,2.33,2.14,.12);
      box(g,metal,U+3.6*k,t+1.74,h+D+.24,.074,2.16,.12);
      box(g,trim,U+3.6*k,t+2.22,h+D+.25,2.37,.068,.11);
    }
  }
  box(g,metal,U,3.61,h+D+.92,7.2,.17,2.14);
  sign(g,n,U,3.16,h+D+.2,5.52,.67,'#ffdda1','#345162',0);
  w.artsPorch={x:x+U,z:z+h+D/2,a:W/2,depth:D/2,y};
  w.routes.push({name:n+' · 东翼门厅',x:x+U,y,z:z+h+D+3.4,yaw:Math.PI});
  for(const side of [-1,1])box(g,trim,0,b.h+.19,side*h,2*a,.38,.3);
}

// HAUST School of Law, /info/1106/20522.htm. Seating counts and wing
// placement are game layout choices. Leave a through corridor behind the room.
function mockCourt(w,q,mid,front){
  const y=q.teachLevels[2],x=q.x+mid,z=q.z+front+6.5;
  const g=group(w.scene,x,y,z),wood=0x68241f,edge=0x923d30;
  const solid=(u,v,a,d,h)=>w.block(x+u,z+v,a,d,y+h,y-.04);
  const wall=(u,v,a,d,color)=>{
    box(g,color,u,1.85,v,a,3.7,d);
    solid(u,v,a,d,3.72);
  };
  wall(0,6.25,16,.16,0x8c3429);
  for(const s of [-1,1]){
    wall(s*8,0,.16,12.6,0xe3d8c9);
    wall(s*4.7,-6.25,6.6,.16,0xd9c9b6);
    box(g,wood,s*1.4,1.3,-6.25,.15,2.6,.25);
    box(g,metal,s*5.81,2.02,6.10,3.75,1.99,.105);
    box(g,0x10191d,s*5.81,2.02,6.03,3.62,1.85,.055);
  }
  box(g,wood,0,3.17,-6.25,2.94,1.12,.22);
  sign(g,'S301  模拟法庭',0,3.07,-6.38,2.83,.5,'#ffdfa4','#5d2722');
  sign(g,'法学实践教学  ·  模拟庭审',0,2.16,6.12,7.2,2.52,'#fff2d5','#642321');
  box(g,wood,0,.59,4.18,8.6,1.16,1.06);
  box(g,edge,0,1.19,4.18,8.75,.1,1.17);
  solid(0,4.18,8.75,1.17,1.24);
  for(let j=-3;j<=3;j++){
    box(g,edge,j*1.2,.56,3.63,1.09,.85,.05);
    box(g,wood,j*1.2,.56,3.59,.97,.73,.046);
  }
  for(const u of [-2.7,0,2.7]){
    box(g,wood,u,1.12,5.13,.88,1.75,.13);
    box(g,0x371e1b,u,1.34,5.05,.72,1.03,.08);
    sign(g,u?'审判员':'审判长',u,1.37,3.88,.75,.25,'#291d19','#f2dfba');
  }
  for(let i=0;i<5;i++)for(const s of [-1,1]){
    const v=-4.68+i*1.255;
    solid(s*3.93,v,5.64,.54,.98);
    for(let j=0;j<8;j++){
      const u=s*(1.45+j*.71);
      station(w,x+u,y,z+v+.62,'S301 · '+(5-i)+'排'+(s<0?9+j:8-j)+'座 · 坐下','auditoriumSeat',
        {site:q.n,floor:3,chairX:x+u,chairZ:z+v,yaw:0,radius:.49});
      box(g,metal,u,.23,v,.11,.46,.27);
      box(g,0x37679e,u,.45,v,.63,.12,.52);
      box(g,0x4476b3,u,.76,v-.24,.64,.52,.10);
      box(g,0x442e29,u,.74,v-.30,.54,.39,.048);
    }
  }
  // Keep the main aisle open to the hearing interaction.
  for(const s of [-1,1]){
    const t=group(g,s*5.76,0,2.56,s*Math.PI/2);
    box(t,wood,0,.42,0,2.48,.84,.73);
    box(t,edge,0,.87,0,2.57,.078,.81);
    sign(t,s<0?'原告席':'被告席',0,1,-.31,.51,.18,'#fff0bf','#52271c');
    rod(t,metal,[.43,.91,0],[.34,1.23,.11],.015);
    solid(s*5.76,2.56,.81,2.57,.92);
  }
  box(g,wood,0,.39,2.98,3.31,.78,.72);
  box(g,edge,0,.809,2.98,3.43,.071,.79);
  sign(g,'书记员',0,.943,2.68,.54,.18,'#fff0bf','#52271c');
  solid(0,2.98,3.43,.79,.85);
  box(g,0xe8e4da,0,3.68,0,16,.09,12.5);
  for(let i=-6;i<=6;i++)for(let j=-5;j<=5;j++){
    box(g,0xcac8bf,i*1.2,3.61,j*1.11,1.18,.04,1.09);
    if(i%3===0&&j%3===0)box(g,downlight,i*1.2,3.57,j*1.11,.81,.05,.72);
  }
  station(w,x,y,z+1.85,'S301 模拟法庭 · 参加模拟庭审','mockcourt',{site:q.n,floor:3,radius:1.65,label:'教学模拟'});
  w.routes.push({name:q.n+' · S301 模拟法庭',x,y,z:z-7.54,yaw:0});
  g.userData.floor=y;g.userData.range=3.75;w.chunks.push([litInterior(g),x,z,110]);
}
