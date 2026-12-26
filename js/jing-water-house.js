import {box, group, rod, sign} from './kit.js';

// Retain the map footprint. The west counter follows the uploaded campus tour.
export function waterHouse(w,g,b){
  const [l,f,r,d]=b.rect, x=(l+r)/2,z=(f+d)/2,a=(r-l)/2,h=(d-f)/2;
  const house=group(g,x,0,z), trim=0xeeeae0, frame=0x354b52, metal=0xb3c3c5;
  box(house,0xded6c6,0,3.7,0,2*a,7.4,2*h);
  box(house,0xb5ae9f,0,7.47,0,2*a+.46,.18,2*h+.46);
  box(house,trim,0,7.71,0,2*a+.16,.32,2*h+.16);
  w.block(x,z,2*a,2*h,b.level+7.87);
  const west=group(house,-a,0,0,Math.PI/2);
  for(const [face,span,cols] of [[west,h,4],[group(house,a,0,0,-Math.PI/2),h,4],
    [group(house,0,0,-h),a,8],[group(house,0,0,h,Math.PI),a,8]]){
    box(face,trim,0,3.97,-.07,span*2,.19,.16);
    for(const y of [1.94,5.79]){
      if(face===west&&y<3)continue;
      for(let j=0;j<cols;j++){
        const u=((2*j+1)/cols-1)*span, width=1.45*span/cols;
        box(face,frame,u,y,-.05,width,1.95,.12);
        for(const s of [-1,1])box(face,0x507385,u+s*width*.24,y,-.13,width*.44,1.79,.05);
        box(face,trim,u,y-.99,-.13,width+.24,.09,.28);
      }
    }
  }
  box(west,frame,0,1.32,-.08,2.2,2.64,.17);
  for(const s of [-1,1]){
    box(west,0x426671,s*.53,1.34,-.18,.98,2.42,.05);
    box(west,metal,s*.13,1.27,-.25,.046,.42,.07);
  }
  box(west,trim,0,2.71,-.63,h*1.94,.16,1.34);
  box(west,0x125569,0,3.25,-.19,h*1.94,.91,.32);
  sign(west,'菁 园 热 水 房',0,3.25,-.365,4.14,.8,'#fff3d5','#125569');
  b.taps=[];
  for(const s of [-1,1]){
    const mid=s*3.62;
    box(west,0xb7b8ad,mid,.49,-.49,4.62,.98,.94);
    box(west,metal,mid,1,-.53,4.74,.1,1.04);
    box(west,0x3f595c,mid,1.052,-.55,4.55,.02,.74);
    w.block(l-.53,z-mid,1.06,4.74,b.level+1.08);
    for(let j=-2;j<=2;j++){
      const u=mid+j*.84;
      rod(west,metal,[u,1.46,-.04],[u,1.46,-.57],.039);
      rod(west,metal,[u,1.46,-.57],[u,1.31,-.57],.037);
      box(west,0xa53e35,u,1.524,-.29,.19,.055,.063);
      for(let k=-3;k<=3;k++)box(west,metal,u+k*.11,1.07,-.55,.035,.02,.74);
    }
    b.taps.push([l-1.94,z-mid]);
  }
}
