import {roomGlass} from './campus-light.js';
const paneGlass=roomGlass(0x335269);
import {box,sign} from './kit.js';
import {railTop} from './handrails.js';

const plaster=0xd9d5c8,edge=0xaba99f,frame=0x465257,blue=0x315667;
const numerals='①②③④⑤⑥⑦⑧⑨⑩⑪⑫⑬⑭⑮⑯⑰⑱⑲';
export function residence(w,g,q,b){
  const {x,y,z,a,b:h,dormStyle:o}=q;
  if(o.area!=='嘉园')return;
  const levels=q.lifts[0].levels.map(t=>t-y);
  const title='嘉园'+numerals[o.i-1];
  for(const s of [-1,1]){
    box(g,plaster,0,b.h+.19,s*h,2*a+.33,.44,.29);
    box(g,edge,s*a,b.h+.19,0,.27,.44,2*h);
    for(let i=1;i<levels.length;i++){
      const Y=levels[i],dy=(levels[i+1]??b.h)-Y;
      const count=Math.max(2,Math.floor(2*h/4));
      for(let j=0;j<count;j++){
        const v=(j-(count-1)/2)*(2*h/count);
        if(v>h-4.25)continue;
        box(g,paneGlass,s*(a+.142),Y+dy*.52,v,.084,dy*.54,1.67);
        box(g,frame,s*(a+.21),Y+dy*.52,v,.081,dy*.55,.05);
        box(g,edge,s*(a+.21),Y+dy*.25,v,.21,.092,1.91);
      }
    }
    const U=s*(a-3.65);
    box(g,plaster,U,b.h+1,0,5.12,2.1,Math.min(7,h));
    box(g,edge,U,b.h+2.13,0,5.45,.18,Math.min(7,h)+.3);
    for(let i=-2;i<=2;i++)box(g,frame,U,b.h+1+i*.11,Math.min(7,h)/2+.052,2.41,.047,.13);
    if(o.i!==2) {
      box(g,plaster,0,6.46,s*(h+.36),6.4,2.02,.21);
      sign(g,title,0,6.49,s*(h+.49),5.16,1.34,'#925726',null,s<0?Math.PI:0);
      // Projecting stair bays divide the long elevations.
      const pairs=Math.floor(a/21);
      for(let k=1;k<=pairs;k++){
        const u=(k/(pairs+1))*a;
        for(const side of [-1,1]){
          const start=4.15,end=b.h+.47;
          box(g,plaster,u*side,(start+end)/2,s*(h+.24),3.46,end-start,.72);
          box(g,blue,u*side,(start+end)/2,s*(h+.64),2.63,end-start-.78,.13);
          box(g,frame,u*side,(start+end)/2,s*(h+.74),.074,end-start-.78,.083);
          for(const t of levels.slice(2))box(g,edge,u*side,t,s*(h+.74),2.81,.18,.22);
        }
      }
    }
  }
  box(g,0x989991,0,b.h-.095,0,a*2,.19,h*2);
  if(o.i!==2)return;
  // Shallow drum and glazed bands, with a clear portal on the south axis.
  const r=5.7,center=h-4.28;
  function arc(radius,from,to,low,high,color){
    const count=Math.ceil((to-from)*16);
    for(let k=0;k<count;k++){
      const angle=from+(k+.5)*(to-from)/count;
      const mesh=box(g,color,radius*Math.sin(angle),(low+high)/2,center+radius*Math.cos(angle),
        2*radius*Math.tan(.5*(to-from)/count)+.012,high-low,.159);
      mesh.rotation.y=angle;
    }
  }
  for(const s of [-1,1]){
    const range=(a,b)=>s>0?[a,b]:[-b,-a];
    arc(r,...range(.31,1.56),0,4.56,plaster);
    arc(r,...range(.555,1.56),4.56,18.49,plaster);
    for(let i=0;i<3;i++)arc(r+.034,...range(.658,.79),5.66+i*3.67,8.67+i*3.67,blue);
    for(let j=0;j<5;j++)arc(7.3-j*.312,...range(.294,1.45),0,.085+j*.087,edge);
  }
  for(const [base,top] of [[4.53,5.67],[8.71,9.13],[12.15,13.87],[15.91,18.49]])
    arc(r+.04,-1.57,1.57,base,top,plaster);
  arc(r+.23,-.86,.86,3.67,4.89,0x145888);
  for(const [lo,hi] of [[5.67,8.71],[9.13,12.15],[13.87,15.91]]){
    box(g,blue,0,(lo+hi)/2,h+1.21,6.05,hi-lo,.19);
    for(let j=-3;j<=3;j++)box(g,frame,j*.99,(lo+hi)/2,h+1.33,.082,hi-lo,.15);
    box(g,edge,0,lo+.67,h+1.33,6.03,.065,.13);
  }
  sign(g,title,0,12.91,h+1.57,3.58,1.19,'#efaf52',null,0);
  for(const s of [-1,1]){
    // Actual floor heights drive the galleries and rail collisions.
    const U=s*12.08,len=12.84;
    for(let j=0;j<4;j++){
      const u=s*(6.17+j*4.05);
      box(g,plaster,u,9.28,h+2.03,.32,18.56,.33);
      w.block(x+u,z+h+2.03,.32,.33,y+18.56,y-.16);
    }
    for(let k=1;k<=5;k++){
      const t=levels[k],rear=z+h,front=rear+2.21;
      box(g,plaster,U,t-.165,h+.83,len,.33,2.89);
      if(k===5)continue;
      box(g,plaster,U,t+.29,h+2.21,len,.58,.16);
      box(g,frame,U,t+1.05,h+2.21,len,.071,.067);
      for(let j=0;j<=14;j++)box(g,frame,U+(j/14-.5)*len,t+.82,h+2.21,.044,.49,.044);
      w.block(x+U,front,len,.16,y+t+1.08,y+t-.22);
      railTop(w,x+U,front,0,len,.16,y+t+1.085,'嘉园二号楼连廊');
      for(const edge of [-1,1]){
        const end=U+edge*len/2;
        box(g,frame,end,t+.53,h+1.14,.09,1.06,2.18);
        w.block(x+end,rear+1.14,.11,2.2,y+t+1.05,y+t-.21);
      }
      (w.jiaGalleries??=[]).push({x:x+U,z:rear,y:y+t});
    }
  }
  w.routes.push({name:q.n+' · 二层南廊',x:x+12.08,z:z+h+1.07,y:y+levels[1],yaw:0});
}

