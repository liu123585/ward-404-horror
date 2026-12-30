// Vehicle space: Z forward, Y up, driver's door hinge at (.91,0,1.24).
// Paint, windows and the sky use the same day/night cycle. No capture camera.
import {T, group, put, rod, box, orb, cyl, sign, canvas, bake} from './kit.js';
import {illumination,dusk,wet} from './campus-light.js';

const black=0x10151b,trim=0x222a30,chrome=0xb5c2ca;
const mix=T.MathUtils.lerp,clamp=T.MathUtils.clamp,pi=Math.PI;
const finishes=new Map(),rims=new Map();
function clearcoat(color,glass=false){
  const key=color+':'+glass;
  if(finishes.has(key))return finishes.get(key);
  const m=new T.MeshPhongMaterial({color,specular:glass?0x526977:0x999898,shininess:glass?98:65,
    side:T.DoubleSide,transparent:glass,depthWrite:!glass,opacity:glass?.34:1});
  m.userData.carPane=glass;
  m.customProgramCacheKey=()=>glass?'windscreen-1':'clearcoat-1';
  m.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{carNight:illumination,carDusk:dusk,carRain:wet});
    shader.fragmentShader='uniform float carNight,carDusk,carRain;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 eye=normalize(vViewPosition);
      vec3 r=inverseTransformDirection(reflect(-eye,normal),viewMatrix);
      float fres=pow(1.-clamp(dot(eye,normal),0.,1.),3.);
      float daylight=1.-carNight*.96;
      vec3 horizon=mix(vec3(.91,.963,1.),vec3(.96,.48,.23),carDusk);
      vec3 sky=mix(horizon,vec3(.12,.32,.58),sqrt(max(0.,r.y)));
      float b=.025+.027*sin(13.*r.x+8.*r.z)+.014*sin(34.*r.z+39.*r.x);
      float ledge=.12+.047*floor(2.*sin(r.x*6.+r.z*4.))+.02*sin(25.*r.z);
      float line=smoothstep(b-.017,b+.015,r.y);
      float wall=smoothstep(ledge-.014,ledge+.006,r.y);
      sky*=mix(.34+.13*smoothstep(.38,.45,fract(r.x*18.+r.z*13.)),1.,wall);
      vec3 road=mix(vec3(.102,.104,.106),vec3(.02,.031,.027),smoothstep(-.38,.01,r.y));
      vec3 env=mix(road,sky,line)*daylight;
      ${glass?`
        outgoingLight=mix(outgoingLight*.54,env,.53+.41*fres);
        diffuseColor.a+=.34*fres+.09*line;
      `:`
        float gloss=.125+.53*fres+.07*carRain;
        float ribbon=exp(-abs(r.y-.23-.035*sin(r.x*9.))*36.);
        float sparkle=pow(max(0.,dot(r,normalize(vec3(-.84,1.13,.64)))),112.);
        outgoingLight+=daylight*(vec3(.11,.14,.18)*ribbon+vec3(1.,.89,.71)*sparkle*.85);
        outgoingLight=outgoingLight*(.71+.19*line+.12*wall)+env*gloss;
        outgoingLight+=diffuseColor.rgb*(.06+.31*line)*daylight;
      `}
      #include <opaque_fragment>`);
  };
  finishes.set(key,m);
  return m;
}
const glazing=clearcoat(0x3a6078,true);
const led=new T.MeshBasicMaterial({color:0xe6f6ff}),tail=new T.MeshBasicMaterial({color:0xff2920});

