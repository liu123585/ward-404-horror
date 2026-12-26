import { T, box, bake, rod, group, sign } from './kit.js';

// Adapt the two west approaches in the supplied walk-through to our floor heights.
export function westInclines(w,q) {
  const wall=q.x-q.a, y=q.y, steel=0x465461, trim=0xc2cbd0, ink=0x17232a;
  const glass=new T.MeshPhongMaterial({color:0x84cbd8,transparent:true,opacity:.33,depthWrite:false,shininess:85});
  q.decks=[];
  for(const covered of [true,false]) {
    const dir=covered?-1:1, rise=covered?4:8, run=covered?8.70:14.76, count=covered?27:47;
    const v=covered?Math.min(13.25,q.b-16.8):8.625;
    const x=wall-2.15, z=q.z+v-dir*(run+1.9), half=1.15;
    const title='乾园餐厅 · '+(covered?'玻璃顶扶梯 ↑ 2F':'露天直达扶梯 ↑ 3F');
    const deck={x:wall,z:q.z+v,y:y+rise,v,rise};
    q.decks.push(deck);
    (w.westDecks??=[]).push(deck);
    (w.escalators??=[]).push({x,y,z,dir,run,rise,half,title,floor:1+rise/4});
    w.routes.push({name:title,x,y,z:z-dir*2.25,yaw:dir>0?0:Math.PI});
    const g=group(w.scene,x,y,z,dir>0?0:Math.PI);
    const slope=(c,u,h,width,height)=> {
      box(g,c,u,h+rise/2,run/2,width,height,Math.hypot(run,rise)).rotation.x=-Math.atan2(rise,run);
    };
    slope(steel,0,-.37,2.54,.49);
    box(g,steel,0,-.1,-.85,2.69,.22,1.7);
    box(g,0xe4be54,0,.019,-.15,2.24,.016,.085);
    for(const side of [-1,1]){
      const k=half*side;
      slope(glass,k,.54,.055,.91);
      slope(trim,k,.12,.18,.15);
      rod(g,ink,[k,1,0],[k,rise+1,run],.074);
      for(const end of [0,1]){
        const dz=end?1:-1, t=end*run, h=end*rise;
        box(g,glass,k,h+.51,t+dz*.39,.068,.95,.78);
        rod(g,ink,[k,h+1,t],[k,h+1,t+dz*.68],.072);
        for(let j=0;j<8;j++){
          const pt=i=>[k,h+.57+.43*Math.cos(i*Math.PI/8),t+dz*(.68+.43*Math.sin(i*Math.PI/8))];
          rod(g,ink,pt(j),pt(j+1),.073);
        }
      }
      box(g,steel,side*1.39,1.58,-1.38,.13,3.16,.14);
      box(g,0x433249,side*1.39,.58,-.78,.17,1.16,1.55);
      w.block(x+dir*k,z+dir*run/2,.16,run,y+rise+1.1,y-.35);
      for(let j=0;j<=7;j++){
        const h=rise*j/7,t=run*j/7;
        box(g,trim,k,h+.51,t,.055,.95,.055);
        if(!covered)continue;
        box(g,steel,side*1.39,h+1.48,t,.093,3.05,.093);
        if(side===1)box(g,j===2||j===5?0xffefbf:steel,0,h+2.98,t,2.9,.098,.105);
      }
      if(covered){
        slope(glass,side*1.39,1.47,.046,2.72);
        slope(steel,side*1.39,2.98,.13,.13);
        box(g,glass,side*1.39,1.5,-.69,.05,3,1.38);
        sign(g,side>0?'面 食':'小 炒',side*1.285,1.89,-1.47,.43,1.05,'#ffe9bb',side>0?'#23635e':'#863f30');
      }
    }
    if(covered)slope(glass,0,2.99,2.84,.045);
    box(g,steel,0,3,-.71,2.96,.125,1.56);
    box(g,steel,0,3.2,-1.45,2.96,.76,.17);
    sign(g,covered?'二楼餐厅欢迎您':'三楼餐厅 · 直达',0,3.2,-1.55,2.87,.67,'#922f1e','#fff2cf');
    const d=run+1.9;
    box(g,steel,dir*.21,rise-.155,d,3.92,.29,3.84);
    box(g,trim,dir*.21,rise-.01,d,3.92,.034,3.84);
    box(g,0xe6e0cb,dir*.21,rise+3.16,d,3.98,.18,3.92);
    for(const s of [-1,1]){
      box(g,steel,-dir*1.61,(rise+3.1)/2,d+s*1.8,.17,rise+3.1,.17);
      box(g,steel,dir*1.88,rise/2,d+s*1.8,.19,rise,.19);
    }
    for(const across of [false,true]){
      const u=across?.21:-1.61,t=across?d+1.8:d;
      box(g,glass,dir*u,rise+.57,t,across?3.65:.07,1,across?.07:3.6);
      box(g,steel,dir*u,rise+1.12,t,across?3.65:.11,.1,across?.11:3.6);
      for(let j=-5;j<=5;j++)box(g,trim,dir*(u+(across?j*.36:0)),rise+.56,t+(across?0:j*.36),.047,1.11,.047);
      w.block(x+u,z+dir*t,across?3.65:.11,across?.11:3.6,y+rise+1.14,y+rise-.35);
    }
    w.block(x,deck.z-dir*1.85,3.8,.1,y+rise+1.1,y+rise-.32);
    sign(g,'餐厅入口  '+(dir>0?'←':'→'),.18,rise+2.58,d+1.73,2.38,.49,'#fff','#215c5f');
    bake(g);
    movingSteps(w,g,run,rise,count);
    w.chunks.push([g,x,z,155]);
  }
}

