import * as T from '../vendor/three.module.min.js';

// World-space lighting shared by the floor, road and building batches.
// No per-lamp shadow maps or screen-space overlays.
export const shaftsKY={value:0};
export const snowCover={value:0},iceCover={value:0},windPower={value:.47};
export const illumination={value:0},wet={value:0},dusk={value:0};
const stormTime={value:0};
const lightMap={value:null},overcast={value:0};
const up=new T.Vector3(0,1,0),sunAxis=new T.Vector3(),right=new T.Vector3(),vertical=new T.Vector3();
const view=new T.Vector3(),centre=new T.Vector3();
const daylight=new T.Vector3(-.84,1.13,.64).normalize();
const moon=new T.Vector3(.23,.32,.98).normalize();
const sunset=new T.Vector3(-146,34,-94).normalize();
export function focusShadow(sun,camera,night,mode,low,land){
  const pos=camera.position, s=sun.shadow;
  camera.getWorldDirection(view);
  const y=land(pos.x,pos.z);
  const height=Math.max(0,pos.y-y);
  const groundDistance=height/Math.max(.23,-view.y);
  // Use discrete extents for flyovers and keep a high resolution on foot.
  const radius=height<14?59:height<34?92:height<75?154:height<155?238:height<280?390:620;
  const ahead=T.MathUtils.clamp(groundDistance,18,radius*.8);
  centre.copy(pos).addScaledVector(view,ahead);
  centre.y=height<14?Math.max(y,pos.y-1.6):Math.max(y,Math.min(24,centre.y));
  sunAxis.copy(mode==='sunset'?sunset:night?moon:daylight);
  right.crossVectors(up,sunAxis).normalize();
  vertical.crossVectors(sunAxis,right);
  const texel=2*radius/s.mapSize.width;
  // Snapping in the light's basis fixes crawling along stationary steps and rails.
  for(const axis of [right,vertical]){
    const p=axis.dot(centre);
    centre.addScaledVector(axis,Math.round(p/texel)*texel-p);
  }
  const offset=radius+132;
  if(s.camera.right!==radius){
    Object.assign(s.camera,{left:-radius,right:radius,top:radius,bottom:-radius,near:1,far:offset*2});
    s.camera.updateProjectionMatrix();
  }
  s.normalBias=texel*(low?.62:.86);
  s.bias=-.013/offset;
  s.intensity=(night?.62:.98)*(1-.64*overcast.value);
  sun.target.position.copy(centre);
  sun.position.copy(centre).addScaledVector(sunAxis,offset);
}

function lampMap(sites,small){
  const ctx=document.createElement('canvas').getContext('2d');
  const n=small?1024:2048;
  ctx.canvas.width=ctx.canvas.height=n;
  ctx.fillStyle='#000';ctx.fillRect(0,0,n,n);
  const k=n/2304;
  ctx.scale(k,k);ctx.translate(1152,384);
  ctx.globalCompositeOperation='lighter';
  for(const p of sites){
    ctx.save();ctx.translate(p.x,p.z);ctx.rotate(-p.yaw);ctx.scale(.87,1.13);
    const g=ctx.createRadialGradient(0,0,0,0,0,12);
    g.addColorStop(0,'#f8f8f8');g.addColorStop(.32,'#a8a8a8');
    g.addColorStop(.65,'#393939');g.addColorStop(1,'#000');
    ctx.fillStyle=g;ctx.fillRect(-12,-12,24,24);ctx.restore();
  }
  const tex=new T.CanvasTexture(ctx.canvas);tex.flipY=false;
  return tex;
}


