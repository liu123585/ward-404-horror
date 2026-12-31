import {railTop} from './handrails.js';
import { T, group, bake, box, cyl, sign, clamp, put, canvas } from './kit.js';

// Taixue's game geometry, not survey dimensions. Separate decks and one shared
// longitudinal profile; no slab or walkable collider across the central water.
const start=236, end=300, center=12.3, width=13.6, inside=center-width/2;
// Measured against the previous game profile, not the real span: keep the
// approaches and crest level, but climb five metres with a peak grade of ~24.5%.
const rise=5.0, base=.045;
const crown=z=>base+rise*Math.sin(Math.PI*clamp((z-start)/(end-start),0,1))**2;
// Use the same half-metre chords for the rendered asphalt, rails and physics.
const dz=.5;
function height(z) {
  const k=Math.floor(z/dz)*dz;
  return T.MathUtils.lerp(crown(k),crown(k+dz),(z-k)/dz);
}
export const taixue={
  start,end,center,width,inside,
  height,
  deck(x,z) {return z>=start && z<=end && Math.abs(Math.abs(x)-center)<=width/2+1e-5 ? height(z) : null;},
  area(x,z,pad=0) {return z>=start-pad && z<=end+pad && Math.abs(x)<=center+width/2+pad;}
};
function taixueGeometry(w) {
  const g=group(w.scene);
  g.name='太学桥 · 独立东西双幅';
  // Lane markings, asphalt and paving are one surface, not stacked planes.
  const marking=canvas(424,1536,(ctx,W,H)=>{
    ctx.scale(W/width,H/(end-start));
    const fill=(color,u,v,a,b)=>{ctx.fillStyle=color;ctx.fillRect(u,v,a,b);};
    fill('#c2b8a5',0,0,width,end-start);
    fill('#58636a',1.52,0,width-3.04,end-start);
    for(const u of [1.68,width-1.79]) fill('#f4eddf',u,0,.11,end-start);
    for(let v=2;v<end-start-4;v+=7) fill('#ffde86',width/2-.07,v,.14,3.4);
    for(let v=1;v<end-start;v+=2) {
      fill('#a49c8e',0,v,1.51,.028);
      fill('#a49c8e',width-1.51,v,1.51,.028);
    }
  });
  for (const s of [-1,1]) {
    const x=s*center, lane=group(g,x,0,0);
    const outerRail=s*(width/2-.16), innerRail=-s*(width/2-.18);
    lane.name=s<0?'太学桥 · 西幅':'太学桥 · 东幅';
    const top=new T.PlaneGeometry(width,end-start,1,(end-start)/dz);
    top.rotateX(-Math.PI/2); top.translate(0,0,(start+end)/2);
    const verts=top.attributes.position;
    for(let i=0;i<verts.count;i++) verts.setY(i,height(verts.getZ(i)));
    top.computeVertexNormals();
    put(lane,top,marking,0,0,0);
    for(let z=start;z<end;z+=dz){
      const h=height(z), next=height(z+dz), slope=Math.atan2(h-next,dz);
      const mid=(h+next)/2, len=Math.hypot(next-h,dz);
      // The supporting shell stays entirely within this lane.
      box(lane,0x938e82,0,mid-.33,z+dz/2,width-.024,.57,len+.015).rotation.x=slope;
      box(lane,0xddcfba,-s*(width/2-.08),mid+.068,z+dz/2,.145,.14,len+.013).rotation.x=slope;
      for(const rail of [outerRail,innerRail])for(const a of [.41,1.1])
        box(lane,0xd1c8bb,rail,mid+a,z+dz/2,.18,.14,len+.015).rotation.x=slope;
      // Keep both guardrails solid at deck level, not in the water below.
      for(const rail of [outerRail,innerRail]){
        const cap=Math.max(h,next)+1.22;
        w.block(x+rail,z+dz/2,.31,dz,cap-.025,Math.min(h,next)-.18);
        railTop(w,x+rail,z+dz/2,0,.31,dz,cap,'太学桥');
      }
    }
    const postCount=Math.ceil((end-start)/2.67);
    for(let i=0;i<=postCount;i++){
      const z=start+i*(end-start)/postCount, h=height(z);
      for(const rail of [outerRail,innerRail]){
        box(lane,0xe4dacb,rail,h+.65,z,.28,1.30,.31);
        box(lane,0xeee4d5,rail,h+1.28,z,.34,.12,.34);
      }
    }
    for(const z of [248,262,278,292])for(const u of [-3.65,3.65]){
      const ground=w.land(x+u,z)-.32, top=height(z)-.49;
      if(top>ground) box(lane,0x8c857b,u,(top+ground)/2,z,1.22,top-ground,1.8);
    }
    sign(lane,'太学桥',outerRail-s*.13,height(268)+.73,268,3.15,.59,'#fff0c6','#867460',-s*Math.PI/2);
    bake(lane);
  }
  w.chunks.push([g,0,(start+end)/2,520]);
}

