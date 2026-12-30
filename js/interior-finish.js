import { T, canvas, box, put } from './kit.js';

// Small reusable finishes. Local noise avoids changing seeded campus layouts.
const samples=new Map();
export function desktop(tone){
  if(samples.has(tone))return samples.get(tone);
  const map=canvas(512,128,(c,w,h)=>{
    c.fillStyle='#'+tone.toString(16).padStart(6,'0');c.fillRect(0,0,w,h);
    let seed=1301;
    for(let y=0;y<h;y++){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      c.strokeStyle=seed%2?'#412713':'#ffefce';c.globalAlpha=.018+(seed%11)*.007;
      c.beginPath();c.moveTo(0,y);
      for(let x=0;x<=w;x+=4)c.lineTo(x,y+Math.sin(x*.028+y*.12)*1.3+Math.cos(x*.073+y*.09)*.51);
      c.stroke();
    }
    c.globalAlpha=.29;c.fillStyle='#613921';c.fillRect(0,0,w,2);c.fillRect(0,h-3,w,3);
    c.fillStyle='white';c.fillRect(0,2,w,1);
  });
  const m=new T.MeshPhongMaterial({map,specular:0x272219,shininess:26});
  samples.set(tone,m);return m;
}
export const ceilingTiles=new T.MeshLambertMaterial({map:canvas(256,256,(c,w,h)=>{
  c.fillStyle='#f0efe8';c.fillRect(0,0,w,h);
  c.fillStyle='#a5a7a4';c.fillRect(0,0,2,h);c.fillRect(0,0,w,2);
  c.fillStyle='#fff';c.fillRect(2,2,2,h);c.fillRect(2,2,w,2);
  c.fillStyle='#5f625d36';
  for(let i=0;i<1700;i++)c.fillRect((i*173)%256,(i*53+Math.floor(i/256)*29)%256,1,1);
})});
const prompts=new Map();
let chalkDust;
export function chalkLesson(g,width,[title,question],second){
  const key=title+'|'+question;
  if(!prompts.has(key)){
    const map=canvas(768,260,(c,w,h)=>{
      c.scale(w/768,h/260);
      c.fillStyle='#f3ebaa';c.font='bold 46px KaiTi,serif';
      c.fillText(title,34,65,691);
      c.strokeStyle='#e5d491';c.lineWidth=2;c.beginPath();c.moveTo(30,82);c.lineTo(356,79);c.stroke();
      c.font='32px KaiTi,serif';c.fillStyle='#e7efe6';
      const lines=Array.from(question);
      for(let row=0;row<3&&lines.length;row++)c.fillText(lines.splice(0,21).join(''),34,138+row*47,698);
      if(!chalkDust){
        chalkDust=document.createElement('canvas');
        chalkDust.width=w;chalkDust.height=h;
        const dust=chalkDust.getContext('2d');
        dust.scale(w/768,h/260);dust.fillStyle='#0007';
        for(let i=0;i<8600;i++)dust.fillRect(i*131%768,(i*37+Math.floor(i/768)*17)%260,1,1);
      }
      c.globalCompositeOperation='destination-out';
      c.drawImage(chalkDust,0,0,768,260);
    });
    prompts.set(key,new T.MeshLambertMaterial({map,transparent:true,depthWrite:false}));
  }
  const face=put(g,new T.PlaneGeometry(),prompts.get(key),second?-width/4:width/4,2.36,-.127,width*.47,.88);
  face.rotation.y=Math.PI;face.castShadow=false;
  for(const [i,tone] of [0xf1df9e,0xf5b5af,0xace0df].entries())
    box(g,tone,.61+i*.123,.854,-.21,.085,.019,.018).rotation.y=.13*i;
}

// Eight columns of original bindings. Each band depicts three narrow volumes.
let bindings;
export function bookRow(g,x,y,z,i){
  if(!bindings)bindings=new T.MeshLambertMaterial({map:canvas(1024,320,(c,w,h)=>{
    c.scale(w/1024,h/320);
    const colors=['#863832','#36515d','#d0bb8a','#447677','#886045','#af933e','#444250'];
    for(let k=0;k<24;k++){
      const u=Math.floor(k/3)*128+[0,42,90][k%3],span=[42,48,38][k%3];
      c.fillStyle=colors[k%7];c.fillRect(u,0,span,320);
      const sheen=c.createLinearGradient(u,0,u+span,0);
      for(const [t,a] of [[0,'#000a'],[.11,'#fff3'],[.44,'#fff0'],[.84,'#0001'],[1,'#0009']])sheen.addColorStop(t,a);
      c.fillStyle=sheen;c.fillRect(u,0,span,320);
      c.fillStyle='#eed8a8';c.fillRect(u+4,16,span-8,2);c.fillRect(u+4,21,span-8,1);
      c.fillRect(u+5,222,span-10,2);c.fillStyle='#efe7cf';c.fillRect(u+3,252,span-6,42);
      c.textAlign='center';c.font='bold 14px monospace';c.fillStyle='#1e3642';c.fillText('K'+(11+k),u+span/2,268);
      c.fillText('0'+(k%9+1),u+span/2,286);
      c.fillStyle=k%7===2?'#2d4141':'#ffedc9';c.font='bold 21px serif';
      c.fillText(['Ⅰ','Ⅱ','Ⅲ'][k%3],u+span/2,193);
      for(let j=0;j<4+k%4;j++)c.fillRect(u+span*.32,52+j*12,span*(.25+.14*((j+k)%2)),5);
    }
  })});
  const geo=new T.PlaneGeometry(),uv=geo.attributes.uv;
  for(let j=0;j<uv.count;j++)uv.setX(j,(i%8+.01+.98*uv.getX(j))/8);
  const height=.39-i%3*.029;
  put(g,geo,bindings,x,y+height*.5,z,.153,height).rotation.y=Math.PI;
}