// Loft matching cross sections. Every row carries UVs so trim, mirrors
// and body panels can be batched without dropping material attributes.
function skin(g,m,rows){
  const xyz=[],index=[],uv=[],n=rows[0].length;
  rows.forEach((row,j)=>row.forEach((pt,i)=>{
    xyz.push(...pt);uv.push(i/(n-1),j/(rows.length-1));
    const k=i+j*n;
    if(i&&j)index.push(k-n-1,k-1,k,k-n-1,k,k-n);
  }));
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setIndex(index);geo.computeVertexNormals();
  return put(g,geo,m,0,0,0);
}
function line(g,c,pts,r){
  for(let k=1;k<pts.length;k++)rod(g,c,pts[k-1],pts[k],r);
}
function series(n,f){return Array.from({length:n+1},(_,i)=>f(i/n,i))}
function arch(z,r,base){
  const d=Math.abs(z)-base/2,R=r+.045;
  return r-.056+Math.sqrt(Math.max(0,R*R-d*d))+.056*clamp(1-(Math.abs(d)-R)*20,0,1);
}
function section(z,w,deck,ridge,bottom){
  const shoulder=ridge-.072;
  const low=Math.min(shoulder-.033,bottom),span=shoulder-low;
  return [[0,deck],[w*.33,deck-.006],[w*.49,deck-.02],[w*.549,deck-.024],
    [w*.586,mix(deck,ridge,.36)-.019],[w*.724,ridge-.008],[w*.831,ridge],
    [w*.918,ridge-.014],[w*.973,ridge-.041],[w,shoulder],
    [w-.002,shoulder-.023],[w-.009,shoulder-.03],
    [w-.026,low+span*.74],[w-.057,low+span*.45],[w-.063,low+span*.31],[w-.059,low+span*.29],
    [w-.044,low+span*.09],[w-.029,low]].map(([x,y])=>[x,y,z]);
}
function bodySection(d,z){
  const {r,base,wedge,round,ev,suv,half}=d;
  const t=clamp((z-1.24)/(half-1.24),0,1),u=clamp((-z-.31)/(half-.31),0,1);
  const fender=Math.exp(-(((Math.abs(z)-base*.5)/.49)**2));
  const rev=d.id.endsWith("Revuelto");
  const haunch=Math.exp(-(((z+base*.5)/.55)**2));
  const shoulder=d.ev?.044:round?.065:rev?.07:wedge?.052:0;
  const w=.918+shoulder*haunch+fender*(wedge?.069:.058)+.025*u-(round?.145:wedge?.087:.107)*t**4-.097*u**7;
  const nose=d.id.endsWith('G 63')?.99:d.id.endsWith('GLS')?.977:d.id.endsWith('DM-i')?.881:d.id.endsWith('M4')?.831:wedge?.637:round?.61:ev?(suv?.798:.697):.914;
  const lip=wedge?.914:round?.885:.97;
  const deck=.99-(.99-nose)*(.5*t+.5*t**2)-(.99-lip)*u**3;
  const ridge=1.002+haunch*(round?.076:wedge?.051:0)+fender*(round?.078:wedge?.018:.043)-(1.002-nose)*(round?.63:.9)*t**2-(1.002-lip)*u**4;
  const row=section(z,w,deck,ridge,arch(z,r,base));
  // The corners of the bumpers wrap away from the grille and tail lamps.
  for(const pt of row){
    const k=pt[0]/w;
    pt[2]-=(t**4*(round?.154:wedge?.105:.11)-u**6*.106)*k**3;
    if(z<-.31&&z>-1.66&&k<.8)pt[1]-=.364*(1-T.MathUtils.smoothstep(k,.52,.8))*Math.sin(pi*(-z-.31)/1.35);
  }
  return row;
}
function panels(g,door,d){
  const {paint,half,r,base,wedge,round}=d;
  const panel=(start,end,n,part=false)=>{
    const cuts=series(n,t=>mix(start,end,t));
    for(const s of [-1,1])for(const k of [-1,1])for(const offset of [.026,-.001,-.014,-.055,-.112]){
      const a=s*base/2+k*(r+.045+offset);
      if(a>start&&a<end&&!cuts.some(z=>Math.abs(a-z)<.004))cuts.push(a);
    }
    const rows=cuts.sort((a,b)=>a-b).map(z=>bodySection(d,z));
    if(part){
      const sides=rows.map(row=>{
        const out=row.slice(6).map(([x,y,z])=>[x-.91,y,z-1.24]);
        const [x,y,z]=out.at(-1);
        out.push([x-.067,y+.002,z],[-.117,y+.045,z],[-.117,.96,z],[-.085,.989,z],out[0]);
        return out;
      });
      skin(door,paint,sides);
      for(const row of [sides[0],sides.at(-1)]){
        skin(door,paint,[row,row.map(([, ,z])=>[-.071,.843,z])]);
        line(door,trim,row.slice(0,10),.004);
      }
      line(door,black,sides.map(row=>row[0]),.012);
      return;
    }
    for(const s of [-1,1]){
      const side=rows.map(row=>row.map(([x,y,z])=>[s*x,y,z]));
      skin(g,paint,side);
      const cap=side[start<0?0:side.length-1];
      const edge=cap.slice(0,10);
      const at=start<0?start:end;
      const strips=cap.slice(9).map(([a,b,c],i)=>edge.map(([x,y,z],j)=>{
        const t=i/(cap.length-10),k=x/edge[9][0];
        if(j===9)return [a,b,c];
        return [a*k,b+(y-edge[9][1])*(1-t)**3,at-(at-c)*k**3+Math.sign(at)*.012*Math.sin(pi*t)*(1-k)];
      }));
      skin(g,paint,strips);
      // A dark jamb behind each hinge stops light leaking through a closed door.
      const jamb=side[start<0?side.length-1:0];
      skin(g,paint,[jamb,jamb.map(([x,y,z])=>[x*.78,Math.min(.94,y-.038),z])]);
      if(start>0)line(g,trim,side.map(row=>row[3]),.0035);
    }
  };
  panel(-half,-.314,21);panel(1.243,half,15);panel(-.31,1.24,16,true);
  for(const s of [-1,1]){
    for(const e of [-1,1]){
      const lip=series(20,t=>{
        const a=pi*t,z=e*base/2+(r+.045)*Math.cos(a);
        const w=bodySection(d,z)[9][0],y=r+(r+.045)*Math.sin(a);
        return [[s*(w-.047),y+.032,z],[s*(w-.004),y+.018,z],[s*(w+.003),y,z],[s*(w-.026),y-.009,z]];
      });
      skin(g,paint,lip);
      skin(g,clearcoat(black),lip.map(row=>[row[3],[s*.644,row[3][1]-.013,row[3][2]]]));
    }
    const sill=base/2-r-.043;
    box(g,trim,.834*s,.253,0,.147,.07,2*sill);
    line(g,paint,[[.902*s,.285,-sill],[.926*s,.233,-.59],[.91*s,.238,.61],[.91*s,.294,sill]],.024);
    if(wedge){
      const vent=[[.944,.454,-.388],[.946,.878,-.356],[.976,.94,-1.113],[.96,.776,-.981],[.944,.454,-.388]].map(([x,y,z])=>[s*x,y,z]);
      skin(g,clearcoat(0x070b10),[vent,vent.map(()=>[s*.956,.71,-.661])]);
      line(g,paint,vent.slice(1),.018);
      for(let j=0;j<3;j++)rod(g,trim,[s*.959,.65+j*.068,-.466],[s*.968,.69+j*.068,-.735-j*.071],.009);
    }else if(!round)orb(g,chrome,s*.945,.875,-.744,.012,.016,.083);
  }
  orb(door,wedge?black:chrome,.009,.871,-1.286,.019,.019,.102);
  box(door,trim,-.121,.751,-.839,.037,.36,1.174);
  // Inner pull, stitched armrest and switch caps travel with the door.
  box(door,black,-.167,.725,-.91,.069,.062,.578);
  box(door,trim,-.189,.761,-.91,.065,.019,.56);
  for(let j=0;j<3;j++)box(door,chrome,-.18,.775,-.79-j*.049,.027,.009,.03);
  rod(door,chrome,[-.153,.828,-.59],[-.21,.766,-.75],.014);
  box(door,chrome,-.143,.846,-.796,.009,.009,.972);
  rod(door,trim,[-.056,.991,-.296],[.081,1.067,-.342],.023);
  orb(door,paint,.122,1.079,-.331,.121,.054,.079);
  orb(door,black,.121,1.075,-.365,.12,.051,.053);
  orb(door,chrome,.121,1.077,-.386,.106,.044,.037);
  rod(door,led,[.175,1.072,-.28],[.221,1.073,-.309],.005);
}

