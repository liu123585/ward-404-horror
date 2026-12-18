import { T, bake, box, canvas, glaze, group, put, rod, sign, tile } from './kit.js';

// Authoritative: https://cwyzcglb.haust.edu.cn/info/1441/34491.htm §2.3.
// North tower 15, south tower 16, 6 stories/23.7 m; west one-story hall,
// east two-story auxiliary wing. Facades from the user's two photo batches.
// Dimensions other than height are game proportions; no surveyed interiors.
export const jingNewSuit = Object.freeze({
  // Contractor's concept image ties this infill to the parcel between the
  // older Jing dorm row and the main stadium; scaled game outline, not GPS.
  // https://www.cscec81.com/images/2026/01/20260121085024305.png
  x:-242, z:1345, halfLength:34, halfDepth:8, offset:20, height:23.7,
});
const { halfLength:L, halfDepth:D, offset:S, height:H }=jingNewSuit;
const ivory=0xd9d7ce, charcoal=0x293039, liner=0x555a59, casing=0x59625f, edge=0xb3b5ad;
const roof=0xc3c4bd, steel=0x82928f, glass=0x273941, plinth=0xa6a8a2;
const pitch=3.68, entry=.82;

let joints, paving;
function tiledPaint() {
  if(joints)return joints;
  const map=canvas(128,128,(c,W,H)=>{
    c.fillStyle='#b7b6ae';c.fillRect(0,0,W,H);
    const shade=c.createLinearGradient(0,0,W,H);
    shade.addColorStop(0,'#d9d8d0');shade.addColorStop(.65,'#d1d0c9');shade.addColorStop(1,'#c5c5bd');
    c.fillStyle=shade;c.fillRect(1.2,1.2,W-2.4,H-2.4);
    c.fillStyle='#f5f4ec';c.fillRect(1.2,1.2,W-2.4,1.3);
  });
  joints=new T.MeshLambertMaterial({map,side:T.DoubleSide});
  return joints;
}
function panel(g,x,y,z,w,h,angle=0){
  const geo=new T.PlaneGeometry(w,h), uv=geo.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*w/.79,uv.getY(i)*h/.67);
  const m=put(g,geo,tiledPaint(),x,y,z);
  m.rotation.y=angle; m.castShadow=false;
  return m;
}
function glassPane(g,x,y,z,w,h,count=1){
  box(g,glass,x,y,z+.041,w,h,.145);
  glaze(g,x,y,z+.148,w-.10,h-.1,.07,{frame:charcoal,bar:.081,divisions:count});
  for(const q of [-1,1])box(g,charcoal,x,y+q*h*.49,z+.143,w,.075,.11);
}
function pod(g,x,y,z,w,h,d){
  box(g,ivory,x,y,z,w,h,d);
  panel(g,x,y,z+d*.502,w,h);
  panel(g,x,y,z-d*.502,w,h,Math.PI);
  panel(g,x+w*.501,y,z,d,h,Math.PI/2);
  panel(g,x-w*.501,y,z,d,h,-Math.PI/2);
}
function roomTower(g,s,number){
  const z=s*S;
  // Recess real geometry into the long walls; window reveals and aluminum
  // rails cast depth from ground level. No copy of the older arched dorm bay.
  const body=group(g,0,0,z);
  box(body,charcoal,0,10.94,0,2*L-.25,21.88,2*D-2.1);
  box(body,ivory,0,.47,0,2*L+.48,.94,2*D+.55);
  for(const face of [-1,1]){
    const f=group(body,0,0,face*D,face>0?0:Math.PI);
    box(f,liner,0,.46,0,2*L,.91,.21);
    const bays=16,bay=2*L/bays,recess=1.07;
    for(let i=0;i<6;i++){
      const y0=.24+i*pitch;
      pod(f,0,y0+.47,-.33,2*L,.96,1.21);
      for(let j=0;j<bays;j++){
        const x=-L+(j+.5)*bay, width=bay-.44, yy=y0+2.28;
        const side=(j===0||j===bays-1);
        const slate=(j%4===0||j%4===3)&&!side;
        pod(f,x-width*.5-.11,yy,-.25,.48,2.97,1.37);
        if(side)pod(f,x+Math.sign(x)*width*.5,yy,-.26,.45,2.97,1.4);
        box(f,slate?casing:edge,x,yy,-recess- .045,width,2.95,.10);
        const glassWidth=side?width*.65:width*.78;
        glassPane(f,x+(side?0:.19),yy-.08,-recess+.031,glassWidth,2.03,2);
        if(i===0){
          box(f,0x3b4348,x,1.93,-.07,width*.88,1.91,.15);
          for(let k=-4;k<=4;k++)box(f,liner,x+k*width*.085,1.89,.024,.045,1.92,.14);
          continue;
        }
        const slatX=x+.97, louver=slate?0xad9978:0xb6ab94;
        for(let t=0;t<13;t++)box(f,louver,slatX,yy-.78+t*.134,-.35,.49,.04,.14);
        const railY=y0+1.34,railW=width-.22;
        for(let t=0;t<6;t++)box(f,steel,x,railY+t*.115,.17,railW,.028,.047);
        for(const r of [-1,0,1])box(f,steel,x+r*railW*.48,railY+.27,.16,.042,.66,.05);
      }
    }
  }
  for(const dir of [-1,1]){
    const f=group(body,dir*L,0,0,dir*Math.PI/2);
    // The five upper windows align in one stack above the dark ground door.
    const opening=2.15, width=2*D+.10;
    pod(f,0,H*.5,-.42,width,H,.88);
    for(let i=1;i<6;i++){
      const yy=1.68+i*pitch;
      box(f,0x556468,0,yy,.075,opening+.16,1.97,.16);
      glassPane(f,0,yy,.118,opening,1.77,1);
      box(f,charcoal,0,yy+.51,.296,opening,.056,.055);
      box(f,0x697473,.57,yy-.26,.3,.057,1.39,.06);
      box(f,edge,0,yy-.93,.21,opening+.2,.105,.21);
    }
    if(dir<0){
      pod(f,0,entry+2.78,.53,3.45,.62,1.35);
      glassPane(f,0,entry+1.27,.118,2.66,2.54,2);
      box(f,charcoal,0,entry+2.96,.63,3.54,.105,1.49);
    }
    // Full-size numbers on each tower's own end walls, not on the shared
    // west canopy or east wing. Keep the adjacent window stack clear.
    sign(f,'菁园'+number+'号楼',4.60,8.85,.10,6.30,1.27,'#815c19',null,0);
  }
  box(body,roof,0,H-.28,0,2*L+.67,.39,2*D+.64);
  for(const side of [-1,1]){
    box(body,charcoal,0,H-.082,side*(D+.22),2*L+.67,.164,.106);
    box(body,charcoal,side*(L+.25),H-.082,0,.106,.164,2*D+.64);
    box(body,ivory,0,H-.66,side*(D+.13),2*L+.65,.32,.25);
  }
}
function ribbon(g,y0,y1,x0,x1,z0,z1,color){
  // Continuous, concave street-facing rim rather than 12 straight tiles.
  const pos=[], uv=[], ix=[], n=22, span=(z1-z0)/n;
  for(let j=0;j<=n;j++){
    const z=z0+span*j, a=z1-z0, t=(z-(z0+z1)/2)/(a/2);
    const x=x0+2.1*(1-t*t), east=x1;
    pos.push(x,y0,z,east,y0,z,x,y1,z,east,y1,z);
    uv.push(j*.91,0,j*.91,1,j*.91,0,j*.91,1);
  }
  for(let j=0;j<n;j++){
    const a=j*4,b=a+4;
    ix.push(a,b,a+2,b,b+2,a+2, a+1,b+1,a,b+1,b,a,
      a+2,b+2,a+3,b+2,b+3,a+3, a+1,a+3,b+1,b+1,a+3,b+3);
  }
  ix.push(0,2,1,1,2,3,n*4,n*4+1,n*4+2,n*4+1,n*4+3,n*4+2);
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setIndex(ix);geo.computeVertexNormals();
  return put(g,geo,color,0,0,0);
}
function rail(g,ax,ay,az,bx,by,bz){
  for(const h of [1.02,.69,.31])rod(g,steel,[ax,ay+h,az],[bx,by+h,bz],h===1.02?.045:.027);
  for(const f of [0,.34,.66,1]){
    box(g,steel,ax+(bx-ax)*f,.51+ay+(by-ay)*f,az+(bz-az)*f,.052,1.01,.052);
  }
}
function treads(w,g,x,z,y,desc){
  const {x:originX,z:originZ}=desc;
  const top=.82,h=.49,wid=3.85,depth=.46,base=x-6*h;
  for(let j=0;j<6;j++){
    const wx=base+(j+.5)*h, rise=(j+1)*top/6;
    box(g,plinth,wx,rise*.5,z,h+.015,rise,wid);
    box(g,ivory,wx,rise-.035,z,h+.035,.06,wid+.025);
    w.steps.push([originX+wx,originZ+z,h*.5+.014,wid*.5,rise]);
  }
  box(g,plinth,x+1,top*.5,z,2,top,wid);
  w.steps.push([originX+x+.999,originZ+z,1.02,wid*.5,top]);
  for(const s of [-1,1]){
    const zz=z+s*(wid/2-.024);
    rail(g,base,.12,zz,x,top,zz);
    rail(g,x,top,zz,x+1.93,top,zz);
    w.block(originX+base+6*h/2,originZ+zz,6*h+.05,.13,y+top+1.05,y-.3);
    w.block(originX+x+.99,originZ+zz,2.03,.13,y+top+1.05,y-.3);
  }
}
function westHall(w,g,x,z,y){
  const zSpan=S-D+1.31,x0=-L-4.9,x1=-L+6.7;
  ribbon(g,4.72,5.94,x0,x1,-zSpan,zSpan,new T.MeshLambertMaterial({color:ivory,side:T.DoubleSide}));
  ribbon(g,5.94,6.068,x0-.08,x1+.08,-zSpan-.10,zSpan+.10,new T.MeshLambertMaterial({color:charcoal,side:T.DoubleSide}));
  for(let j=0;j<=22;j++){
    const zz=-zSpan+2*zSpan*j/22,tt=zz/zSpan,xx=x0+2.1*(1-tt*tt);
    box(g,liner,xx-.012,5.3,zz,.028,1.16,.031);
    if(j%3===1)box(g,ivory,(x1+xx)*.5,4.66,zz,x1-xx,.29,.24);
    if(j>0){
      const prev=zz-2*zSpan/22,tx=prev/zSpan,px=x0+2.1*(1-tx*tx);
      rod(g,liner,[px-.013,5.43,prev],[xx-.013,5.43,zz],.019);
    }
  }
  for(const dz of [-zSpan+.9,zSpan-.9])for(const dx of [x0+1.56,x1-1.2]){
    box(g,ivory,dx,2.34,dz,.59,4.69,.59);
    w.block(x+dx,z+dz,.59,.59,y+4.69,y-.35);
  }
  for(const dz of [-10,10]){
    const f=group(g,-L+2.54,0,dz,-Math.PI/2);
    pod(f,0,2.39,-.14,4.23,4.78,1.38);
    glassPane(f,0,entry+1.2,.56,2.92,2.43,3);
    box(f,charcoal,0,entry+2.55,.39,4.35,.23,1.54);
    treads(w,g,-L-.14,dz,y,{x,z});
    w.block(x-L+2.54,z+dz,1.38,4.23,y+4.78,y-.3);
  }
  // Nothing spans the central walking path at ground level.
  w.block(x+(x0+x1)/2,z,x1-x0,2*zSpan,y+6.068,y+4.64);
}
function eastWing(w,g,x,z,y){
  const dx=L-2.1,depth=6.6,span=2*(S-D)+5;
  const e=group(g,dx,0,0,Math.PI/2), f=group(e,0,0,depth*.5), inner=group(e,0,0,-depth*.5,Math.PI);
  pod(e,0,3.49,0,span,6.98,depth);
  box(e,charcoal,0,7.02,0,span+.19,.16,depth+.26);
  for(const s of [-1,1])for(let j=0;j<5;j++){
    const pos=s*(4.62+j*1.77), h=4.91-(j===4?.74:0);
    glassPane(f,pos,.61+h/2,.01,.67,h,1);
    box(f,charcoal,pos,3.06,.192,.69,.064,.06);
  }
  glassPane(f,0,3.1,.075,7.28,5.09,5);
  for(const yy of [1.89,3.48,4.46])box(f,charcoal,0,yy,.27,7.28,.071,.085);
  glassPane(inner,0,3.04,.02,7.16,5.0,5);
  for(const yy of [1.89,3.48,4.46])box(inner,charcoal,0,yy,.21,7.16,.071,.085);
  for(const u of [-8.2,-6,6,8.2])glassPane(inner,u,3.05,.01,.86,4.72);
  const stepX=dx+depth/2+1.05;
  for(let j=0;j<4;j++){
    const rx=stepX+.92-j*.48,h=(j+1)*.145;
    box(g,plinth,rx,h*.5,0,.493,h,8.82);
    w.steps.push([x+rx,z,.245,4.41,h]);
  }
  w.block(x+dx,z,depth,span,y+7.08,y-.4);
}
function ground(g){
  const W=2*L+12,H=2*(S+D)+3.2;
  if(!paving){
    const map=canvas(128,128,(c,W,H)=>{
      c.fillStyle='#a8a49a';c.fillRect(0,0,W,H);
      for(let i=0;i<4;i++)for(let j=-1;j<3;j++){
        c.fillStyle=['#bfbaac','#bbb6a9','#c7c1b3','#c4c0b4'][(i*11+j+5)%4];
        c.fillRect(1+j*64+32*(i%2),i*32+1,62,30);
      }
    });
    paving=new T.MeshLambertMaterial({map});
  }
  tile(g,paving,-1,.035,0,W,H,2.1);
  for(const side of [-1,1]){
    tile(g,0x828685,-L-5,.05,side*18,6.6,6.6,3);
  }
  // Two porch paths, leaving the actual central corridor open.
  tile(g,0xcac5b6,-L-2,.054,0,12.5,6.5,4);
}

