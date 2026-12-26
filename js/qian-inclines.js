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
      move(x,z,0);
      w.anim.push(move);
    }
    w.chunks.push([g,x,z,155]);
  }
}