// Road indexes are zero-based in haust_real_map.json. A road/water
// intersection is evidence for a crossing, not a survey of the bridge or name.
// The named Qin Lake crossings are registered against the university planning
// plan and checked against aerial imagery. The two schematic crossings and
// their local shore profiles remain game approximations, not a survey.
const links = [
  // road, approach, landing, width, surface
  [73, [-403,377.45], [-371,376.8], 11, 'road'],
  [75, [-405,273], [-368,272.7], 9, 'road'],
  [105, [-416,546.2], [-371,546.3], 9, 'road'],
  [335, [-302.6,231], [-297.4,264.4], 5, 'stone'],
  [426, [60.4,244], [67.7,319], 5, 'stone'],
  [80, [182,445.8], [249,445.5], 5.4, 'wood'],
  [16, [824.4,397], [818.1,442], 11, 'road'],
  [145, [-699,957], [-703,995], 9, 'road'],
  [143, [-453,916], [-453.4,948], 20, 'road', false, '琴湖桥'],
  [157, [-223,893], [-224,913], 4.25, 'terrace', false, '望月桥'],
  [155, [-115,894], [-115.6,915], 4.45, 'east-terrace', false, '琴湖东侧小桥'],
  [61, [10,895], [10,934], 20, 'road', true],
  [65, [111,899], [123,935], 5, 'wood', true],
  [156, [-292.6,942.6], [-280.1,927.9], 4.25, 'arch', false, '闻韵桥'],
];

// Registered from attachment 5 on haust.goworkla.cn/module/newsdetail/id-152107;
// peninsula, island and the south square also visible in the provincial 2025
// aerial at 17–21s. The east footbridge (155) crosses the narrow neck adjoining
// the eastern peninsula, not a separate pond. Only fit the local connection
// around the playable campus; unverified eastern shoreline stays provisional.
const qinLevel=-1.65, qinOutlet=-466, qinLevelTie=-620;
export const qinTailLevel=x=>frontLevel(x,1.6,qinLevel+.58);
function frontLevel(x,up,down){
  return T.MathUtils.lerp(down,up,clamp((qinOutlet-x)/(qinOutlet-qinLevelTie),0,1));
}
function cropX(pts,x,west){
  const out=[],keep=u=>west?u<=x:u>=x;
  for(let i=0;i<pts.length;i++){
    const [a,b]=pts[i],[u,v]=pts[(i+1)%pts.length];
    if(keep(a))out.push([a,b]);
    if(keep(a)!==keep(u))out.push([x,b+(v-b)*(x-a)/(u-a)]);
  }
  return out;
}
const qinLake=[
  [-445,927],[-438,922],[-427,921],[-416,927],[-403,934],[-394,935],
  [-387,917],[-374,903],[-366,894],[-352,894],[-319,895],[-279,900],
  [-244,902],[-230,899],[-219,899],[-201,906],[-183,907],[-169,907],
  [-154,905],[-138,905],[-129,903],[-116,899],[-106,895.8],[-98,894],
  // User confirmed the water under schematic bridge 15 belongs to Qin Lake.
  // Scene-fit shoreline, not a surveyed channel: follow the north of source
  // footway 310 and retain both old road 61/64 bridge approaches. Make this
  // one polygon, one water elevation/material, with no overlap seam.
  [-91,891.7],[-80,890.6],[-65,891.4],[-50,890.7],[-36,891.5],[-23,893.8],[-13,898.1],
  [-5,903],[30,900],[48,905],[48,917],[27,925],[-6,924],[-13,914],
  [-18,909.3],[-27,903.9],[-37,898.8],[-50,897.9],[-67,899.3],[-82,898.9],[-96,898.6],
  [-103,902],[-110,905],[-116,909],[-125,914],[-142,917],[-159,918],
  [-175,918],[-182,918.6],[-184,925],[-181,936],
  [-187,953],[-187,980],[-185,1006],[-193,1015],[-198,1016],[-204,1011],
  [-214,1008],[-224,1009],[-234,1014],[-249,1007],[-256,1004],[-264,991],
  [-265,979],[-264,968],[-275,960],[-281,949],[-286,940],[-286,934],[-294,929],
  [-310,931],[-325,943],[-337,960],[-345,972],[-363,975],[-378,974],[-393,983],[-409,985],
  [-420,981],[-435,971],[-439,961],[-444,943],[-445,925],
];
const qinIsland=[
  [-276,916],[-266,908],[-256,913],[-243,916],[-234,914],[-227,906],[-218,906],
  [-211,915],[-207,930],[-210,942],[-223,954],[-232,963],[-243,962],
  [-249,955],[-251,942],[-256,934],[-268,935],[-280,933],[-284,926],[-281,920],
  [-276,916],
];

export function waterEdges(w) {
  // W3 is an open centreline inside W4. Closing its endpoints with a 400m
  // diagonal falsely flooded a road and the medical campus in the old mesh.
  w.waters = w.waters.filter(({pts}) => Math.hypot(pts[0][0]-pts.at(-1)[0], pts[0][1]-pts.at(-1)[1]) < 0.1);
  // The source shoreline cuts through the reported centre opening at z 284.2.
  // Bow that game's bank gently into the report's visible-water range; no other lake is edited.
  for (const water of w.waters) {
    const pts=water.pts;
    for(let i=1;i<pts.length;i++){
      const [x,z]=pts[i-1], [u,v]=pts[i];
      if(x*u>=0 || Math.min(Math.abs(x),Math.abs(u))<21 || z<278 || v<278 || z>285 || v>285) continue;
      const range=[-22,-15,-7,0,7,15,22];
      if(x>u) range.reverse();
      pts.splice(i,0,...range.map(a=>[a,z+(v-z)*(a-x)/(u-x)+9.4*(1-(a/22)**2)**2]));
      break;
    }
  }
  const inlet = (pts) => w.waters.push({ pts, schematic: true });
  const canal=w.waters.find(({pts})=>pts.some(([x,z])=>x>-470&&x<-463&&z>926&&z<940));
  // Only the straight tail of the original western canal grades down to the
  // shallow spillway. The original static water datum beyond the bend is unchanged.
  const cut=canal?cropX(canal.pts,qinLevelTie,false):null;
  if(cut?.length>2){
    canal.pts=cropX(canal.pts,qinLevelTie,true);
    canal.pts.push(canal.pts[0]);
    w.waters.push({pts:cropX(cut,qinOutlet,true),level:qinTailLevel});
  }
  w.waters.push({pts:qinLake,holes:[qinIsland],level:qinLevel});
  // Covered west outlet: meets the source canal, not a separate invented lake.
  w.waters.push({pts:[[-466.06,926.8],[-444,925],[-443,941],[-462,939],[-466.06,939.02]],level:qinLevel});
  inlet([[90,914],[106,909],[124,910],[142,913],[139,923],[105,925]]);
}

