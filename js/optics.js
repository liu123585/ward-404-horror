import * as T from '../vendor/three.module.min.js';
import {iceCover,shaftsKY} from './campus-light.js';

// One reflected view for the nearest visible flat water body. Oblique
// near clipping rejects underwater terrain without recompiling the scene.
export function optics(renderer,scene,camera,mobile){
  T.ShaderChunk.fog_fragment=T.ShaderChunk.fog_fragment.replace("gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );",`float hazeKY=smoothstep(55.,360.,vFogDepth)*.19;gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(dot(gl_FragColor.rgb,vec3(.2126,.7152,.0722)))*vec3(.89,.97,1.06),hazeKY);gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,fogFactor);`);
  let preset=1;
  try{const n=localStorage.getItem('kaiyuan.render.3');if(['0','1','2'].includes(n))preset=Number(n)}catch{}
  if(mobile)preset=0;
  const mirror=new T.PerspectiveCamera(),frustum=new T.Frustum(),vp=new T.Matrix4();
  const plane=new T.Plane(),dir=new T.Vector3(),at=new T.Vector3(),clip=new T.Vector4(),q=new T.Vector4();
  const mirrored=new T.Matrix4(),mirrorMap={value:null},strength={value:0},level={value:0};
  const lakes=[];
  let rt,last=-10,updates=0,stress=0;
  function install(mat){
    const before=mat.onBeforeCompile;
    mat.customProgramCacheKey=()=> 'kaiyuan-lake-2';
    mat.onBeforeCompile=s=>{
      before(s);
      Object.assign(s.uniforms,{kyMirror:mirrorMap,kyStrength:strength,kyLevel:level,kyVP:{value:mirrored}});
      s.fragmentShader='uniform sampler2D kyMirror;uniform mat4 kyVP;uniform float kyStrength,kyLevel;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
        if(kyStrength>0.001 && uIce<.5 && abs((cameraPosition.y-(vec4(vViewPosition,0.)*viewMatrix).y)-kyLevel)<.055){
          vec4 coordKY=kyVP*vec4(lakeXZ.x,kyLevel,lakeXZ.y,1.);
          vec2 uvKY=coordKY.xy/max(.001,coordKY.w)*.5+.5;
          uvKY+=(vec2(waveA,waveB)-.235)*vec2(.035,.079)*(1.+uRain);
          vec2 borderKY=smoothstep(vec2(.005),vec2(.085),min(uvKY,1.-uvKY));
          vec3 reflectionKY=texture2D(kyMirror,uvKY).rgb;
          outgoingLight=mix(outgoingLight,reflectionKY,kyStrength*borderKY.x*borderKY.y*(.24+.54*grazing)*(1.-.6*shoal));
        }
        #include <opaque_fragment>`);
    };
  }
  function register(world){
    for(const m of scene.children)if(m.userData.waterKY){
      if(!lakes.length)install(m.material);
      m.updateMatrixWorld();lakes.push({m,b:new T.Box3().setFromObject(m)});
    }
  }
  function refresh(time,dt,playing){
    stress=T.MathUtils.clamp(stress+(dt>.029?1:-.35),0,45);
    shaftsKY.value=Number(playing&&preset===2&&stress<18);
    strength.value=0;
    if(!playing||preset!==2||iceCover.value>.5||stress>28||camera.position.y>38)return;
    camera.updateMatrixWorld();frustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    let best=null,distance=preset===2?90:48;
    for(const item of lakes){
      if(!item.m.visible||item.m.userData.slopeKY||camera.position.y<item.m.position.y+.12||!frustum.intersectsBox(item.b))continue;
      const d=item.b.distanceToPoint(camera.position);
      if(d<distance){distance=d;best=item.m;}
    }
    if(!best)return;
    const y=best.position.y;
    if(!rt)rt=new T.WebGLRenderTarget(preset===2?640:384,preset===2?360:216);
    if(level.value!==y||time-last>=(preset===2?.10:.19)||time<last){
      last=time;level.value=y;
      mirror.position.copy(camera.position);mirror.position.y=2*y-camera.position.y;
      camera.getWorldDirection(dir);dir.y*=-1;
      mirror.up.set(0,1,0).applyQuaternion(camera.quaternion);mirror.up.y*=-1;
      mirror.lookAt(at.copy(mirror.position).add(dir));mirror.updateMatrixWorld();
      mirror.projectionMatrix.copy(camera.projectionMatrix);
      plane.set(at.set(0,1,0),-y-.025).applyMatrix4(mirror.matrixWorldInverse);
      clip.set(...plane.normal.toArray(),plane.constant);
      const a=mirror.projectionMatrix.elements;
      q.set((Math.sign(clip.x)+a[8])/a[0],(Math.sign(clip.y)+a[9])/a[5],-1,(1+a[10])/a[14]);
      if(Math.abs(clip.dot(q))<.0001)return;
      clip.multiplyScalar(2/clip.dot(q));a[2]=clip.x;a[6]=clip.y;a[10]=clip.z+1;a[14]=clip.w;
      mirror.projectionMatrixInverse.copy(mirror.projectionMatrix).invert();
      mirrored.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse);
      const prev=renderer.getRenderTarget(),auto=renderer.shadowMap.autoUpdate;
      const hidden=scene.children.filter(m=>m.visible&&(m.userData.waterKY||m.isCamera||m===camera));
      try{
        hidden.forEach(m=>m.visible=false);renderer.shadowMap.autoUpdate=false;
        renderer.setRenderTarget(rt);renderer.render(scene,mirror);updates++;
      }finally{
        hidden.forEach(m=>m.visible=true);renderer.setRenderTarget(prev);renderer.shadowMap.autoUpdate=auto;
      }
      mirrorMap.value=rt.texture;
    }
    strength.value=(1-T.MathUtils.smoothstep(distance,preset===2?52:25,preset===2?90:48))*(1-T.MathUtils.smoothstep(stress,14,28));
  }
  // Linear depth readback stays on the GPU. Only the photo shutter uses this pass.
  function photo(w,h,focus){
    if(!renderer.extensions.has("EXT_color_buffer_float")||!preset||mobile||focus<.45){renderer.render(scene,camera);return}
    const target=new T.WebGLRenderTarget(w,h,{depthTexture:new T.DepthTexture(w,h),type:T.HalfFloatType});
    const pass=new T.Scene(),eye=new T.OrthographicCamera(-1,1,1,-1,0,2);
    const mat=new T.ShaderMaterial({uniforms:{tex:{value:target.texture},depthKY:{value:target.depthTexture},inv:{value:new T.Vector2(1/w,1/h)},focus:{value:focus},bounds:{value:new T.Vector2(camera.near,camera.far)}},
      vertexShader:'varying vec2 pos;void main(){pos=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader:`varying vec2 pos;uniform sampler2D tex,depthKY;uniform vec2 inv,bounds;uniform float focus;
      float zAt(vec2 u){return bounds.x*bounds.y/(bounds.y-texture2D(depthKY,u).x*(bounds.y-bounds.x));}
      void main(){
        float z=zAt(pos),radius=smoothstep(.11,.9,abs(1.-focus/z))*5.;
        vec3 col=texture2D(tex,pos).rgb;float count=1.;
        for(int i=0;i<16;i++){
          float k=float(i)+.5;vec2 u=pos+inv*radius*sqrt(k/16.)*vec2(cos(k*2.4),sin(k*2.4));
          float weight=smoothstep(.62,.98,zAt(u)/z);
          col+=texture2D(tex,u).rgb*weight;count+=weight;
        }
        gl_FragColor=vec4(col/count,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`});
    const mesh=new T.Mesh(new T.PlaneGeometry(2,2),mat);pass.add(mesh);
    try{renderer.setRenderTarget(target);renderer.render(scene,camera);renderer.setRenderTarget(null);renderer.render(pass,eye)}
    finally{renderer.setRenderTarget(null);target.dispose();mat.dispose();mesh.geometry.dispose()}
  }
  return {refresh,photo,register,get updates(){return updates},get preset(){return preset},
    cap:()=>Math.min(devicePixelRatio,[1,1.25,1.65][preset],Math.sqrt([1420000,1900000,3650000][preset]/Math.max(1,innerWidth*innerHeight))),
    select(n){shaftsKY.value=0;preset=n;last=-10;strength.value=0;mirrorMap.value=null;rt?.dispose();rt=null;
      try{localStorage.setItem('kaiyuan.render.3',String(n))}catch{}}
  };
}