// A compact roof height field for reflected silhouettes and contact shading.
// Draw the *rendered* wings independently so the two open courtyards remain open.
const roofField={value:null};
function campusRoofs(world,small){
  const canvas=document.createElement('canvas');
  const n=small?768:1536;
  canvas.width=canvas.height=n;
  const ctx=canvas.getContext('2d');
  const map=new T.CanvasTexture(canvas);
  map.flipY=false;map.generateMipmaps=false;map.minFilter=T.LinearFilter;
  roofField.value=map;
  // Destruction is created lazily on the first shot or during save restore.
  let last=-1,active=null;
  return ()=>{
    const version=world.masonry?.revision||0;
    if(version===last&&active===world.masonry)return;
    last=version;active=world.masonry;
    const solids=(active?.buildings||world.buildings.map(b=>({b}))).slice()
      .sort((a,b)=>(a.b.h||0)-(b.b.h||0));
    ctx.setTransform(n/2304,0,0,n/2304,n/2,n/6);
    ctx.fillStyle='#000';ctx.fillRect(-1152,-384,2304,2304);
    for(const o of solids){
      const b=o.b;
      if(o.gone||!(b.h>1))continue;
      ctx.fillStyle='rgb('+Math.min(255,Math.round(2.5*(4+(b.level||0)+b.h)))+',0,0)';
      if(b.reflectWings){
        for(const [x,z,w,d,h] of b.reflectWings){
          ctx.fillStyle='rgb('+Math.min(255,Math.round(2.5*(4+(b.level||0)+h)))+',0,0)';
          ctx.fillRect(x,z,w,d);
        }
      }else if(o.shape)ctx.fill(o.shape);
      else if(b.renderRect){
        const [x,z,r,d]=b.renderRect;ctx.fillRect(x,z,r-x,d-z);
      }else if(b.pts?.length){
        ctx.beginPath();
        for(const [x,z] of b.pts)ctx.lineTo(x,z);
        ctx.closePath();ctx.fill();
      }
    }
    map.needsUpdate=true;
  };
}

// Sample the same map on an outgoing reflection ray. Bounded samples and a
// smooth height test keep distant windows stable when the player strafes.
const windowEnvironment=`
  uniform sampler2D roofField;
  uniform float campusNight,duskLight,cloudCover;
  varying vec3 paneWorld;
  float facadeAt(vec2 xz){
    return texture2D(roofField,(xz+vec2(1152.,384.))/2304.).r*102.-4.;
  }
  vec3 reflectedCampus(vec3 n, float seed){
    vec3 V=normalize(cameraPosition-paneWorld);
    vec3 R=reflect(-V,normalize(n));
    float fres=pow(1.-abs(dot(n,V)),3.);
    vec3 daylight=mix(vec3(.55,.76,.94),vec3(.065,.205,.41),smoothstep(.02,.63,R.y));
    vec3 gold=mix(vec3(1.,.45,.195),vec3(.31,.33,.53),smoothstep(.04,.57,R.y));
    vec3 sky=mix(daylight,gold,duskLight);
    sky=mix(sky,vec3(.42,.478,.51),cloudCover*.81);
    float cloud=sin(R.x*21.+R.z*6.)*.32+sin(44.*R.y-R.z*21.)*.19+sin(R.x*9.+R.y*17.)*.45;
    sky+=vec3(.36)*smoothstep(.12,.82,cloud)*smoothstep(.02,.38,R.y);
    vec3 env=mix(vec3(.058,.084,.071),sky,smoothstep(-.075,.074,R.y));
    vec3 nearWall=vec3(.132,.165,.194);
    float cover=0.;
    for(int i=0;i<8;i++){
      float d=4.5+float(i)*(3.5+float(i)*2.1);
      vec3 scan=paneWorld+d*R;
      float roof=facadeAt(scan.xz);
      float hit=step(.1,roof)*smoothstep(-1.1,1.1,roof-scan.y);
      cover=max(cover,hit*(1.-.32*smoothstep(72.,154.,d)));
    }
    env=mix(env,nearWall,cover);
    env=mix(env,vec3(.021,.039,.079)*(.41+.55*smoothstep(-.38,.43,R.y)),campusNight);
    return env*(.274+.328*fres)*(.81+seed*.28);
  }
`;
function paneShader(s){
  Object.assign(s.uniforms,{campusNight:illumination,duskLight:dusk,cloudCover:overcast,roofField});
  s.vertexShader='varying vec3 paneWorld;\n'+s.vertexShader.replace('#include <project_vertex>',
    '#include <project_vertex>\n paneWorld=(modelMatrix*vec4(transformed,1.)).xyz;');
  s.fragmentShader=windowEnvironment+s.fragmentShader;
}