function qinFootbridge(w,{x,z,yaw,at,length,width,style,label,schematic,road,coords,within,a,b}) {
  const g=group(w.scene,x,0,z,yaw);
  g.name=label+' · 琴湖内人行桥';
  const dark=0x8b8b7f, light=0xd5d3c2, inset=0xb6b2a1;
  const base0=w.land(x,z)+0.04,base1=w.land(...b)+0.04,rail=width/2-.15;
  const steps=(style==='arch'?4:6), run=length*.29, mid=length/2;
  const summit=Math.max(base0,base1,qinLevel+.28)+.94;
  const count=Math.ceil(length/.31),stride=length/count;
  const profile=v=>v<run ? base0+(summit-base0)*v/run : v>length-run ?
    base1+(summit-base1)*(length-v)/run : summit;
  const visual=v=>{
    if(v>=run && v<=length-run)return summit;
    const u=v<run?v:length-v,h=v<run?base0:base1;
    return h+(summit-h)*Math.min(steps,Math.ceil(u/(run/steps)))/steps;
  };
  // The short treads render as steps over the smooth collision ramp, so the
  // bridge can be walked both ways without wheel/foot glitches at the nosings.
  for(let i=0;i<count;i++){
    const lo=i*stride, hi=(i+1)*stride,v=(lo+hi)/2;
    const top=visual(v), h=profile(v), r=Math.atan2(profile(lo)-profile(hi),stride);
    box(g,i%3?light:inset,0,top-.11,v,width,.22,stride+.006);
    if(style==='arch') {
      const span=length*.32;
      const lower=qinLevel+.04+(summit-qinLevel-.28)*Math.sqrt(Math.max(0,1-((v-mid)/span)**2));
      const depth=Math.max(.21,top-lower);
      box(g,dark,0,top-depth/2-.1,v,width-.09,depth,stride+.006);
    }
    for(const s of [-1,1]) {
      const u=s*rail,[bx,bz]=at(u,v);
      for(const k of [.13,.86]) box(g,light,u,h+k,v,.16,.13,stride+.013).rotation.x=r;
      // Rail colliders only at decking elevation, not an invisible dam below.
      w.oriented(bx,bz,yaw,.19,stride+.01,h+.944,h-.24);
      railTop(w,bx,bz,yaw,.19,stride,h+.97,label);
    }
  }
  for(const s of [-1,1]){
    const n=Math.ceil(length/.87);
    for(let i=0;i<=n;i++) {
      const v=i*length/n,y=profile(v),u=s*rail;
      box(g,i%3===0?light:inset,u,y+.48,v,i%3===0?.22:.114,.89,.16);
      if(i%3===0)box(g,light,u,y+.95,v,.25,.10,.2);
    }
    if(style==='terrace') for(const v of [run*.7,run+.25,length-run-.25,length-run*.7]){
      const top=profile(v)-.24,bed=Math.min(w.land(...at(s*(rail-.34),v))-.18,top-.06);
      cyl(g,light,s*(rail-.34),(top+bed)/2,v,.20,top-bed,10);
    }
  }
  for(const s of [-1,1]){
    const slab=group(g,s*(rail+.025),summit+.35,mid,s*Math.PI/2);
    sign(slab,label,0,0,.12,1.58,.40,'#6c5142','#d8d2c1');
  }
  const [cx,cz]=at(0,mid);
  w.chunks.push([bake(g),cx,cz,320]);
  w.routes.push({name:label+' · 琴湖步行桥',x,z,yaw});
  return {a,b,width,road,at,coords,length,within,profile,schematic:!!schematic,label,footDeck:true};
}

