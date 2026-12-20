// The preview brake and actual move stop are separate. Preview from the
// half-width of actual vehicle parts, so adjacent sidewalks don't brake a car.
export function previewFootGap(parts, driver, direction, pedestrians, max) {
  const c=Math.cos(driver.yaw),s=Math.sin(driver.yaw);
  let gap=Infinity;
  for(const q of pedestrians){
    const h=q.y-driver.y;
    if(h<-.85||h>1.08)continue;
    const dx=q.x-driver.x,dz=q.z-driver.z;
    const lateral=dx*c-dz*s, along=(dx*s+dz*c)*direction;
    if(along<0||along>max+4.5)continue;
    for(const [widthCenter,longCenter,halfWidth,halfLong,angle=0] of parts){
      const across=Math.abs(Math.cos(angle))*halfWidth+Math.abs(Math.sin(angle))*halfLong;
      if(Math.abs(lateral-widthCenter)>across+.27)continue;
      const end=Math.abs(Math.cos(angle))*halfLong+Math.abs(Math.sin(angle))*halfWidth;
      const clearance=along-longCenter*direction-end-.32;
      if(clearance<gap)gap=clearance;
    }
  }
  return gap;
}
export function approachSpeed(gap,decel=7.5){
  if(!Number.isFinite(gap))return Infinity;
  return Math.sqrt(2*decel*Math.max(0,gap-.33));
}