// Use the draped geometry's actual position. The reflected lookup follows the
// eye over uneven streets. No luminous floating planes across kerbs or cutouts.
// Only up-facing, exposed surfaces near the recorded roof height collect snow.
export function snowOnRoofs(material){
  material.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{snowCover,roofField});
    s.vertexShader='varying vec3 roofWorld;\n'+s.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      vec4 roofPoint=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        roofPoint=instanceMatrix*roofPoint;
      #endif
      roofWorld=(modelMatrix*roofPoint).xyz;
    `);
    s.fragmentShader='varying vec3 roofWorld; uniform sampler2D roofField; uniform float snowCover;\n'+
      s.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        if(snowCover>.0){
          vec2 uv=(roofWorld.xz+vec2(1152.,384.))/2304.;
          float height=texture2D(roofField,uv).r*102.-4.;
          float upness=inverseTransformDirection(normalize(vNormal),viewMatrix).y;
          float dust=smoothstep(.63,.96,upness)*(1.-smoothstep(.45,1.55,abs(height-roofWorld.y)))*step(2.,height);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.78,.86,.95),dust*snowCover);
        }
      `);
  };
  return material;
}

// A seamless multi-scale field shared by lawns, concrete and asphalt.
// The red channel is broad variation, green is aggregate, blue is fine turf.
let field;
function terrainDetail(){
  if(field)return field;
  const n=512,data=new Uint8Array(n*n*4);
  let seed=38127;
  const sample=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)>>>24);
  for(let i=0;i<data.length;i+=4){
    data[i]=128;data[i+1]=sample();data[i+2]=sample();data[i+3]=255;
  }
  for(const [size,gain] of [[8,.47],[16,.24],[32,.16],[64,.09],[128,.04]]){
    const mask=size-1,grid=Uint8Array.from({length:size*size},sample);
    for(let y=0;y<n;y++){
      const v=y*size/n,row=(v|0)*size,next=(((v|0)+1)&mask)*size;
      let t=v%1;t=t*t*(3-2*t);
      for(let x=0;x<n;x++){
        const u=x*size/n,i=u|0,j=(i+1)&mask;
        let f=u%1;f=f*f*(3-2*f);
        const top=grid[row+i]*(1-f)+grid[row+j]*f,bot=grid[next+i]*(1-f)+grid[next+j]*f;
        data[(y*n+x)*4]+=Math.round((top*(1-t)+bot*t-128)*gain);
      }
    }
  }
  for(let i=0;i<66000;i++){
    const x=sample()*2+(i&1),y=sample()*2+((i>>1)&1),lean=sample()/90-1.1;
    const h=4+sample()%11,curve=.042*Math.sin(.061359*x+.036816*y);
    for(let j=0;j<h;j++)data[(((y+j)&511)*n+((x+Math.round((lean+curve*j)*j))&511))*4+2]=45+190*j/h;
  }
  // Packed fourth channel: chipped aggregate with a lit lip and dark base.
  for(let k=3;k<data.length;k+=4)data[k]=114+(sample()>>3);
  for(let i=0;i<18500;i++){
    const x=sample()*2+(i&1),y=sample()*2+((i>>1)&1),r=1+sample()%3;
    const tint=74+sample()*.45;
    for(let v=-r;v<=r;v++)for(let u=-r;u<=r;u++){
      if(u*u+v*v*1.35>r*r)continue;
      data[(((y+v)&511)*n+((x+u)&511))*4+3]=tint-(v+u*.55)*39/r;
    }
  }
  field=new T.DataTexture(data,n,n);
  field.wrapS=field.wrapT=T.RepeatWrapping;
  field.generateMipmaps=true;field.minFilter=T.LinearMipmapLinearFilter;field.magFilter=T.LinearFilter;
  field.anisotropy=8;field.needsUpdate=true;
  return field;
}