/** Adds external model and collisions. Call before spatial index construction. */
export function clearJingNewPorches(w,x,z){
  const b=w.jingNewDorm;
  if(!b)return false;
  const u=x-b.x,v=Math.abs(z-b.z);
  return (u>-49 && u<-L+4 && v<12.1) || (u>L-1 && u<L+14 && v<5.25);
}
export function jingNewFootprints(){
  return [-1,1].map(s=>{
    const {x,z}=jingNewSuit, cz=z+s*S;
    return {name:'菁园'+(s<0?15:16)+'号楼',c:[x,cz],floors:6,h:H,
      pts:[[x-L,cz-D],[x+L,cz-D],[x+L,cz+D],[x-L,cz+D],[x-L,cz-D]],
      heightStatus:'official-design',positionStatus:'contractor-context-estimate',
      exteriorOnly:true,photoDorm:true};
  });
}
export function renderJingNewDorm(w){
  const {x,z}=jingNewSuit;
  const y=w.land(x,z),g=group(w.scene,x,y,z);
  for(const s of [-1,1]){
    roomTower(g,s,s<0?15:16);
    w.block(x,z+s*S,2*L,2*D,y+H,y-.5);
    for(let j=0;j<5;j++){
      const wx=-L-(4.5-j)*.44,rise=(j+1)*entry/5;
      box(g,plinth,wx,rise*.5,s*S,.45,rise,3.55);
      w.steps.push([x+wx,z+s*S,.226,1.775,rise]);
    }
  }
  westHall(w,g,x,z,y);
  eastWing(w,g,x,z,y);
  const pavingGroup=group(w.scene,x,0,z);
  ground(pavingGroup);
  bake(pavingGroup);
  for(const m of pavingGroup.children){
    const a=m.geometry.attributes.position;
    for(let i=0;i<a.count;i++)a.setY(i,a.getY(i)+w.land(x+a.getX(i),z+a.getZ(i)));
    m.geometry.computeVertexNormals();
  }
  w.chunks.push([pavingGroup,x,z,255]);
  g.name='菁园15–16号楼实拍外观';
  w.chunks.push([bake(g),x,z,445]);
  for(const [name,u,v,yaw] of [
    ['菁园15–16号楼 · 西侧雨棚',-44,0,Math.PI/2],
    ['菁园15–16号楼 · 东侧矮翼',45,0,-Math.PI/2],
    ['菁园16号楼 · 西侧外观',-43,S,Math.PI/2],
    ['菁园15号楼 · 西侧外观',-43,-S,Math.PI/2],
  ])w.routes.push({name,x:x+u,y:w.land(x+u,z+v),z:z+v,yaw});
  return {x,y,z,building15:{x,z:z-S},building16:{x,z:z+S}};
}