function movingSteps(w,g,run,rise,count){
    // One moving flight in two instanced draws, kept out of the static mesh batch.
    const step=run/count, matrix=new T.Matrix4();
    for(const edge of [false,true]){
      const mesh=new T.InstancedMesh(new T.BoxGeometry(2.18,edge?.014:.21,edge?.033:step+.004),
        new T.MeshLambertMaterial({color:edge?0xf4cd62:0x49565b}),count);
      mesh.frustumCulled=false;
      g.add(mesh);
      const move=(_x,_z,time)=>{
        if(!g.visible)return;
        const phase=(time*2.25/step)%1;
        for(let j=0;j<count;j++){
          const t=(j+phase)*step;
          mesh.setMatrixAt(j,matrix.makeTranslation(0,t*rise/run+(edge?.008:-.105),t-(edge?step*.42:0)));
        }
        mesh.instanceMatrix.needsUpdate=true;
      };
      move(0,0,0);
      w.anim.push(move);
    }
}

// Jiayuan: the outdoor flight is on the right when facing the south facade.
export function southIncline(w,q){
  const v=22.9,x=q.x+v,wall=q.z+q.b,run=6.73,z=wall+2.47+run;
  const y=w.land(x,z),rise=q.y+4-y, half=1.09;
  const title='嘉园餐厅 · 南侧室外扶梯 ↑ 2F';
  w.jiaLanding=q.southDeck={x,z:wall,y:q.y+4,v};
  (w.escalators??=[]).push({x,z,y,run,rise,dir:-1,half,title,floor:2});
  w.routes.push({name:title,x,y:w.land(x,z+1.9),z:z+1.9,yaw:Math.PI});
  const g=group(w.scene,x,y,z,Math.PI),steel=0x53656b;
  const glass=new T.MeshPhongMaterial({color:0x85b2b6,transparent:true,opacity:.37,depthWrite:false});
  box(g,steel,0,-.09,-.64,2.44,.18,1.34);
  box(g,steel,0,rise/2-.37,run/2,2.47,.48,Math.hypot(rise,run)).rotation.x=-Math.atan2(rise,run);
  box(g,0xa0aaa7,0,rise-.146,run+1.24,3.12,.3,2.53);
  for(const s of [-1,1]){
    const u=s*half;
    box(g,glass,u,rise/2+.58,run/2,.075,.83,Math.hypot(rise,run)).rotation.x=-Math.atan2(rise,run);
    rod(g,0x233138,[u,1.04,0],[u,rise+1.04,run],.075);
    for(let j=0;j<=10;j++)box(g,steel,u,rise*j/10+.54,run*j/10,.065,.97,.063);
    for(const f of [.47,.84]){
      const h=rise*f-.45;
      box(g,steel,s*.84,h/2,run*f,.17,h,.23);
      w.block(x+s*.84,z-run*f,.17,.23,y+h);
    }
    box(g,glass,u,rise+.5,run+1.24,.08,1,2.48);
    box(g,steel,u,rise+1.04,run+1.24,.12,.09,2.48);
    box(g,steel,u,.51,-.58,.17,1.02,1.16);
    w.block(x+u,z-run/2,.15,run,y+rise+1.12,y-.4);
    w.block(x+u,wall+1.24,.14,2.5,q.y+5.1,q.y+3.6);
  }
  box(g,0xeec659,0,.024,-.14,2.04,.035,.082);
  sign(g,'上行  ↑  二楼',0,.036,-.77,1.93,.55,'#fff','#20745b').rotation.set(-Math.PI/2,0,Math.PI);
  bake(g);
  movingSteps(w,g,run,rise,30);
  w.chunks.push([g,x,z,140]);
}

