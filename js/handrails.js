// Rail tops are narrow landing surfaces, never walk-up steps.
export function railTop(w,x,z,yaw,width,length,top,section){
  const grid=w.handRails??=new Map(),c=Math.cos(yaw),s=Math.sin(yaw);
  const a=Math.max(.29,width/2+.05),b=length/2+.02;
  const item={x,z,c,s,a,b,top,section};
  const dx=Math.abs(c)*a+Math.abs(s)*b+.5,dz=Math.abs(s)*a+Math.abs(c)*b+.5;
  for(let i=Math.floor((x-dx)/8);i<=Math.floor((x+dx)/8);i++)
    for(let j=Math.floor((z-dz)/8);j<=Math.floor((z+dz)/8);j++){
      const id=i*4096+j;
      if(!grid.has(id))grid.set(id,[]);
      grid.get(id).push(item);
    }
}
export function railAt(w,x,z,y,reach=.01){
  const items=w.handRails?.get(Math.floor(x/8)*4096+Math.floor(z/8));
  if(!items)return null;
  let hit=null;
  for(const r of items){
    if(r.top>y+reach||r.top<y-1.9||r.top<=hit?.top)continue;
    const a=x-r.x,b=z-r.z;
    if(Math.abs(a*r.c-b*r.s)<=r.a&&Math.abs(a*r.s+b*r.c)<=r.b)hit=r;
  }
  return hit;
}
