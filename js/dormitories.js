import { box, group, sign, glaze, tile, cyl } from './kit.js';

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

export function dormProfile(n) {
  const area=n.slice(0,2),i=Number(n.match(/\d+/)?.[0]||1),p=palettes[area]||palettes.嘉园;
  const verified=area==='嘉园'&&i>=17&&i<=19;
  const layout=verified?'paired':area==='乾园'?'bunks':area==='菁园'?'lofts':i%3===1?'bunks':'lofts';
  return {...p,area,i,layout,verified,accent:p.accent[(i-1)%3],skin:p.brick[(i+1)%3],
    flip:i%2===0,curtain:sheets[(i+2)%sheets.length],finishes:(i*7)%11};
}

// Open structural window slots at the actual dorm floor levels. Collisions
// already match the perimeter segments; these slots are visual only, not holes.
export function dormWindows(g,q,b) {
  const {a,b:h,y}=q,o=q.dormStyle,L=q.lifts?.[0];
  if(!L)return;
  for(let i=1;i<L.levels.length;i++){
    const f=L.levels[i]-y, next=L.levels[i+1]-y || b.h;
    const pitch=next-f,wins=Math.max(3,Math.min(19,Math.round(2*a/(o.area==='乾园'?5.35:o.area==='菁园'?5.08:5.8))));
    const span=2*a/wins, sill=Math.min(.76,pitch*.31),head=Math.min(.5,pitch*.21);
    const frameY=pitch-sill-head;
    for(const s of [-1,1]){
      const v=s*h,d=.154;
      box(g,o.skin,0,f+sill*.5,v,2*a,sill,d);
      box(g,o.skin,0,next-head*.5,v,2*a,head,d);
      box(g,i%2?o.accent:0xcbbba7,0,f+.06,v+s*.077,2*a+.21,.13,.2);
      for(let j=0;j<wins;j++){
        const c=-a+(j+.5)*span;
        const gap=(o.finishes%3)*.13;
        const fit=Math.min(span*.65+gap,3.82),bar=(span-fit)/2;
        for(const k of [-1,1])box(g,o.skin,c+k*(fit/2+bar/2),f+sill+frameY*.5,v,bar,frameY,d);
        glaze(g,c,f+sill+frameY/2,v,fit,frameY,d,{frame:o.steel,bar:.049,divisions:o.finishes%2?2:3});
        if((j+o.i)%4===0)box(g,o.curtain,c+(o.flip?-.61:.61),f+sill+frameY*.53,v-s*.225,.46,frameY*.79,.06);
      }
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
  sign(room,label+' · 游戏示意',doorX,2.32,-dep-.105,opening*1.9,.31,'#fff6d9','#496356');
  sign(room,o.verified?'家具类型据校方采购 · 间数及朝向待核':'家具组合仅为样板 · 本栋实况待核',
    0,3.18,dep-.19,5.28,.39,'#fff2d8',o.text,Math.PI);
  tile(room,0xd4c5a9,0,.031,0,2*half-.21,2*dep-.157,3.5);
  tile(room,o.accent,doorX,.035,-dep+1.17,1.7,.87,2.4);
  for(const t of [-1.8,1.78])box(room,lamp,0,3.53,t,2.37,.08,.216);
  box(room,0xe4e7de,-3.21,3.12,dep-.54,1.53,.36,.43);
  box(room,0x899da0,-3.21,3.07,dep-.771,1.4,.097,.025);
  // Bedroom furniture: the silhouettes and circulation are different for the
  // two bed families. Colliders cover each piece, not the shared central aisle.
  function desk(s,U,V,shared=false) {
    const W=shared?1.54:1.04,D=shared?1.52:1.66;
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
  for(const s of [-1,1]){
    const U=s*3.16;
    if(o.layout==='bunks') {
      bed(s,U,o.flip?1.67:1.43,true);
      desk(s,s*2.79,-1.13,true);
      wardrobe(s,U,o.flip?-.12:3.22);
    } else {
      for(const V of [-1.43,1.36]) {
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
      wardrobe(s,3.25*s,3.05);
    }
  }
  const sample={x:cx,z:cz,y,a:half,b:dep,door:{x:cx+doorX,z:cz-dep,half:opening},window:{x:cx,z:cz+dep},layout:o.layout,label,shapes};
  q.sampleDorm=sample;
  (w.dormSamples??=[]).push({q,...sample});
  // Main building entries never move; add a descriptive point outside the sample.
  w.routes.push({name:q.n+' · '+label+'样板',x:sample.door.x,y,z:sample.door.z-.65,yaw:0});
}
