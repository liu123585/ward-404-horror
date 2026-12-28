import { T, box, canvas, clamp } from './kit.js';

const W=.186,D=.241,B=.023;
const ease=p=>{p=clamp(p,0,1);return p*p*(3-2*p);};
const ink=0x345957,paper=0xf2ead5,edge=0xd4c6a6;
const material=new T.MeshLambertMaterial({color:0xffffff,side:T.DoubleSide});
const fonts='"Microsoft YaHei","Noto Sans CJK SC",sans-serif';
const v=()=>new T.Vector3();
const fixedPlane=new T.PlaneGeometry(W-.017,D-.016), turnPlane=new T.PlaneGeometry(W-.017,D-.016);
function label(text,reading){
  return canvas(384,280,(g,w,h)=>{
    g.fillStyle='#3c6866';g.fillRect(0,0,w,h);
    g.strokeStyle='#b5b591';g.lineWidth=w*.004;g.strokeRect(w*.07,h*.079,w*.86,h*.842);
    g.fillStyle='#f5ecd1';g.textAlign='center';g.font='700 '+Math.round(w*.098)+'px '+fonts;
    g.fillText(reading?'开元读本':'课堂笔记',w*.50,h*.42);
    g.font='500 '+Math.round(w*.045)+'px '+fonts;g.fillText(text,w*.50,h*.62,w*.80);
  });
}
const textures=new WeakMap();
function sheets(course){
  if(textures.has(course))return textures.get(course);
  const pages=course.pages.map(([title,words],i)=>canvas(384,500,(g,w,h)=>{
    g.fillStyle='#fcf7e5';g.fillRect(0,0,w,h);
    g.fillStyle='#284b45';g.font='600 '+Math.round(w*.083)+'px '+fonts;
    g.fillText(title,w*.10,h*.148,w*.80);
    g.strokeStyle='#9aab8d';g.lineWidth=h*.0025;g.beginPath();g.moveTo(w*.10,h*.183);g.lineTo(w*.90,h*.183);g.stroke();
    g.fillStyle='#384941';g.font=Math.round(w*.063)+'px '+fonts;
    let line='', y=h*.285;
    for(const ch of words){
      const next=line+ch;
      if(g.measureText(next).width>w*.80){
        g.fillText(line,w*.10,y); y+=h*.080; line=ch;
      } else line=next;
    }
    g.fillText(line,w*.10,y);
    g.fillStyle='#66776e';g.textAlign='center';g.fillText(String(i+1),w*.50,h*.90);
  }));
  const result={pages,cover:label(course.title,course.reading)};
  textures.set(course,result);return result;
}
function mesh(o,geometry=fixedPlane,y=.022){
  const m=new T.Mesh(geometry,material.clone());
  m.rotation.set(-Math.PI/2,0,Math.PI);
  m.position.y=y; m.castShadow=false;
  o.add(m);
  return m;
}
const map=(o,texture)=>{
  if(o.material.map!==texture){o.material.map=texture;o.material.needsUpdate=true;}
};
function leaf(parent,s){
  const hinge=new T.Group();parent.add(hinge);
  box(hinge,ink,s*W*.5,-.004,0,W,.009,D).castShadow=false;
  box(hinge,paper,s*W*.5,.006,0,W-.009,.019,D-.008).castShadow=false;
  box(hinge,edge,s*(W-.006),.012,0,.014,.013,D-.013).castShadow=false;
  const m=mesh(hinge);
  m.position.x=s*W*.5;
  const top=new T.Mesh(new T.PlaneGeometry(W-.01,D-.009),material.clone());
  // Cover is on the underside when that half lies open on the desk.
  top.position.set(s*W*.5,-.009,0); top.rotation.set(Math.PI/2,0,Math.PI);
  hinge.add(top);
  return {hinge,m,top};
}
export function classroomBook(scene){
  const root=new T.Group(), pose=new T.Group(); root.add(pose);
  root.name='classroom-world-book';root.visible=false;scene.add(root);
  // Camera faces local +Z, so its screen-left is the book's +X.
  const left=leaf(pose,1),right=leaf(pose,-1);
  const spine=box(pose,ink,0,.004,0,.022,.019,D);
  spine.castShadow=false;
  const turn=new T.Group();turn.name='classroom-turning-page';pose.add(turn);turn.visible=false;
  const page=mesh(turn,turnPlane,.025);
  const reverse=mesh(turn,turnPlane,.0235);
  reverse.rotation.z=0;
  page.material.side=T.FrontSide;reverse.material.side=T.BackSide;
  const desk=v(),hold=v(),at=v(),rot=new T.Quaternion(),mix=T.MathUtils.lerp;
  const pagePin=v(), handLocal=v(), elbowLocal=v(),worldDir=v();
  let anchor=null, course=null, art=null, phase='closed', current=0, to=0, elapsed=0;
  const lengths={take:.58,put:.51,turn:.43};
  function setPage(){
    map(left.m,art.pages[current]);map(right.m,art.pages[current+1]);
    turn.visible=false;
  }
  function init(s,data){
    anchor=s;course=data;art=sheets(data);phase='closed';current=to=0;elapsed=0;
    root.visible=true;
    root.position.set(s.chairX,s.y,s.chairZ);root.rotation.set(0,s.yaw,0);
    const d=s.desk??{front:.86,top:.808};
    desk.set(.012,d.top+.016,d.front);
    hold.set(.012,Math.max(1.066,d.top+.20),Math.max(.44,Math.min(d.front-.12,.61)));
    map(left.top,art.cover);map(right.top,art.cover);
    setPage();render();
  }
  function clear(){
    root.visible=false;turn.visible=false;anchor=null;course=art=null;
    phase='closed';current=to=elapsed=0;
  }
  function takeOrPut(){
    if(!anchor||!['closed','read'].includes(phase))return false;
    phase=phase==='closed'?'take':'put';elapsed=0;
    return true;
  }
  function flip(direction){
    if(phase!=='read')return false;
    to=clamp(current+2*direction,0,course.pages.length-2);
    if(to===current)return false;
    phase='turn';elapsed=0;
    const s=Math.sign(to-current);
    map(page,art.pages[current+(s>0?1:0)]);
    map(reverse,art.pages[to+(s>0?0:1)]);
    map(s>0?right.m:left.m,art.pages[to+(s>0?1:0)]);
    render();return true;
  }
  function render(){
    const t=ease(elapsed/(lengths[phase]??1));
    const openness=phase==='take'?ease((t-.20)/.8):phase==='put'?1-ease(t/.78):phase==='closed'?0:1;
    const lift=phase==='take'?t:phase==='put'?1-t:phase==='closed'?0:1;
    const travel=phase==='take'||phase==='put';
    at.copy(desk).lerp(hold,lift);
    at.x+=.085*(1-openness);
    if(travel)at.y+=.056*Math.sin(t*Math.PI);
    pose.position.copy(at);pose.rotation.x=-.16*lift;
    left.hinge.rotation.z=Math.PI*.988*(1-openness);
    right.hinge.rotation.z=0;
    turn.visible=phase==='turn';
    if(turn.visible){
      const sign=Math.sign(to-current);
      turn.rotation.z=-sign*Math.PI*t;
      page.position.x=reverse.position.x=-sign*W*.5;
    }
    root.updateMatrixWorld(true);
  }
  function tick(dt){
    if(!anchor)return;
    if(lengths[phase]){
      elapsed+=dt;
      if(elapsed>=lengths[phase]){
        if(phase==='turn'){current=to;setPage();}
        phase=phase==='put'?'closed':'read';
        elapsed=0;
      }
    }
    render();
  }
  // World-aligned points. Both views reach for the actual book rather than
  // a screen overlay; fingers move onto the animated page during the flip.
  function hands(s,point,elbow,direction){
    if(!anchor||phase==='closed')return false;
    handLocal.set(s*.169,.025,-.067);
    const t=clamp(elapsed/(lengths[phase]??1),0,1);
    const turnSide=-Math.sign(to-current);
    if(phase==='turn'&&s===turnSide){
      const join=ease(t/.23)*(1-ease((t-.84)/.16));
      const target=pagePin.set(s*(W-.045),.028,-.055);
      target.applyAxisAngle(axisZ,turn.rotation.z);
      handLocal.lerp(target,join);
    }
    pose.localToWorld(point.copy(handLocal));
    root.localToWorld(elbow.copy(elbowLocal.set(s*.242,.79,.15)));
    root.getWorldQuaternion(rot);
    direction.copy(worldDir.set(s*-.38,-.09,1).applyQuaternion(rot));
    return true;
  }
  return {root,init,clear,takeOrPut,flip,tick,hands,
    get phase(){return phase;},get page(){return current;},get course(){return course;},
    get anchor(){return anchor;},get dir(){return Math.sign(to-current);}};
}
const axisZ=new T.Vector3(0,0,1);
