import { classroomAt } from './class-seats.js';
import { classroomBook } from './classroom-book.js';
import { roomLesson } from './classroom-text.js';
import { bookPaper, classroomVoice } from './sound.js';

const keys=new Set(['KeyB','ArrowLeft','ArrowRight']);
const intro='坐前排吧，黑板上这一步最关键。';
const introAudio='./assets/audio/npc/sup06.wav';
const trim=(value,low,high)=>Math.max(low,Math.min(high,value));
const sentenceTime=s=>Math.max(3,Array.from(s).length*.24+1.2);
const normalizeLocale=voice=>voice?.lang?.toLowerCase().replace(/_/g,'-');
function browserSpeech(text,volume,done,unavailable){
  const engine=globalThis.speechSynthesis;
  const voices=engine?.getVoices()??[];
  const voice=voices.find(v=>v.localService&&normalizeLocale(v)==='zh-cn')??
    voices.find(v=>v.localService&&normalizeLocale(v)?.startsWith('zh'));
  if(!voice||!globalThis.SpeechSynthesisUtterance)return null;
  try{
    const request=new SpeechSynthesisUtterance(text);
    request.voice=voice;request.lang=voice.lang;request.rate=.91;request.pitch=1.02;
    request.volume=trim(volume,0,1);
    request.onend=done;request.onerror=unavailable;
    engine.speak(request);
    return {stop(){request.onend=request.onerror=null;engine.cancel();},level(){}};
  }catch{return null;}
}

