// Loose props only. The playable character, scripted shots and vehicle contacts
// keep their own controllers. Restitution is a velocity ratio (<1 dissipates energy).
export const earthGravity=9.81;
export function fallStep(y,vy,ground,dt,restitution=.31) {
  const height=Math.max(0,y-ground);
  const next=height+vy*dt-.5*earthGravity*dt*dt;
  if(next>0) return {y:ground+next,vy:vy-earthGravity*dt,hit:false};
  const impact=Math.sqrt(Math.max(0,vy*vy+2*earthGravity*height));
  const remaining=Math.max(0,dt-(vy+impact)/earthGravity);
  const rebound=Math.max(0,Math.min(.85,restitution))*impact;
  if(rebound<.24||remaining>=2*rebound/earthGravity)return {y:ground,vy:0,hit:true,rest:true};
  return {y:ground+Math.max(0,rebound*remaining-.5*earthGravity*remaining**2),
    vy:rebound-earthGravity*remaining,hit:true,rest:false};
}