function canopy(g,door,d){
  const {top,suv,wedge,round,paint}=d;
  const square=d.id.endsWith('G 63'),estate=d.id.endsWith('Avant');
  const honda=d.id.endsWith('CR-V'),vw=d.id.endsWith('途观L'),song=d.id.endsWith('DM-i');
  const fast=d.ev||d.id.endsWith('M4'),gls=d.id.endsWith('GLS');
  const open=wedge||round,rear=gls?-2.158:fast?-1.944:round?-1.816:honda?-2.14:vw?-2.09:song?-2.05:square?-2.13:estate?-2.07:suv?-1.81:open?-1.572:-1.695,front=1.24;
  const back=gls?-1.866:fast?(suv?-1.04:-.895):honda?-1.87:vw?-1.78:song?-1.52:square?-2.02:estate?-1.71:suv?-1.44:open?-.68:d.id.endsWith('M4')?-.68:-.992,forward=gls?.772:fast?.417:honda?.61:vw?.68:song?.43:square?.97:.51;
  const rise=square?.012:gls?.048:honda?.078:vw?.054:song?.112:fast?.134:round?.091:wedge?.083:estate?.041:.063;
  const belt=z=>.992+rise*T.MathUtils.smoothstep(-z,.31,-rear);
  // Bow the screens both across their width and along the roofline.
  box(g,trim,0,.931,-1.419,1.591,.041,.552);
  for(const [z0,z1,sgn] of [[rear,back,-1],[front,forward,1]]){
    const rows=series(7,t=>series(14,q=>{
      const u=q*2-1,b=1-u*u;
      return [u*mix(.846,.696,t),mix(belt(z0),top,t)+(sgn<0&&(fast||round)?.091*b*Math.sin(t*pi):0)+.043*t*b+.037*Math.sin(t*pi),
        mix(z0,z1,t)+sgn*b*(.027+.062*(1-t))];
    }));
    skin(g,glazing,rows);
    line(g,trim,rows[0],.019);line(g,paint,rows.at(-1),.022);
    for(const i of [0,14])line(g,paint,rows.map(row=>row[i]),sgn<0?.044:.029);
  }
  const windowPoint=(s,y,t)=>{
    const u=1-(y-.992)/(top-.992);
    return [s*(.7+.15*u+.024*Math.sin(pi*u)),y,t];
  };
  for(const s of [-1,1]){
    const pane=(a,b,c,e,m)=>{
      const rows=series(5,t=>{
        const at=(z0,z1)=>windowPoint(s,mix(belt(z0),top,t)+.036*Math.sin(t*pi),mix(z0,z1,t));
        return [at(a,b),at(c,e)];
      });
      skin(g,m,rows);
      return rows;
    };
    const foot=rear+(open?.59:.281),head=back+(open?.116:.145);
    pane(rear,back,foot,head,paint);
    const glass=pane(foot,head,-.31,-.31,glazing);
    line(g,trim,glass.map(r=>r[0]),.017);line(g,black,glass.map(r=>r[1]),.033);
    const sill=series(10,t=>{const z=mix(rear,-.31,t);return [s*.85,belt(z),z]});
    line(g,black,sill,.016);
    skin(g,paint,[sill,sill.map(([x,y,z])=>[s*.889,.983,z])]);
    rod(g,paint,[s*.701,top,back],[s*.701,top,-.31],.024);
    const seat=group(g,s*.388,.824,-.247);
    orb(seat,trim,0,.084,0,.269,.382,.089);
    orb(seat,black,0,.378,-.043,.158,.114,.077);
    for(const x of [-.219,.219]){
      orb(seat,black,x,.113,.041,.07,.27,.089);
      rod(seat,d.wedge?0xcc8a24:0xa42d32,[x,-.042,.129],[x,.277,.117],.005);
    }
    if(!open){
      orb(g,trim,s*.394,.804,-1.143,.322,.277,.109);
      orb(g,black,s*.394,1.068,-1.212,.143,.118,.07);
      rod(g,trim,[s*.856,1,-.319],[s*.71,top,-.319],.024);
    }
    if(suv&&!fast&&!square&&!honda&&!vw&&!song&&!estate)rod(g,chrome,[s*.612,top+.059,back+.076],[s*.612,top+.056,.399],.016);
  }
  const windowRows=series(5,t=>{
    const y=mix(.992,top,t)+.036*Math.sin(t*pi);
    return [-.31,mix(front,forward,t)].map(z=>{
      const [x]=windowPoint(1,y,z);
      return [x-.91,y,z-1.24];
    });
  });
  skin(door,glazing,windowRows);
  line(door,trim,windowRows[0],.017);line(door,black,windowRows.at(-1),.021);
  const roof=(parent,start,end,local=false)=>{
    const rows=series(10,t=>series(16,k=>{
      const x=k*2-1,offset=(.044+(fast?.064:square?.005:gls?.014:song?.046:.023)*Math.sin(pi*t))*(1-x*x)+(square?.003:fast?.028:round?.024:.013)*Math.sin(pi*t);
      return [.724*x,(local?-.025:top+.005)+offset,mix(start,end,t)];
    }));
    skin(parent,paint,rows);
    for(const i of [0,16])line(parent,paint,rows.map(row=>row[i]),.021);
    if(!local&&!open)skin(parent,clearcoat(0x182630),rows.map(row=>row.slice(2,-2).map(([x,y,z])=>[x,y+.004,mix(z,(start+end)/2,.151)])));
  };
  if(!open)roof(g,back,forward);
  if(d.ev){
    for(const s of [-1,1]){
      const x=s*.86;
      line(g,trim,[[x,belt(rear),rear],[s*.866,.996,-.31]],.025);
      line(g,trim,[[x,belt(rear),rear],[s*.718,top,back],[s*.718,top,-.31]],.025);
      line(g,trim,[[s*.852,1,-1.3],[s*.754,top-.084,back+.128]],.021);
    }
    box(g,trim,0,1.005,rear-.025,1.604,.035,.126).rotation.x=.12;
  }
  if(square||gls||honda||vw||song){
    for(const s of [-1,1]){
      const pillar=square?-1.22:-1.155;
      rod(g,black,[s*.855,1,pillar],[s*.707,top,pillar+.025],.035);
      line(g,paint,[[s*.92,.968,pillar],[s*.919,.896,-1.06],[s*.933,.807,-.905],[s*.892,.49,-.844],[s*.883,.325,-.845]],.006);
    }
  }
  if(open){
    const retract=group(g.parent,0,top+.03,-.31);retract.name='retractableTop';
    for(let j=0;j<2;j++){
      const panel=group(retract,0,0,.205+.41*j);
      roof(panel,-.205,.205,true);bake(panel);
    }
    const hatch=group(retract,0,0,(back-.31)/2+.31);
    const span=(-.31-back)/2;
    roof(hatch,-span,span,true);
    for(const s of [-1,1]){
      rod(hatch,chrome,[s*.69,-.02,-span],[s*.69,-.02,span],.011);
    }
  }
}

