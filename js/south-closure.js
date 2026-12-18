import { T,bake,box,canvas,group,put,rod } from './kit.js';

const iron=0x665244,rim=0x513f36,bronze=0x8a694f,brick=0xa48f79,cap=0xb7a895;
const tip=new T.ConeGeometry(1,1,5);
let rust;
function rustPlate(){
  return rust??=new T.MeshLambertMaterial({map:canvas(256,128,(c,W,H)=>{
    c.fillStyle='#815f4c';c.fillRect(0,0,W,H);
    for(let i=0;i<1710;i++){
      const a=Math.sin(i*55.324+11)*39153.15,b=Math.sin(i*9.861+36)*91173.6;
      const x=(a-Math.floor(a))*W,y=(b-Math.floor(b))*H;
      c.fillStyle=['#704c3b42','#aa79543b','#5b4b434f','#a2644439','#a6876a53'][i%5];
      c.fillRect(x,y,i%83===0?16:1+i%7,1+i%3);
    }
    c.fillStyle='#af73583b';
    for(let x=7;x<W;x+=25) c.fillRect(x,10+(x*11)%40,1,53);
  })});
}

export function isSouthGate(tuple){return tuple?.[3]==='南门';}

// Static pair: source topology stays at the existing south boundary opening.
// Frame, arches, mesh and hardware depict the user's reference, not dimensions.
export function southClosure(w,gate){
  const [x,z,yaw]=gate,y=w.land(x,z), g=group(w.scene,x,y,z,yaw);
  g.name='校园南门 · 常闭双扇旧式铁门';
  const end=14,leaf=7.25,post=7.59;
  const solid=(u,width,depth,top)=>{
    const c=Math.cos(yaw),s=Math.sin(yaw);
    w.oriented(x+u*c,z-u*s,yaw,width,depth,y+top,y-.33);
  };
  const fence=(side)=>{
    const from=7.96, span=end-from+.09, u0=side*from;
    for(const h of [.3,.73,1.91,2.17])
      box(g,iron,side*(from+span/2),h,0,span+.08,.105,.143);
    for(let i=0;i<=Math.ceil(span/.29);i++){
      const u=u0+side*span*i/Math.ceil(span/.29);
      box(g,rim,u,1.42,0,.07,1.60,.075);
      put(g,tip,bronze,u,2.28,0,.061,.20,.061);
    }
    box(g,brick,side*(from+span/2),.20,0,span,.40,.49);
    solid(side*(from+span/2),span+.19,.49,2.36);
  };
  for(const side of [-1,1]){
    fence(side);
    box(g,brick,side*post,1.35,0,.70,2.70,.72);
    for(let k=0;k<5;k++)box(g,k%2===0?0xb6a48f:0x9d8978,side*post,k*.48+.33,0,.715,.044,.734);
    box(g,cap,side*post,2.72,0,.87,.16,.87);
    box(g,0x968875,side*post,2.85,0,.71,.12,.70);
    solid(side*post,.85,.84,2.90);
    const l=group(g,side*leaf*.5,0,0);
    l.name=side<0?'南门闭合扇 · 东':'南门闭合扇 · 西';
    const arch=(t)=>2.43+.45*Math.sin(Math.PI*t);
    const local=t=>(t-.5)*leaf, ypos=[.22,.36,1.28,1.43];
    for(const h of ypos)box(l,h===1.43?bronze:rim,0,h,0,leaf+.012,.105,.15);
    box(l,rustPlate(),0,.80,0,leaf-.074,1.16,.083);
    const panels=4,p=leaf/panels;
    for(let i=0;i<panels;i++){
      const u=local((i+.5)/panels),a=p*.81;
      box(l,bronze,u,.84,0,a,.73,.117);
      box(l,rustPlate(),u,.84,0,a-.12,.60,.135);
      for(const face of [-1,1]) for(const j of [-1,1])
        box(l,rim,u+j*(a/2-.043),.84,face*.072,.055,.69,.024);
    }
    for(const u of [local(0)+.035,local(1)-.035]){
      box(l,rim,u,1.30,0,.12,2.51,.173);
      box(l,bronze,u,.53,0,.121,.07,.19);
    }
    const bars=Math.ceil(leaf/.198);
    for(let j=1;j<bars;j++){
      const t=j/bars,h=arch(t),u=local(t);
      box(l,iron,u,(1.43+h)/2,0,.045,h-1.43,.059);
      if(j%2===1)put(l,tip,bronze,u,h+.119,0,.061,.24,.061);
    }
    for(let j=0;j<26;j++){
      const u0=j/26,u1=(j+1)/26;
      for(const off of [0,.14])rod(l,rim,[local(u0),arch(u0)-off,0],[local(u1),arch(u1)-off,0],off?.032:.05);
    }
    // One restrained medallion per leaf, above the recessed lower panels.
    put(l,new T.TorusGeometry(.385,.038,6,26),bronze,0,1.985,.056,1,1,1);
    for(const a of [0,Math.PI]){
      const points=Array.from({length:17},(_,i)=>{
        const f=i/16,t=a+f*Math.PI*1.42,R=.06+.245*f;
        return [Math.cos(t)*R,1.985+Math.sin(t)*R,.083];
      });
      for(let i=1;i<points.length;i++)rod(l,rim,points[i-1],points[i],.025);
    }
    for(const h of [.58,2.11])box(g,rim,side*(leaf+.11),h,.12,.41,.18,.21);
    for(let i=0;i<18;i++){
      const t=(i+.5)/18;
      solid(side*leaf/2+local(t),leaf/18+.065,.26,arch(t)+.185);
    }
  }
  box(g,0x514338,0,1.16,.116,.58,.14,.12);
  box(g,0x857756,0,1.01,.202,.15,.19,.091);
  put(g,new T.TorusGeometry(.067,.020,6,14,Math.PI),rim,0,1.096,.202,1,1,1);
  const boundary=[[-end,0],[end,0]].map(([u,v])=>[
    x+u*Math.cos(yaw)+v*Math.sin(yaw), z-u*Math.sin(yaw)+v*Math.cos(yaw)]);
  w.southClosedGate={x,z,y,yaw,g,boundary};
  // Bake the two static leaves without animating or registering an interaction.
  // Keep each child as a separate named group for the two-leaf silhouette.
  for(const l of g.children.filter(p=>p.isGroup))bake(l);
  const surroundings=group(w.scene,x,y,z,yaw);
  for(const m of [...g.children].filter(p=>!p.isGroup))surroundings.add(m);
  w.chunks.push([g,x,z,350],[bake(surroundings),x,z,350]);
}
