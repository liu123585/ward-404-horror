import { T, canvas, box, group, sign, glaze, tile, cyl } from './kit.js';

// Procurement supports the set type at those newer blocks, not room assignment
// on older floors. These profiles are game design, not a residence inventory.
const palettes={
  嘉园:{brick:[0xad7867,0xb2806a,0xa87560],accent:[0x497285,0x718879,0x785965],oak:0xc49b70,steel:0x52686d,text:'#476574'},
  菁园:{brick:[0xb37f64,0xa86c55,0xaf765c],accent:[0x497978,0x726d91,0x7b876a],oak:0xc39a70,steel:0x596669,text:'#435f61'},
  乾园:{brick:[0xbb8a72,0xb88b71,0xad8068],accent:[0x6d7d86,0x4f757f,0x8d675b],oak:0xb4845c,steel:0x4e6573,text:'#2c5866'},
};
const cream=0xece4d4, pillow=0xf2efdf, dark=0x394c53, warm=0x9b7759;
const sheets=[0x7095a3,0xb1ad79,0x9d8392,0x7d9988,0xbda294,0x719492,0x7b86a8,0xb09971];
const lamp=0xfbf1cb;

// Three named 2017 group aerials in the student-media feature below.
// The photos support the palette, recess and structural rhythm of each group;
// they do not resolve individual dorm numbers, elevations, or window counts.
// https://www.sohu.com/a/167293038_706019 (photos in sections 9, 10, 11)
const observedDormFacade={
  嘉园:{wall:0xd0cbbd,trim:0xe2dfd3,shade:0x948b7c,rail:0x726e64,
    spacing:5.6,width:.66,pier:.31,recess:.16,groupby:1,division:2},
  菁园:{wall:0xc7bca5,trim:0xd9cdb7,shade:0xa59985,rail:0x716f65,
    spacing:4.8,width:.66,pier:.36,recess:.19,groupby:2,division:2},
  乾园:{wall:0xd0c9bc,trim:0xe0dbcc,shade:0x987c6b,rail:0x514f4d,
    spacing:5.35,width:.71,pier:.23,recess:.14,groupby:2,division:3},
};

// The labelled 2025 student photo distinguishes block 12 from its neighbours.
// Only copy visible exterior cues; exact floor/side alignment stays an estimate.
const jing12Facade={wall:0xbcb9ac,trim:0xc9c5b7,shade:0x737978,rail:0x475b57,
  spacing:5.4,width:.73,pier:.36,recess:.34,groupby:2,division:2,balcony:true};

// Student-maintained floor inventory: a lead for sample furniture and bathrooms,
// never a verified assignment for every room on a floor.
const residenceGuide={
  嘉园:{1:'6L',2:'6B',3:'4L',4:'4L',5:'6L',6:'6B',7:'6B',8:'6B',9:'6B',10:'4L',11:'4L',12:'4L'},
  菁园:{1:'6B',2:'6B',3:'4L',4:'6B',5:'6L',6:'4L',7:'6B',8:'6B',9:'6B',10:'4L',11:'4L',12:'6L',13:'6L',14:'6L'},
};
export function dormProfile(n) {
  const area=n.slice(0,2),i=Number(n.match(/\d+/)?.[0]||1),p=palettes[area]||palettes.嘉园;
  const newJing=area==='菁园'&&[15,16].includes(i),newJia=area==='嘉园'&&i>=17&&i<=19;
  const verified=newJing||newJia;
  const ref=area==='乾园'?'6B':residenceGuide[area]?.[i];
  const guests=verified?4:ref?Number(ref[0]):null;
  // 嘉园17–19施工资格预审（建设规模）明确每间配卫浴。
  // https://cwyzcglb.haust.edu.cn/info/1441/25061.htm
  const bathroom=newJia?true:newJing||!ref?null:ref==='6B'||ref==='4L';
  const layout=verified?'paired':ref==='6B'?'bunks':'lofts';
  // Later buildings use a denser window rhythm as a game approximation.
  const exterior=newJia ? {...observedDormFacade.嘉园,spacing:4.35,recess:.24,division:3,groupby:2} : area==='菁园'&&i===12 ? jing12Facade : (observedDormFacade[area]??null);
  return {...p,area,i,layout,verified,guests,bathroom,shower:newJia,source:verified?'procurement':ref?'student-guide':'pending',exterior,accent:p.accent[(i-1)%3],
    skin:exterior?.wall??p.brick[(i+1)%3],flip:i%2===0,curtain:sheets[(i+2)%sheets.length],finishes:(i*7)%11};
}