// One small texture per marque, shared by all paint finishes and both ends.
const badges=new Map();
function badge(g,d){
  const brand=d.id.split(' ')[0];
  const layout={
    兰博基尼:[.125,.138,.57,.74],保时捷:[.116,.146,.592,.718],
    比亚迪:[.26,.105,.79,.74],本田:[.197,.157,.703,.74],大众:[.191,.191,.712,.74],
    小米:[.128,.128,d.suv?.77:.65,.716],宝马:[.126,.126,.892,.74],
    奥迪:[.39,.148,.714,.744],奔驰:[.245,.245,.677,.746],凯迪拉克:[.265,.108,.711,.745]
  }[brand];
  if(!layout)return;
  if(!badges.has(brand)){
    const map=canvas(192,192,c=>{
      c.scale(1.92,1.92);
      const silver=c.createLinearGradient(0,0,16,100);
      ['#fff','#aab7c5','#fff','#86959e','#fff'].forEach((v,i)=>silver.addColorStop(i/4,v));
      const gold='#f9ca61',dark='#080b12';
      function path(p,fill,stroke,width=2){
        const shape=new Path2D(p);
        if(fill){c.fillStyle=fill;c.fill(shape);}
        if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke(shape);}
        return shape;
      }
      function ring(x,y,r,fill,w){
        c.beginPath();c.arc(x,y,r,0,pi*2);
        if(fill){c.fillStyle=fill;c.fill();}
        c.lineWidth=w;c.strokeStyle=silver;c.stroke();
      }
      const text=(s,y,h,color)=>{c.font='bold '+h+'px sans-serif';c.textAlign='center';c.fillStyle=color;c.fillText(s,50,y,79);};
      if(brand==='比亚迪'){
        text('BYD',78,78,silver);
      }else if(brand==='大众'){
        ring(50,50,46,dark,6);
        path('M31 9 L50 44 L69 9 M8 31 L33 88 L50 54 L67 88 L92 31',null,silver,7);
      }else if(brand==='本田'){
        path('M16 6 Q50 1 84 6 Q98 7 96 24 L90 81 Q89 94 73 95 H27 Q11 94 10 81 L4 24 Q2 7 16 6Z',dark,silver,6);
        path('M21 11 L29 11 L39 41 H61 L71 11 H79 L73 91 H62 L60 59 Q50 54 40 59 L38 91 H27Z',silver);
      }else if(brand==='奥迪'){
        c.scale(1,2.63);
        for(let i=0;i<4;i++)ring(17+22*i,19,15,null,3.7);
      }else if(brand==='奔驰'){
        ring(50,50,46,dark,6);
        for(let i=0;i<3;i++){
          path('M44 53L50 5L56 53Z',silver);c.translate(50,50);c.rotate(2*pi/3);c.translate(-50,-50);
        }
      }else if(brand==='宝马'){
        ring(50,50,47,dark,4);ring(50,50,29,'white',2);
        path('M50 50H22A28 28 0 0 1 50 22ZM50 50H78A28 28 0 0 1 50 78Z','#0584d6');
        for(const [i,ch] of [...'BMW'].entries()){
          c.save();c.translate(50,50);c.rotate((i-1)*.72);c.translate(-50,-50);text(ch,18,16,'white');c.restore();
        }
      }else if(brand==='小米'){
        c.beginPath();c.roundRect(3,3,94,94,30);c.fillStyle=silver;c.fill();c.lineWidth=3;c.strokeStyle=dark;c.stroke();
        path('M17 70V30H47Q65 30 65 48V70H55V48Q55 40 47 40H27V70ZM36 70V48H46V70ZM73 30H83V70H73Z',dark);
      }else if(brand==='凯迪拉克'){
        c.clip(path('M4 6H96L87 79L50 95L13 79Z',dark,silver,6));
        for(let i=0;i<4;i++)for(let j=0;j<2;j++){
          c.fillStyle=['#111','#e7ba48','#ad171d','#182f5b'][(i+2*j)%4];
          c.fillRect(12+39*j,14+18*i,37,14);
          c.fillStyle=silver;c.fillRect(12+39*j,28+18*i,37,4);
        }
        c.fillRect(49,11,2,84);
      }else if(brand==='兰博基尼'){
        path('M5 11Q50 -4 95 11Q94 67 50 97Q6 67 5 11Z',dark,gold,4);
        text('LAMBORGHINI',22,11,gold);
        path('M20 68L31 48Q27 28 52 33Q70 34 65 25L74 36L65 40L79 51L67 55L56 46L64 68L57 69L48 53L41 55L35 67L29 67L36 51L25 70Z',gold);
        path('M34 40Q15 26 27 25L40 28',null,gold,3);
      }else{
        c.clip(path('M5 9Q50 -3 95 9V49Q94 80 50 97Q6 80 5 49Z',gold,dark,3));
        text('PORSCHE',17,13,dark);
        for(let j=0;j<4;j++)for(let i=0;i<2;i++){
          c.fillStyle=j%2?'#ac0e18':dark;c.fillRect(i?8:51,21+j*9+36*i,41,8);
        }
        for(let i=0;i<3;i++)path('M11 '+(29+i*9)+'l6 -5l2 2l6 -5l2 2l5 -4',null,dark);
        path('M33 36H67V63L50 76L33 63Z',gold,dark);
        path('M42 48L49 40L57 46L55 55L62 64L51 60L46 68L46 57L38 55L40 51L48 53L50 47Z',dark);
      }
    });
    badges.set(brand,new T.MeshBasicMaterial({map,alphaTest:.35}));
  }
  const [w,h,y,rear]=layout,m=badges.get(brand);
  put(g,new T.PlaneGeometry(w,h),m,0,y,d.half+((d.wedge||d.round||d.ev) ? .026 : .077));
  put(g,new T.PlaneGeometry(w*.64,h*.64),m,0,d.id.endsWith('G 63')?1.083:rear,-d.half-(d.id.endsWith('G 63')?.249:.049)).rotation.y=pi;
}

// Wrap each lamp and grille along the bumper rather than using a flat decal.
function frontSignature(g,d){
  const {id,half:z,ev,suv}=d;
  const m=id.endsWith('M4'),bm=id.startsWith('宝马'),audi=id.startsWith('奥迪');
  const vw=id.endsWith('途观L'),cr=id.endsWith('CR-V'),song=id.endsWith('DM-i');
  const classic=id.endsWith('G 63'),gls=id.endsWith('GLS');
  if(!(bm||audi||vw||cr||song||ev||classic||gls))return false;
  for(const s of [-1,1]){
    const position=([x,y],offset)=>[s*x,y,z+offset-.11*(x/.79)**3];
    const stroke=(pts,r=.009,c=led,offset=.055)=>line(g,c,pts.map(p=>position(p,offset)),r);
    const panel=(pts,edge=trim,offset=.034)=>{
      const center=pts.reduce(([a,b],[x,y])=>[a+x/pts.length,b+y/pts.length],[0,0]);
      const loop=[...pts,pts[0]];
      skin(g,clearcoat(0x080d13),[loop.map(p=>position(p,offset)),loop.map(()=>position(center,offset))]);
      stroke(loop,.012,edge,offset+.006);
    };
    if(classic){
      panel([[0,.907],[.404,.907],[.404,.49],[0,.49]],chrome);
      for(let j=0;j<6;j++)stroke([[.033+.067*j,.502],[.033+.067*j,.899]],.012,chrome,.052);
    }else if(bm){
      const h=m?.858:.79,low=m?.288:.49,w=m?.337:.421;
      panel([[.029,h-.016],[w-.068,h],[w,h-.057],[w-.018,low+.09],[w-.102,low],[.096,low],[.03,low+.045]],m?trim:chrome);
      if(m)for(let i=0;i<6;i++)stroke([[.052,.367+i*.078],[.289,.367+i*.078]],.012,0x35404a);
      else for(let j=0;j<8;j++)stroke([[.067+.04*j,.535],[.067+.04*j,.765]],.007,chrome);
    }else if(!ev){
      const top=vw?.838:gls?.899:song?.764:cr?.855:.823;
      const bottom=audi||song?.327:vw?.651:.511;
      const w=vw?.52:song?.545:audi?.49:.435;
      panel([[0,top],[w-.084,top],[w,top-.099],[w-.041,bottom+.068],[w-.123,bottom],[0,bottom]],cr?black:chrome);
      const n=gls?2:vw?3:song?7:4;
      for(let j=0;j<n;j++){
        const y=mix(bottom,top,(j+1)/(n+1));
        stroke([[0,y],[w-.079,y]],gls?.027:vw?.009:.008,cr||song?0x37434e:chrome,.052);
      }
      if(song||cr)for(let j=0;j<8;j++){
        const x=.016+j*.052;
        stroke([[x,bottom+.048],[x+.037,top-.065]],.007,trim,.048);
      }
    }
    if(classic)continue;
    if(ev){
      const y=suv?.695:.606;
      panel([[.421,y],[.61,y+.097],[.764,y+.124],[.803,y+.044],[.733,y-.041],[.495,y-.034]]);
      stroke([[.431,y],[.62,y+.009],[.786,y+.049]],.012);
      if(suv)stroke([[.5,y+.027],[.719,y+.103]],.009,0x72919c);
      if(!suv)stroke([[.617,y-.028],[.635,y+.078]],.012);
      panel([[.66,.47],[.785,.52],[.752,.29]]);
      stroke([[.402,.308],[.508,.459],[.603,.47]],.018,black);
    }else{
      const x=m?.363:vw?.505:song?.476:.438,y=vw?.749:song?.811:.756;
      const thin=bm&&!m;
      panel([[x,y+.046],[.788,y+.109],[.766,y-.023],[x+.053,y-(thin?.005:.06)]]);
      if(bm&&m){
        for(const a of [.432,.601])stroke([[a,.758],[a+.041,.724],[a+.112,.759]],.014);
      }else{
        stroke([[x+.009,y+.027],[.719,y+.073],[.775,y+.083]],.012);
        if(!thin)for(let j=0;j<3;j++){
          const a=x+.057+j*.075;
          stroke([[a,y-.026],[a+.023,y+.012]],.011,0xbad7ed);
        }
      }
      if(vw||song)stroke([[0,y+.016],[x+.017,y+.026]],.009,chrome);
      if(thin)panel([[.46,.635],[.704,.652],[.717,.54],[.49,.524]]);
    }
  }
  return true;
}

