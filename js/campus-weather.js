import { T } from './kit.js';

const presets = Object.freeze({
  clear:{label:'晴天',wind:.47},
  sunset:{label:'夕阳',sky:1,haze:0xf2b38a,sun:0xffbd83,skyLamp:0xe0e3ff,soil:0xe6c1a9,scatter:.0041,light:2.45,wind:.25},
  fog:{label:'浓雾',sky:5,haze:0xb8c6cc,sun:0xe1e8e8,skyLamp:0xcddce0,soil:0x9babb5,scatter:.033,light:.38,cloud:.92,wind:.12},
  squall:{label:'暴雨',sky:6,haze:0x516477,sun:0x9bb4cb,skyLamp:0x879eb5,soil:0x677888,scatter:.022,light:.29,cloud:1,wind:1.5,rain:1},
  snow:{label:'大雪',sky:3,haze:0xd0dce5,sun:0xe3efff,skyLamp:0xdce9f6,soil:0xa8bbc7,scatter:.018,light:.67,cloud:1,wind:.78,flakes:1,cover:1,ice:true},
});
const order = Object.keys(presets), pi = Math.PI;
const hash = (i,j,k=0) => {
  const n = Math.sin(i*127.1+j*311.7+k*93.21)*43758.5453;
  return n-Math.floor(n);
};
const sq = (x,z)=>x*x+z*z;
const mix = T.MathUtils.lerp;