// Repeat in metres, including across the short piers between window bays.
const finishes=new Map();
function paintedWall(g,tone,x,y,z,w,h,d){
  if(!finishes.has(tone)){
    const map=canvas(384,384,(ctx,W,H)=>{
      let seed=Number(tone);
      const noise=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
      const data=ctx.createImageData(W,H);
      for(let i=0;i<data.data.length;i+=4){
        const value=237+Math.round(16*(noise()+noise()-1));
        data.data.set([value,value,value,255],i);
      }
      ctx.putImageData(data,0,0);
      for(let j=0;j<4;j++){
        for(let k=0;k<2;k++){
          ctx.fillStyle='rgba(63,52,39,'+noise()*.043+')';
          ctx.fillRect(k*W/2,j*H/4,W/2,H/4);
        }
        ctx.fillStyle='#44392f42';ctx.fillRect(0,j*H/4,W,1.5);
        ctx.fillStyle='#ffffffa0';ctx.fillRect(0,j*H/4+1.5,W,1);
      }
      ctx.fillStyle='#433a302b';
      for(let k=0;k<2;k++)ctx.fillRect(k*W/2,0,1,H);
    });
    finishes.set(tone,new T.MeshLambertMaterial({map,color:tone}));
  }
  const m=box(g,finishes.get(tone),x,y,z,w,h,d);
  const geo=m.geometry=m.geometry.clone(),{position:p,uv,normal}=geo.attributes;
  for(let i=0;i<p.count;i++){
    const a=x+p.getX(i)*w,b=y+p.getY(i)*h,c=z+p.getZ(i)*d;
    uv.setXY(i,(normal.getX(i)?c:a)/3.2,(normal.getY(i)?c:b)/3.2);
  }
}

// Open structural window slots at the actual dorm floor levels. Collisions
// already match the perimeter segments; these slots are visual only, not holes.
export function dormWindows(g,q,b) {
  const {a,b:h,y}=q,o=q.dormStyle,L=q.lifts?.[0];
  if(!L)return;
  for(let i=1;i<L.levels.length;i++){
    const f=L.levels[i]-y, next=L.levels[i+1]-y || b.h;
    const facade=o.exterior;
    const spacing=facade?.spacing??(o.area==='乾园'?5.35:o.area==='菁园'?5.08:5.8);
    const pitch=next-f,wins=Math.max(3,Math.min(19,Math.round(2*a/spacing)));
    const span=2*a/wins,sill=Math.min(.76,pitch*.31),head=Math.min(.5,pitch*.21);
    const frameY=pitch-sill-head, winY=f+sill+frameY/2;
    for(const s of [-1,1]){
      if(q.n==='嘉园2号楼'&&s===1)continue;
      const v=s*h,d=.154;
      const masonry=facade?.trim??(i%2?o.accent:0xcbbba7);
      paintedWall(g,o.skin,0,f+sill*.5,v,2*a,sill,d);
      paintedWall(g,o.skin,0,next-head*.5,v,2*a,head,d);
      box(g,masonry,0,f+.06,v+s*.077,2*a+.21,.13,.2);
      if(facade) {
        // Keep roof, doors and collision volumes unchanged. Small outer
        // reveals throw readable shadows from the player view.
        box(g,facade.shade,0,next-head*.64,v+s*.079,2*a-.11,.052,.078);
        for(const t of [-1,1])box(g,facade.trim,t*(a-.22),f+pitch*.5,v+s*.095,.42,pitch-.025,.275);
        if(facade.balcony){
          box(g,facade.trim,0,f-.038,v+s*.15,2*a+.30,.235,.66);
          box(g,facade.shade,0,next-.32,v+s*.205,2*a-.05,i===L.levels.length-2?.55:.19,.30);
          const edge=v+s*.435, guardHeight=Math.min(.84,pitch*.25);
          for(const t of [.25,.53,.82]) box(g,facade.rail,0,f+t*guardHeight,edge,2*a-.4,.036,.044);
        }
      }
      for(let j=0;j<wins;j++){
        const c=-a+(j+.5)*span;
        const gap=(o.finishes%3)*.13;
        const fit=Math.min(span*(facade?.width??.65)+gap,3.82),bar=(span-fit)/2;
        for(const k of [-1,1])paintedWall(g,o.skin,c+k*(fit/2+bar/2),winY,v,bar,frameY,d);
        glaze(g,c,winY,v-s*(facade?.recess??0),fit,frameY,d,
          {room:true,frame:facade?.rail??o.steel,bar:facade ? .065 : .049,divisions:facade?.division??(o.finishes%2?2:3)});
        if(facade){
          if(facade.balcony) for(const k of [-1,0,1]) {
            const x=c+k*fit/3;
            box(g,facade.rail,x,f+.43,v+s*.432,.043,.86,.055);
          }
          const pier=Math.min(facade.pier,bar*.7),depth=facade.recess+.145;
          for(const k of [-1,1])box(g,facade.trim,c+k*(fit/2+pier*.5),winY,v-s*(facade.recess-.05)/2,pier,frameY,depth);
          box(g,facade.trim,c,winY-frameY/2+.025,v-s*.015,fit,.072,2*facade.recess+.23);
          if(j>0&&j%facade.groupby===0)
            box(g,facade.trim,c-span/2,f+pitch*.5,v+s*.085,Math.min(.19,bar*.6),pitch-.026,.275);
          if(o.area==='乾园')
            box(g,facade.shade,c,f+sill*.49,v+s*.083,Math.min(fit*1.08,span*.86),sill*.64,.056);
        }
        if((j+o.i)%4===0)box(g,o.curtain,c+(o.flip?-.61:.61),f+sill+frameY*.53,v-s*.225,.46,frameY*.79,.06);
      }
    }
  }
  if(o.exterior===jing12Facade){
    const top=b.h, c=jing12Facade;
    for(const s of [-1,1]){
      for(let i=1;i<L.levels.length;i++){
        const floor=L.levels[i]-y, pitch=(L.levels[i+1]??(y+top))-L.levels[i];
        if(pitch<=.8)continue;
        const yy=floor+pitch*.51, w=Math.min(1.14,h*.27), hh=pitch*.56, x=s*(a+.104);
        box(g,c.shade,x,floor+.042,0,.044,.084,2*h);
        box(g,c.shade,x+s*.052,yy,0,.14,hh+.14,w+.14);
        glaze(g,x+s*.14,yy,0,.06,hh,w,{frame:c.trim,bar:.065,divisions:2});
        box(g,c.trim,x+s*.16,yy-hh*.5-.035,0,.23,.105,w+.15);
      }
      box(g,c.rail,0,top+.52,s*(h+.27),2*a+.27,.052,.035);
      for(let j=-a+.16;j<a;j+=.55)box(g,c.rail,j,top+.374,s*(h+.27),.036,.31,.044);
    }
  }

}