function lights(g,d){
  const bespoke=frontSignature(g,d);
  badge(g,d);
  const {half:z,wedge,round,ev,suv,paint,id}=d;
  const rev=id.endsWith('Revuelto'),ct=id.startsWith('凯'),benz=id.startsWith('奔驰'),
    bmw=id.startsWith('宝马'),audi=id.startsWith('奥迪'),grille=!round&&!wedge&&!ev;
  const f=z+.021;

  for(const s of [-1,1]){
    const depth=(x,at)=>at-(at>0?(round?.155:wedge?.105:.11):-.096)*(x/(at>0?.767:.847))**3;
    const path=(c,a,r=.009,at=f)=>line(g,c,a.map(([x,y])=>[s*x,y,depth(x,at)]),r);
    const wing=(m,a,b,at=f)=>skin(g,m,[a,b].map(row=>row.map(([x,y])=>[s*x,y,depth(x,at)])));
    wing(clearcoat(black),[[.44,.316],[.604,.302],[.746,.324]],[[.501,.48],[.632,.511],[.724,.527]]);
    for(let i=0;i<4;i++)path(0x454c52,[[.497,.339+i*.037],[.722,.35+i*.037]],.007,f+.009);
    path(black,[[0,.264],[.375,.265],[.551,.263],[.75,.258],[.804,.297]],.023);
    path(paint,[[.366,.272],[.452,.487],[.614,.526],[.755,.553]],.014,f+.008);
    if(wedge||round){
      const splitter=round?[[0,.24],[.45,.235],[.67,.24],[.79,.29]]:
        [[0,.227],[.41,.215],[.76,.226],[.84,.33]];
      path(black,splitter,.032,f+.045);
      if(wedge){
        const inlet=rev?[[.32,.27],[.59,.515],[.816,.535],[.753,.268]]:
          [[.362,.26],[.479,.487],[.784,.512],[.72,.267]];
        wing(clearcoat(0x080c12),[inlet[0],inlet[3]],[inlet[1],inlet[2]],f+.04);
        path(trim,inlet,.017,f+.052);
        if(rev){
          path(led,[[.51,.559],[.687,.497],[.752,.339]],.014,f+.076);
          path(led,[[.687,.497],[.802,.571]],.014,f+.076);
          const fin=[[.94,.32,-.35],[1.038,.53,-.86],[1.048,1.056,-1.44],[.969,.908,-.755],[.94,.32,-.35]]
            .map(([x,y,z])=>[s*x,y,z]);
          skin(g,clearcoat(black),[fin,fin.map(()=>[s*1.012,.703,-.773])]);
          line(g,paint,fin.slice(0,3),.025);
        }
        line(g,black,[[s*.952,.24,.953],[s*.99,.213,-.65],[s*1.01,.38,-.971]],.042);
      }else{
        const lip=series(14,t=>[s*t*.803,.955+.054*(1-t*t),-z+.109+.13*t*t]);
        skin(g,paint,[lip,lip.map(([x,y,z])=>[x,y-.089,z-.164])]);
        line(g,trim,lip,.012);
      }
    }
    if(round){
      // Recessed oval projectors, four-point DRLs and a separate chrome bezel.
      const lamp=group(g,s*.617,.795,z-.197);lamp.rotation.x=-.793;lamp.rotation.y=s*.194;
      orb(lamp,paint,0,0,-.062,.172,.193,.11);
      orb(lamp,black,0,0,0,.152,.173,.078);
      orb(lamp,0x394752,0,.006,.029,.137,.161,.073);
      const bezel=put(lamp,new T.TorusGeometry(.13,.009,6,32),chrome,0,0,.059);
      bezel.scale.y=1.161;
      put(lamp,new T.TorusGeometry(.111,.006,5,28),led,0,0,.079).scale.y=1.139;
      orb(lamp,chrome,0,0,.096,.055,.056,.023);
      orb(lamp,0x3e5869,0,0,.108,.043,.043,.017);
      for(const x of [-.063,.063])for(const y of [-.065,.065])orb(lamp,led,x,y,.09,.024,.014,.012);
      path(led,[[.494,.536],[.62,.55],[.724,.562]],.009,f+.017);
    }else if(!bespoke){
      const y=wedge?.563:ev?(suv?.754:.636):.778;
      const lamp=group(g,s*.607,y,z-.026);
      lamp.rotation.y=s*.28;
      lamp.rotation.z=s*(wedge?.122:.046);lamp.rotation.x=wedge?-.41:-.13;
      orb(lamp,black,0,0,-.02,.191,wedge?.065:.073,.067);
      if(wedge){
        rod(lamp,led,[-s*.158,0,.043],[s*.041,0,.045],.009);
        for(const j of [-1,1])rod(lamp,led,[s*.041,0,.045],[s*.144,.036*j,.038],.009);
      }else{
        for(const i of [-1,1]){
          orb(lamp,0x8396a3,i*.061,0,.032,.039,.036,.018);
          orb(lamp,led,i*.061,.002,.048,.023,.02,.008);
        }
        line(lamp,led,[[-s*.154,.026,.039],[s*.079,.047,.041],[s*.158,.008,.036]],.009);
        if(ct)path(led,[[.755,.798],[.742,.485]],.013,f+.012);
      }
    }
    if(wedge){
      for(let i=0;i<3;i++)path(trim,[[.463,.705+i*.019],[.762,.792+i*.019]],.009,-z-.021);
      path(tail,[[.367,.822],[.626,.822],[.765,.868]],.013,-z-.043);
      path(tail,[[.626,.822],[.747,.768]],.01,-z-.043);
    }else if(ev){
      path(tail,[[0,.809],[.542,.809],[.731,.84],[.799,.811],[.749,.753],[.492,.75]],.018,-z-.059);
    }else if(!id.endsWith('G 63')){
      orb(g,0x440b13,s*.602,.772,-z+.028,.208,.057,.048).rotation.y=-s*.196;
      path(tail,[[.422,.777],[.609,.796],[.769,.802],[.688,.769],[.54,.754]],.011,-z-.042);
      if(ct)path(tail,[[.77,.795],[.778,.526]],.014,-z-.038);
    }
    orb(g,trim,s*.601,.458,-z+.042,.217,.113,.051).rotation.y=-s*.169;
    for(let k=0;k<3;k++)path(black,[[.444,.496+.024*k],[.736,.485+.021*k]],.007,-z-.027);
    for(let j=0;j<3;j++)box(g,black,s*(.104+j*.139),.295,-z+.065,.019,.148,.301).rotation.x=.29;
  }
  if(!id.endsWith('M4')&&!audi&&!id.endsWith('DM-i')){
  box(g,black,0,.387,f,.783,.169,.025);
  for(let j=-6;j<=6;j++)box(g,0x333e46,j*.055,.38,f+.017,.009,.139,.011);
  }
  box(g,black,0,.308,-z+.102,1.474,.11,.215);
  rod(g,trim,[-.681,.353,-z-.052],[.681,.353,-z-.052],.011);
  if(round)rod(g,tail,[-.582,.787,-z-.038],[.582,.787,-z-.038],.012);
  if(grille&&!bespoke){
    box(g,black,0,.67,f,.837,.351,.037);
    for(let j=-7;j<=7;j++)box(g,benz?chrome:0x34404b,j*.052,.667,f+.024,.009,.326,.011);
    for(const y of [.5,.842])box(g,chrome,0,y,f+.028,.845,.012,.012);
    if(ct){
      for(let i=0;i<7;i++)box(g,chrome,0,.531+i*.045,f+.034,.56+.033*i,.01,.013);
    }
  }
  if(wedge||round){
    for(let j=0;j<6;j++){
      const a=-z+.2+j*.072;
      box(g,trim,0,bodySection(d,a)[0][1]+.01,a,round?.765:1.161,.027,.036).rotation.x=-.166;
    }
    if(wedge&&!rev){
      for(const s of [-1,1])box(g,black,s*.56,1.012,-2.03,.03,.188,.105);
      box(g,black,0,1.113,-2.03,1.754,.035,.195).rotation.x=.116;
    }
  }
  if(!id.endsWith('G 63'))sign(g,audi?'A U D I':benz?'Mercedes-Benz':bmw?'B M W':round?'P O R S C H E':ct?'CADILLAC':wedge?'Lamborghini':ev?'X I A O M I':id.startsWith('比亚迪')?'B Y D':id.startsWith('本田')?'HONDA':'TIGUAN L',0,rev?.897:.854,-z-.028,rev?.475:.645,rev?.042:.06,'#fafafa',null);

}

