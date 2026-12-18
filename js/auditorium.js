import { T, box, sign, group, bake, instances, clamp } from './kit.js';

// Layout follows the user's description. Dimensions, row totals and floor
// heights are game estimates, not a measured seating chart.
export function auditorium(w, g, site, y) {
  const {at, local, x, z, yaw, radius, door}=site;
  const lobbyEnd=-21, rear=-20.3, rowDepth=1.40, rows=19, fall=.24;
  const last=rear+rows*rowDepth, limit=20.35, stageBack=21.1, stageFront=12.1;
  const mezz={start:-11.8,n:7,d:1.50,top:2.95,fall:.145,half:20.3};
  mezz.end=mezz.start+mezz.n*mezz.d;
  const stair={start:-21.65,end:-15.65,from:17.15,to:20.12,n:14};
  const deckFront=mezz.top-(mezz.n-1)*mezz.fall, lowest=.024-rows*fall, stage=lowest+.64;
  const wallWood=0x644038, dark=0x34272a, burgundy=0x702938, tread=0x9b7665;
  const concrete=0xc4b6aa, black=0x28343d, lamp=0xffebc8, trim=0xc6a784;
  const seats=[], byRow=new Map(), lecture=[];
  const guest=group(w.scene,x,y,z,yaw);
  const where=(u,v)=>at(u,v);
  const solid=(u,v,a,d,top,bottom)=>w.oriented(...where(u,v),yaw,a,d,y+top,y+bottom);

  function base(v) {
    if(v<=rear)return .024;
    return .024-Math.min(rows,Math.floor((v-rear)/rowDepth)+1)*fall;
  }
  function balcony(v) {
    return mezz.top-clamp(Math.floor((v-mezz.start)/mezz.d),0,mezz.n-1)*mezz.fall;
  }
  const outer=(u)=>Math.abs(u)>=stair.from&&Math.abs(u)<=stair.to;
  const mezzAt=(u,v)=>Math.abs(u)<mezz.half&&v>=mezz.start&&v<=mezz.end;
  function floorAt(p,u,v){
    if(outer(u)&&v>=stair.start&&v<stair.end)
      return y+mezz.top*clamp((Math.floor((v-stair.start)/(stair.end-stair.start)*stair.n)+1)/stair.n,0,1);
    if(outer(u)&&v>=stair.end&&v<mezz.start&&p.y>=y+mezz.top-.28)return y+mezz.top;
    if(mezzAt(u,v)&&p.y>=y+balcony(v)-.28)return y+balcony(v);
    if(Math.abs(u)>=limit||v<lobbyEnd||v>stageBack)return y+.024;
    if(v>=stageFront&&v<=stageBack&&Math.abs(u)<13.65) {
      if(v-stageFront<1.83&&Math.abs(u)>11.3)
        return y+lowest+Math.min(.64,(Math.floor((v-stageFront)/.61)+1)*(.64/3));
      if(p.y>=y+stage-.45)return y+stage;
    }
    return y+base(v);
  }
  function ceiling(p){
    const [u,v]=local(p.x,p.z);
    if(mezzAt(u,v)&&p.y<y+balcony(v)-.28)return y+balcony(v)-.20;
    return site.grade+2.15;
  }

  function slab(u,v,a,d,level,bottom,shade) {
    if(level>bottom)box(g,shade,u,(level+bottom)/2,v,a,level-bottom,d);
  }
  // Fill the foyer and the ring outside the auditorium walls, not the bowl.
  const bandStart=-door,bandEnd=radius-.31, count=Math.ceil((bandEnd-bandStart)/.64);
  for(let i=0;i<count;i++){
    const d=(bandEnd-bandStart)/count, v=bandStart+(i+.5)*d;
    const span=Math.sqrt(Math.max(0,radius*radius-v*v))-.22;
    if(span<.5)continue;
    if(v<lobbyEnd||v>stageBack){
      slab(0,v,span*2,d+.006,.024,-.22,concrete);
    }else if(span>limit){
      const a=span-limit;
      for(const side of [-1,1])slab(side*(limit+a/2),v,a,d+.006,.024,-.22,concrete);
    }
  }
  slab(0,(lobbyEnd+rear)/2,2*limit,rear-lobbyEnd,.024,-.23,concrete);
  for(let k=0;k<rows;k++){
    const a=rear+k*rowDepth,v=a+rowDepth/2,t=.024-(k+1)*fall;
    slab(0,v,2*limit,rowDepth+.006,t,lowest-.28,k%2===0?0x68514b:0x65504a);
    for(const u of [-18.98,-8.52,0,8.52,18.98]){
      box(g,burgundy,u,t+.009,v,1.85,.018,rowDepth+.003);
      box(g,lamp,u,t-.045,a+.008,.43,.025,.024);
    }
  }
  slab(0,(last+stageBack)/2,2*limit,stageBack-last,lowest,lowest-.28,0x5a4842);
  const wings=stageFront+1.83;
  slab(0,(wings+stageBack)/2,27.3,stageBack-wings,stage,lowest-.24,0x99644c);
  slab(0,(wings+stageFront)/2,22.6,wings-stageFront,stage,lowest-.24,0x99644c);
  solid(0,stageFront+.08,22.6,.25,stage-.27,lowest-.23);
  for(const side of [-1,1])solid(side*13.645,(wings+stageBack)/2,.14,stageBack-wings,stage-.25,lowest-.23);
  for (const s of [-1,1])for (let j=0;j<3;j++){
    const v=stageFront+(j+.5)*.61, h=lowest+(j+1)*(.64/3);
    slab(s*12.46,v,2.27,.62,h,lowest-.16,0x94715b);
  }
  slab(0,(bandStart+rear)/2,4.45,rear-bandStart,.040,.023,burgundy);

  const roof=site.depth+2.15;
  for(const side of [-1,1]){
    const u=side*limit, v=(lobbyEnd+stageBack)/2;
    const H=roof-lowest;
    box(g,wallWood,u,lowest+H/2,v,.24,H,stageBack-lobbyEnd);
    // Entrance-to-foyer is flat and open; walls only bound the auditorium side.
    solid(u,v,.24,stageBack-lobbyEnd,roof,lowest-.18);
    for(let vv=lobbyEnd+1.4;vv<stageBack;vv+=2.55) {
      const t=base(vv);
      box(g,dark,u-side*.15,(roof+t)/2,vv,.13,roof-t,1.58);
      box(g,trim,u-side*.24,t+.89,vv,.07,.20,1.61);
      box(g,lamp,u-side*.27,t+1.00,vv,.039,.036,.68);
    }
  }
  box(g,dark,0,(roof+lowest)/2,stageBack,2*limit,roof-lowest,.24);
  solid(0,stageBack,2*limit,.25,roof,lowest-.18);
  for(let v=-26;v<=17;v+=3.6){
    box(g,lamp,0,roof-.12,v,v<-21?9.5:36.4,.047,.085);
  }

  // Lower lobby side staircases lead to a separate usable upper gallery.
  const rail=(u1,v1,u2,v2,h,baseY=h,open=false)=>{
    const len=Math.hypot(u2-u1,v2-v1),u=(u1+u2)/2,v=(v1+v2)/2;
    if(len<.02)return;
    const a=Math.atan2(-(v2-v1),u2-u1), b=box(g,black,u,h+(open?.21:.61),v,len,open?.42:1.22,.085);
    b.rotation.y=a;
    const cap=box(g,trim,u,h+1.24,v,len,.085,.13);cap.rotation.y=a;
    if(open)for(let i=0;i<=Math.ceil(len/1.8);i++){
      const t=i/Math.ceil(len/1.8);
      box(g,black,u1+(u2-u1)*t,h+.81,v1+(v2-v1)*t,.075,.86,.075);
    }
    w.oriented(...where(u,v),yaw+a,len,.12,y+h+1.31,y+baseY-.16);
  };
  for(const s of [-1,1]){
    const u=s*(stair.from+stair.to)/2,A=stair.to-stair.from;
    const run=(stair.end-stair.start)/stair.n;
    for(let i=0;i<stair.n;i++){
      const v=stair.start+(i+.5)*run,h=mezz.top*(i+1)/stair.n;
      slab(u,v,A,run+.004,h,base(v)-.12,tread);
      for(const xx of [stair.from,stair.to])rail(s*xx,v-run/2,s*xx,v+run/2,h);
    }
    slab(u,(stair.end+mezz.start)/2,A,mezz.start-stair.end,mezz.top,mezz.top-.19,tread);
    for(const xx of [stair.from,stair.to])rail(s*xx,stair.end,s*xx,mezz.start,mezz.top);
    sign(g,'楼座 ↑',u,2.82,stair.start-.10,2.46,.72,'#fff1c9','#49302d',Math.PI);
  }
  for(let i=0;i<mezz.n;i++){
    const v=mezz.start+(i+.5)*mezz.d,h=mezz.top-i*mezz.fall;
    slab(0,v,mezz.half*2,mezz.d+.006,h,h-.23,i%2?0x8a6c5c:0x957769);
    for(const u of [-18.98,-8.52,0,8.52,18.98]) {
      box(g,burgundy,u,h+.009,v,1.85,.018,mezz.d);
      box(g,lamp,u,h-.04,v-mezz.d/2+.018,.34,.022,.03);
    }
  }
  rail(-stair.from,mezz.start+.025,stair.from,mezz.start+.025,mezz.top);
  const backWall=roof-mezz.top;
  box(g,dark,0,mezz.top+backWall/2,mezz.start+.025,2*stair.from,backWall,.135);
  for(let u=-15.8;u<16.1;u+=1.87){
    box(g,wallWood,u,mezz.top+backWall/2,mezz.start+.107,1.25,backWall,.075);
    box(g,lamp,u,mezz.top+1.85,mezz.start+.16,.60,.058,.033);
  }
  rail(-mezz.half,mezz.end-.07,mezz.half,mezz.end-.07,deckFront,deckFront,true);
  sign(g,'楼座 · 面向舞台',0,mezz.top+2.0,mezz.start+.09,4.8,.55,'#ffefca','#4d322b');

  const screenHeight=Math.min(4.55,roof-stage-1.3);
  box(g,0x192835,0,stage+screenHeight/2+.79,19.55,19.9,screenHeight+.47,.34);
  sign(g,'开 元 讲 堂',0,stage+screenHeight/2+.79,19.34,19.3,screenHeight,'#fff4d6','#224660',Math.PI);
  for(const side of [-1,1])for(let j=0;j<9;j++){
    box(g,j%2?0x6f2532:0x843442,side*(10.5+j*.34),(roof+stage)/2,19.39,.33,roof-stage,.31);
  }
  box(g,0x996044,5.25,stage+.65,15.12,1.17,1.30,.73);
  solid(5.25,15.12,1.19,.74,stage+1.35,stage-.17);
  sign(g,'河南科技大学',5.25,stage+.99,14.74,1.12,.27,'#fff1c9','#76493c',Math.PI);

  // Identically shaped seats are GPU instances; nearby interaction uses
  // spatial cells so adding all these seats does not scan the whole hall.
  const chair=new T.Group(), locs=[];
  box(chair,0x9e2838,0,.47,.042,.61,.14,.63);
  box(chair,0x9e2b3e,0,.83,-.29,.58,.64,.16).rotation.x=-.11;
  box(chair,black,0,.235,.065,.47,.42,.34);
  for(const k of [-1,1])box(chair,0x403338,k*.29,.65,.065,.071,.074,.56);
  bake(chair);
  const xs=[];
  for(const sign of [-1,1]){
    for(let i=0;i<9;i++)xs.push(sign*(1.51+i*.735));
    for(let i=0;i<10;i++)xs.push(sign*(9.69+i*.735));
  }
  xs.sort((a,b)=>a-b);
  const cell=3,key=(u,v)=>Math.floor(u/cell)+':'+Math.floor(v/cell);
  function addRow(v,start,height,label,i) {
    for(const u of xs){
      locs.push([u,v,0,1,height]);
      solid(u,v-.035,.641,.68,height+1.143,height-.12);
      const [chairX,chairZ]=at(u,v),[x,z]=at(u,start+1.025);
      const tier=label==='池座'?1:2;
      const seat={kind:'auditoriumSeat',name:label+' '+(i+1)+'排'+(xs.indexOf(u)+1)+'座 · 坐下',
        x,z,y:y+height,chairX,chairZ,yaw,radius:.77,site:'会议中心',floor:tier,localU:u,localV:start+1.025};
      seats.push(seat);
      const k=key(u,start+1.025);
      if(!byRow.has(k))byRow.set(k,[]);
      byRow.get(k).push(seat);
    }
  }
  for(let i=0;i<rows;i++){
    const start=rear+i*rowDepth;
    addRow(start+.36,start,.024-(i+1)*fall,'池座',i);
  }
  for(let i=0;i<mezz.n;i++){
    const start=mezz.start+i*mezz.d;
    addRow(start+.36,start,mezz.top-i*mezz.fall,'楼座',i);
  }
  instances(guest,chair,locs);
  for(const v of [-18.4,-13.4,-8.4,-3.4,.8,6.4])lecture.push({v,y:y+base(v),label:'池座 · 参加讲座'});
  for(const v of [-9.46,-4.1])lecture.push({v,y:y+balcony(v),label:'楼座 · 参加讲座'});
  function seatNear(p,distance){
    const [u,v]=local(p.x,p.z);
    if(Math.abs(u)>19||v<rear-.4||v>last+.9)return null;
    let best=null;
    const i=Math.floor(u/cell),j=Math.floor(v/cell);
    for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)
      for(const s of byRow.get((i+a)+':'+(j+b))??[]){
        if(Math.abs(s.y-p.y)>.46)continue;
        const d=(s.x-p.x)**2+(s.z-p.z)**2;
        if(d>=distance||d>=s.radius**2)continue;
        best=s;distance=d;
      }
    return best;
  }
  return {guest,floorAt,ceiling,seatNear,seats,lecture,dimensions:{rear,last,limit,lobbyEnd,stageBack,rows,
    pool:rows*xs.length,balcony:mezz.n*xs.length,mezz,stair},base,balcony};
}