export function pavement(material,kind){
  const asphalt=kind==='asphalt',grass=kind==='grass';
  material.customProgramCacheKey=()=> 'campus-paving-'+kind;
  material.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{shaftsKY,fieldDetail:{value:terrainDetail()},streetLux:illumination,streetMap:lightMap,roadWet:wet,stormTime,roofField,snowCover});
    s.vertexShader='varying vec4 eyeShadowKY;varying vec3 groundXYZ;\n'+s.vertexShader.replace('#include <project_vertex>',
      '#include <project_vertex>\n groundXYZ=(modelMatrix*vec4(transformed,1.)).xyz;\n#if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0\n eyeShadowKY=directionalShadowMatrix[0]*vec4(cameraPosition,1.);\n#endif\n');
    s.fragmentShader=`varying vec4 eyeShadowKY;uniform float shaftsKY;varying vec3 groundXYZ;
      uniform sampler2D fieldDetail,streetMap,roofField; uniform float streetLux,roadWet,stormTime,snowCover;
      float foundation(vec2 p){return smoothstep(.046,.175,texture2D(roofField,(p+vec2(1152.,384.))/2304.).r);}
      float lampAt(vec2 p){return texture2D(streetMap,(p+vec2(1152.,384.))/2304.).r;}
      `+s.fragmentShader.replace('#include <opaque_fragment>',`
        vec3 eye=normalize(cameraPosition-groundXYZ);
        float fall=1.-smoothstep(115.,295.,distance(cameraPosition,groundXYZ));
        vec2 xz=groundXYZ.xz;
        float grain=texture2D(map,xz*.047).r;
        float underLamp=lampAt(xz);

        vec4 packedGrain=texture2D(fieldDetail,xz*.265)-.5;
        vec3 fleck=packedGrain.rgb;
        float closeUp=1.-smoothstep(3.,32.,distance(cameraPosition,groundXYZ));
        float patchA=texture2D(fieldDetail,xz*.019).r-.5;
        float patchB=texture2D(fieldDetail,mat2(.07,.09,-.09,.07)*xz).r-.5;
        ${grass?`
          float mow=sin(dot(xz,vec2(.43,1.56))+patchA*1.4);
          float turf=patchA*.54+patchB*.29+fleck.r*.21;
          outgoingLight*=vec3(.86,1.01,1.12)*(1.+turf+fall*(.04*mow+.53*fleck.b));
          outgoingLight.r*=1.+.63*turf;
          outgoingLight.b*=1.-.44*turf;
          float straw=smoothstep(.108,.285,patchA+.57*patchB+.21*fleck.r);
          outgoingLight*=mix(vec3(1.),vec3(1.44,.89,.65),straw*.74);
          float blades=texture2D(fieldDetail,mat2(.41,.31,-.31,.41)*xz).b-.5;
          float clump=smoothstep(-.16,.16,fleck.r+patchB*.6);
          outgoingLight*=1.+closeUp*(.89*blades+.37*fleck.b+.29*packedGrain.a);
          outgoingLight*=mix(vec3(.85,.81,.71),vec3(1.09,1.08,.96),clump);
          float dryTip=smoothstep(.18,.43,blades+.17*fleck.b)*closeUp;
          outgoingLight+=dryTip*vec3(.12,.084,.025)*(1.-streetLux);
          outgoingLight*=mix(vec3(1.),vec3(.59,.68,.74),roadWet);
        `:`
          outgoingLight*=1.+fall*(patchA*.24+patchB*.16+fleck.r*.17+fleck.g*.27);
          ${asphalt?`
            outgoingLight*=1.+closeUp*(1.02*packedGrain.a+.22*fleck.g);
            outgoingLight*=1.-.24*smoothstep(.14,.32,patchB+fleck.r*.35)*fall;
            float seam=abs(fract(vMapUv.y*.34+.13*fleck.r+.03*patchB)-.5);
            outgoingLight*=1.-.18*fall*(1.-smoothstep(.001,.009+fwidth(seam),seam));
            outgoingLight+=vec3(.024,.031,.044)*fall*pow(1.-abs(eye.y),5.)*(1.-streetLux);
          `:`
            vec2 slab=xz*vec2(1.67,3.33);
            slab.x+=mod(floor(slab.y),2.)*.5;
            vec2 slabID=floor(slab);
            float shade=fract(52.982*fract(dot(slabID,vec2(.06711,.00584))))-.5;
            outgoingLight*=1.+fall*shade*.16+closeUp*.52*packedGrain.a;
            vec2 edge=abs(fract(slab)-.5);
            float bevel=max(edge.x,edge.y);
            outgoingLight*=1.+closeUp*.13*smoothstep(.43,.477,bevel);
            vec2 aa=min(fwidth(xz)*vec2(1.67,3.33),vec2(.24));
            vec2 grout=smoothstep(vec2(.489)-aa,vec2(.499)+aa,edge);
            outgoingLight*=1.-.49*max(grout.x,grout.y)*(1.-smoothstep(5.,25.,distance(cameraPosition,groundXYZ)));
          `}
        `}
        if(fall>0.){
          vec2 d=vec2(2.75,0.);
          float occlusion=foundation(xz+d)+foundation(xz-d)+foundation(xz+d.yx)+foundation(xz-d.yx);
          outgoingLight*=1.-fall*min(.255,.144*occlusion);
        }
        vec3 pool=vec3(1.,.647,.308)*streetLux*underLamp*fall;
        outgoingLight+=pool*(diffuseColor.rgb*.89+${grass?'.004':'.026'});
        ${grass?`outgoingLight*=vec3(.91,.934,.93)*(.77+grain*.63);`:`
        if(roadWet>.001){
          float fres=pow(1.-clamp(eye.y,0.,1.),3.);
          float waterCover=smoothstep(.12,.66,grain+texture2D(map,xz*.29).g*.43);
          float sheen=roadWet*fall*${asphalt?'1.':'.65'}*(.42+.58*waterCover);
          // Break up long reflected light pools with two moving capillary waves.
          vec2 drift=vec2(stormTime*.066,-stormTime*.099);
          vec2 waves=texture2D(map,xz*.43+drift).rg-texture2D(map,xz*.57-drift.yx).gr;
          float shimmer=clamp(dot(waves,vec2(.8,1.2)),-.32,.32);
          vec2 reflectXZ=xz-eye.xz*(7./max(.14,eye.y))+waves*3.;
          float skyline=max(foundation(mix(xz,reflectXZ,.55)),foundation(reflectXZ));
          float reflection=lampAt(reflectXZ+vec2(grain*2.-.78));
          reflection+=.62*lampAt(mix(xz,reflectXZ,.48))+.34*lampAt(mix(xz,reflectXZ,.24));
          reflection*=1.+shimmer;
          vec3 sky=mix(vec3(.235,.302,.383),vec3(.029,.058,.103),streetLux);
          sky*=(1.-.68*skyline)*(1.+shimmer);
          outgoingLight*=1.-.43*sheen;
          outgoingLight+=sheen*(sky*(.09+.51*fres)+streetLux*vec3(1.,.62,.29)*reflection*(.26+fres*.84));
        }`}
        if(snowCover>0.){
          float drift=texture2D(map,xz*.013).g;
          float fine=texture2D(map,xz*.66).r;
          float spread=.49*drift+.34*grain+.17*fine;
          float depth=smoothstep(.0,.52,snowCover+spread*1.16-${grass?'.41':asphalt?'.86':'.68'});
          float lit=dot(outgoingLight,vec3(.24,.65,.11));
          vec3 frost=vec3(.76,.87,.99)*(.61+.52*spread)*mix(1.,.18,streetLux);
          frost*=.65+.35*clamp(lit*4.,0.,1.);
          outgoingLight=mix(outgoingLight,frost+pool*.65,depth*${asphalt?'.83':'.97'});
        }
        #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
          if(shaftsKY>.5 && streetLux<.1 && roadWet<.5){
            float airKY=0.;
            float dKY=distance(cameraPosition,groundXYZ);
            float phaseKY=pow(max(0.,dot(normalize(-vViewPosition),directionalLights[0].direction)),3.);
            for(int i=0;i<5;i++){
              vec4 rayKY=mix(eyeShadowKY,vDirectionalShadowCoord[0],(.5+float(i))*.2*min(1.,46./max(1.,dKY)));
              vec3 scKY=rayKY.xyz/rayKY.w;
              if(all(greaterThan(scKY,vec3(.01)))&&all(lessThan(scKY,vec3(.99))))
                airKY+=texture2DCompare(directionalShadowMap[0],scKY.xy,scKY.z-.0004);
            }
            outgoingLight+=vec3(1.,.86,.61)*(.003+.018*phaseKY)*airKY*smoothstep(3.,46.,dKY);
          }
        #endif
        #include <opaque_fragment>`);
    // Ease out shadows before the edge of the orthographic map reaches the road.
    s.fragmentShader=s.fragmentShader.replace('#include <shadowmap_pars_fragment>',
      T.ShaderChunk.shadowmap_pars_fragment.replace('return mix( 1.0, shadow, shadowIntensity );',
        'vec2 edge=min(shadowCoord.xy,1.-shadowCoord.xy); return mix(1.,shadow,shadowIntensity*smoothstep(0.,.11,min(edge.x,edge.y)));'));
  };
  return material;
}