function qinEastFootbridge(w,{x,z,yaw,at,length,width,label,road,coords,within,a,b}) {
  // The photo/aerial support a short pale, raised flat span with open guard
  // bays and stepped shoulders. Exact material and measured section are unknown.
  const g=group(w.scene,x,0,z,yaw), half=width/2, rail=half-.14;
  g.name='琴湖东侧小桥 · 三处湖内人行过水点';
  const start=w.land(...a)+.035, end=w.land(...b)+.035;
  const top=Math.max(start,end,qinLevel+.58)+.68;
  const run=length*.28;
  const profile=v=>v<run ? T.MathUtils.lerp(start,top,clamp(v/run,0,1)) : v>length-run ?
    T.MathUtils.lerp(end,top,clamp((length-v)/run,0,1)) : top;
  const concrete=0xbdbdb2, faded=0xcdccc0, base=0x93978f;
  const granite=canvas(256,256,(ctx,W,H)=>{
    ctx.fillStyle='#b9b7ac';ctx.fillRect(0,0,W,H);
    for(let i=0;i<1800;i++){
      const n=(i*137)%255;
      ctx.fillStyle=`rgba(${n},${n},${n},.18)`;
      ctx.fillRect((i*59+i*i*13)%W,(i*67+i*i*7)%H,1+i%2,1);
    }
    ctx.strokeStyle='#99988f';ctx.lineWidth=1.5;
    for(let j=0;j<H;j+=64){
      ctx.beginPath();ctx.moveTo(0,j+.5);ctx.lineTo(W,j+.5);ctx.stroke();
      for(let i=(j/64%2)*32;i<W;i+=64){
        ctx.beginPath();ctx.moveTo(i+.5,j);ctx.lineTo(i+.5,j+64);ctx.stroke();
      }
    }
  });
  const deckRun=(lo,hi,y,d,color)=>{
    box(g,color,0,y-d/2,(lo+hi)/2,width,d,hi-lo);
  };
  // Keep visual treads close to a continuous movement profile, with a clean
  // horizontal midsection and no collision plane across the swims below it.
  deckRun(run,length-run,top,.33,granite);
  for(const s of [-1,1]){
    const foot=s<0?start:end;
    const count=Math.ceil((top-foot)/.135), step=run/count;
    for(let i=0;i<count;i++){
      const lo=s<0?i*step:length-(i+1)*step;
      const t=T.MathUtils.lerp(foot,top,(i+.5)/count);
      deckRun(lo,lo+step,t,.22,i===0||i===count-1 ? granite : concrete);
      box(g,faded,0,t-.042,s<0?lo:lo+step,width+.02,.079,.083);
    }
    // Dry abutments and two piles leave the central water opening visible.
    const v=s<0?run*.50:length-run*.50, bed=Math.min(w.land(...at(0,v))-.18,profile(v)-.35);
    box(g,base,0,(bed+profile(v)-.20)/2,v,width-.10,profile(v)-.20-bed,1.04);
  }
  for(const v of [run+.63,length-run-.63])for(const t of [-1,1]){
    const u=t*(half-.55), bed=Math.min(w.land(...at(u,v))-.19,top-.49);
    cyl(g,concrete,u,(bed+top-.30)/2,v,.27,top-.30-bed,14);
  }
  for(const s of [-1,1]){
    const u=s*rail, knots=[0,run*.50,run,run+1.49,length/2,length-run-1.49,length-run,length-run*.50,length];
    for(let i=0;i<knots.length;i++){
      const v=knots[i],h=profile(v), wide=i===0||i===2||i===6||i===8;
      box(g,wide?faded:concrete,u,h+.419,v,wide?.28:.18,.91,wide?.26:.16);
      if(i===knots.length-1)continue;
      const next=knots[i+1],len=next-v,diff=profile(next)-h;
      const mid=(next+v)/2,y=(h+profile(next))/2;
      for(const [height,thickness,depth,shade] of [[.08,.16,.24,base],[.84,.17,.27,faded]]){
        const beam=box(g,shade,u,y+height,mid,depth,thickness,Math.hypot(len,diff));
        beam.rotation.x=-Math.atan2(diff,len);
      }
      const split=Math.ceil(len/.65);
      for(let j=0;j<split;j++){
        const p=v+len*(j+.5)/split,y=profile(p);
        w.oriented(...at(u,p),yaw,.27,len/split+.018,y+.933,y-.18);
        railTop(w,...at(u,p),yaw,.27,len/split,y+.957,label);
      }
    }
  }
  const [cx,cz]=at(0,length/2);
  w.chunks.push([bake(g),cx,cz,320]);
  w.routes.push({name:label,x,z,yaw});
  return {a,b,width,road,at,coords,length,within,profile,schematic:false,label,footDeck:true};
}

function qinRail(g,length,profile,rail) {
  // Original geometry, not a texture pasted from the user's reference.
  const gran=(ctx,W,H)=>{
    ctx.fillStyle='#a8a7a3';ctx.fillRect(0,0,W,H);
    for(let i=0;i<5600;i++){
      const u=(i*73+i*i*19)%W,v=(i*53+i*i*11)%H,k=(i*137)%255;
      ctx.fillStyle=`rgba(${k},${k},${k},.32)`;
      ctx.fillRect(u,v,i%5===0?2:1,1);
    }
  };
  const granite=canvas(256,128,gran);
  const carved=canvas(512,144,(ctx,W,H)=>{
    gran(ctx,W,H);
    ctx.strokeStyle='#827f79';ctx.lineWidth=1.85;
    ctx.strokeRect(7,7,W-14,H-14);
    for(const x of [91,256,421]){
      ctx.beginPath();
      ctx.moveTo(x-72,88);
      ctx.bezierCurveTo(x-40,32,x+37,110,x+72,55);
      ctx.stroke();
      for(let i=0;i<5;i++){
        const t=i*Math.PI*2/5,u=x+18*Math.cos(t),v=67+18*Math.sin(t);
        ctx.beginPath();ctx.ellipse(u,v,15,7,t,0,2*Math.PI);ctx.stroke();
      }
      ctx.beginPath();ctx.arc(x,67,7,0,2*Math.PI);ctx.stroke();
    }
  });
  const relief=new T.MeshLambertMaterial({map:carved,side:T.DoubleSide});
  for(const side of [-1,1]){
    for(let i=0;i<=10;i++){
      const v=i*length/10,y=profile(v),u=side*rail;
      if(i!==5){
        box(g,granite,u,y+.53,v,.30,1.06,.31);
        box(g,0xc8c6bf,u,y+1.086,v,.36,.103,.36);
      }
      if(i===10)break;
      const d=length/10,j=v+d/2,h=profile(j),r=Math.atan2(y-profile(v+d),d);
      const center=i===4||i===5;
      box(g,granite,u,h+.31,j,.21,.44,d-.27).rotation.x=r;
      box(g,0xbbb9b4,u,h+.98,j,.24,.12,d-.25).rotation.x=r;
      box(g,0xaaa8a3,u,h+.066,j,.25,.132,d-.24).rotation.x=r;
      box(g,0x756e61,u,h+.903,j,.182,.035,d-.225).rotation.x=r;
      for(let k=1;k<7;k++){
        const z=v+k*d/7;
        box(g,0xcac5b9,u,profile(z)+.716,z,.117,.401,.09);
        box(g,0x92897a,u,profile(z)+.598,z,.142,.044,.13);
      }
      if(!center){
        const plaque=group(g,u,h+.325,j,side*Math.PI*.5);
        const panel=new T.PlaneGeometry(d-.34,.37);
        put(plaque,panel,relief,0,0,.108);
        put(plaque,panel,relief,0,0,-.108).rotation.y=Math.PI;
      }
    }
    const z=length/2,y=profile(z),u=side*rail;
    box(g,granite,u,y+.34,z,.258,.50,4.50);
    for(const signSide of [-1,1]){
      const h=group(g,u+signSide*.133,y+.342,z,signSide*Math.PI*.5);
      sign(h,'琴 湖 桥',0,0,0,3.70,.42,'#e9b144',null,0,'Kaiti SC, KaiTi, STKaiti, serif');
    }
  }
}