// The wall is solid above a door, not across its threshold.
export function galleryWall(w,g,q,b){
  const {x,z,a,b:h,y}=q,levels=q.lifts[0].levels;
  for(let k=1;k<levels.length;k++){
    const t=levels[k]-y,height=(levels[k+1]??(y+b.h))-levels[k];
    function section(l,r,low,window){
      const u=(l+r)/2,width=r-l;
      box(g,plaster,u,t+(height+low)/2,h,width,height-low,.2);
      w.block(x+u,z+h,width,.2,y+t+height-.03,y+t+low-.08);
      if(!window)return;
      const bays=Math.max(1,Math.round(width/3.47));
      for(let j=0;j<bays;j++){
        const center=l+width*(j+.5)/bays;
        box(g,paneGlass,center,t+height*.54,h+.13,width/bays*.59,height*.52,.08);
        box(g,frame,center,t+height*.54,h+.21,.055,height*.53,.062);
        box(g,edge,center,t+height*.28,h+.19,width/bays*.65,.094,.245);
      }
    }
    if(k===5){section(-a,a,0,true);continue}
    section(-a,-13.31,0,true);section(-10.85,10.85,0,true);section(13.31,a,0,true);
    for(const s of [-1,1])section(s*12.08-1.23,s*12.08+1.23,2.57,false);
  }
}
