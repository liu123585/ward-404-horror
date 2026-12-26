import {T,group,orb,cyl,put,bake} from './kit.js';

function companion(scene,cat){
  const root=group(scene),coat=cat?0xe5994a:0xb16939,cream=0xffedcf,ink=0x29222a;
  const torso=group(root),head=group(root,0,.39,.22),tail=group(root,0,.32,-.23);
  orb(torso,coat,0,.265,0,.144,.154,.279);
  orb(torso,cream,0,.235,.137,.131,.14,.146);
  for(const s of [-1,1]){
    for(const z of [-.16,.15]){
      orb(torso,coat,s*.081,.143,z,.052,.135,.057);
      orb(torso,cream,s*.081,.041,z+.02,.054,.041,.071);
    }
    if(cat){
      const ear=put(head,new T.ConeGeometry(.079,.18,12),coat,s*.097,.134,0);
      ear.rotation.z=-s*.25;
      orb(head,0xdf8b76,s*.10,.139,.034,.031,.052,.013).rotation.z=-s*.25;
    }else orb(head,0x603529,s*.15,.002,-.005,.062,.141,.082).rotation.z=s*.36;
    orb(head,cream,s*.035,-.047,cat?.131:.166,.059,.052,cat?.042:.075);
    orb(head,ink,s*.067,.012,.132,.022,.027,.014);
    orb(head,0xffffff,s*.067-.006,.021,.144,.007,.007,.004);
    if(cat)for(let j=0;j<3;j++)orb(torso,0x995530,s*.124,.31,.09-j*.09,.015,.073,.021).rotation.x=.21;
  }
  orb(head,coat,0,0,0,.166,.148,.154);
  orb(head,cat?0x9c5146:ink,0,-.025,cat?.169:.229,.029,.021,.021);
  cyl(torso,cat?0x218383:0xa83636,0,.326,.206,.128,.05);
  orb(torso,0xfad269,0,.286,.332,.026,.026,.009);
  const line=new T.CatmullRomCurve3([[0,0,0],[0,.08,-.099],[0,.23,-.142],[0,.32,cat?-.095:-.026]].map(p=>new T.Vector3(...p)));
  put(tail,new T.TubeGeometry(line,12,cat?.028:.044,8,false),coat,0,0,0);
  orb(tail,cream,0,.32,cat?-.095:-.026,.042,.049,.042);
  const bowl=group(root,0,.005,.49);
  cyl(bowl,0x298c97,0,.036,0,.124,.072);
  cyl(bowl,0xfff3d4,0,.074,0,.112,.012);
  for(let i=0;i<15;i++)orb(bowl,0x8d4a24,.021*Math.sqrt(i)*Math.sin(i*2.4),.097,.021*Math.sqrt(i)*Math.cos(i*2.4),.021,.018,.021);
  for(const part of [torso,head,tail,bowl])bake(part);
  bowl.visible=false;
  root.scale.setScalar(cat?.92:1.36);
  return {root,head,tail,bowl,cat,ate:-100};
}
export function campusPets(w,P,spots,notify){
  const pets=[];
  for(const [place,name,cat] of [['开元北门','橘猫 · 年糕',true],['世纪广场 · 大鼎','小狗 · 栗子',false]]){
    const anchor=spots.find(q=>q.name===place);
    if(!anchor)continue;
    // Find clear ground for the pet, bowl and the player's approach.
    for(let i=0;i<160;i++){
      const a=i*2.4,r=2+i*.14,x=anchor.x+Math.sin(a)*r,z=anchor.z+Math.cos(a)*r;
      const y=w.bridgeHeight(x,z);
      if(w.onRoad(x,z,.65)||[0,.7,1.65,2.22].some(k=>w.lake(x,z+k)!=null||
        Math.abs(w.bridgeHeight(x,z+k)-y)>.14||w.solid(x,z+k,.79,false,y)))continue;
      const p=companion(w.scene,cat);
      p.root.position.set(x,y,z);p.root.name=name;p.name=name;
      pets.push(p);spots.push({name,x,z:z+2.22,yaw:Math.PI});
      break;
    }
  }
  function nearby(){
    if(P.ride||P.air||P.swim||P.flying||P.board||P.seat||P.escalator||P.washUse||P.chargeUse)return;
    return pets.find(({root:{position:q}})=>Math.abs(P.y-q.y)<.76&&Math.hypot(P.x-q.x,P.z-q.z)<2.9&&
      !w.solid((P.x+q.x)/2,(P.z+q.z)/2,.16,false,q.y));
  }
  w.anim.push((x,z,t)=>{
    for(const p of pets){
      const {root,head,tail,bowl,ate,cat}=p,q=root.position;
      root.visible=Math.hypot(x-q.x,z-q.z)<65;
      if(!root.visible)continue;
      const age=t-ate,dip=age<4?Math.min(1,age*3,(4-age)*3):0;
      bowl.visible=age<4;
      head.position.y=.39-dip*(.197+.019*Math.sin(7*t))+.005*Math.sin(t*2);
      head.position.z=.22+.149*dip;
      head.rotation.x=dip*.69;
      head.rotation.y=(1-dip)*.22*Math.sin(t*1.4);
      tail.rotation.z=Math.sin(t*(cat?2:9))*(age<7?.84:.34);
    }
  });
  return {
    hint(t){const p=nearby();return p&&(t-p.ate<12?p.name+' · 吃饱啦':'[E] 投喂 '+p.name);},
    feed(t){
      const p=nearby();if(!p)return false;
      if(t-p.ate<12){notify('它吃饱啦，等一会儿再来');return true;}
      const q=p.root.position;
      p.root.rotation.y=Math.atan2(P.x-q.x,P.z-q.z);
      p.ate=t;notify(p.cat?'年糕低头吃起了猫粮':'栗子摇着尾巴吃起了狗粮');return true;
    }
  };
}