function westWeir(w) {
  const x=qinOutlet,z=933.1,g=group(w.scene);
  g.name='琴湖桥西侧水渠 · 浅溢流';
  const pale=0x97968d, head=qinTailLevel(x), fall=head-qinLevel;
  for(const side of [-1,1]) {
    for(let i=0;i<36;i++){
      const u=x-i*1.37-1.0, h=qinTailLevel(u)+.20, v=z+side*(5.99-.0018*i);
      box(g,i%4?0x928f84:0xa19f92,u,h-.43,v,1.375,.82,.34);
      box(g,0xa09b8d,u,h,v,1.378,.14,.48);
    }
  }
  box(g,pale,x-.44,qinLevel+.16,z,.82,fall+.37,10.96);
  box(g,0xb1afa4,x-.34,head+.008,z,.82,.08,11.12);
  const ripple=canvas(768,128,(ctx,W,H)=>{
    const grad=ctx.createLinearGradient(0,0,0,H);grad.addColorStop(0,'rgba(223,239,231,.86)');
    grad.addColorStop(.55,'rgba(183,218,213,.67)');grad.addColorStop(1,'rgba(207,236,232,.33)');
    ctx.fillStyle=grad;ctx.fillRect(0,0,W,H);
    for(let i=0;i<3200;i++){
      const x=(i*53+i*i*7)%W,y=(i*67+i*i*13)%H;
      ctx.fillStyle=i%3?'rgba(233,246,242,.64)':'rgba(115,166,165,.48)';
      ctx.fillRect(x,y,1+i%2,8+i%25);
    }
  });
  const mat=new T.MeshLambertMaterial({map:ripple,side:T.DoubleSide,transparent:true,depthWrite:false});
  const m=put(g,new T.PlaneGeometry(11.02,fall),mat,x+.004,qinLevel+fall/2,z);
  m.rotation.y=Math.PI/2; m.castShadow=false;
  g.visible=true;
  w.chunks.push([g,x,z,245]);
  w.anim.push((px,pz,t)=>{if(Math.abs(px-x)<180&&Math.abs(pz-z)<180)ripple.offset.y=t*.55;});
}