// Build each axle-side wheel once. The fixed caliper stays on the steering
// pivot, so only the rim and disc rotate as distance accumulates.
export function alloyWheel(pivot,wheel,s,r,sport,id=''){
  const aero=id.startsWith('小米'),offroad=id.endsWith('G 63'),porsche=id.startsWith('保时捷');
  const count=offroad?8:aero?5:porsche?10:id.startsWith('宝马')?7:id.startsWith('大众')?6:5;
  const key=[s,r,sport,count,aero].join('/');
  if(!rims.has(key)){
    const g=new T.Group();
    const cross=[[-.106,.71],[-.124,.83],[-.122,.93],[-.104,.991],[-.084,1],[-.038,1],[-.035,.986],
      [-.032,1],[.032,1],[.035,.986],[.038,1],[.084,1],[.104,.991],[.122,.936],[.124,.832],[.117,.727]];
    const geo=new T.LatheGeometry(cross.map(([x,k])=>new T.Vector2(r*k,x)),32);
    put(g,geo,0x17191c,0,0,0).rotation.z=pi/2;
    const disc=(c,x,a,w,n=28)=>{cyl(g,c,s*x,0,0,a,w,n).rotation.z=pi/2};
    disc(0x16191c,0,r*.753,.186);
    disc(0x727881,.092,r*.577,.011);
    disc(0x32363a,.102,r*.306,.014);
    for(let i=0;i<count;i++){
      const t=i*pi*2/count;
      if(aero||offroad){
        const spoke=group(g,0,0,0);spoke.rotation.x=-t;
        box(spoke,offroad?trim:0x343e45,s*.124,0,r*.43,.031,r*(aero?.41:.25),r*.57);
        box(spoke,chrome,s*.142,r*(aero?.17:.094),r*.437,.008,.014,r*.531);
        continue;
      }
      for(let k of [-1,1]){
        const u=t+k*(porsche?.051:sport?.267:count===7?.108:.169);
        const pos=(x,a,q)=>[s*x,r*a*Math.sin(q),r*a*Math.cos(q)];
        rod(g,sport?0xdcad66:chrome,pos(.133,.165,t),pos(.116,.741,u),.013);
        rod(g,trim,pos(.119,.161,t),pos(.102,.736,u),.016);
      }
      cyl(g,chrome,s*.143,.038*Math.sin(t),.038*Math.cos(t),.006,.01,6).rotation.z=pi/2;
    }
    disc(0x252830,.131,.057,.022,16);disc(sport?0xdcb25b:chrome,.146,.022,.006,12);
    put(g,new T.TorusGeometry(r*.739,.009,5,32),chrome,s*.117,0,0).rotation.y=pi/2;
    rims.set(key,bake(g).children[0]);
  }
  wheel.add(rims.get(key).clone());
  box(pivot,sport?0xf3a40e:0xb52114,s*.104,.015,-r*.509,.037,.154,.062);
}

