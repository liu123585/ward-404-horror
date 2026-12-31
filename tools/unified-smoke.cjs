const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROME,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});try{
const p=await b.newPage({viewport:{width:900,height:540}});let errors=[];p.on('console',m=>{if(m.text().startsWith('parking ')||m.text().startsWith('auditKY'))console.log(m.text());if(m.type()==='error'&&/Shader Error|VALIDATE_STATUS/.test(m.text()))errors.push(m.text())});p.on('pageerror',e=>{console.error(e.message);errors.push(e.message)});p.setDefaultTimeout(130000);
await p.route('**/js/fleet.js*',async r=>{const response=await r.fetch();await r.fulfill({response,body:(await response.text()).replace('    instrumentSpeed,','    hulls,pavedHull,clearOfBeds,clearOfTrunks,instrumentSpeed,')})});
await p.route('**/js/main.js*',async r=>{let response=await r.fetch();await r.fulfill({response,body:await response.text()+'\nwindow.qa={game,T,gear,companion,flight,traffic,jump,chase,follow,move,play,pause,P,world,action,advance,renderer,keys,camera,mode:()=>mode,orbit:()=>!!orbit};'})});
await p.route('**/js/campus-action.js*',async r=>{const response=await r.fetch();await r.fulfill({response,body:(await response.text()).replace('return {groundMarks:', 'return {masonry,waterHit,splashes,impact,burst,waterTick,slots,groundMarks:')})});
await p.goto(process.argv[2]||'http://127.0.0.1:44295/dist/index.html',{waitUntil:'commit'});
await p.waitForFunction(()=>window.qa&&document.querySelector('#start:enabled'));
await p.evaluate(()=>{qa.renderer.setPixelRatio(.5);qa.renderer.setSize(480,300,false);document.querySelector('#start').click()});
console.log(await p.evaluate(()=>{const {traffic,world,jump,P,action,advance,keys}=qa;
const {gear}=qa;
const from=qa.camera.position.clone().set(10,15,12),dir=from.clone().set(0,-1,0);
const hit=gear.waterHit({lake:()=>1.6},from,dir,22);
if(!hit||Math.abs(hit.point.y-1.6)>.001)throw Error('water plane');
const n=gear.groundMarks().length;
gear.impact(world,hit,gear.slots[1],0);gear.burst(world,hit,gear.slots[8],0,P);gear.waterTick(.15);
if(gear.splashes.length!==2||gear.groundMarks().length!==n)throw Error('water fx');
const audit={},bad=[];
for(const v of traffic.list){
 const {x,y,z}=v.spawn,k=v.roadside?'road':v.charging?'charger':v.showCar?'display':v.kind;
 const n=audit[k]??=[0,0];n[0]++;
 if(world.surfaceAt(x,z,y)==='grass')n[1]++;
 const [a,b]=traffic.hulls[v.kind],t=v.homeYaw;
 const flags=[traffic.pavedHull(world,x,z,t,a,b,y),traffic.clearOfBeds(world,x,z,t,a,b,y),world.parkingAt?.(x,z,y)||traffic.clearOfTrunks(world,x,z,t,a,b)];
 if(flags.some(ok=>!ok))bad.push([v.kind,Math.round(x),Math.round(z),flags.map(Boolean)]);
}
console.log('parking',JSON.stringify(audit));
console.log('auditKY',traffic.list.length,bad.length,JSON.stringify(bad.slice(0,12)));
if(bad.length)throw Error('unsafe parking '+JSON.stringify(bad.slice(0,4)));
const medians=world.planters.filter(q=>q.median);
if(medians.length!==7)throw Error('median count');
for(const v of traffic.list){
 const p=v.root.position;
 if(medians.some(({pose})=>Math.abs(p.x)<7&&Math.abs(p.z-pose[1])<12))throw Error('median overlap '+v.name);
}
const gate=world.blocks.find(a=>a[5]===21.43&&a[2]-a[0]>68);
if(!gate||world.solid(0,0,.1,false,21.5))throw Error('gate roof');
const {T,game,companion}=qa;
const fixture=()=>({anim:[],structureRoots:[],buildings:[{name:'test',pts:[[0,0],[8,0],[8,8],[0,8]],level:0,c:[4,4],h:16,floors:4}]});
const mock=fixture(),m=gear.masonry(mock);
for(const [x,z] of [[1,1],[7,1],[7,7],[1,7],[4,4]])m.damage(new T.Vector3(x,1.15,z),gear.slots[8]);
mock.anim[0](0,0,0);mock.anim[0](0,0,2);
const saved=m.snapshot(),back=gear.masonry(fixture());back.restore(saved);
if(m.offset(4,4)!==4||back.offset(4,4)!==4||back.collapsed(4,4))throw Error('settlement '+JSON.stringify(saved));
const actor={root:new T.Group(),owner:{name:'QA'},pose(){}};
for(const kind of ['basketball','tennis','badminton']){
 if(!companion.invite(actor,kind))throw Error('invite '+kind);
 const q=companion.active; if(q.remaining!==(kind==='basketball'?180:150))throw Error('duration');
 q.remaining=.01;companion.tick(.02,2,true);
 if(companion.active||document.querySelector('#hud.court-live'))throw Error('timeout '+kind);
}
jump({x:0,y:22,z:0,yaw:0});Object.assign(P,{x:0,y:22,z:0,air:true,vy:-1});
for(let i=0;i<60;i++)game.integrate(1/60,i/60,traffic);
if(Math.abs(P.y-21.43)>.01)throw Error('landing '+P.y);
world.masonry=gear.masonry(world);
world.masonry.damage(new T.Vector3(0,21.43,0),gear.slots[8]);
for(let i=0;i<24;i++)game.integrate(1/60,i/60,traffic);
if(P.y>21)throw Error('floating '+P.y);
console.log('settled and restored, all sports timers, gate landing and cut',P.y);
let deep;
for(let z=280;z<=1020&&!deep;z+=12)for(let x=-680;x<560;x+=12){
 const h=world.lake(x,z);
 if(h!=null&&h-world.land(x,z)>4&&world.deck(x,z)==null&&!world.solid(x,z,.4,false,h)){deep={x,z,y:h-.85};break;}
}
if(!deep)throw Error('missing deep water');
Object.assign(P,deep,{vy:0,swim:true,diveDepth:0,diveAxis:1,air:false});
for(let i=0;i<75;i++)game.integrate(1/60,i/60,traffic);
if(!(P.y<deep.y-2))throw Error('dive '+P.y+' '+deep.y);
P.diveAxis=-1;
for(let i=0;i<95;i++)game.integrate(1/60,i/60,traffic);
if(Math.abs(P.y-deep.y)>.15)throw Error('surface');
const cars=traffic.list.filter(v=>v.showCar).map(v=>[v.name,v.base]);
const car=traffic.list.find(v=>v.showCar&&Math.abs(v.root.position.x+83)<1&&Math.abs(v.root.position.z-26)<1);
const p=car.root.position;jump({x:p.x+1.39,y:p.y-.055,z:p.z,yaw:0});Object.assign(P,{x:p.x+1.39,z:p.z,y:p.y-.055,air:false,windup:0});action('KeyF');
for(let i=0;i<100;i++)advance(1/60);
const z=P.z;keys.add('KeyW');for(let i=0;i<80;i++)advance(1/60);keys.clear();
if(traffic.active!==car||P.z-z<1||!world.classSeats.length||!document.querySelector('#screenMode'))throw Error('Entry or parking test failed');
return [qa.mode(),document.documentElement.hasAttribute('data-desktop'),!!document.querySelector('#screenMode'),cars,traffic.active===car,P.z-z,world.classSeats.length]}));
await p.keyboard.down("Alt");console.log('orbit',await p.evaluate(()=>qa.orbit()));await p.keyboard.up('Alt');console.log('release',await p.evaluate(()=>qa.orbit()),errors);if(errors.length)throw Error(errors[0])
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1})