export function classroomSession(w,P,hud){
  const book=classroomBook(w.scene), doc=hud.ownerDocument;
  const mobile=doc.body.classList.contains('mobile');
  const make=(parent,tag,cls)=>{
    const item=doc.createElement(tag);item.className=cls;parent.append(item);return item;
  };
  const controls=make(hud,'section','classroom-controls');
  controls.hidden=true;controls.setAttribute('aria-label','课桌上的书');
  const toggle=make(controls,'button','classroom-book-toggle');
  const previous=make(controls,'button','classroom-page-prev');
  const status=make(controls,'span','classroom-page-status');
  const next=make(controls,'button','classroom-page-next');
  const subtitle=make(hud,'aside','classroom-lecture');
  subtitle.hidden=true;
  const lectureName=make(subtitle,'b','classroom-lecture-title');
  const mute=make(subtitle,'button','classroom-lecture-toggle');
  const words=make(subtitle,'span','classroom-lecture-copy');
  let room=null, activeSeat=null, topic=null, ticket=0, voice=null, line=0;
  let lead=false, delay=0, audible=true, playing=false, caption='', source='', wordTime=0;
  let lastKeys='';
  const allButtons=[toggle,previous,next,mute];
  for(const b of allButtons){
    b.type='button';
    b.addEventListener('pointerdown',e=>e.stopPropagation());
  }
  status.setAttribute('aria-live','polite');
  try {audible=localStorage.getItem('kaiyuan.classroom.audio.v1')!=='off';}catch{}
  function stopVoice(){
    ticket++;voice?.stop();voice=null;source='';
  }
  function pause(){
    playing=false;stopVoice();
    controls.hidden=true;subtitle.hidden=true;
  }
  function stopRoom(){
    room?.slide?.();
    stopVoice();room=topic=null;lead=false;wordTime=0;
    line=0;delay=0;caption='';
  }
  function inSeat(){
    return P.seat?.kind==='classSeat' && P.seat?.room && !P.ride && !P.flying;
  }
  function stopBook(){
    activeSeat=null;P.classBook=null;book.clear();
    lastKeys='';
  }
  function setSeat(seat){
    if(seat===activeSeat)return;
    stopBook();
    if(seat){activeSeat=seat;book.init(seat,roomLesson(seat.room));P.classBook=book;}
  }
  function titleFor(r){
    return r.site+(r.floor?' · '+r.floor+'F':'')+(r.code?' · '+r.code+' 教室':' · 教室');
  }
  function setRoom(r){
    if(r===room)return;
    stopRoom();
    if(!r)return;
    room=r;
    if(!r.smart&&r.seed%3===1)return; // self-study classrooms intentionally stay quiet.
    topic=roomLesson(r);r.slide?.(topic);lead=true;delay=.38;
  }
  function attenuation(){
    const plan=room?.peoplePlan;
    const d=plan?Math.hypot(P.x-plan.tx,P.z-plan.tz,(P.y-room.y)*.5):0;
    return (P.seat?.room===room ? .99 : .83)*trim(1.06-d*.026,.56,1);
  }
  function narrate(){
    if(!lead)room.slide?.(topic,line);
    const isIntro=lead, text=isIntro?intro:topic.lines[line];
    const token=++ticket;
    caption=text;wordTime=sentenceTime(text);
    const done=()=>{
      if(token!==ticket)return;
      voice=null; source=''; wordTime=Math.min(wordTime,.25);
    };
    function synth(){
      if(token!==ticket)return;
      const client=browserSpeech(text,attenuation(),done,done);
      if(client){voice=client;source='system';}
      else {voice=null;source='caption';}
    }
    if(!audible){source='caption';return;}
    const url=isIntro?introAudio:'./assets/audio/classroom/'+topic.id+'-'+(line+1)+'.mp3';
    source='recording';
    voice=classroomVoice(url,{done,unavailable:synth,volume:attenuation()});
  }
  function updateVoice(dt){
    if(!topic)return;
    if(voice){
      voice.level(attenuation());
      return; // the rendered voice, not a character-count timer, controls pacing.
    }
    if(wordTime>0){
      wordTime=Math.max(0,wordTime-dt);
      if(wordTime)return;
      if(lead)lead=false;else line=(line+1)%topic.lines.length;
      caption='';delay=line===0?1.15:.48;
    }
    delay=Math.max(0,delay-dt);
    if(!delay)narrate();
  }
  function updateUI(force=false){
    controls.hidden=!playing||!activeSeat;
    subtitle.hidden=!playing||!topic;
    const phase=book.phase, page=book.page, total=book.course?.pages.length??0;
    const key=[playing,phase,page,total,caption,audible,topic?.id,source].join('|');
    if(key===lastKeys&&!force)return;
    lastKeys=key;
    toggle.textContent=(mobile?'':'B ')+(phase==='closed'?'拿书':'放回');
    toggle.setAttribute('aria-label',phase==='closed'?'拿起课本':'把课本放回桌上');
    toggle.disabled=phase!=='closed'&&phase!=='read';
    previous.textContent='← 上一页';next.textContent='下一页 →';
    previous.disabled=phase!=='read'||page<2;
    next.disabled=phase!=='read'||page+2>=total;
    status.textContent=phase==='closed'?'课本在桌上':(page+1)+'–'+(page+2)+' / '+total;
    lectureName.textContent=topic?'老师 · '+topic.title:'';
    words.textContent=caption;
    mute.textContent=audible?'静音':'开启讲课音';
    mute.setAttribute('aria-pressed',String(!audible));
  }
  function command(code){
    if(!playing||!inSeat()||!keys.has(code))return false;
    const changed=code==='KeyB'?book.takeOrPut():book.flip(code==='ArrowLeft'?-1:1);
    if(changed){bookPaper(book.phase);updateUI(true);}
    return true;
  }
  toggle.onclick=()=>command('KeyB');
  previous.onclick=()=>command('ArrowLeft');next.onclick=()=>command('ArrowRight');
  mute.onclick=()=>{
    audible=!audible;
    try{localStorage.setItem('kaiyuan.classroom.audio.v1',audible?'on':'off');}catch{}
    stopVoice();wordTime=0;delay=0;
    updateUI(true);
  };
  return {
    pause,
    reset(){pause();stopRoom();stopBook();},
    command,
    intercept(code){return playing&&!!inSeat()&&keys.has(code);},
    get location(){return room?titleFor(room):null;},
    get audioMode(){return source;},
    get book(){return book;},
    tick(dt,nowPlaying){
      if(!nowPlaying){if(playing)pause();return;}
      if(!playing){playing=true;wordTime=0;delay=.25;}
      setSeat(inSeat()?P.seat:null);
      setRoom(classroomAt(w,P));
      book.tick(dt);updateVoice(dt);updateUI();
    },
  };
}