function span(w, [road, a, b, width, style, schematic, name], id) {
  const [x, z] = a, length = Math.hypot(b[0]-x, b[1]-z);
  const yaw = Math.atan2(b[0]-x, b[1]-z), c = Math.cos(yaw), s = Math.sin(yaw);
  const at = (u, v) => [x + c*u + s*v, z - s*u + c*v];
  const half = width / 2, rail = half - 0.16;
  const isRoad = style === 'road', wood = style === 'wood';
  // Unlike the separate schematic bridge 16, bridge 15 now carries traffic
  // over one connected body of water. Keep the foot and swim layers distinct.
  const swimUnder = road===61 && id===15;
  const count = Math.ceil(length / (wood ? 0.56 : 1.1)), step = length / count;
  const heights = [];
  // Smooth envelope over both banks. The end samples are the actual ground
  // triangles, not an assumed lake height. The renderer uses the same knots.
  for (let i = 0; i <= count; i++) {
    const v = i * step, [px,pz] = at(0,v), lake = w.lake(px,pz);
    heights.push(Math.max(w.land(px,pz) + 0.055,
      lake === null ? -Infinity : lake + 0.6, w.land(...at(-rail,v)), w.land(...at(rail,v))));
  }
  const rise = 0.19 * step;
  for (let i = 1; i <= count; i++) heights[i] = Math.max(heights[i], heights[i-1]-rise);
  for (let i = count-1; i >= 0; i--) heights[i] = Math.max(heights[i], heights[i+1]-rise);
  const h0 = w.land(x,z) + 0.055, h1 = w.land(...b) + 0.055;
  for (let i = 0; i <= count; i++)
    heights[i] = Math.min(h0 + rise*i, h1 + rise*(count-i),
      heights[i] + (wood ? 0.4 : 0.22) * Math.sin(i * Math.PI / count));
  const profile = (v) => {
    const t = clamp(v / step, 0, count), k = Math.min(count-1, Math.floor(t));
    return heights[k] + (t-k) * (heights[k+1]-heights[k]);
  };
  const coords = (px,pz) => [(px-x)*c - (pz-z)*s, (px-x)*s + (pz-z)*c];
  const low = Math.min(x,b[0])-half-3, high = Math.max(x,b[0])+half+3;
  const front = Math.min(z,b[1])-half-3, back = Math.max(z,b[1])+half+3;
  const within = (px,pz,pad=0) => {
    if (px<low || px>high || pz<front || pz>back) return false;
    const [u,v] = coords(px,pz);
    return v>=-pad && v<=length+pad && Math.abs(u)<=half+pad;
  };
  const label = name || (schematic ? '示意桥 ' : '跨水点 ') + String(id).padStart(2,'0');
  if(style==='east-terrace')
    return qinEastFootbridge(w,{x,z,yaw,at,length,width,label,road,coords,within,a,b});
  if(style==='arch'||style==='terrace')
    return qinFootbridge(w,{x,z,yaw,at,length,width,style,label,schematic,road,coords,within,a,b});
  const g = group(w.scene,x,0,z,yaw);
  if(name)g.name=name+' · 校图定位';
  const edge = wood ? 0x784b32 : 0xe4d9bf, base = wood ? 0x513827 : 0x67777b;
  for (let i = 0; i < count; i++) {
    const mid = (i+0.5)*step, y = profile(mid), diff = heights[i+1]-heights[i];
    const slope = -Math.atan2(diff,step), run = Math.hypot(step,diff);
    const top = isRoad ? 0x5d6770 : wood ? (i%2 ? 0xa87247 : 0xb9885c) : (i%2 ? 0xbdb8aa : 0xc7c3b6);
    box(g, top, 0, y-0.115, mid, width, 0.23, run+0.012).rotation.x = slope;
    if (isRoad && i%6 < 3) box(g,0xffdd88,0,y+0.009,mid,0.12,0.016,run).rotation.x = slope;
    for (const side of [-1,1]) {
      const u = side * rail;
      box(g, base, u, y-0.14, mid, 0.31, 0.43, run+0.02).rotation.x = slope;
      if (isRoad) {
        const cur=side*(rail-(name ? .49 : .57));
        box(g,name?(i%2?0xc8c6bc:0xbdbbb0):edge,cur,y+(name ? .03 : .056),mid,.97,name ? .06 : .11,run+.01).rotation.x=slope;
      }
      for (const h of name?[]:[0.48,1.08])
        box(g,edge,u,y+h,mid,0.12,0.1,run+0.012).rotation.x = slope;
    }
  }
  for (const side of [-1,1]) {
    const u = side * rail, n = Math.ceil(length/2.05);
    for(let i=0;i<count;i++){
      const m=(i+.5)*step,lo=Math.min(heights[i],heights[i+1]),hi=Math.max(heights[i],heights[i+1]);
      const top=hi+(name?1.112:1.18);
      w.oriented(...at(u,m),yaw,.26,step+.015,top-.025,lo-.24);
      railTop(w,...at(u,m),yaw,.26,step,top,label);
    }
    for (let i = 0; i <= n; i++) {
      const v = length*i/n, y = profile(v);
      if(!name){
        if(i<n)for(let k=1;k<=3;k++){const z=v+k*length/n/4;box(g,edge,u,profile(z)+.656,z,.065,.875,.061)}
        box(g,base,u,y+0.56,v,0.19,1.19,0.19);
        box(g,edge,u,y+1.19,v,0.24,0.09,0.24);
      }
      if (i % 5 === 0 || i === n) {
        const bed = w.land(...at(u*0.8,v))-0.3;
        if (bed < y-0.24) box(g,base,u*0.8,(bed+y-0.21)/2,v,0.42,y-0.21-bed,0.55);
      }
    }
    // One short flight above each bank's side strip, clear central riding lane.
    if (!isRoad) for (const end of [0,1]) for (let i = 0; i < 4; i++) {
      const v = end ? length-(i+0.5)*0.55 : (i+0.5)*0.55;
      box(g,edge,side*(rail-0.51),profile(v)+0.037,v,0.79,0.125,0.55);
    }
  }

  if(name==='琴湖桥')qinRail(g,length,profile,rail);
  for (const end of name?[]:[0,1]) {
    const v = end ? length-1.15 : 1.15, u = end ? rail : -rail;
    const plank = group(g,u,profile(v)+0.79,v,end ? -Math.PI/2 : Math.PI/2);
    box(plank,base,0,0,0,2.8,0.52,0.16);
    sign(plank,label,0,0,0.1,2.76,0.48,'#fcebc8','#283f49',0);
  }
  const [cx,cz] = at(0,length/2);
  bake(g);
  w.chunks.push([g,cx,cz,340]);
  w.routes.push({name:label,x,z,yaw});
  return {a,b,width,road,at,coords,length,within,profile,schematic:!!schematic,label,swimUnder};
}