// Jingyuan's two flights run parallel to the south wall, in opposite directions.
export function jingFlights(w,q){
  const wall=q.z+q.b,run=11.21,west=6.95,east=west+run;
  const glass=new T.MeshPhongMaterial({color:0x74a7b0,transparent:true,opacity:.36,depthWrite:false});
  const rail=0x354448, metal=0x92a1a6;
  q.jingDecks=[];
  for(const first of [true,false]){
    const dir=first?1:-1, floor=first?2:3, x=q.x+(first?west:east), z=wall+(first?6.25:2.42);
    const y=first?w.land(x,z):q.y+4,rise=q.y+4*(floor-1)-y;
    const title='菁园餐厅 · 南侧折返扶梯 ↑ '+floor+'F';
    const v=first?east+1.55:west-1.55, width=3.12, depth=first?7.59:3.79;
    const deck={x:q.x+v,v,z:wall,y:y+rise,depth};
    q.jingDecks.push(deck);
    (w.jingDecks??=[]).push(deck);
    (w.escalators??=[]).push({x,z,y,run,rise,dir,axisX:true,half:1.08,title,floor});
    w.routes.push({name:title,x:x-dir*1.58,z,y:first?w.land(x-1.58,z):y,yaw:dir*Math.PI/2});
    const g=group(w.scene,x,y,z,dir*Math.PI/2);
    const ramp=(paint,u,h,W,H)=>box(g,paint,u,rise/2+h,run/2,W,H,Math.hypot(run,rise)).rotation.x=-Math.atan2(rise,run);
    ramp(metal,0,-.36,2.42,.51);
    if(first)box(g,rail,0,-.08,-1.05,2.45,.18,2.12);
    for(const side of [-1,1]){
      const u=side*1.08;
      ramp(glass,u,.54,.07,.91);
      rod(g,rail,[u,1.06,0],[u,1.06+rise,run],.075);
      for(let j=0;j<=10;j++)box(g,metal,u,rise*j/10+.52,run*j/10,.061,1,.065);
      for(let j=0;j<8;j++){
        const t=(j+.5)/8;
        w.block(x+dir*run*t,z-dir*u,run/8+.01,.1,y+rise*t+1.32,y+rise*t-.42);
      }
    }
    bake(g);movingSteps(w,g,run,rise,34);
    w.chunks.push([g,x,z,130]);
    const landing=group(w.scene,deck.x,deck.y,wall);
    box(landing,metal,0,-.15,depth/2,width,.31,depth+.02);
    for(const s of [-1,1]){
      const offset=s*1.48;
      for(const dz of [.2,depth-.14]){
        const h=deck.y-q.y;
        box(landing,rail,offset,-h/2,dz,.16,h,.17);
        w.block(deck.x+offset,wall+dz,.16,.17,deck.y,q.y-.2);
      }
      const guard=(lo,hi)=>{
        const mid=(lo+hi)/2;
        box(landing,glass,offset,.55,mid,.07,1.04,hi-lo);
        box(landing,rail,offset,1.08,mid,.10,.10,hi-lo);
        w.block(deck.x+offset,wall+mid,.12,hi-lo,deck.y+1.11,deck.y-.32);
      };
      if(s===dir)guard(0,depth);
      else{
        guard(0,1.22);
        if(first)guard(3.6,5.08);
      }
    }
    box(landing,glass,0,.52,depth,width,1.04,.08);
    box(landing,rail,0,1.08,depth,width,.10,.12);
    w.block(deck.x,wall+depth,width,.1,deck.y+1.13,deck.y-.32);
    w.chunks.push([bake(landing),deck.x,wall,150]);
  }
}
