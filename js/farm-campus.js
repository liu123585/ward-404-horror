import {roomGlass,downlight} from './campus-light.js';
import {T,group,box,cyl,rod,bake,sign,clamp,canvas} from './kit.js';
import {cabin} from './lifts.js';
import {station} from './venues.js';
import {classroomRows} from './school-layout.js';

// Dimensions from the supplied four-season campus walkthrough. Keep its east-positive
// coordinates here. Translate once to the game lot, without rotating the stair.
export function medicalCourt(w,b,toilets){
  if(b.name!=='农医教学楼')return false;
  const [l,f,r,d]=b.rect, ox=(l+r)/2+521.5,oz=(f+d)/2-536.5,y=b.level;
  const X=u=>ox+u,Z=v=>oz+v, n=b.name;
  const levels=[0,4.675,8.581,12.487,16.393,20.299], heights=levels.map(h=>y+h);
  const q=w.farmTeaching={n,x:X(-524.7),z:Z(536.525),a:48.3,b:37.475,y,levels:6,step:3.906,
    teachLevels:heights,academic:true,confirmed:true,entries:[],openings:[],courts:[]};
  b.h=35.59;b.floors=6;w.zones.push(q);
  const g=group(w.scene,ox,y,oz), room=group(w.scene,q.x,y,q.z);
  g.name=n+' · 东庭院与环楼';
  const stone=0xdad7ce,trim=0xbebbb3,rim=0x858885,steel=0x414c54,glass=0x364d60;
  const surface=canvas(256,256,(ctx,W,H)=>{
    ctx.fillStyle='#d9d7d1';ctx.fillRect(0,0,256,256);
    for(let i=0;i<4;i++)for(let j=0;j<4;j++){
      const x=64*i,z=64*j,tone=Math.round(215+Math.cos(i*41.3+j*17)*4);
      ctx.fillStyle='rgb('+tone+','+(tone-1)+','+(tone-7)+')';ctx.fillRect(x,z,64,64);
      ctx.fillStyle='#ffffff55';ctx.fillRect(x,z+1,64,1.5);
      ctx.fillStyle='#261d1b1a';ctx.fillRect(x+62,z,2,64);
    }
    // Fine aggregate and a narrow shadow beneath each panel joint.
    const pixels=ctx.getImageData(0,0,W,H),rgb=pixels.data;
    let state=617;
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){
      state=(Math.imul(state,1664525)+1013904223)>>>0;
      const grain=(state/4294967296-.5)*13-9*Math.exp(-((y+63)%64)/3);
      for(let k=0;k<3;k++)rgb[4*(x+y*W)+k]+=grain;
    }
    ctx.putImageData(pixels,0,0);
    ctx.strokeStyle='#adaea9';ctx.lineWidth=1.28;
    for(let i=0;i<=256;i+=64){ctx.beginPath();ctx.moveTo(0,i);ctx.lineTo(256,i);ctx.moveTo(i,0);ctx.lineTo(i,256);ctx.stroke()}
  },true);
  surface.wrapS=surface.wrapT=T.RepeatWrapping;
  const facade=new T.MeshStandardMaterial({map:surface,roughness:.82,bumpMap:surface,bumpScale:.024});
  const dormer=roomGlass(0x566f86);
  const glazing=roomGlass(0x476377,null,true);
  const block=(u,v,dx,dz,lo,hi)=>w.block(X(u),Z(v),dx,dz,y+hi,y+lo);
  function mass(c,x1,x2,z1,z2,a,h,solid=false){
    if(x2<=x1||z2<=z1||h<=a)return;
    box(g,c,(x1+x2)/2,(a+h)/2,(z1+z2)/2,x2-x1,h-a,z2-z1);
    if(solid)block((x1+x2)/2,(z1+z2)/2,x2-x1,z2-z1,a,h);
  }
  // The east forecourt stays open to the sky. The western quadrangle has
  // no floating upper slabs or room walls over it.
  const plan=[
    [-573,-476.4,549,574,24.15],[-573,-524.3,499.05,516.75,23.25],
    [-524.3,-493.24,504.7,516.75,24.35],[-573,-555.55,516.75,549,23.25],
    [-523.65,-506.55,516.75,549,22.98],[-506.55,-504.57,518.3,549,22.98],
    [-499.59,-491.8,512.35,518.85,30.51],[-494.86,-491.55,509.31,512.35,24.35]
  ];
  const inside=(u,v)=>plan.some(([a,b,c,d])=>u>=a-.14&&u<=b+.14&&v>=c-.14&&v<=d+.14);
  q.contains=(x,z)=>inside(x-ox,z-oz);
  q.courts=[{x:X(-539.6),z:Z(532.875),a:15.94,depth:16.125},{x:X(-488),z:Z(534),a:16.55,depth:14.9}];
  b.reflectWings=plan.map(([a,b,c,d,h])=>[X(a),Z(c),b-a,d-c,h]);
  b.medicalPlan=plan.map(([a,b,c,d])=>[X(a),Z(c),b-a,d-c]);
  const stairHalf=11.2, lo=534-stairHalf, hi=534+stairHalf;
  b.medicalPlan.push([X(-506.55),Z(lo),23.75,2*stairHalf],[X(-486.4),Z(546.9),16.9,18.9]);
  const lift=cabin(w,q,31.46,510.83-536.525,heights,true,true);
  lift.name=n+' · 北塔玻璃电梯';
  q.floorAt=p=>heights[lift.index(p.y)];
  q.heightAt=p=>lift.index(p.y)===0?4.675:3.906;
  // Slab intervals are disjoint except where the tower meets the low wing.
  mass(0xbdbbb4,-573,-469,499,574,-.62,-.03);
  mass(0xc9c8c3,-506.55,-469,516.76,548.99,-.03,0);
  for(const [a,b,c,d,h] of plan.slice(0,7)){
    for(const t of levels.slice(1)){
      if(c===504.7){
        mass(stone,a,-494.86,c,d,t-.15,t);
        mass(stone,-494.86,b,c,509.22,t-.15,t);
        mass(stone,-494.86,b,512.41,d,t-.15,t);
      }else if(c===512.35){
        mass(stone,-493.24,b,c,516.75,t-.15,t);
        mass(stone,a,b,516.75,d,t-.15,t);
      }else if(c!==518.3)mass(stone,a,b,c,d,t-.15,t);
    }
    if(c===518.3){
      for(const t of levels.slice(3))mass(stone,a,b,c,d,t-.16,t);
    }
    mass(trim,a,b,c,d,h-.18,h);
    mass(0x959b9e,a+.18,b-.18,c+.18,d-.18,h,h+.04);
    for(const v of [c,d])mass(stone,a,b,v-.09,v+.09,h,h+.32);
    for(const u of [a,b])mass(stone,u-.09,u+.09,c,d,h,h+.32);
  }
  // Directed outward faces. Draw pane reveals, transoms and inset mullions
  // independently from collision to keep the physics grid small.
  function face(axis,at,normal){
    return (c,x1,x2,lo,hi,offset=0,depth=.18,solid=false)=>{
      const mid=at+normal*offset;
      if(axis==='x')mass(c,mid-depth/2,mid+depth/2,x1,x2,lo,hi,solid);
      else mass(c,x1,x2,mid-depth/2,mid+depth/2,lo,hi,solid);
    };
  }
  function pane(F,a,b,lo,hi,cols=2,rows=2,offset=.13){
    F(steel,a,b,lo,hi,offset,.085);
    F(hi-lo<3?dormer:glazing,a+.047,b-.047,lo+.04,hi-.04,offset+.046,.021);
    for(let j=1;j<cols;j++){const x=a+(b-a)*j/cols;F(steel,x-.03,x+.03,lo,hi,offset+.069,.047)}
    for(let j=1;j<rows;j++){const t=lo+(hi-lo)*j/rows;F(steel,a,b,t-.033,t+.033,offset+.07,.048)}
    F(trim,a-.065,b+.065,lo-.075,lo,offset+.03,.22);
  }
  function wing(axis,at,side,start,end,h,count,slots=[],style=0){
    const F=face(axis,at,side);
    let cursor=start;
    for(const [a,b] of slots){
      F(facade,cursor,a,-.25,h,0,.24,true);F(facade,a,b,3.15,h,0,.24,true);cursor=b;
    }
    F(facade,cursor,end,-.25,h,0,.24,true);
    F(trim,start,end,h-.15,h+.1,.09,.27);
    const spacing=(end-start)/Math.max(1,count);
    for(let j=0;j<count;j++){
      const mid=start+(j+.5)*spacing,half=Math.min(1.24,spacing*(style?.205:.322));
      for(let k=0;k<6;k++){
        if(!k&&slots.some(([a,b])=>mid-half<b&&mid+half>a))continue;
        const lo=levels[k]+(k?.82:1.09),hi=Math.min(h-.49,lo+(style?2.52:2.31));
        if(hi-lo<1)continue;
        pane(F,mid-half,mid+half,lo,hi,style?1:2,2,.151);
        if(style)F(stone,mid-half-.15,mid-half-.025,lo-.14,hi+.11,.185,.35);
      }
    }
  }
  wing('z',574,1,-573,-476.4,24.15,25);
  wing('x',-573,-1,499.05,574,23.25,19,[[563,567]]);
  wing('z',499.05,-1,-573,-524.3,23.25,13);
  wing('x',-524.3,1,499.05,504.7,23.25,1);
  wing('z',504.7,-1,-524.3,-501.01,24.35,7);
  wing('z',504.7,-1,-501.01,-493.24,24.35,0);
  for(let i=0;i<3;i++)for(let k=0;k<5;k++){
    const u=-498.18+i*1.49;
    pane(face('z',504.7,-1),u-.43,u+.43,2.37+3.87*k,5.25+3.87*k,1,2,.144);
  }
  wing('x',-493.24,1,504.7,509.31,24.35,0);
  // West open court. Use the existing walk-through footprint. The M7 exterior
  // rail runs along the north side and turns south on the east, stopping short
  // on the upper level. Deck depths and game access bays are fitted estimates.
  const patio={l:-555.55,r:-523.65,n:516.75,s:549,depth:3.02};
  const gallery=(u,v,i)=>i>0&&u>=patio.l&&u<=patio.r&&v>=patio.n&&v<=patio.s&&
    (v<=patio.n+patio.depth||(i<5&&u>=patio.r-patio.depth&&v<=544.8));
  q.courts[0].depth-=patio.depth/2;q.courts[0].z+=patio.depth/2;
  const panel=new T.MeshPhongMaterial({color:0x92c2cd,transparent:true,opacity:.32,depthWrite:false,shininess:62});
  const railMetal=new T.MeshPhongMaterial({color:0x66767d,specular:0x838c92,shininess:55});
  const guard=(x,z,x1,z1,t)=>{
    const length=Math.hypot(x1-x,z1-z),steps=Math.ceil(length/1.21),along=x!==x1;
    const bar=(m,u,v,h,a,b,d)=>box(g,m,u,h,v,along?a:d,b,along?d:a);
    for(let j=0;j<=steps;j++){
      const u=x+(x1-x)*j/steps,v=z+(z1-z)*j/steps;
      box(g,railMetal,u,t+.555,v,.054,1.11,.054);
      box(g,steel,u,t+.05,v,.115,.1,.115);
      if(j<steps)bar(panel,u+(x1-x)/steps/2,v+(z1-z)/steps/2,t+.58,length/steps-.068,.88,.022);
    }
    for(const h of [.12,1.1])bar(railMetal,(x+x1)/2,(z+z1)/2,t+h,length+.04,.065,.073);
    block((x+x1)/2,(z+z1)/2,along?length:.1,along?.1:length,t-.18,t+1.14);
  };
  const courtWall=(axis,at,side,start,end,door)=>{
    const F=face(axis,at,side);
    for(let i=0;i<6;i++){
      const t=levels[i],top=levels[i+1]??23.25;
      const gate=axis==='z'||i===0||i<5;
      const span=gate?(i?1.45:2.1):0;
      if(span){
        F(facade,start,door-span,t-.12,top,0,.22,true);
        F(facade,door+span,end,t-.12,top,0,.22,true);
        F(trim,door-span,door+span,t+2.93,top,0,.22,true);
        for(const s of [-1,1])F(steel,door+s*span-.056,door+s*span+.056,t,t+2.94,.03,.32);
      }else F(facade,start,end,t-.12,top,0,.22,true);
      for(let u=start+1.98;u<end-1;u+=3.99)if(Math.abs(u-door)>span+1.24)
        pane(F,u-1.12,u+1.12,t+.88,Math.min(t+3.06,top-.2),2,2,.15);
    }
  };
  courtWall('z',patio.n,1,patio.l,patio.r,-543);
  courtWall('x',patio.r,-1,patio.n,patio.s,533);
  mass(0xbcb9b0,patio.l,patio.r,patio.n,patio.s,-.03,0);
  for(let j=0;j<16;j++){
    mass(trim,patio.l+j*2,patio.l+j*2+.018,patio.n,patio.s,0,.004);
    mass(trim,patio.l,patio.r,patio.n+j*2,patio.n+j*2+.018,0,.004);
  }
  const edgeZ=patio.n+patio.depth,edgeX=patio.r-patio.depth;
  for(let i=1;i<6;i++){
    const t=levels[i];
    mass(stone,patio.l,patio.r,patio.n,edgeZ,t-.24,t);
    mass(trim,patio.l,patio.r,edgeZ-.09,edgeZ,t-.255,t-.105);
    guard(patio.l,edgeZ-.06,i===5?patio.r:edgeX+.06,edgeZ-.06,t);
    if(i<5){
      mass(stone,edgeX,patio.r,edgeZ,544.8,t-.24,t);
      guard(edgeX+.06,edgeZ-.06,edgeX+.06,544.74,t);
      guard(edgeX+.06,544.74,patio.r,544.74,t);
    }
    for(let j=0;j<5;j++)box(g,downlight,patio.l+3.2+j*6.3,t-.27,518.2,.88,.055,.16);
    w.routes.push({name:n+' · '+(i+1)+'F 内院平台',x:X(-543),y:y+t,z:Z(518.23),yaw:0});
  }
  for(const u of [-553.7,-547.7,-537.2,-531.6,-526.3]){
    mass(stone,u-.21,u+.21,519.18,519.6,0,20.28,true);
  }
  for(const v of [525.4,539.5,544.3])mass(stone,-526.55,-526.13,v-.21,v+.21,0,16.38,true);
  w.routes.push({name:n+' · 一楼露天内院',x:X(-543),y,z:Z(531),yaw:Math.PI});
  wing('z',549,-1,-555.55,-523.65,24.15,8,[[ -545,-541 ]],1);
  wing('x',-555.55,1,516.75,549,23.25,8,[[531,535]]);
  // A continuous path from the west teaching wing across the open court.
  for(const u of [-555.55,-523.65]){
    mass(0xa49d92,u-.44,u+.44,531,535,.005,.017);
    box(g,downlight,u,3.01,533,.28,.045,2.65);
  }
  // East access and gallery share the courtWall openings.
  wing('z',516.75,1,-506.55,-499.59,24.35,2,[],1);
  wing('z',549,-1,-504.57,-476.4,24.15,7,[],1);
  wing('x',-476.4,1,549,574,24.15,0,[[565.42,570.9]],1);
  // Narrow vertical glazing and aluminium transoms on the north return.
  const band=face('z',504.7,-1);
  pane(band,-501.01,-498.6,.73,22.87,1,6,.24);
  for(let i=0;i<5;i++){
    sign(g,n[i],-476.02,21.64-i*2.05,568.2,1.34,1.34,'#e4ab3b',null,Math.PI/2);
    sign(g,n[i],-494,20.121-i*1.94,504.35,1.08,1.08,'#e4ab3b',null);
  }

  // Recessed curtain wall at the head of the stair. Only the door zone
  // is open at level two. Desks and the teaching corridors stay usable.
  const front=face('x',-504.57,1);
  // Ground-floor return beside the stair. The exact reveal is estimated.
  const passage=520.55,half=1.5;
  front(facade,518.3,passage-half,-.4,4.645,-.98,1.96,true);
  front(facade,passage+half,549,-.4,4.645,-.98,1.96,true);
  front(facade,passage-half,passage+half,3.25,4.645,-.98,1.96,true);
  for(const s of [-1,1]){
    const v=passage+s*half;
    box(g,steel,-505.55,1.62,v,2.06,3.24,.07);
    box(g,trim,-504.49,1.64,v,.17,3.28,.18);
    box(g,0x827e76,-499,.01,passage+s*1.39,21,.018,.068);
  }
  box(g,stone,-505.55,.008,passage,2.06,.016,2.94);
  box(g,steel,-504.38,3.28,passage,.82,.11,3.36);
  box(g,downlight,-505.5,3.19,passage,.21,.066,1.84);
  mass(0xbcb9b0,-523.65,-506.55,518.86,535,-.03,0);
  for(let j=0;j<8;j++)mass(trim,-522.8+j*2,-522.78+j*2,518.92,535,0,.004);
  front(facade,518.3,549,12.45,23,-.98,1.96,true);
  for(const [a,b] of [[518.3,524.94],[543.06,544.59],[547.02,549]]){
    front(facade,a,b,4.675,12.45,-.98,1.96,true);
  }
  mass(stone,-506.55,-504.55,516.75,518.3,0,23,true);
  for(let i=0;i<14;i++){
    const z=520.38+i*1.93;pane(front,z-.425,z+.425,13.79,17.045,1,2);
  }
  for(const center of [521.029,526.844,532.659,538.474,544.289])
    pane(front,center-2.324,center+2.324,18.876,20.649,5,1);
  const recessed=face('x',-506.42,1);
  pane(recessed,544.59,547.02,4.675,12.45,1,3);
  block(-506.42,545.805,.18,2.43,4.675,12.45);
  pane(recessed,524.94,543.06,7.75,12.45,12,2);
  for(const [a,b] of [[524.94,529.64],[538.36,543.06]]){
    pane(recessed,a,b,4.675,7.75,3,1);
    block(-506.42,(a+b)/2,.16,b-a,4.675,7.75);
  }
  block(-506.42,534,.16,18.12,7.75,12.45);
  mass(trim,-506.55,-504.55,524.94,543.06,12.31,12.45);
  mass(trim,-506.55,-502.3,lo,hi,4.48,4.675);
  // Warm recessed lamps under the overhang. Position lights use the actual
  // door elevation, including the landing at the top of the exterior steps.
  for(let i=-3;i<=3;i++)box(g,downlight,-505.53,12.276,534+i*2.46,.25,.076,1.17);
  for(const [u,v,h] of [[-505.45,531.5,8.23],[-505.45,536.5,8.23],[-490.87,514.91,3.18]]){
    (w.scene.userData.porchLights??=[]).push({x:X(u),y:y+h,z:Z(v),porch:true,frontZ:Z(v),color:0xffdfb4,range:12,power:32});
  }
  box(g,downlight,-490.95,3.25,514.91,.19,.126,2.15);
  const door=(u,z,h,width)=>{
    const leaves=[];
    for(const side of [-1,1]){
      const leaf=group(w.scene,X(u),y+h,Z(z));
      const F=(color,a,b,lo,hi,offset,depth)=>box(leaf,color,offset,(lo+hi)/2,(a+b)/2,depth,hi-lo,b-a);
      pane(F,-width/4,width/4,0,3.09,width>5?3:1,2,0);
      box(leaf,trim,.118,1.24,0,.05,.058,width/2);
      box(leaf,0xb8ab91,.15,1.29,-side*(width/4-.15),.06,.69,.05);
      leaves.push([bake(leaf),side]);
    }
    let open=0,last=0;
    w.anim.push((x,p,t)=>{
      const dx=Math.abs(x-X(u)),dz=Math.abs(p-Z(z)),dt=clamp(t-last,0,.15);last=t;
      open=clamp(open+dt*(dx<4.6&&dz<width*.5+.9&&Math.abs(w.eye-y-h)<2.65?3:-2),0,1);
      for(const [o,s] of leaves){o.visible=dx<215&&dz<215;o.position.z=Z(z)+s*width*(.25+.5*open)}
    });
  };
  door(-506.42,534,4.675,8.72);door(-476.4,568.16,0,5.48);door(-573,565,0,4);
  // Upper tower with continuous vertical slot, open crown and right-hand lift.
  // Narrow glazed return strips at both re-entrant corners.
  pane(front,548.12,549.65,6.48,22.65,1,5,.235);
  const tower=face('x',-491.8,1);
  tower(facade,512.35,513.7,-.3,30.51,0,.22,true);
  tower(facade,516.12,518.85,-.3,30.51,0,.22,true);
  tower(facade,513.7,516.12,3.1,30.51,0,.22,true);
  pane(tower,513.48,516.006,4.974,28.587,2,10,.186);
  wing('z',518.85,1,-499.59,-491.8,30.51,2,[],1);
  mass(facade,-499.7,-499.47,516.75,518.85,0,30.51,true);
  mass(facade,-499.59,-491.8,512.25,512.45,24.35,30.51);
  mass(facade,-499.59,-499.36,512.35,516.75,24.35,30.51);
  mass(facade,-499.59,-495.62,512.35,518.85,30.51,35.59);
  mass(facade,-495.62,-491.8,512.35,512.61,30.51,35.59);
  mass(facade,-492.14,-491.8,518.46,518.85,30.51,35.59);
  for(let i=0;i<=8;i++)box(g,steel,-495.62+i*.46,31.02,518.85,.047,1.03,.047);
  box(g,steel,-493.71,31.54,518.85,3.82,.074,.074);
  mass(trim,-495.62,-491.8,512.35,518.85,35.29,35.59);
  for(let i=0;i<=14;i++)box(g,steel,-491.8,31.02,512.35+i*6.5/14,.047,1.03,.047);
  box(g,steel,-491.8,31.54,515.6,.074,.074,6.56);
  mass(glass,-491.82,-490.1,513.17,516.63,3.31,3.4);
  door(-491.8,514.91,0,2.42);
  // The glass cage sits in front of the north wing, with the door opening south into the lobby.
  const shaft=face('x',-491.55,1);
  for(let j=0;j<=3;j++)shaft(steel,509.27+j*1.02,509.35+j*1.02,0,26.87,0,.12);
  for(const t of [...levels,24.35,26.87])shaft(steel,509.26,512.42,t,t+.106,0,.12);
  mass(steel,-494.86,-491.55,509.31,512.35,26.87,27.01);
  mass(new T.MeshPhongMaterial({color:0x94acbe,transparent:true,opacity:.37,depthWrite:false}),-491.535,-491.505,509.31,512.35,0,26.87);
  for(const v of [509.31,512.35])mass(steel,-494.86,-491.55,v-.05,v+.05,24.35,26.87);
  // Southeast rotunda, with a clipped arc rather than a cylinder through the classrooms.
  const arc=(r,t)=>[-479+r*Math.cos(t),556.37+r*Math.sin(t)];
  for(let j=0;j<32;j++){
    const a=-2.77+j*4.04/32,b=a+4.04/32,t=(a+b)/2;
    const [u,v]=arc(9.42,t),len=2*9.42*Math.tan((b-a)/2)+.018;
    const piece=group(g,u,0,v,-t);
    box(piece,stone,0,2.12,0,.22,4.24,len);
    box(piece,trim,.02,4.33,0,.34,.2,len);
    if(j%3===1)box(piece,glass,.126,1.69,0,.045,2.72,.56);
    if(u>-476.4||v<549)block(u,v,Math.max(.28,Math.abs(Math.sin(t))*len),Math.max(.28,Math.abs(Math.cos(t))*len),-.2,4.42);
  }
  cyl(g,trim,-479,4.22,556.37,9.4,.18,48);
  // Stair subdivisions follow the three main flights and the slim outer walks.
  const start=-482.8,end=-502.3,run=start-end,rise=4.675;
  for(let j=0;j<28;j++){
    const h=rise*(j+1)/28,u=start-run*j/28;
    mass(0xacadae,u-run/28,u,lo,hi,-.08,h);
    mass(0xd1d2ce,u-.055,u,lo+.01,hi-.01,h,h+.012);
  }
  for(const s of [-1,1]){
    for(const z of [534+s*5.55,534+s*9.26,534+s*(stairHalf-.1)]){
      const sep=Math.abs(z-534)<7,outer=Math.abs(z-534)>10;
      const slope=box(g,sep?0xcbcbc7:trim,(start+end)/2,rise/2+.085,z,Math.hypot(run,rise),.175,sep?.86:.28);
      slope.rotation.z=-Math.atan2(rise,run);
      if(sep){
        for(let i=0;i<9;i++){
          const t=(i+.5)/9;
          const bed=box(g,i%2?0x506642:0x617752,start-run*t,rise*t+.21,z,Math.hypot(run,rise)*.096,.092,.53);
          bed.rotation.z=slope.rotation.z;
        }
        continue;
      }
      if(outer){
        box(g,steel,end-1.12,rise+1.02,z,2.24,.075,.075);
        block(end-1.12,z,2.24,.11,-.12,rise+1.16);
        for(const x of [end-1.12,end-2.24])box(g,steel,x,rise+.51,z,.061,1.02,.061);
      }
      for(const h of [.45,1.02])rod(g,steel,[start,h,z],[end,h+rise,z],.038);
      for(let j=0;j<=14;j++){
        const u=start-run*j/14,h=rise*j/14;
        box(g,steel,u,h+.53,z,.061,1.07,.061);
        if(j<14)block(u-run/28,z,run/14+.015,.11,outer?-.12:h-.12,h+1.19);
      }
    }
  }
  const exterior=(p,x,z)=>{
    const u=x-ox,v=z-oz;
    if(u>=patio.l&&u<=patio.r&&v>=patio.n&&v<=patio.s){
      for(let i=5;i>0;i--)if(p.y>=heights[i]-.32&&gallery(u,v,i))return heights[i];
      return y;
    }
    if(u>=-506.56&&u<=start&&Math.abs(v-534)<=stairHalf&&p.y<y+rise+1.65){
      return y+rise*clamp(Math.ceil((start-u)*28/run),0,28)/28;
    }
    if(u>=-573&&u<=-469&&v>=499&&v<=574&&!inside(u,v))return y;
  };
  q.exterior=exterior;
  const route=(label,u,v,h=0,yaw=-Math.PI/2)=>w.routes.push({name:n+label,x:X(u),y:y+h,z:Z(v),yaw});
  route('',-469.5,534);route(' · 东庭院大台阶',-480,534);
  route(' · 北塔一层门',-487.6,514.91);route(' · 玻璃电梯',-493.24,514.91,0,Math.PI);
  route(' · 东南门',-472.6,568.16);route(' · 西门',-576.5,565,0,Math.PI/2);
  for(const [name,u,v,h,half,s] of [['二层正门',-506.42,534,rise,4.36,1],['北塔一层门',-491.8,514.91,0,1.21,1],['东南门',-476.4,568.16,0,2.74,1],['西门',-573,565,0,2,-1]])
    q.entries.push({name,x:X(u),z:Z(v),y:y+h,half,dx:s,dz:0,face:s>0?'E':'W',yaw:-s*Math.PI/2});
  for(const s of [-1,1]){
    const v=534+9*s;
    box(g,0x8a624c,-516.7,rise+.45,v,1.14,.9,3.2);
    box(g,stone,-516.7,rise+.95,v,1.3,.12,3.35);
    block(-516.7,v,1.3,3.35,rise,rise+1);
    station(w,X(-515.34),y+rise,Z(v),'农医2F · 连廊背书／自习','study',{site:n,floor:2,radius:1.6});
  }
  route(' · 一楼东侧露天通道',-510.6,passage,0,Math.PI/2);
  route(' · 一楼西翼内院口',-559.6,533,0,Math.PI/2);
  route(' · 二层自习廊',-512.3,534,rise);
  toilets(w,room,q);
  classroomRows(w,room,q,face=>face==='N'?[[.1,50]]:[[-50,-44],[43,50]]);
  bake(g);
  for(const m of g.children)if(m.material===facade){
    const {position:p,normal,uv}=m.geometry.attributes;
    for(let i=0;i<p.count;i++)uv.setXY(i,(Math.abs(normal.getX(i))>.5?p.getZ(i):p.getX(i))/3.6,p.getY(i)/3.6);
    uv.needsUpdate=true;
  }
  w.chunks.push([g,q.x,q.z,340],[bake(room),q.x,q.z,170]);
  return true;
}
