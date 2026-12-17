// Distances here are game metres, not traffic engineering advice.
export function laneLoop(radius, north = 19.5, south = 416) {
  const straight=south-north, curve=Math.PI*radius, length=2*(straight+curve);
  const wrap=s=>((s%length)+length)%length;
  function sample(s,out={}) {
    s=wrap(s);
    let x,z,yaw,turning=0;
    if(s<straight){x=-radius;z=north+s;yaw=0;}
    else if((s-=straight)<curve) {
      const a=s/radius;
      x=-radius*Math.cos(a);z=south+radius*Math.sin(a);yaw=a;turning=1;
    } else if((s-=curve)<straight){x=radius;z=south-s;yaw=Math.PI;}
    else {
      const a=(s-straight)/radius;
      x=radius*Math.cos(a);z=north-radius*Math.sin(a);yaw=Math.PI+a;turning=1;
    }
    Object.assign(out,{x,z,yaw,turning});
    return out;
  }
  return {radius,north,south,length,straight,curve,wrap,sample};
}
export const idleClearance=4.2;
// Cap BOTH desired speed and traveled distance: the latter prevents a fast
// rear vehicle crossing the buffer in a lagged browser frame.
export function followLimit(gap,leaderSpeed,desired) {
  const available=Math.max(0,gap-idleClearance);
  return {step:available,speed:Math.min(desired,Math.max(0,leaderSpeed)+available/1.3)};
}
