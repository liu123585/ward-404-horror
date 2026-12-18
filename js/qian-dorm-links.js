import { bake, box, glaze, group, sign, surface, tile } from './kit.js';

const walls=0xd0c9bc, coping=0xe0dbcc, base=0xae9a87, frame=0x514f4d;
const lamp=0xfff6d5;
const paving=surface('#d6d2c6',128,128,12);
const number=n=>Number(n.match(/^乾园(\d+)号楼$/)?.[1]);

// Player-confirmed pair topology: the two bars on the map remain separate on
// the west, and the east connector joins them. Corridor depth, dimensions and
// floor placement are schematic; no upper-floor connections are assumed.
export function planQianDormLinks(w) {
  const byNumber=new Map(w.buildings.filter(b=>number(b.name)).map(b=>[number(b.name),b]));
  const links=[];
  for(const n of [1,3,5,7,9]) {
    const two=[byNumber.get(n),byNumber.get(n+1)];
    if(two.some(b=>!b?.rect))continue;
    const [north,south]=two.sort((a,b)=>a.rect[1]-b.rect[1]);
    const [a,b]=[north.rect,south.rect],front=a[3],back=b[1],depth=back-front;
    // Set back from the narrower east corner so the open mouth doesn't meet
    // the existing eastern lift shaft in the north wing.
    const x=Math.min(a[2],b[2])-7.7,half=3.28;
    if(depth<=8||x-half<=Math.max(a[0],b[0]))continue;
    const z=(front+back)/2;
    const l={n,north,south,x,z,half,front,back,depth,east:x+half,west:x-half,name:'乾园'+n+'–'+(n+1)+'号楼'};
    north.qianLink={x,half,z:front,face:'S'};
    south.qianLink={x,half,z:back,face:'N'};
    links.push(l);
  }
  return links;
}

export function qianPassage(q, info) {
  if(!info)return [];
  const {x,z,half,face}=info;
  return [{face,dz:face==='S'?1:-1,at:x-q.x,half:half-.11,x,z}];
}

export function qianLinkFloor(w,p,x,z) {
  for(const l of w.qianDormLinks??[]) {
    if(l.y==null||p.y>l.y+2.15||p.y<l.y-1.55||x<l.west||x>l.east||z<l.front||z>l.back)continue;
    return l.y;
  }
}

export function renderQianDormLinks(w,entrance) {
  for(const l of w.qianDormLinks??[]) {
    const {x,z,half,east,depth,name,north,south}=l;
    // Terrain pads settle both wing foundations and the narrow connector at
    // one game datum. Do not introduce a raised lip at either threshold.
    const y=l.y=north.level;
    const g=group(w.scene,x,y,z);
    g.name=name+' · 东侧室内连廊';
    tile(g,paving,0,.024,0,2*half,depth,4.6);
    box(g,base,0,-.17,0,2*half,.33,depth);
    box(g,coping,0,3.76,0,2*half+.36,.26,depth);
    w.block(x,z,2*half+.30,depth,y+3.89,y+3.63);
    const sideWall=(u,start,end)=>{
      const v=(start+end)/2,len=end-start;
      box(g,base,u,.56,v,.24,1.12,len);
      glaze(g,u,2.22,v,.14,2.2,len,{frame,bar:.105,divisions:len/2.2});
      box(g,walls,u,3.47,v,.25,.43,len);
      box(g,coping,u,1.12,v,.34,.09,len);
      for(const zz of [start+.15,end-.15])box(g,walls,u,1.9,zz,.32,3.62,.24);
      w.block(x+u,z+v,.24,len,y+3.75,y-.3);
    };
    const doorHalf=2.85;
    sideWall(-half,-depth/2,depth/2);
    sideWall(half,-depth/2,-doorHalf);
    sideWall(half,doorHalf,depth/2);
    box(g,walls,half,3.39,0,.24,.48,2*doorHalf);
    w.block(east,z,.23,2*doorHalf,y+3.76,y+3.15);
    for(let d=-depth/2+2;d<=depth/2-2;d+=3.8)box(g,lamp,0,3.57,d,1.14,.06,.32);
    for(const [s,b] of [[-1,north],[1,south]]) {
      sign(g,b.name,0,2.83,s*(depth/2-.55),4.8,.48,'#fff3d4','#435759',s<0?Math.PI:0);
      box(g,coping,0,.027,s*(depth/2-.13),2*half-.27,.025,.19);
    }
    // This canopy leads into the same continuous east-side indoor corridor.
    const yaw=-Math.PI/2;
    const main=group(w.scene,east,y,z,yaw);
    main.name=name+' · 东主门';
    entrance(w,main,0,0,name,false,{name:'东主门',face:'E',half:doorHalf});
    w.routes.push({name:main.name,x:east+3.5,z,y,yaw});
    w.chunks.push([bake(main),east,z,155],[bake(g),x,z,352]);
  }
}

export function qianRoadLots(w) {
  return (w.qianDormLinks??[]).map(l=>[l.west,l.front,l.east,l.back,l.name+' · 东侧室内连廊']);
}