let instruments;
function cockpit(g,d){
  if(!instruments){
    const tex=canvas(768,224,(c,w,h)=>{
      c.scale(w/768,h/224);
      c.fillStyle='#081119';c.fillRect(0,0,768,224);
      c.lineWidth=5;
      for(const x of [140,384,628]){
        c.strokeStyle='#456174';c.beginPath();c.arc(x,115,99,.73*pi,2.27*pi);c.stroke();
        c.strokeStyle=x===384?'#36ddd9':'#cadce7';c.beginPath();c.arc(x,115,94,.73*pi,2.27*pi);c.stroke();
        for(let i=0;i<=40;i++){
          const a=pi*(.73+1.54*i/40),len=i%5===0?71:80;
          const X=Math.cos(a),Y=Math.sin(a);
          c.lineWidth=i%5===0?3:1.5;c.strokeStyle=i<34?'#cedde6':'#ff5834';
          c.beginPath();c.moveTo(x+X*len,115+Y*len);c.lineTo(x+X*90,115+Y*90);c.stroke();
          c.textAlign='center';c.fillStyle='white';c.font='bold 18px Arial';
          if(i%5===0)c.fillText(String(x===384?i*6:i/5),x+X*58,121+Y*58);
        }
        c.font='17px Arial';c.fillStyle='#bad3e3';c.fillText(x===384?'km/h':x<384?'°C':'kW',x,167);
        if(x!==384){
          c.lineWidth=4;c.strokeStyle='#ff582b';c.beginPath();c.moveTo(x,115);c.lineTo(x+(x<384?-21:-61),x<384?44:142);c.stroke();
        }
      }
    });
    instruments=new T.MeshBasicMaterial({map:tex});
  }
  box(g,black,.385,1.092,.799,.554,.181,.137);
  const face=put(g,new T.PlaneGeometry(.536,.156),instruments,.385,1.092,.728);
  face.rotation.y=pi;face.castShadow=false;
  const needle=group(g.parent,.385,1.09,.726);
  needle.name='speedPointer';
  rod(needle,tail,[0,0,0],[0,.061,0],.0022);orb(needle,chrome,0,0,0,.006,.006,.002);
  needle.rotation.z=-2.42;
  for(const x of [-.49,-.082,.767]){
    const w=x>.7?.114:.241;
    box(g,black,x,.962,.681,w,.071,.023);
    for(let i=-1;i<=1;i++)box(g,0x677787,x,.962+i*.014,.664,w-.013,.004,.012);
  }
  // Recessed console, cup wells, rotary selector and padded centre rest.
  box(g,black,-.028,1.039,.644,.344,.185,.038).rotation.x=.12;
  box(g,trim,0,.548,.133,.202,.248,.905);
  box(g,black,0,.681,.177,.191,.023,.681);
  box(g,trim,0,.695,-.18,.193,.078,.28);
  for(const z of [.05,.19]){
    cyl(g,chrome,0,.697,z,.059,.009,20);
    cyl(g,black,0,.703,z,.052,.009,20);
  }
  cyl(g,chrome,0,.724,.391,.051,.061,24);
  cyl(g,black,0,.757,.391,.047,.009,24);
  box(g,led,0,.763,.42,.006,.003,.019);
  for(const side of [-1,1]){
    const accent=d.wedge?0xe39724:d.ev?0x4ecdc8:0xae3031;
    box(g,black,side*.388,.703,-.002,.412,.035,.474);
    for(const x of [-.175,.175]){
      const u=side*.388+x;
      rod(g,accent,[u,.724,-.202],[u,.724,.21],.0035);
    }
    for(let j=0;j<6;j++)box(g,trim,side*.388,.721,-.153+j*.062,.313,.005,.008);
    box(g,black,side*.126,.703,-.117,.042,.094,.069);
    box(g,0xc62f22,side*.126,.752,-.117,.028,.008,.051);
  }
  box(g,trim,0,.838,.685,.244,.122,.032);
  for(const x of [-.07,.07]){
    cyl(g,chrome,x,.839,.658,.033,.043,16).rotation.x=pi/2;
    cyl(g,black,x,.839,.645,.029,.032,16).rotation.x=pi/2;
  }
  rod(g,d.ev?0x45d2c7:0xb92619,[-.752,.907,.655],[.752,.907,.655],.004);
}
export function coachwork(g,door,id,color,len,top,base,r,suv){
  const d={paint:clearcoat(color),id,half:len*.5,top,base,r,suv,
    round:id.startsWith('保时捷'),wedge:id.startsWith('兰'),ev:id.startsWith('小米')};
  // Follow the actual fender contour for the hood shut lines and pressed ribs.
  for(const s of [-1,1]){
    for(const [index,material,radius] of [[4,trim,.005],[3,d.paint,.009]]){
      line(g,material,series(12,t=>{
        const [x,y,z]=bodySection(d,mix(1.29,d.half-.055,t))[index];
        return [s*x,y+.004,z];
      }),radius);
    }
    const base=s*.365;
    // Wiper linkage and rubber lip follow the bowed windshield.
    rod(g,black,[base,1.002,1.306],[base-.177,1.046,1.269],.009);
    line(g,trim,series(5,t=>{
      const x=base-.331+t*.556;
      return [x,1.052+.019*t,1.251-.092*x*x-.025*t];
    }),.008);
    // Rear reflectors, reversing sensors, bumper edge and diffuser end plates.
    const z=-d.half;
    line(g,black,[[0,.34,z-.021],[s*.57,.34,z+.008],[s*.786,.38,z+.066]],.018);
    line(g,tail,[[s*.517,.577,z-.015],[s*.707,.581,z+.023]],.011);
    for(const x of [.302,.719]){
      const at=z+.096*(x/.847)**3-.009;
      cyl(g,trim,s*x,.649,at,.019,.014,12).rotation.x=pi/2;
      cyl(g,d.paint,s*x,.649,at-.009,.014,.012,12).rotation.x=pi/2;
    }
    box(g,trim,s*.706,.291,z+.101,.021,.105,.311).rotation.x=.17;
    // Contrast welt on the seat bolsters and a recessed sill insert.
    for(const edge of [-1,1]){
      const x=s*.388+edge*.185;
      line(g,trim,[[x,.729,.241],[x,.746,.185],[x,.743,-.173]],.016);
      rod(g,d.wedge?0xffac39:d.ev?0x61cedc:0xca5346,[x,.759,.177],[x,.757,-.172],.003);
    }
    box(g,trim,s*.795,.327,.039,.104,.014,.967);
    box(g,chrome,s*.795,.336,.039,.053,.006,.763);
  }
  panels(g,door,d);canopy(g,door,d);lights(g,d);cockpit(g,d);
  const gt=id.endsWith('GT3 RS'), coupe=id.endsWith('M4'), classic=id.endsWith('G 63'), wagon=id.endsWith('Avant');
  const z=-d.half,paint=d.paint;
  for(const s of [-1,1]){
    // Recessed diffuser fins, lower rocker trim and aerodynamic end plates.
    for(const x of [.21,.39])box(g,trim,s*x,.277,z+.096,.022,.132,.307).rotation.x=.22;
    line(g,trim,[[s*.89,.294,-.91],[s*.947,.261,-.58],[s*.947,.252,.76],[s*.886,.288,1.01]],.027);
    if(d.wedge){
      line(g,trim,[[s*.132,.668,d.half-.049],[s*.257,.78,1.821],[s*.42,.996,1.272]],.009);
      if(id.endsWith('Revuelto'))line(g,led,[[s*.168,.501,d.half+.054],[s*.499,.547,d.half+.056],[s*.676,.501,d.half+.028]],.012);
    }
    if(gt){
      rod(g,black,[s*.46,.925,z+.38],[s*.46,1.34,z+.23],.042);
      box(g,black,s*.946,1.314,z+.195,.024,.20,.385).rotation.x=.13;
      for(let j=0;j<4;j++)box(g,trim,s*.812,1.008,1.465-.066*j,.173,.027,.039).rotation.x=.22;
      box(g,0xb51b28,s*.951,.368,0,.017,.058,1.76);
    }
    if(classic||wagon){
      const y=top+.077, a=classic?-1.9:-1.55,b=classic?.82:.4;
      for(const k of [a,b])box(g,black,s*.595,y-.022,k,.06,.098,.103);
      rod(g,classic?black:chrome,[s*.595,y,a],[s*.595,y,b],classic?.038:.021);
      if(classic){
        box(g,chrome,s*.973,.248,0,.166,.057,1.91);
        for(const axle of [-1,1]){
          const hub=axle*base*.5;
          box(g,trim,s*.967,.814,hub,.165,.074,.849);
          for(const k of [-1,1])box(g,trim,s*.967,.627,hub+k*.459,.16,.44,.062).rotation.x=-k*.29;
        }
      }
    }
    if(coupe){
      box(g,black,s*.919,.635,.831,.041,.19,.075).rotation.x=.4;
    }
  }
  const crv=id.endsWith('CR-V'),tiguan=id.endsWith('途观L'),song=id.endsWith('DM-i');
  if(crv||tiguan||song){
    const end=crv?-1.87:tiguan?-1.78:-1.52;
    box(g,trim,0,top+.018,end-.093,1.43,.053,.29).rotation.x=-.092;
    box(g,tail,0,top-.004,end-.242,.52,.021,.022);
    box(g,chrome,0,.316,z-.005,song?1.41:1.16,.061,.071);
    for(const side of [-1,1]){
      const x=side*.59;
      rod(g,tiguan?chrome:trim,[x,top+.038,end+.14],[x,top+.062,-.85],.027);
      rod(g,tiguan?chrome:trim,[x,top+.062,-.85],[x,top+.039,.29],.027);
      box(g,trim,.928*side,.311,0,.072,.118,1.89);
      if(crv){
        line(g,tail,[[side*.34,.815,z-.045],[side*.763,.848,z+.025],[side*.814,1,-2.16],[side*.714,1.56,-1.936]],.036);
      }else if(tiguan){
        for(let i=0;i<3;i++)box(g,tail,side*(.483+.104*i),.818,z+.002,.075,.091,.062).rotation.z=side*.23;
      }else{
        line(g,tail,[[0,.858,z-.043],[side*.392,.858,z-.039],[side*.72,.815,z+.005]],.018);
      }
    }
  }
  if(gt){
    box(g,black,0,1.327,z+.18,1.88,.047,.31).rotation.x=.12;
    box(g,trim,0,1.22,z+.17,1.74,.026,.153).rotation.x=.17;
  }
  if(wagon){
    box(g,trim,0,top+.018,-1.79,1.46,.06,.278).rotation.x=-.11;
    box(g,tail,0,top-.009,-1.91,.73,.021,.029);
  }
  if(classic){
    // Full-size rear spare with a metal band and a recessed painted cover.
    for(const [color,r,depth,dz] of [[black,.391,.174,.098],[chrome,.385,.137,.139],[paint,.358,.051,.209],[trim,.31,.013,.236]]){
      cyl(g,color,0,1.083,z-dz,r,depth,40).rotation.x=pi/2;
    }
    put(g,new T.TorusGeometry(.343,.013,6,40),chrome,0,1.083,z-.237);
    for(const s of [-1,1]){
      box(g,paint,s*.627,1.015,1.79,.357,.079,.902);
      box(g,black,s*.675,1.082,1.999,.158,.061,.16);
      box(g,0xffa431,s*.675,1.121,1.999,.136,.039,.127);
      box(g,black,s*.646,.508,z-.027,.381,.139,.099);
      box(g,tail,s*.646,.514,z-.083,.302,.062,.025);
      for(const y of [.612,.893])for(const x of [-.271,1.163])box(g,trim,s*.935,y,x,.036,.057,.118);
    }
    for(const x of [-1.57,-.46,.58])box(g,black,0,top+.124,x,1.26,.039,.056);
    for(const s of [-1,1]){
      cyl(g,black,s*.64,.752,d.half+.027,.165,.075,32).rotation.x=pi/2;
      put(g,new T.TorusGeometry(.124,.016,5,32),led,s*.64,.752,d.half+.074);
    }
  }
  if(coupe)box(g,black,0,.985,z+.116,1.61,.043,.115).rotation.x=.21;
}

