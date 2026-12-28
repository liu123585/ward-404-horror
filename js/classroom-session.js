import { classroomAt } from './class-seats.js';
import { classroomBook } from './classroom-book.js';
import { roomLesson } from './classroom-text.js';
import { bookPaper, classroomVoice } from './sound.js';

const keys=new Set(['KeyE','KeyQ','ArrowLeft','ArrowRight']);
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

const guides={
  '洛阳地方文献':['地方志','比较同一条街在两版地图上的名字，先看绘制年代。','地名索引','试着沿河流找一座桥，再查桥名的不同写法。'],
  '馆藏入门':['索书号','先按分类号找书架，再核对书脊上的完整编号。','版本','同名书可能有不同版次，查找引文时要核对出版年份。'],
  '高等数学':['平均变化率','路程从两米增加到八米，用了三秒，平均速度为每秒两米。','瞬时变化率','把观测时间逐步缩短，观察割线怎样靠近曲线的切线。'],
  '农业概论':['播种记录','把播种时间、品种和每组种子数量记在同一张表里。','发芽率','一百粒种子里有八十七粒发芽，发芽率就是百分之八十七。'],
  '基础医学':['人体结构','形态相近、功能相关的细胞与细胞间质共同构成组织。','器官','心脏由多种组织构成。试着描述心肌和瓣膜各自的作用。'],
  '大学英语':['校园问路','Where is the library? 请问图书馆在哪里？','阅读习惯','I read by the window. 我在窗边读书。'],
  '中国文学史':['诗与地名','读写洛阳的古诗时，先圈出地点和季节，再找人物的行踪。','意象','同样是明月，写团聚与写离别时，前后景物有什么不同？'],
  '社会学导论':['观察','记录自习室在不同时间的座位使用情况，区分事实与推测。','样本','只在考试周观察，能代表平常的使用情况吗？'],
  '科技英语':['图表','Figure 指插图，table 指表格。先读标题，再读坐标和单位。','摘要','Abstract 是摘要。试着找出研究问题、方法和结果。'],
  '馆藏期刊索引':['卷期','查找一篇论文时，同时记录刊名、年份、卷号和期号。','页码','在目录里找到文章的起始页，再翻到正文核对作者。'],
  '开元漫读':['清晨','玻璃映着一排树。第一辆自行车经过，影子从书脊上划过去。','午后','窗边的同学用一张旧车票夹住书页。风把它吹到了桌角。','闭馆前','他把车票翻过来，背面是去年写下的愿望。那一行字，他今天终于可以划掉了。','留给明天','他另起一行，写下一个日期，把车票夹回书里。']
};
const shelf=new Map();
function readingBook(title='开元漫读'){
  if(!guides[title])title='开元漫读';
  if(!shelf.has(title)){
    const a=guides[title],pages=[];
    for(let i=0;i<a.length;i+=2)pages.push(a.slice(i,i+2));
    if(pages.length===2)pages.push(['读书札记','合上书后，试着用一句话复述刚读到的内容。'],['延伸阅读','回到书架，找一本同主题的书，比较两本书的例子。']);
    shelf.set(title,{title,pages,reading:true});
  }
  return shelf.get(title);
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
    if(seat){activeSeat=seat;book.init(seat,seat.room.reading?readingBook(seat.readingTitle):roomLesson(seat.room));P.classBook=book;}
  }
  function titleFor(r){
    if(r.reading)return '图书馆 · '+r.floor+'F · '+r.reading;
    return r.site+(r.floor?' · '+r.floor+'F':'')+(r.code?' · '+r.code+' 教室':' · 教室');
  }
  function setRoom(r){
    if(r===room)return;
    stopRoom();
    if(!r)return;
    room=r;
    if(r.reading)return;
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
    toggle.textContent=phase==='closed'?'拿书':'放回';
    toggle.setAttribute('aria-label',phase==='closed'?'拿起课本':'把课本放回桌上');
    toggle.disabled=phase!=='closed'&&phase!=='read';
    previous.textContent='← 上一页';next.textContent='下一页 →';
    previous.disabled=phase!=='read'||page<2;
    next.disabled=phase!=='read'||page+2>=total;
    status.textContent=phase==='closed'?(book.course?.reading?'《'+book.course.title+'》':'课本在桌上'):(page+1)+'–'+(page+2)+' / '+total;
    lectureName.textContent=topic?'老师 · '+topic.title:'';
    words.textContent=caption;
    mute.textContent=audible?'静音':'开启讲课音';
    mute.setAttribute('aria-pressed',String(!audible));
  }
  function command(code){
    if(!playing||!inSeat()||!keys.has(code))return false;
    if(activeSeat!==P.seat)setSeat(P.seat);
    if(code==='KeyQ'&&book.phase!=='read')return true;
    const changed=(code==='KeyE'||code==='KeyQ')?book.takeOrPut():book.flip(code==='ArrowLeft'?-1:1);
    if(changed){if(book.phase==='take')activeSeat?.onRead?.();bookPaper(book.phase);updateUI(true);}
    return true;
  }
  toggle.onclick=()=>command('KeyE');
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
    pointer(button){
      if(button===2)return command('ArrowLeft');
      return command(book.phase==='closed'?'KeyE':'ArrowRight');
    },
    controls(){
      switch(book.phase){
        case 'closed':return '左键 / E 拿书';
        case 'take':return '正在拿书';
        case 'turn':return '正在翻页';
        case 'put':return '正在放回';
        default:{
          const next=book.page+2<book.course.pages.length,prev=book.page>0;
          return (next?'左键 下一页　':'')+(prev?'右键 上一页　':'')+'滚轮 翻页　Q 放回';
        }
      }
    },
    scroll(delta){if(book.phase==='read')command(delta<0?'ArrowLeft':'ArrowRight');},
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
