// Distance-driven cycle; +Z points forward in the actor frame.
// A supporting shoe travels backwards by precisely the distance the body
// travels forwards. Swing recovery is a separate curve with toe clearance.
const tau = Math.PI * 2;
const unit = x => Math.max(0, Math.min(1, x));
const smooth = x => x*x*(3-2*x);
export function gaitStyle(speed) {
  const run=smooth(unit((speed-3.4)/2.5)), sprint=smooth(unit((speed-5.5)/3.1));
  const stride=unit(speed/.9);
  const cycle=1.58+.34*unit(speed/3.4)+.72*run+1.17*sprint;
  const support=.62-.22*run-.043*sprint;
  return {run,stride,cycle,support,sprint};
}
export function travelPhase(phase,meters,speed) {
  return (phase + Math.max(0,meters) / gaitStyle(speed).cycle * tau) % tau;
}
// Heel contacts occur at zero phase on each foot. Keep this shared with
// the visible gait so audio does not drift on speed changes or at wraparound.
export function contactSide(previous, next) {
  const phase=((previous%tau)+tau)%tau;
  const delta=((next-phase)%tau+tau)%tau;
  if(!Number.isFinite(delta)||delta<1e-7)return 0;
  const boundary=(Math.floor(phase/Math.PI)+1)*Math.PI;
  return phase+delta+1e-9>=boundary?(boundary>=tau?1:-1):0;
}
export function footfall(phase,side,gait,out={}) {
  const p=((phase/tau+(side===1?0:.5))%1+1)%1;
  const {support,cycle,run,sprint,stride}=gait;
  const planted=p<support, u=planted?p/support:(p-support)/(1-support);
  const span=cycle*support*stride;
  out.phase=p; out.planted=planted;
  out.z=(planted?.5-u:smooth(u)-.5)*span;
  // Hips pass over a stationary foot. Swing raises toes before accelerating,
  // peaks during recovery, then decelerates into heel-first contact.
  const arc=Math.sin(Math.PI*u);
  out.y=planted?0:arc*arc*(.137+.25*run+.123*sprint)*stride;
  const heel=.19*(1-.48*run), push=.31+.18*run;
  out.pitch=-stride*(planted?heel*(1-smooth(unit(u/.22)))-push*smooth(unit((u-.70)/.30)):
    -push*(1-smooth(unit(u/.46)))+heel*smooth(unit((u-.62)/.38)));
  return out;
}