export function furnishedDorm(w,q,g) {
  const o=q.dormStyle,{x,z,y,a,b}=q,half=4.27,dep=Math.min(4.17,b-.81);
  const preferred=o.flip?1:-1;
  const options=[preferred*11.2,-preferred*11.2,preferred*(a-8.1),-preferred*(a-8.1)]
    .filter(u=>Math.abs(u)+half+.55<a);
  const u=options.find(u=>{
    if(q.retailDoors?.some(s=>Math.abs(u-s.at)<half+2.55))return false;
    return !q.lifts?.some(l=>Math.abs(x+u-l.x)<half+l.a+.63&&Math.abs(z-l.z)<dep+l.depth+.63);
  })??options.find(u=>!q.lifts?.some(l=>Math.abs(x+u-l.x)<half+l.a+.6))??-11;
  const v=0, cx=x+u,cz=z+v, room=group(g,u,0,v);
  const shapes=[];
  const floorHeight=Math.min(3.76,q.lifts[0]?.levels[1]-y-.054||3.76);
  const solid=(part,u,h,v,wid,hi,deep,mat)=>{
    box(room,mat,u,h,v,wid,hi,deep);
    w.block(cx+u,cz+v,wid,deep,y+Math.min(floorHeight,Math.max(.49,h+hi*.5)),y-.06);
    shapes.push({part,x:cx+u,z:cz+v,a:wid/2,b:deep/2});
  };
  // Different sample entrances and textiles, with the same open public corridor.
  const opening=o.layout==='bunks'?1.04:o.verified?1.28:1.16;
  const doorX=(o.flip ? .37:-.37)+((o.i%3)-1)*.08;
  const wall=0xe2dbcb;
  for(const side of [-1,1]) {
    solid('隔墙',half*side,floorHeight*.5,0,.145,floorHeight,2*dep,wall);
    const from=side<0?-half:doorX+opening, to=side<0?doorX-opening:half;
    solid('门边隔墙',(from+to)*.5,floorHeight*.5,-dep,to-from,floorHeight,.15,wall);
    box(room,o.accent,side*(half-.085),.19,0,.045,.3,2*dep-.13);
    box(room,o.steel,doorX+side*(opening+.037),1.38,-dep,.073,2.76,.214);
  }
  box(room,wall,doorX,3.16,-dep,opening*2+.21,.96,.18);
  box(room,o.steel,doorX,2.76,-dep,opening*2,.065,.19);
  glaze(room,0,2.23,dep,2*half,2.72,.12,{frame:o.steel,bar:.086,divisions:4});
  solid('窗下墙',0,.41,dep,2*half,.82,.15,wall);
  w.block(cx,cz+dep,2*half,.13,y+floorHeight,y-.065);
  shapes.push({part:'走廊观察窗',x:cx,z:cz+dep,a:half,b:.065});
  for(const s of [-1,1]){
    box(room,o.curtain,s*(half-.64),2.28,dep-.165,1.14,2.45,.055);
    for(let j=0;j<6;j++)box(room,0xc5bdab,s*(half-.15-j*.16),2.29,dep-.204,.037,2.4,.038);
  }
  box(room,wall,0,3.62,dep-.3,2*half-.4,.16,.62);
  sign(room,q.n+' · 样板寝室',doorX,3.29,-dep-.108,4.07,.52,'#fff2d2',o.text);
  const label={paired:'步梯式上床下桌',lofts:'上床下桌',bunks:'上下铺 · 独立书桌'}[o.layout];
  const people=o.guests?o.guests+'人间':null;
  const bath=o.bathroom===null?null:o.bathroom?(o.shower?'独卫 · 淋浴':'有独卫'):'无独卫';
  sign(room,[people,label].filter(Boolean).join(' · '),doorX,2.32,-dep-.105,opening*1.9,.31,'#fff6d9','#496356');
  const roomInfo=[bath,o.verified?'据校方资料':o.source==='student-guide'?'学生指南参考':null].filter(Boolean).join(' · ');
  if(roomInfo) sign(room,roomInfo,0,3.18,dep-.19,5.28,.39,'#fff2d8',o.text,Math.PI);
  tile(room,0xd4c5a9,0,.031,0,2*half-.21,2*dep-.157,3.5);
  tile(room,o.accent,doorX,.035,-dep+1.17,1.7,.87,2.4);
  for(const t of [-1.8,1.78])box(room,lamp,0,3.53,t,2.37,.08,.216);
  box(room,0xe4e7de,-3.21,3.12,dep-.54,1.53,.36,.43);
  box(room,0x899da0,-3.21,3.07,dep-.771,1.4,.097,.025);
  // Bedroom furniture: the silhouettes and circulation are different for the
  // two bed families. Colliders cover each piece, not the shared central aisle.
  function desk(s,U,V,shared=false) {
    const W=shared?1.35:1.04,D=shared?1.01:1.66;
    solid('书桌',U-.03*s,.76,V,W,.087,D,o.oak);
    for(const m of [-1,1])box(room,o.steel,U+.33*m,.398,V+.63*m,.069,.77,.08);
    box(room,wall,U+s*.22,.868,V+.38,.37,.085,.36);
    box(room,o.accent,U+s*.22,.87,V+.34,.34,.053,.33);
    box(room,dark,U+s*.3,1.13,V-.42,.055,.59,.7);
    box(room,0x688eac,U+s*.258,1.194,V-.42,.018,.44,.59);
    for(const j of [0,1,2])box(room,[0x7e9690,0xd4bc98,0x98736a][j],U+s*.34,1.3+j*.038,V+.55,.24,.035,.25);
    const chair=U-.91*s,Z=V-.16+(o.flip ? .21:-.19);
    solid('椅子',chair,.48,Z,.49,.09,.526,o.accent);
    box(room,o.steel,chair-.221*s,.76,Z,.072,.597,.5);
    for(const j of [-1,1])for(const k of [-1,1])box(room,o.steel,chair+.194*j,.24,Z+.185*k,.047,.472,.046);
  }
  function wardrobe(s,U,V) {
    solid('衣柜',U,1.14,V,.91,2.28,.81,o.oak);
    for(const j of [-1,1]){
      box(room,warm,U-.47*s,1.14,V+.204*j,.055,2.13,.379);
      box(room,o.steel,U-.51*s,1.1,V+.052*j,.071,.209,.032);
    }
    box(room,pillow,U-.49*s,1.87,V-.25,.022,.104,.198);
  }
  function bed(s,U,V,bunk=false,loftStairs=false) {
    const plus=((o.i+Math.round(V*2))%sheets.length+sheets.length)%sheets.length;
    for(const y of bunk?[.51,1.84]:[1.81]){
      solid('床架',U,y,V,1.31,.14,2.32,o.steel);
      box(room,pillow,U,y+.119,V,1.265,.125,2.214);
      box(room,sheets[plus],U,y+.192,V-.09,1.29,.137,1.72);
      box(room,pillow,U,y+.25,V+.81,1.077,.163,.386);
      if(y>1){
        box(room,o.steel,U-.652*s,y+.495,V+.22,.055,.069,1.8);
        for(let k=0;k<5;k++)box(room,o.steel,U-.649*s,y+.24,V-.65+k*.434,.04,.455,.049);
      }
    }
    for(const s2 of [-1,1])for(const z2 of [-1,1])box(room,o.steel,U+s2*.623,1.13,V+1.12*z2,.076,2.26,.074);
    if(!loftStairs){
      const ladder=U-.72*s, stair=V-.83;
      solid('床梯',ladder,.92,stair,.23,1.84,.45,o.steel);
      for(let i=0;i<6;i++) box(room,0xa6b8b8,ladder,.18+i*.264,stair,.241,.043,.53);
    }
  }
  const rear=dep-.12, ensuite=o.bathroom===true&&dep>=3.72;
  if(ensuite){
    const X=-2.28,fa=rear-1.76;
    solid('独卫前墙',(X-half)/2,1.30,fa,X+half,2.6,.12,wall);
    solid('独卫外墙',X,1.30,fa+.18,.11,2.6,.36,wall);
    solid('独卫外墙',X,1.30,rear-.21,.11,2.6,.42,wall);
    box(room,wall,X,2.36,fa+.86,.11,.48,1.03);
    box(room,0xc6d7cf,-3.23,1.29,rear,1.90,2.58,.11);
    tile(room,0xaac2b7,-3.24,.043,fa+.87,1.83,1.71);
    solid('洗手盆',-3.73,.71,fa+.48,.68,.29,.49,0xe6ebe5);
    box(room,0x8b9f9a,-3.88,1.36,fa+.19,.50,.63,.025);
    solid('坐便器',-3.73,.44,rear-.37,.52,.64,.64,0xeff1e8);
    box(room,0xf1f0e7,-3.73,.60,rear-.59,.50,.36,.16);
    if(o.shower){
      const u=-2.77, v=rear-.27, chrome=0x6d8082;
      // Wall-mounted hardware stays clear of the entrance and main aisle.
      box(room,0xdce9e5,u,1.28,rear-.065,.72,2.40,.03);
      box(room,chrome,u,1.68,rear-.11,.028,.99,.029);
      box(room,chrome,u,2.14,v+.09,.032,.032,.26);
      cyl(room,chrome,u,2.115,v-.045,.103,.038,18);
      cyl(room,0xd0d7d8,u,2.09,v-.045,.091,.016,18);
      box(room,chrome,u,1.16,rear-.092,.25,.066,.09);
      cyl(room,chrome,u,.052,v-.18,.074,.016,16);
    }
    sign(room,o.shower?'独卫 · 淋浴':'独立卫生间',X+.059,2.24,fa+.89,.88,.24,'#f9f6ed',o.text,Math.PI/2);
  }
  for(const s of [-1,1]){
    const U=s*3.16;
    if(o.layout==='bunks') {
      const pos=s<0?[-2.25,.34]:[-1.87];
      for(const V of pos)bed(s,U,V,true);
      if(s>0) {
        for(const V of [.46,1.52,2.61])desk(s,s*3.17,V,true);
        if(!ensuite)wardrobe(-1,-3.21,rear-.52);
      }
    } else {
      const pos=o.guests===6?[-2.42,0,2.42]:ensuite&&s<0?[-2.35,.07]:[-1.43,1.36];
      for(const V of pos) {
        bed(s,U,V,false,o.verified);
        desk(s,U,V-.02);
      }
      if(o.verified) {
        for(let i=0;i<4;i++){
          const H=.386*(i+1),addr=s*(1.96+i*.245);
          solid('共用步梯抽屉',addr,H*.5,-.024,.26,H,.62,o.oak);
          box(room,o.steel,addr,H*.55,-.345,.2,.04,.028);
        }
      }
      if(o.guests!==6&&(!ensuite||s>0))wardrobe(s,3.25*s,3.05);
    }
  }
  const sample={x:cx,z:cz,y,a:half,b:dep,door:{x:cx+doorX,z:cz-dep,half:opening},window:{x:cx,z:cz+dep},layout:o.layout,label,guests:o.guests,bathroom:ensuite?true:o.bathroom===false?false:null,shapes};
  q.sampleDorm=sample;
  (w.dormSamples??=[]).push({q,...sample});
  // Main building entries never move; add a descriptive point outside the sample.
  w.routes.push({name:q.n+' · '+[people,label,o.shower?'独卫淋浴':null,'样板'].filter(Boolean).join(' '),x:sample.door.x,y,z:sample.door.z-.65,yaw:0});
}
