import {T,group,box,cyl,bake,clamp} from './kit.js';

// A compact fictional tracked chassis, built in metres, local +Z forward.
export function armor(v){
  const root=v.root;
  root.clear();
  const hull=group(root),t=group(root,0,1.29,-.24),gun=group(t,0,.44,.77);
  const green=0x566450,rim=0x303b36,steel=0x737967,rubber=0x202427;
  const glass=new T.MeshStandardMaterial({color:0x274853,roughness:.18,metalness:.45});
  const glow=c=>new T.MeshBasicMaterial({color:c});
  const white=glow(0xffedc4),blue=glow(0x62d5be);
  box(hull,rim,0,.64,0,1.76,.87,5.12);
  box(hull,green,0,1.08,-.1,2.24,.4,5.25);
  box(hull,steel,0,.93,2.53,2.1,.15,.91).rotation.x=.76;
  const wheels=[];
  for(const side of [-1,1]){
    const x=side*.95;
    for(let j=0;j<7;j++){
      const wheel=group(root,x,.39,(j-3)*.736);
      for(const [r,d,c] of [[.357,.33,rubber],[.277,.35,green],[.122,.39,steel]])
        cyl(wheel,c,0,0,0,r,d).rotation.z=Math.PI/2;
      for(let i=0;i<6;i++)cyl(wheel,rim,.184*side,.19*Math.sin(i*1.047),.19*Math.cos(i*1.047),.03,.022,6).rotation.z=Math.PI/2;
      wheels.push(bake(wheel));
    }
    for(let j=0;j<31;j++)for(const y of [.01,.78])
      box(hull,rubber,x,y,(j-15)*.15,.44,.085,.135);
    for(const end of [-1,1])for(let i=-5;i<=5;i++){
      const a=i*Math.PI/11;
      box(hull,rubber,x,.395+.385*Math.sin(a),end*(2.26+.385*Math.cos(a)),.44,.105,.09).rotation.x=-end*a;
    }
    for(let j=-3;j<=3;j++){
      box(hull,j%2?green:0x465545,x,.95,j*.71,.46,.46,.68);
      box(hull,steel,1.19*side,1.08,j*.71,.02,.055,.42);
    }
    box(hull,white,side*.84,1.11,2.535,.28,.1,.04);
    box(hull,0xa33220,side*.86,1.1,-2.74,.25,.11,.04);
    for(let j=0;j<3;j++)box(hull,rim,side*.79,.41+j*.31,1.8,.73,.055,.081);
    box(hull,rim,.76*side,1.38,1.62,.045,.22,.045);
    box(hull,steel,.76*side,1.48,1.82,.05,.04,.44);
  }
  for(let j=0;j<11;j++)box(hull,rim,0,1.292,-2.48+j*.077,1.37,.035,.045);
  cyl(hull,rim,0,1.32,-.24,.86,.1,24);
  bake(hull);
  const lid=group(root,0,1.3,1.39);
  cyl(lid,steel,0,0,.39,.4,.056,24);
  box(lid,rim,0,.06,.51,.27,.07,.06);
  const shell=group(t);
  cyl(shell,green,0,.4,0,.97,.69,8).scale.z*=1.28;
  box(shell,rim,0,.38,-1.09,1.58,.43,.48);
  for(const s of [-1,1]){
    box(shell,steel,s*.76,.43,.48,.27,.48,.9).rotation.y=-s*.26;
    box(shell,glass,s*.49,.76,.36,.29,.11,.19);
    for(let j=0;j<3;j++)cyl(shell,rim,s*.91,.55,-.56+j*.16,.066,.36).rotation.z=-s*.76;
  }
  cyl(shell,steel,0,.765,0,.43,.06,20);
  cyl(shell,rubber,-.52,1.17,-.72,.012,1.12,6);
  bake(shell);
  for(const [z,r,d,c] of [[.3,.28,.7,rim],[1.53,.104,2.05,steel],[1.52,.16,.52,green],[2.65,.158,.38,rim],[2.85,.114,.03,0x080b0c]])
    cyl(gun,c,0,0,z,r,d).rotation.x=Math.PI/2;
  bake(gun);
  // Separate interior leaves the sightline through the forward vision slit unobstructed.
  const cab=group(t,0,.41,0);
  for(const s of [-1,1]){
    box(cab,rim,.68*s,0,.44,.19,1.32,1.8);
    box(cab,steel,.51*s,0,.88,.074,.7,.12);
    box(cab,rubber,.41*s,-.24,.72,.16,.14,.06);
    for(let j=0;j<4;j++)box(cab,j===1?white:blue,s*(.21+j*.056),-.2,.68,.033,.014,.015);
  }
  box(cab,rim,0,.34,.76,1.45,.3,.57);
  box(cab,green,0,-.35,.8,1.45,.38,.51);
  box(cab,rubber,0,-.24,.538,.31,.14,.038);
  for(let j=0;j<9;j++)box(cab,blue,(j-4)*.029,-.25,.516,.012,.04+.025*Math.cos(j),.005);
  bake(cab);cab.visible=false;
  Object.assign(v,{tank:{hull,t,gun,lid,cab,wheels,kick:0,next:0},name:'砺石 T-27',max:24,normal:18,accel:7,plate:true,door:null,passengerDoor:null,body:hull,wheels:[],turn:[],steeringWheel:null,pointer:null});
}
export function suspension(p,v,h,dt){
  if(v.afloat||v.wrecked||v.kind==='skate'){v.grade=0;return}
  const delta=h-p.y;
  if(!p.air){
    const rise=delta/dt,up=v.grade||0;
    if(Math.abs(p.speed)>9&&up>1.05&&rise<up*.52&&Math.abs(delta)<.18){
      p.air=true;p.vy=up;v.grade=0;
    }else v.grade=Math.abs(rise)<Math.abs(p.speed)*.55?up+(rise-up)*(1-Math.exp(-dt*19)):0;
  }
  if(p.air&&p.y+p.vy*dt<=h&&p.vy<0)v.compression=Math.min(.086,-p.vy*.015);
  v.compression=(v.compression||0)*Math.exp(-dt*9);
}