function atmosphere() {
  const dome = new T.Mesh(new T.SphereGeometry(750,32,16),new T.ShaderMaterial({
    side:T.BackSide, depthWrite:false, uniforms:{drift:{value:0},preset:{ value:1 }, night:{value:0}},
    vertexShader:`varying vec3 ray; void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`
      varying vec3 ray; uniform float drift; uniform int preset; uniform float night;
      float h(vec2 q){return fract(sin(dot(q,vec2(91.7,241.1)))*43757.3);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
      void main(){
        vec3 d=normalize(ray); float a=max(0.,d.y);
        vec3 color;
        vec3 ss=normalize(vec3(-146.,34.,-94.));
        float sd=length(d-ss);
        vec2 driftUV=vec2(-drift,drift*.23);
        vec2 skyUV=d.xz/(.17+a);
        float clouds=.50*n(skyUV*2.9+driftUV)+.27*n(skyUV*6.5+driftUV*2.25)
          +.15*n(skyUV*14.2+driftUV*4.55)+.08*n(skyUV*36.+driftUV*11.);
        float veil=smoothstep(.04,.38,a);
        if(preset==1){
          color=mix(vec3(.91,.51,.33),vec3(.17,.31,.58),smoothstep(0.,.65,a));
          color+=vec3(.37,.10,.025)*exp(-sd*3.3);
          color=mix(color,vec3(.92,.59,.46),smoothstep(.52,.81,clouds)*.6);
          color+=vec3(1.1,.64,.25)*(1.-smoothstep(.016,.019,sd));
        }else{
          vec3 lower=vec3(.62,.71,.79);
          vec3 upper=vec3(.38,.47,.59);
          color=mix(lower,upper,smoothstep(0.,.92,a));
          color=mix(color,lower*.83,smoothstep(.37,.75,clouds)*smoothstep(.05,.27,a));
          if(preset==5)color=mix(vec3(.47,.56,.61),vec3(.69,.77,.83),a);
          if(preset==6){
            color*=vec3(.38,.43,.52)*mix(1.,1.28-.89*clouds,veil);
            color+=vec3(.14,.17,.20)*exp(-a*9.)*(.65+.35*clouds);
          }
          if(preset==3)color=mix(color,vec3(.77,.826,.887),.37+.27*clouds);
          color*=mix(1.,.13,night);
        }
        gl_FragColor=vec4(color,1.);
        #include <colorspace_fragment>
      }`,
  }));
  dome.name='天气天空'; dome.renderOrder=-99; dome.frustumCulled=false;
  return dome;
}

function cloudParticles(count, isRain) {
  const data = new Float32Array(count*(isRain?6:3));
  const points = new T.BufferGeometry();
  points.setAttribute('position',new T.BufferAttribute(data,3).setUsage(T.DynamicDrawUsage));
  const colors=isRain?new T.LineBasicMaterial({color:0xbdd2e6,transparent:true,opacity:.48,depthWrite:false}):
    new T.PointsMaterial({color:0xf0f7ff,size:.078,transparent:true,opacity:.94,depthWrite:false});
  if(!isRain) colors.onBeforeCompile=(shader)=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',
      '#include <color_fragment>\n diffuseColor.a *= 1. - smoothstep(.28,.50,length(gl_PointCoord-.5));');
  };
  const obj=isRain?new T.LineSegments(points,colors):new T.Points(points,colors);
  obj.name=isRain?'近地雨线':'近地雪花'; obj.frustumCulled=false;
  const seed=Array.from({length:count},(_,i)=>[hash(i,3),hash(i,17),hash(i,23),hash(i,43)]);
  return {obj,data,count,seed};
}
function wetFilm() {
  // Shallow standing water: mottled film with a soft edge, subtle sky tint
  // and falling-drop rings; these are visual-only, not probes or physics.
  return new T.ShaderMaterial({
    uniforms:{clock:{value:0},afterDark:{value:0}},
    transparent:true, depthWrite:false, polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,
    vertexShader:`varying vec2 p; varying vec3 spot;
      void main(){
        p=uv*2.-1.;
        vec4 world=modelMatrix*instanceMatrix*vec4(position,1.);
        spot=world.xyz;gl_Position=projectionMatrix*viewMatrix*world;
      }`,
    fragmentShader:`
      varying vec2 p; varying vec3 spot; uniform float clock,afterDark;
      float h(vec2 q){return fract(sin(dot(q,vec2(97.1,251.7)))*43758.5);}
      void main(){
        float a=atan(p.y,p.x);
        float edge=length(p)+.07*sin(a*4.+.4)+.045*cos(a*7.);
        float fade=1.-smoothstep(.69,1.,edge);
        vec2 grid=spot.xz*3.6; vec2 cell=floor(grid);
        float k=h(cell);
        float age=fract(clock*(.85+k*.55)+k*11.);
        vec2 center=vec2(.29+h(cell+3.)*.4,.29+h(cell-11.)*.4);
        float ring=(1.-smoothstep(.012,.044,abs(length(fract(grid)-center)-age*.48)))*(1.-age);
        vec3 c=mix(vec3(.10,.14,.18),vec3(.35,.44,.53),.28+ring*.58)*mix(1.,.24,afterDark);
        float grazing=pow(1.-clamp(normalize(cameraPosition-spot).y,0.,1.),3.);
        c+=vec3(.13,.17,.22)*grazing*mix(1.,.14,afterDark);
        gl_FragColor=vec4(c,fade*(.19+.21*grazing+ring*.42));
        #include <colorspace_fragment>
      }`,
  });
}

export function campusWeather(scene, world, { mobile=false }={}) {
  const root=new T.Group(); root.name='校园天气'; root.visible=false; scene.add(root);
  const dome=atmosphere();
  const rain=cloudParticles(mobile?340:810,true), snow=cloudParticles(mobile?300:720,false);
  const maxRings=mobile?36:72,maxPuddles=mobile?18:38;
  const crown=new T.RingGeometry(.82,1,16).toNonIndexed();
  const vertices=Array.from(crown.attributes.position.array);
  crown.dispose();
  for(let i=0;i<7;i++){
    const a=2*pi*i/7,x=Math.cos(a),y=Math.sin(a);
    vertices.push(.56*x-.07*y,.56*y+.07*x,0,.56*x+.07*y,.56*y-.07*x,0,
      .87*x,.87*y,.3+.47*hash(i,4,6));
  }
  const impact=new T.BufferGeometry();
  impact.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  const rings=new T.InstancedMesh(impact,
    new T.MeshBasicMaterial({color:0xc9dce9,side:T.DoubleSide,opacity:.47,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}),maxRings);
  rings.name='雨滴溅落'; rings.frustumCulled=false; rings.count=0;
  const puddle=new T.InstancedMesh(new T.PlaneGeometry(2,2),wetFilm(),maxPuddles);
  puddle.name='路面浅积水'; puddle.frustumCulled=false; puddle.count=0;
  root.add(dome,rain.obj,snow.obj,rings,puddle);
  // A single print atlas, mirrored at alternating heel strikes.
  const stamp=document.createElement('canvas');stamp.width=64;stamp.height=128;
  const ink=stamp.getContext('2d');
  ink.fillStyle='#fff';
  for(const [x,y,rx,ry] of [[31,36,24,34],[26,70,14,20],[31,99,19,24]]){
    ink.beginPath();ink.ellipse(x,y,rx,ry,.08,0,2*pi);ink.fill();
  }
  for(let i=10;i<124;i+=10)ink.clearRect(0,i,64,2);
  const prints=new T.InstancedMesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({
    map:new T.CanvasTexture(stamp),side:T.DoubleSide,transparent:true,opacity:.46,depthWrite:false,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2}),mobile?22:42);
  prints.count=0;prints.name='雪地脚印';prints.frustumCulled=false;root.add(prints);
  // Foot impacts are separate from ambient rain rings, including on busy streets.
  const drops=new T.InstancedMesh(new T.SphereGeometry(1,5,3),
    new T.MeshBasicMaterial({color:0xd5edfc,transparent:true,opacity:.78,depthWrite:false}),56);
  drops.name='落脚水花';drops.frustumCulled=false;drops.count=0;root.add(drops);
  const contacts=[];
  function footfall(p,side,kind,lead){
    const cold=world.frozen;
    if((!cold&&!presets[mode].rain)||roofed(p.x,p.y,p.z)||p.flying)return kind;
    const c=Math.cos(p.yaw),s=Math.sin(p.yaw);
    const x=p.x+c*side*.116+s*lead,z=p.z-s*side*.116+c*lead;
    const y=land(x,z);
    if(world.lake?.(x,z)!=null||Math.abs(p.y-y)>.085||world.deck?.(x,z,p.y)!=null)return kind;
    if(roofed(x,y,z))return kind;
    kind=world.surfaceAt?.(x,z,y)??kind;
    if(!cold&&kind==='grass')return kind;
    if(contacts.length>=prints.instanceMatrix.count)contacts.shift();
    contacts.push({x,y:y+(kind==='grass'?.014:.055),z,side,yaw:p.yaw,born:elapsed,speed:Math.min(1,(p.gait||0)/7)});
    return cold?'snow':'wet';
  }
  function traces(cold){
    const life=cold?13:.31;
    prints.count=drops.count=0;
    while(contacts.length&&elapsed-contacts[0].born>life)contacts.shift();
    for(const m of contacts){
      const age=(elapsed-m.born)/life;
      if(!cold){
        if(rings.count<maxRings&&imprint(m.x,m.z,m.y+.032,.065+.21*age,.1+.23*age,
          0,0,rings,rings.count,.14*(1-age)**3))rings.count++;
        for(let i=0;i<7&&drops.count<drops.instanceMatrix.count;i++){
          const a=m.yaw+m.side*(.34+i*.41),t=age*(1+(i%3)*.14);
          if(t>=1)continue;
          const d=.046+t*(.15+.25*m.speed+.07*(i%2));
          const h=4*t*(1-t)*(.062+.067*m.speed+.02*(i%3));
          transform.position.set(m.x+Math.sin(a)*d,m.y+.026+h,m.z+Math.cos(a)*d);
          transform.rotation.set(0,a,0);
          transform.scale.set(.014,.016+.019*Math.abs(1-2*t),.019);
          transform.updateMatrix();drops.setMatrixAt(drops.count++,transform.matrix);
        }
        continue;
      }
      transform.position.set(m.x,m.y,m.z);
      transform.rotation.set(-pi/2,m.yaw+pi+m.side*.07,0,'YXZ');
      if(m.side<0)transform.rotateY(pi);
      transform.scale.set(.153,.32,1);
      transform.updateMatrix();
      prints.setMatrixAt(prints.count,transform.matrix);
      prints.setColorAt(prints.count++,shade.setHex(0x425471).lerp(white,age**3));
    }
    if(drops.count)drops.instanceMatrix.needsUpdate=true;
    if(prints.count){prints.instanceMatrix.needsUpdate=true;prints.instanceColor.needsUpdate=true;}
  }
  const white=new T.Color(0xffffff);
  const originalDome=scene.children.find(m=>m!==root && m.renderOrder===-100 && m.material?.uniforms?.dusk);
  const fill=scene.children.find(m=>m.isHemisphereLight), sun=scene.children.find(m=>m.isDirectionalLight);
  const shade=new T.Color(), transform=new T.Object3D(), up=new T.Vector3(0,0,1), norm=new T.Vector3();
  const cellSize=mobile?3.0:2.6, radius=mobile?4:5, side=2*radius+1;
  const ground=new Float32Array(side*side);
  let exposure='off';
  let mode='clear', elapsed=0, cellX=Infinity, cellZ=Infinity, muted=-1, before=null, lastFog;
  function land(x,z){ return world.land(x,z); }
  const paved=(x,z)=>world.surfaceAt?world.surfaceAt(x,z,land(x,z))!=='grass':world.onRoad?.(x,z,0);
  function blocked(x,z,y){
    if (world.conference?.floor?.(x,z)!=null ||
        world.market?.stair?.(x,z)!=null) return true;
    return world.solid?.(x,z,.25,true,y+.65);
  }
  function roofed(x,y,z){
    const yard=world.artsYard;
    if(yard&&Math.abs(x-yard.x)<yard.a&&Math.abs(z-yard.z)<yard.depth)return false;
    if(world.farmTeaching?.courts?.some(c=>Math.abs(x-c.x)<c.a&&Math.abs(z-c.z)<c.depth))return false;
    // Generic hollows and access corridors still stop flakes below their roofs.
    return world.buildings?.some(b=>b.rect&&x>b.rect[0]&&x<b.rect[2]&&z>b.rect[1]&&z<b.rect[3]&&
      y>(b.level??0)-.9&&y<(b.level??0)+(b.h??12)) ||
      world.zones?.some(b=>(b.contains?b.contains(x,z):Math.abs(x-b.x)<b.a&&Math.abs(z-b.z)<b.b) &&
        y<land(x,z)+(b.h??10));
  }
  function imprint(x,z,y,w,h,i,j,out,index,lift=1){
    const ex=.38, dx=(land(x+ex,z)-land(x-ex,z))/(2*ex),
      dz=(land(x,z+ex)-land(x,z-ex))/(2*ex);
    if(!Number.isFinite(dx+dz)||Math.abs(dx)+Math.abs(dz)>.28) return false;
    transform.position.set(x,y,z);
    norm.set(-dx,1,-dz).normalize();
    transform.quaternion.setFromUnitVectors(up,norm);
    transform.rotateZ(hash(i,j,6)*pi);
    transform.scale.set(w,h,lift);
    transform.updateMatrix();
    out.setMatrixAt(index,transform.matrix);
    return true;
  }
  // Grow precipitation outward over several frames. Reuse samples while
  // crossing cells and invalidate the grid on terrain damage or a new storm.
  const cells=Array.from(ground,(_,k)=>k).sort((a,b)=>{
    const dist=k=>(k%side-radius)**2+(Math.floor(k/side)-radius)**2;
    return dist(a)-dist(b);
  });
  const scratch=new Float32Array(ground.length);
  let dentCount=0,cursor=0;

  function rebuild(tx,tz) {
    dentCount=world.soil?.dents.length??0;
    const dx=tx-cellX,dz=tz-cellZ;
    scratch.set(ground);cursor=0;
    cellX=tx; cellZ=tz;
    ground.fill(NaN); puddle.count=0;
    if(Math.abs(dx)<side&&Math.abs(dz)<side){
      for(const k of cells){
        const col=k%side+dx,row=Math.floor(k/side)+dz;
        if(col>=0&&row>=0&&col<side&&row<side)ground[k]=scratch[row*side+col];
      }
    }
  }
  function populate(tx,tz){
    const until=performance.now()+1.6;
    for(let n=0;cursor<cells.length&&n<22;n++){
      if(n>=6&&performance.now()>until)break;
      const k=cells[cursor++],ix=k%side-radius,iz=Math.floor(k/side)-radius;
      ground[k]=NaN;
      const i=tx+ix,j=tz+iz,x=(i+.5)*cellSize,z=(j+.5)*cellSize, y=land(x,z);
      if(!Number.isFinite(y)||blocked(x,z,y)||roofed(x,y,z)) continue;
      const water=world.lake?.(x,z);
      ground[(iz+radius)*side+ix+radius]=water??y;
      if(water!=null)continue;
      if (!presets[mode].rain||world.soil?.dents.some(([a,b])=>sq(a-x,b-z)<10)||puddle.count>=maxPuddles||hash(i,j,8)>presets[mode].rain*.73||
          !paved(x,z)||!paved(x+.62,z)||!paved(x-.62,z)||
          !paved(x,z+.62)||!paved(x,z-.62)) continue;
      const size=.34+hash(i,j,10)*.52;
      if(imprint(x,z,y+.081,size*1.18,size,i,j,puddle,puddle.count)) puddle.count++;
    }
    puddle.instanceMatrix.needsUpdate=true;
  }
  function clearFx() {
    exposure='off';
    root.visible=false; before && restore();
    contacts.length=prints.count=drops.count=rings.count=0;cellX=cellZ=Infinity;
    muted=-1;
  }
  function restore() {
    if(!before) return;
    if(originalDome) originalDome.visible=before.dome;
    if(scene.background?.isColor && before.bg) scene.background.copy(before.bg);
    if(scene.fog){
      if(before.fog) scene.fog.color.copy(before.fog);
      if(scene.fog.density===lastFog) scene.fog.density=before.fogDensity;
    }
    if(fill && before.fill){ fill.color.copy(before.fill); fill.groundColor.copy(before.soil); fill.intensity=before.fi; }
    if(sun && before.sun){ sun.color.copy(before.sun); sun.intensity=before.si; }
    before=null;
  }
  function tick(dt,p,night=false,cameraPosition=null){
    if(mode==='clear' || !p || !Number.isFinite(p.x+p.y+p.z)) return;
    dt=T.MathUtils.clamp(dt||0,0,.08); elapsed+=dt;
    const preset=presets[mode], dark=Number(Boolean(night));
    const weatherNight=mode==='sunset'?0:dark;
    if(!before||muted!==dark){
      // The original sky rewrites these values on normal day/night switches.
      const old=before;
      before={dome:old?.dome??originalDome?.visible,bg:scene.background?.isColor?scene.background.clone():null,
        fog:scene.fog?.color.clone(),fogDensity:old?.fogDensity??scene.fog?.density,
        fill:fill?.color.clone(),soil:fill?.groundColor.clone(),fi:fill?.intensity,sun:sun?.color.clone(),si:sun?.intensity};
      muted=dark;
    }
    const h=Math.max(0,p.y-land(p.x,p.z));
    root.visible=true; dome.visible=true;
    if(originalDome) originalDome.visible=false;
    const c=cameraPosition?.position??cameraPosition??p;
    dome.position.set(c.x,c.y,c.z);
    const gust=Math.sin(elapsed*.71)+.52*Math.sin(elapsed*1.79+.61);
    const breeze=preset.wind*(1+.185*gust);
    world.flagBreeze=breeze;
    dome.material.uniforms.drift.value=elapsed*preset.wind*.021;
    dome.material.uniforms.preset.value=preset.sky;
    dome.material.uniforms.night.value=weatherNight;
    shade.setHex(preset.haze).multiplyScalar(weatherNight?.19:1);
    scene.background?.isColor && scene.background.copy(shade);
    if(scene.fog){
      scene.fog.color.copy(shade);
      if(Number.isFinite(scene.fog.density)) scene.fog.density=lastFog=preset.scatter/(1+(p.flying?h:0)/65);
    }
    if(fill){
      fill.color.setHex(preset.skyLamp);
      fill.groundColor.setHex(preset.soil);
      fill.intensity=weatherNight?1.01:(mode==='squall'?1.12:1.52);
    }
    if(sun){
      sun.color.setHex(preset.sun);
      sun.intensity=weatherNight?.41:preset.light;
    }
    const wet=!!preset.rain, cold=!!preset.flakes;
    const indoor=p.y<land(p.x,p.z)-1.1||roofed(p.x,p.y,p.z);
    exposure=!wet?'off':indoor?'shelter':world.lake?.(p.x,p.z)!=null?'water':
      paved(p.x,p.z)?'street':'open';
    rain.obj.visible=wet&&!indoor&&h<24;
    snow.obj.visible=cold&&!indoor&&h<24;
    drops.visible=rings.visible=puddle.visible=wet&&!indoor&&h<19;
    if(!rain.obj.visible&&!snow.obj.visible) return;
    const cx=Math.floor(p.x/cellSize),cz=Math.floor(p.z/cellSize);
    if(dentCount!==(world.soil?.dents.length??0))cellX=Infinity;
    if(cx!==cellX||cz!==cellZ)rebuild(cx,cz);
    if(cursor<cells.length)populate(cx,cz);
    const layer=wet?rain:snow, span=2*(radius+.5)*cellSize;
    const count=Math.ceil(layer.count*(wet?preset.rain:preset.flakes));
    layer.obj.geometry.setDrawRange(0,count*(wet?2:1));
    layer.obj.material.opacity=wet?.24+.36*preset.rain:.9;
    for(let i=0,n=0;i<count;i++){
      const [u,v,t,k]=layer.seed[i];
      // Tile the sample offsets in world space. Only drops at the edge wrap
      // when the player crosses a cell; the whole curtain never jumps.
      const ax=(cx+.5)*cellSize, az=(cz+.5)*cellSize,
        x=(u+Math.floor(ax/span-u+.5))*span,
        z=(v+Math.floor(az/span-v+.5))*span,
        ix=Math.floor(x/cellSize)-cx+radius, iz=Math.floor(z/cellSize)-cz+radius,
        gy=ground[iz*side+ix];
      const cycle=elapsed*(wet?(1.1+k*.47):(.115+k*.12))+t;
      const f=1-(cycle-Math.floor(cycle)), alt=Number.isFinite(gy)?gy+.045+f*(wet?15:13):p.y-70;
      const wind=wet?f*breeze*1.43:Math.sin(elapsed*(1.12+k)+i)*(.13+.27*k)+f*breeze*2.4;
      const driftZ=wet?-.31*f:Math.cos(elapsed*(.61+t)+i)*.39;
      layer.data[n++]=x+wind; layer.data[n++]=alt; layer.data[n++]=z+driftZ;
      if(wet){ layer.data[n++]=x+wind+(.048+.028*k)*breeze; layer.data[n++]=alt+.24+preset.rain*.34+k*.23; layer.data[n++]=z+driftZ-.014; }
    }
    layer.obj.geometry.attributes.position.needsUpdate=true;
    rings.count=0;
    traces(cold);
    if(rings.visible){
      for(let i=0;i<ground.length&&rings.count<maxRings;i++){
        const gy=ground[i]; if(!Number.isFinite(gy)) continue;
        const ix=cellX-radius+(i%side), iz=cellZ-radius+Math.floor(i/side);
        const x=(ix+mix(.21,.79,hash(ix,iz,12)))*cellSize,z=(iz+mix(.21,.79,hash(ix,iz,17)))*cellSize;
        if(sq(x-p.x,z-p.z)>169) continue;
        const phase=elapsed*(1.6+hash(ix,iz,13))+hash(ix,iz,14)*5.2;
        const f=phase-Math.floor(phase);
        if(f>.52*preset.rain) continue;
        const s=.038+f*.25;
        const y=world.lake?.(x,z)??land(x,z);
        if(Number.isFinite(y)&&imprint(x,z,y+.074,s,s,ix,iz,rings,rings.count,.001+.09*Math.max(0,1-f*4.5))) rings.count++;
      }
      rings.instanceMatrix.needsUpdate=true;
      puddle.material.uniforms.clock.value=elapsed;
      puddle.material.uniforms.afterDark.value=weatherNight;
    }
  }
  function set(value){
    if(!Object.hasOwn(presets,value)) return false;
    if(mode!==value){clearFx();mode=value;}
    world.climate=presets[mode];
    world.frozen=!!world.climate.ice;
    world.flagBreeze=world.climate.wind;
    return presets[mode].label;
  }
  function next(){return set(order[(order.indexOf(mode)+1)%order.length]);}
  function dispose(){
    delete world.flagBreeze;delete world.climate;delete world.frozen;
    prints.material.map.dispose();clearFx(); scene.remove(root);
    root.traverse(m=>{m.geometry?.dispose();m.material?.dispose();});
  }
  set('clear');
  return {footfall,get exposure(){return exposure},choices:order.map(key=>[key,presets[key].label]),tick,set,next,dispose,get mode(){return mode;},get label(){return presets[mode].label;}};
}
