import {bake,box,group,rod,surface,tile} from './kit.js';

const stone=0xc8c2b5, edge=0xded8cb, soil=0x786b58, hand=0x74776f;
const pavement=surface('#c6c1b6',128,128,13);

// Player's photograph confirms the square front recess, tiered approaches,
// paired planting strips and upraised glazed entrance. Site datum, number of
// treads and the small return inside the existing game lobby are estimates.
export function planFarmNorthStair(w,q){
  const north=q.z-q.b,x=q.x,half=Math.min(25,q.a-8);
  const s={x,north,base:q.y,half,start:north-7.25,top:north-1.44,end:north,
    rise:1.58,insideStart:north+.71,insideEnd:north+6.08,treads:14,insideTreads:11,doorHalf:5.25};
  s.foot=w.land(x,s.start-.27);
  s.doorY=q.y+s.rise;
  return s;
}

const stepAt=(s,z)=>{
  const {start,top,treads}=s;
  const i=Math.min(treads,Math.max(1,Math.floor((z-start)/(top-start)*treads)+1));
  return s.foot+(s.doorY-s.foot)*i/treads;
};
const insideStep=(s,z)=>{
  if(z<=s.insideStart)return s.doorY;
  const i=Math.min(s.insideTreads,Math.max(0,Math.floor((s.insideEnd-z)/(s.insideEnd-s.insideStart)*s.insideTreads)));
  return s.base+(s.doorY-s.base)*i/s.insideTreads;
};

export function farmNorthStairFloor(w,p,x,z){
  const s=w.farmNorthStair;
  if(!s||p.y>s.doorY+1.58||z<s.start||z>s.insideEnd)return;
  const u=Math.abs(x-s.x);
  if(z<=s.north && u<s.half) return z>=s.top?s.doorY:stepAt(s,z);
  if(z>s.north&&u<s.doorHalf) return insideStep(s,z);
}

export function renderFarmNorthStair(w,s){
  const {x,north,base,half,start,top,doorY,treads,doorHalf,insideStart,insideEnd,insideTreads}=s;
  const g=group(w.scene,x,base,north);
  g.name='农医教学楼 · 北门室外大楼梯';
  const block=(u,z,W,D,lo,hi)=>w.block(x+u,z,W,D,hi,lo);
  const set=(n,from,to,height,segments,inside=false)=>{
    const step=(to-from)/n;
    for(let i=0;i<n;i++){
      const a=from+i*step,b=a+step,v=(a+b)/2,y=height(v);
      for(const [l,r] of segments){
        const u=(l+r)/2,W=r-l,d=y-base;
        box(g,stone,u,(d-3)/2,v-north,W,d+3,step);
        tile(g,pavement,u,d+.002,v-north,W,step,2.1);
        // Clean stone nosings, not a modern high-contrast hazard stripe.
        box(g,edge,u,d-.023,(inside?b:a)-north,W-.027,.045,.042);
      }
    }
  };
  const beds=[-9.65,9.65], bed=2.47;
  const lanes=[[-half,beds[0]-bed/2],[beds[0]+bed/2,beds[1]-bed/2],[beds[1]+bed/2,half]];
  set(treads,start,top,z=>stepAt(s,z),lanes);
  const level=doorY-base;
  box(g,stone,0,(level-3)/2,(top+north)/2-north,2*half,level+3,north-top+.04);
  tile(g,pavement,0,level+.003,(top+north)/2-north,2*half,north-top+.035,2.1);
  const vestibule=insideStart-north;
  box(g,stone,0,(level-3)/2,vestibule/2,2*doorHalf,level+3,vestibule+.01);
  tile(g,pavement,0,level+.003,vestibule/2,2*doorHalf,vestibule+.01,2.1);
  set(insideTreads,insideStart,insideEnd,z=>insideStep(s,z),[[-doorHalf,doorHalf]],true);
  const rake=(u,from,to,width,raised,edgeOnly=false)=>{
    const dz=(to-from)/treads;
    for(let i=0;i<treads;i++){
      const z=from+(i+.5)*dz,y=stepAt(s,z),d=y-base;
      if(!edgeOnly){
        box(g,stone,u,d-.22,z-north,width,.97,dz+.02);
        for(const side of [-1,1]){
          box(g,edge,u+side*(width/2-.135),d+.284,z-north,.27,.27,dz+.023);
          box(g,soil,u,d+.174,z-north,width-.49,.17,dz+.014);
        }
      } else box(g,stone,u,d+.15,z-north,width,.33,dz+.018);
      block(u,z,width,dz+.02,y-.28,y+raised);
    }
  };
  for(const u of beds){
    rake(u,start+.17,top,bed,.55);
    for(let k=0;k<7;k++){
      const f=(k+.65)/7,z=start+(top-start)*f,y=stepAt(s,z)-base+.31;
      // Thin stems in the photo's mostly bare concrete strips; leave both
      // edges, soil and intermediate rows visible.
      for(const a of [-1,1])rod(g,0x7b7763,[u+a*.09,y,z-north],[u+a*.23,y+.28+a*.05,z-north+.06],.016);
    }
    const z0=start+.46,z1=top+.08, y0=stepAt(s,z0)-base+.87,y1=level+.87;
    for(const side of [-1,1]){
      const v=u+side*(bed/2-.19);
      rod(g,hand,[v,y0,z0-north],[v,y1,z1-north],.034);
      for(const f of [0,.33,.66,1]){
        const z=z0+(z1-z0)*f,y=y0+(y1-y0)*f;
        box(g,hand,v,y-.295,z-north,.044,.59,.044);
      }
    }
  }
  for(const side of [-1,1]) {
    rake(side*(half-.15),start+.17,top,.30,.45,true);
    const axial=side*(doorHalf-.05), D=(insideEnd-insideStart)/insideTreads;
    for(let i=0;i<insideTreads-1;i++){
      const z=insideStart+D*(i+.5),y=insideStep(s,z);
      box(g,edge,axial,y-base+.158,z-north,.12,.31,D);
      block(axial,z,.12,D+.012,y-.31,y+.42);
    }
    const u=side*(half+.19);
    box(g,edge,u,5.32,-.42,.68,10.64,.96);
    block(u,north-.42,.68,.96,base-.3,base+10.64);
  }
  box(g,edge,0,10.32,-.42,2*half+1,.64,.96);
  w.chunks.push([bake(g),x,north,340]);
  w.routes.push({name:g.name,x,z:start-.44,y:w.land(x,start-.44),yaw:0});
}