// Batched boxes keep their own UV and a stable room seed across all triangles.
// A window stays lit or dark when the camera moves or the player revisits.
export function roomGlass(color,transparent=null,curtain=false){
  const m=transparent?transparent.clone():new T.MeshPhongMaterial({color,shininess:81,specular:0x668491});
  m.userData.roomGlass=true;
  m.customProgramCacheKey=()=>curtain?'atrium-glass':transparent?'dorm-room':'room-pane';
  m.onBeforeCompile=s=>{
    paneShader(s);
    s.vertexShader='attribute float roomSeed; varying vec3 roomUV;\n'+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n roomUV=vec3(uv,roomSeed);');
    s.fragmentShader='varying vec3 roomUV;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 N=inverseTransformDirection(normal,viewMatrix);
      float seed=roomUV.z;
      vec2 f=roomUV.xy;
      float edge=min(min(f.x,1.-f.x),min(f.y,1.-f.y));
      float reveal=smoothstep(0.,.088,edge);
      vec3 reflected=reflectedCampus(N,seed);
      ${curtain?`
      float floorLine=fract(paneWorld.y/3.91);
      float horizontal=smoothstep(.01,.1,floorLine)*(1.-smoothstep(.934,1.,floorLine));
      float gallery=smoothstep(.26,.73,floorLine);
      outgoingLight=outgoingLight*.47+reflected*(.68+.32*horizontal);
      outgoingLight+=vec3(.115,.103,.074)*campusNight*gallery*horizontal;
      `:`
      float lit=smoothstep(.46,.49,seed)*campusNight;
      float lamp=1.-smoothstep(.0,.57,length((f-vec2(.53,.78))*vec2(.61,1.)));
      float blindSide=step(.5,fract(seed*8.7));
      float draw=step(mix(f.x,1.-f.x,blindSide),.19+.41*fract(seed*5.187))*step(.41,seed);
      float pleats=draw*(.75+.14*cos(f.x*81.));
      float transom=smoothstep(.55,.67,f.y)*(1.-smoothstep(.74,.85,f.y));
      vec3 interior=mix(vec3(.84,.52,.238),vec3(.55,.665,.75),step(.89,seed));
      outgoingLight=outgoingLight*(.39+.43*seed)+reflected*(1.-.31*draw);
      outgoingLight+=vec3(.081,.083,.084)*pleats*(1.-campusNight);
      outgoingLight+=lit*interior*(.19+.66*lamp+.22*transom)*(1.-.45*pleats);
      outgoingLight*=.59+.41*reveal;
      diffuseColor.a=mix(diffuseColor.a,1.,lit*.54);
      `}
      #include <opaque_fragment>`);
  };
  return m;
}
export function roomBatch(geo,m){
  if(!m.material.userData.roomGlass||geo.hasAttribute('roomSeed'))return;
  const [x,y,z]=(m.material.transparent?m.parent:m).matrixWorld.elements.slice(12,15);
  const f=Math.sin(x*7.481+y*53.29+z*31.74)*37582.37;
  geo.setAttribute('roomSeed',new T.BufferAttribute(new Float32Array(geo.attributes.position.count).fill(f-Math.floor(f)),1));
}