export function crossings(w) {
  const old = w.deck;
  taixueGeometry(w);
  const built = links.map((link,i) => span(w,link,i+4));
  w.bridges = [
    {a:[-center,start],b:[-center,end],width,road:79,
      carriageways:[-center,center].map(x=>({a:[x,start],b:[x,end],width}))},
    {a:[-401.82,684.52],b:[-373.1,684.52],width:4.9,road:81},
    {a:[151,520],b:[187,520],width:5,road:null},
    ...built,
  ];
  w.deck = (x,z,y) => {
    const v = old(x,z,y);
    if (v != null) return v;
    for (const b of built) if (b.within(x,z)) {
      const h=b.profile(b.coords(x,z)[1]);
      const wet=w.lake(x,z);
      if((!b.footDeck&&!b.swimUnder) || wet==null || y==null || y>=wet+.25) return h;
    }
    return null;
  };
  w.bridgeClearance = (x,z) => taixue.area(x,z,2.8) || built.some(b=>b.within(x,z,2.8)) || old(x,z) != null;
  artsFord(w);stoneBanks(w);
  qinSquare(w);
  qinWaterJets(w);
  westWeir(w);
  // Confirmed names are registered separately from still-unknown bridges.
  const g = group(w.scene, -21.5,w.land(-21.5,228),228);
  for (const s of [-1,1]) box(g,0x364b51,s*1.48,1.29,0,0.09,2.58,0.1);
  box(g,0x354e4e,0,1.65,0,4.5,2.23,0.18);
  for (const [i,title] of ['开元桥梁导览  /  太学桥 ↑','琴湖桥 · 致远楼东南（车行）','望月桥 · 步行','琴湖东侧小桥 · 步行','示意桥与浅色水面非实测'].entries())
    sign(g,title,0,2.48-i*0.41,-0.1,4.42,0.36,i ? '#fff7d7':'#f7cf72','#354e4e');
  bake(g);
  w.block(-21.5,228,4.5,0.18);
  w.chunks.push([g,-21.5,228,155]);
  w.routes.push({name:'桥梁导览 · 太学桥、琴湖桥',x:-21.5,z:224});
}

// Two low radial sprays are visible in the 2024 Henan Daily photo labelled
// 琴湖 (HAUST news 97672). Placement and reach are game estimates from that
// view, not surveyed fixture coordinates. Pure rendering, no deck/collider.
export const qinJetSites=[[-421,950],[-391,955]];
function qinWaterJets(w) {
  const rays=24, grains=9, reach=3.8;
  const mist=new T.PointsMaterial({color:0xd8f3ef,size:.16,transparent:true,opacity:.72,
    depthWrite:false,sizeAttenuation:true});
  for (const [n,[x,z]] of qinJetSites.entries()) {
    const y=w.lake(x,z);
    if(y==null||!Number.isFinite(y)||Math.abs(y-qinLevel)>.05) continue;
    const g=group(w.scene,x,y+.038,z);
    g.name='琴湖 · 低喷泉 '+(n+1)+'（位置示意）';
    const geometry=new T.BufferGeometry();
    const cloud=new Float32Array(rays*grains*3);
    const positions=new T.BufferAttribute(cloud,3).setUsage(T.DynamicDrawUsage);
    geometry.setAttribute('position',positions);
    geometry.boundingSphere=new T.Sphere(new T.Vector3(0,.72,0),reach+.7);
    const drops=new T.Points(geometry,mist);
    drops.renderOrder=4;
    g.add(drops);
    const rings=[];
    for(let i=0;i<3;i++){
      const ringGeo=new T.BufferGeometry().setFromPoints(Array.from({length:52},(_,k)=>{
        const a=k*Math.PI/26, r=1+.017*Math.sin(5*a)+.010*Math.cos(9*a+n);
        return new T.Vector3(r*Math.cos(a),0,r*Math.sin(a));
      }));
      const line=new T.LineLoop(ringGeo,new T.LineBasicMaterial({color:0xccede7,
        opacity:.32,transparent:true,depthWrite:false}));
      line.position.y=.012+i*.004;
      line.renderOrder=4;
      rings.push(line);
      g.add(line);
    }
    const rayDirs=Array.from({length:rays},(_,i)=>{
      const a=2*Math.PI*i/rays+(n*.16);
      return [Math.cos(a),Math.sin(a),i%2?.77:1];
    });
    const animate=t=>{
      let at=0;
      for(let i=0;i<rays;i++)for(let k=0;k<grains;k++){
        const f=(t*.79+k/grains+i*.241+n*.31)%1;
        const [c,s,factor]=rayDirs[i],r=.12+reach*factor*f;
        cloud[at++]=c*r;
        cloud[at++]=.015+4*(.88+(i%2)*.28)*f*(1-f);
        cloud[at++]=s*r;
      }
      positions.needsUpdate=true;
      rings.forEach((line,i)=>{
        const phase=(t*.48+i/3+n*.23)%1;
        line.scale.setScalar(2.45+phase*1.65);
        line.material.opacity=.28*(1-phase)**1.3;
      });
    };
    animate(0);
    w.chunks.push([g,x,z,350]);
    w.anim.push((px,pz,t)=>{if(Math.abs(px-x)<350&&Math.abs(pz-z)<350)animate(t);});
  }
}

