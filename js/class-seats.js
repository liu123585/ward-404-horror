import { box, sign } from './kit.js';

const deskWood=0xbc9369, woodEdge=0x846248, chairWood=0xa97d54, metal=0x405663;
const cell=5, roomPoint=(r,x,z)=>{
  const s=Math.sin(r.yaw), c=Math.cos(r.yaw);
  return [r.x+c*x+s*z,r.z-s*x+c*z];
};
const key=(i,j)=>i+8192*j;

export function addClassSeat(w,r,u,v,aisle){
  const [chairX,chairZ]=roomPoint(r,u,v),[x,z]=roomPoint(r,u+aisle,v);
  const seats=r.seats??=[], all=w.classSeats??=[], cells=w.classSeatCells??=new Map();
  w.classSeats=all; w.classSeatCells=cells;
  const n=seats.length+1, label=r.code?r.code+' 教室':'教室';
  const s={kind:'classSeat',name:label+' · '+n+'号座位 · 坐下',
    x,y:r.y,z,chairX,chairZ,yaw:r.yaw,site:r.site,floor:r.floor,radius:.65,room:r};
  seats.push(s); all.push(s);
  const k=key(Math.floor(x/cell),Math.floor(z/cell));
  if(!cells.has(k))cells.set(k,[]);
  cells.get(k).push(s);
}

export function blockModelProp(w,x,y,z,yaw,u,v,width,depth,top,bottom=0){
  const s=Math.sin(yaw),c=Math.cos(yaw);
  const a=u*c+v*s,b=-u*s+v*c;
  const hw=Math.abs(c)*width+Math.abs(s)*depth,hd=Math.abs(s)*width+Math.abs(c)*depth;
  w.block(x+a,z+b,hw,hd,y+top,y+bottom-.2);
}

export function buildClassSeats(w,g,r) {
  // Put one bank on each side of the middle aisle. Only fit outer banks when
  // a real side aisle and a usable stand point fit between the seats and walls.
  const wide=r.width>=7.8, row0=-r.depth*.265;
  const banks=[[-1.12,.80],[1.12,-.80]];
  if(wide) banks.push([-r.width/2+1.28,-.78],[r.width/2-1.28,.78]);
  r.seats=[];
  for(let row=0;row<2;row++){
    const v=row0+row*1.46;
    for(const [u,aisle] of banks){
      const desk=v+.92;
      box(g,deskWood,u,.773,desk,.90,.065,.465);
      box(g,woodEdge,u,.734,desk+.193,.87,.042,.036);
      for(const x of [-.36,.36]) {
        for(const z of [-.165,.165]) box(g,metal,u+x,.356,desk+z,.046,.714,.046);
        box(g,metal,u+x,.089,desk,.052,.04,.397);
      }
      box(g,0xf4e5bc,u-.18,.825,desk+.018,.25,.029,.182);
      box(g,0x4c7377,u+.19,.824,desk+.043,.155,.031,.168);
      // Leave clear space for the knees and backpack. The existing seated IK
      // targets the floor and lap; a high rear board would intersect the backpack.
      box(g,chairWood,u,.473,v,.525,.065,.615);
      box(g,chairWood,u,.778,v-.385,.50,.30,.06);
      for(const x of [-.21,.21]) {
        box(g,metal,u+x,.225,v+.235,.043,.45,.043);
        box(g,metal,u+x,.421,v-.384,.043,.842,.045);
        box(g,metal,u+x,.192,v-.043,.045,.041,.615);
      }
      const [deskX,deskZ]=roomPoint(r,u,desk);
      const [backX,backZ]=roomPoint(r,u,v-.068);
      w.block(deskX,deskZ,.90,.465,r.y+.825,r.y-.21);
      w.block(backX,backZ,.53,.735,r.y+.95,r.y-.21);
      addClassSeat(w,r,u,v,aisle);
    }
  }
  // The book and seat are decoration until the player chooses E from the aisle.
  sign(g,r.seats.length+' 个可用座位',0,2.84,r.depth/2-.335,2.45,.27,'#f9f5e0','#30545b');
}

export function closestClassSeat(w,p,limit=Infinity){
  if(!w.classSeatCells)return null;
  const i=Math.floor(p.x/cell),j=Math.floor(p.z/cell);
  let best=null;
  for(let u=i-1;u<=i+1;u++)for(let v=j-1;v<=j+1;v++)
    for(const s of w.classSeatCells.get(key(u,v))??[]){
      if(Math.abs(p.y-s.y)>.67)continue;
      const d=(s.x-p.x)**2+(s.z-p.z)**2;
      if(d>=limit||d>=s.radius**2)continue;
      const r=s.room,c=Math.cos(r.yaw),t=Math.sin(r.yaw);
      const a=p.x-r.x,b=p.z-r.z;
      if(Math.abs(c*a-t*b)>r.width/2-.16||Math.abs(t*a+c*b)>r.depth/2-.15)continue;
      best=s;limit=d;
    }
  return best;
}