export function shellWindows(m){
  m.onBeforeCompile=s=>{
    paneShader(s);
    s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
      vec2 pane=vec2(vMapUv.x*2.,vMapUv.y);
      vec2 p=fract(pane);
      float id=fract(sin(dot(floor(pane),vec2(41.9,11.5)))*8293.5);
      float frame=(step(.166,p.x)-step(.831,p.x))*(step(.265,p.y)-step(.792,p.y));
      float glass=step(.08,fract((p.x-.16)*4.39))*(1.-step(.601,p.y)*step(p.y,.628));
      if(frame*glass>.5){
        vec3 N=inverseTransformDirection(normal,viewMatrix);
        outgoingLight=outgoingLight*.65+reflectedCampus(N,id)*.72;
      }
      outgoingLight+=campusNight*frame*glass*step(.53,id)*vec3(.59,.39,.19)*(.47+p.y*.66);
      #include <opaque_fragment>`);
  };
  return m;
}

export function campusLight(scene,world,low){
  const lamps=(scene.userData.streetLights||[]).map(([x,z,yaw=0,s=1,y=0],i)=>({site:scene.userData.streetLights[i],
    x:x+2.5*s*Math.cos(yaw),z:z-2.5*s*Math.sin(yaw),y:y+8.05*s,yaw,
    range:18,power:46,color:0xffd49c
  }));
  let lampRevision=-1;
  const refreshLamps=()=>{
    if(lampRevision===(world.lampRevision||0))return;
    lampRevision=world.lampRevision||0;
    lightMap.value?.dispose();
    lightMap.value=lampMap(lamps.filter(p=>!p.site.broken),low);
  };
  refreshLamps();
  const refreshRoofs=campusRoofs(world,low);refreshRoofs();
  const sources=lamps.concat(scene.userData.porchLights||[]);
  // Two nearby pools illuminate people and walls. Fade across the next lamp's
  // distance, so swapping the third candidate in a row cannot flash.
  const near=[];
  if(!low)for(let i=0;i<2;i++){
    const l=new T.PointLight(0xffd49c,0,18,2);
    l.name='近景照明';scene.add(l);near.push(l);
  }
  const beam=new T.SpotLight(0xfff4dc,0,43,.47,.68,1.68);
  beam.name='车头近光';
  if(!low)scene.add(beam,beam.target);
  const sun=scene.children.find(l=>l.isDirectionalLight);
  const dir=new T.Vector3();
  function headlight(v,strength){
    const active=!!(strength&&v?.root.visible&&!v.wrecked&&!v.fallen&&!v.tip&&v.kind!=='cycle'&&v.kind!=='skate');
    if(!active){beam.intensity=0;return;}
    const q=v.root;
    const length=v.narrow?.98:v.kind==='truck'?2.9:v.kind==='parcel'?1.44:v.kind==='suv'?2.37:2.31;
    beam.position.set(0,v.narrow?1.02:v.kind==='truck'?1.1:.81,length).applyQuaternion(q.quaternion).add(q.position);
    dir.set(0,-.086,1).applyQuaternion(q.quaternion);
    beam.target.position.copy(beam.position).addScaledVector(dir,18);
    beam.intensity=strength*(v.narrow?80:191);
    beam.distance=v.narrow?28:43;
  }
  return (camera,night,weather,vehicle)=>{
    const level=night?1:weather==='sunset'?.48:0;
    refreshRoofs();refreshLamps();
    const climate=world.climate||{};
    overcast.value=climate.cloud||0;
    stormTime.value=(performance.now()*.001)%4096;
    illumination.value=level;wet.value=climate.rain||0;
    snowCover.value=climate.cover||0;
    iceCover.value=Number(!!climate.ice);
    windPower.value=climate.wind??.47;
    dusk.value=weather==='sunset'?1:0;
    focusShadow(sun,camera,night,weather,low,world.land);
    if(low)return;
    headlight(vehicle,level||overcast.value*.53);
    // A constant light count keeps the same shader variants across weather changes.
    if(!level){for(const l of near)l.intensity=0;return}
    const eye=camera.position;
    let first,second,third=29*29,d1=third,d2=third;
    for(const p of sources){
      if(p.site?.broken)continue;
      if(p.porch&&world.masonry?.collapsed(p.x,p.frontZ))continue;
      const dx=p.x-eye.x,dz=p.z-eye.z,dy=p.y-eye.y;
      const d=dx*dx+dz*dz+dy*dy;
      if(d>=third)continue;
      if(d<d1){third=d2;second=first;d2=d1;first=p;d1=d}
      else if(d<d2){third=d2;second=p;d2=d}
      else third=d;
    }
    for(let i=0;i<2;i++){
      const l=near[i],p=i?second:first;
      l.visible=true;
      if(!p){l.intensity=0;continue}
      const fade=T.MathUtils.smoothstep(Math.sqrt(third)-Math.sqrt(i?d2:d1),0,5);
      l.color.setHex(p.color);l.intensity=p.power*level*fade;
      l.distance=p.range;l.position.set(p.x,p.y,p.z);
    }
  };
}

export const downlight=new T.MeshPhongMaterial({color:0xffefcb});
downlight.onBeforeCompile=s=>{
  s.uniforms.campusNight=illumination;
  s.fragmentShader='uniform float campusNight;\n'+s.fragmentShader.replace('#include <opaque_fragment>',
    'outgoingLight+=vec3(2.,1.5,.9)*campusNight;\n#include <opaque_fragment>');
};