// Music Square is the tiled half-circle seen from the southern bank. Low
// sloped last rows and open edge match the supplied south-bank view.
function qinSquare(w) {
  const x=-215,z=1026,a=19.5,b=15.6,g=group(w.scene);
  g.name='琴湖音乐广场 · 南岸半圆';
  const color=canvas(512,512,(c,q,h)=>{
    c.fillStyle='#cec7b6'; c.fillRect(0,0,q,h);
    for(let i=0;i<16;i++)for(let j=0;j<16;j++){
      const k=190+(i*31+j*17+i*j*11)%35;
      c.fillStyle=`rgb(${k},${k-7},${k-18})`;
      c.fillRect(i*32+1,j*32+1,30,30);
    }
    c.fillStyle='#9c9686';
    for(let i=0;i<16;i+=4){c.fillRect(i*32,0,3,h);c.fillRect(0,i*32,q,3);}
  });
  const pts=[],uv=[],faces=[],nr=25,nc=40;
  for(let i=0;i<=nr;i++)for(let j=0;j<=nc;j++){
    const v=i/nr,u=2*j/nc-1,X=x+u*a*Math.sqrt(1-v*v),Z=z-b*v;
    const y=w.land(X,Z)+.12;
    pts.push(X,y,Z);uv.push((X-x+a)/(2*a),v);
    if(i&&j){const k=i*(nc+1)+j;faces.push(k-nc-2,k-nc-1,k,k-nc-2,k,k-1);}
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setIndex(faces);geo.computeVertexNormals();
  const mesh=put(g,geo,new T.MeshLambertMaterial({map:color,side:T.DoubleSide}),0,0,0);
  mesh.castShadow=false;
  w.chunks.push([g,x,z,345]);
  w.routes.push({name:'琴湖音乐广场 · 南岸',x,z:z-3});
}

// Scene fit between roads 24 and 280 NW of Arts 1. The route is from a
// campus walker, not a survey of the individual blocks or their dimensions.
function artsFord(w){
  const x=-330,north=230,south=263,level=w.lake(x,249);
  if(level==null)return;
  const path=(a,b,pad=0)=>Math.abs(a-x)<1.02+pad&&b>=north-pad&&b<=south+pad;
  const deck=w.deck,clear=w.bridgeClearance;
  const height=z=>Math.max(level+.4,w.land(x,z)+.065);
  w.deck=(a,b,y)=>path(a,b)?height(b):deck(a,b,y);
  w.bridgeClearance=(a,b)=>path(a,b,2)||clear(a,b);
  const g=group(w.scene,x,0,249);
  g.name='文科一号楼 · 北岸汀步';
  for(let j=north;j<south;j++){
    const z=j+.5,h=height(z),river=z>=243&&z<=255;
    const slab=group(g,.025*Math.sin(j),h,z-249);
    slab.rotation.x=Math.atan(height(j)-height(j+1));
    const depth=river?.87:.978;
    box(slab,[0xaeaa99,0xbeb7a6,0xa4a497,0xb6b4aa][j%4],0,-.089,0,2.13,.178,depth);
    box(slab,0x7f8075,0,-.206,0,2.06,.074,depth-.04);
    if(river){
      for(const side of [-1,1]){
        box(slab,0x686b5f,side*.63,-.513,0,.52,.56,.57);
        box(slab,0x485549,side*.63,-.421,0,.54,.104,.6);
      }
    }
    for(const side of [-1,1]){
      box(slab,0xc9c4b4,0,-.008,side*(depth/2-.009),2.115,.017,.023).rotation.x=side*.48;
    }
  }
  bake(g);
}

// Split long shorelines into cullable batches. Keep bridge mouths open.
function stoneBanks(w){
  const tiles=new Map(),pose=new T.Object3D(),tint=new T.Color();
  let seed=907;
  const rand=()=>((seed=1664525*seed+1013904223>>>0)/4294967296);
  for(const {pts,holes=[]} of w.waters)for(const line of [pts,...(holes||[])]){
    for(let i=0;i<line.length;i++){
      const [x,z]=line[i],[u,v]=line[(i+1)%line.length],dx=u-x,dz=v-z;
      const len=Math.hypot(dx,dz),n=Math.ceil(len/1.22);
      for(let j=0;j<n;j++){
        const f=(j+.5)/n,a=x+dx*f,b=z+dz*f;
        if(w.bridgeClearance(a,b))continue;
        const nx=dz/len,nz=-dx/len,l=w.lake(a+nx,b+nz),r=w.lake(a-nx,b-nz);
        if((l==null)===(r==null))continue;
        const key=Math.floor(a/96)+64*Math.floor(b/96);
        if(!tiles.has(key))tiles.set(key,[]);
        tiles.get(key).push([a,b,l??r,len/n,-Math.atan2(dz,dx)]);
      }
    }
  }
  const geo=new T.DodecahedronGeometry(1,0);
  const mat=new T.MeshLambertMaterial();
  for(const stones of tiles.values()){
    const mesh=new T.InstancedMesh(geo,mat,stones.length*2);
    mesh.name='驳岸 · 水线石与压顶石';
    mesh.receiveShadow=true;
    let i=0;
    for(const [a,b,y,width,yaw] of stones){
      w.oriented(a,b,yaw,width*1.28,.78,y+.326,y-.43);
      const tilt=rand()*.23-.115;
      for(const top of [false,true]){
        pose.position.set(a,y+(top?.18:-.11),b);
        pose.rotation.set(tilt,yaw,tilt*.45,'YXZ');
        pose.scale.set(width*(.69+rand()*.12),top?.13+rand()*.068:.379,top?.41:.49);
        pose.updateMatrix();mesh.setMatrixAt(i,pose.matrix);
        mesh.setColorAt(i++,tint.setHex(top?0xb1ab99:0x65695e).multiplyScalar(.69+.37*rand()));
      }
    }
    w.scene.add(mesh);
  }
}