// One live display follows the occupied car. Parked templates keep dark glass.
let display;
export function updateConsole(v,mini,speed,night){
  if(!v?.pointer||v.wrecked){display?.removeFromParent();return;}
  if(!display){
    const map=canvas(512,256,()=>{});
    map.generateMipmaps=false;map.minFilter=T.LinearFilter;
    display=new T.Mesh(new T.PlaneGeometry(.314,.157),new T.MeshBasicMaterial({map,toneMapped:false}));
    display.name='车载地图';display.position.set(-.028,1.039,.612);
    display.rotation.set(-.12,Math.PI,0,'YXZ');
  }
  if(display.parent!==v.root)v.root.add(display);
  const map=display.material.map,c=map.image.getContext('2d');
  c.save();c.scale(map.image.width/512,map.image.height/256);
  c.fillStyle='#081420';c.fillRect(0,0,512,256);
  if(mini.width)c.drawImage(mini,8,8,240,240);
  c.fillStyle=night?'#ffb985':'#85f9ec';c.font='bold 98px sans-serif';
  c.textAlign='center';c.fillText(String(Math.round(Math.abs(speed)*3.6)),380,138);
  c.fillStyle='#c1d7e8';c.font='bold 29px sans-serif';c.fillText('km/h',380,179);
  c.font='bold 24px sans-serif';c.fillText(new Date().toTimeString().slice(0,5),380,36);
  c.fillStyle='#344857';c.fillRect(275,210,212,10);
  c.fillStyle=night?'#ff9951':'#3acbb9';c.fillRect(275,210,212*Math.min(1,Math.abs(speed)*3.6/240),10);
  c.restore();map.needsUpdate=true;display.material.color.setScalar(night?.55:1);
}
