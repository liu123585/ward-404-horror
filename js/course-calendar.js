// Offline reader for the individual, dated VEVENTs exported by 科小喵.
// Keep calendar text out of URLs, storage, HTML markup and analytics.
const chinaOffset=8*3600000;
const local=t=>new Date(t+chinaOffset).toISOString();
const day=t=>local(t).slice(0,10);
const clock=t=>local(t).slice(11,16);
function timestamp(key,value){
  const m=/^(\d{4})(\d\d)(\d\d)T(\d\d)(\d\d)(\d\d)(Z?)$/.exec(value);
  if(!m||!/^DT(?:START|END)(?:;TZID=Asia\/Shanghai)?$/.test(key))throw Error();
  const [,y,mo,d,h,min,s,z]=m;
  const iso=y+'-'+mo+'-'+d+'T'+h+':'+min+':'+s;
  const time=Date.parse(iso+'Z');
  if(new Date(time).toISOString().slice(0,19)!==iso||+y<2000||+y>2100)throw Error();
  return time-(z?0:chinaOffset);
}
export function parseCourses(raw){
  const text=raw.trim().replace(/\r?\n[ \t]/g,'');
  if(!text.startsWith('BEGIN:VCALENDAR')||!text.endsWith('END:VCALENDAR'))throw Error();
  const list=[];
  let entry,alarm=false;
  for(const line of text.split(/\r?\n/)){
    if(line==='BEGIN:VEVENT'){if(entry)throw Error();entry={room:'',period:''};continue;}
    if(!entry)continue;
    if(line==='BEGIN:VALARM'){alarm=true;continue;}
    if(line==='END:VALARM'){alarm=false;continue;}
    if(alarm)continue;
    if(line==='END:VEVENT'){
      if(!entry.title||!(entry.end>entry.start)||list.length>=3000)throw Error();
      list.push(entry);entry=null;continue;
    }
    const i=line.indexOf(':');
    if(i<0)continue;
    const key=line.slice(0,i),value=line.slice(i+1);
    const label=value.replace(/\\([nN,;\\])/g,(_,c)=>/[nN]/.test(c)?' ':c).trim();
    switch(key.split(';')[0]){
      case 'DTSTART':entry.start=timestamp(key,value);break;
      case 'DTEND':entry.end=timestamp(key,value);break;
      case 'SUMMARY':entry.title=label.slice(0,140);break;
      case 'LOCATION':entry.room=label.slice(0,100);break;
      case 'DESCRIPTION':entry.period=label.match(/第\s*\d+\s*周\s*·\s*第\s*[\d-]+\s*节/)?.[0]||'';break;
      case 'RRULE':throw Error();
    }
  }
  if(entry||!list.length)throw Error();
  return list.sort((a,b)=>a.start-b.start);
}

export function courseCalendar({mobile,page,node,button,screen,close}){
  let lessons=[],source=null,offset=0,revision=0;
  const size=8;
  function show(message=''){
    page('我的课表');
    const token=++revision;
    const now=Date.now(),today=day(now);
    const status=node('small',message||'科小喵 → 课表 → 同步日历 / 导出 .ics');
    status.setAttribute('role','status');
    const input=node('input','');input.type='file';input.hidden=true;
    input.accept='.ics,text/calendar';
    const active=()=>token===revision&&screen.contains(input);
    function failed(){
      if(active())status.textContent='读取失败，请重新选择科小喵导出的 .ics 文件（最多 2 MB）。'+(lessons.length?'原课表已保留。':'');
    }
    async function read(file,handle){
      try{
        if(!file||file.size>2097152)throw Error();
        const next=parseCourses(await file.text());
        if(!active())return;
        lessons=next;source=handle;
        goNow('已读取 '+next.length+' 次课 · 北京时间');
      }catch{failed();}
    }
    input.onchange=()=>{
      const file=input.files[0];
      input.value='';
      if(file)return read(file,null);
    };
    async function choose(){
      if(!window.showOpenFilePicker)return input.click();
      try{
        const [handle]=await window.showOpenFilePicker({types:[{description:'科小喵课表',accept:{'text/calendar':['.ics']}}]});
        if(active())await read(await handle.getFile(),handle);
      }catch(e){if(active()&&e.name!=='AbortError')input.click();}
    }
    const pick=button(lessons.length?'更换课表':'选择课表文件',choose);
    pick.className='coursePick';
    if(!lessons.length){
      node('p','查看上课时间和地点'+(mobile?'。':'，从课程打开校园地图。'));
      node('small','仅在本机读取，不上传。刷新游戏或清除课表后需重新选择。');
      return;
    }
    if(source)button('重新读取原文件',async()=>{
      try{const handle=source;await read(await handle.getFile(),handle);}catch{failed();}
    });
    node('small',source?'调课后请重新导出覆盖原文件，再点重新读取。':'调课后请重新导出并更换课表。');
    function goNow(msg){
      const i=lessons.findIndex(c=>c.end> Date.now());
      offset=i<0?Math.max(0,lessons.length-size):i;
      show(msg);screen.querySelector('.coursePick').focus();
    }
    function shift(next){
      offset=next;show();screen.querySelector('.coursePick').focus();
    }
    const last=Math.min(lessons.length,offset+size);
    node('strong',(offset+1)+'–'+last+' / '+lessons.length+' · 北京时间');
    if(offset)button('上一页',()=>shift(Math.max(0,offset-size)));
    let prev='';
    for(const course of lessons.slice(offset,last)){
      const date=day(course.start);
      if(date!==prev){
        node('strong',(date===today?'今天 · ':'')+date+' 周'+'日一二三四五六'[new Date(date).getUTCDay()]).className='courseDay';
        prev=date;
      }
      const card=!mobile&&course.room?button('',()=>close({courseRoom:course.room})):node('article','');
      card.className='courseCard';
      const ongoing=course.start<=now&&now<course.end;
      node('small',(ongoing?'上课中 · ':'')+clock(course.start)+'–'+clock(course.end)+'  '+course.period,card);
      node('strong',course.title,card);
      node('span',(course.room||'未注明地点')+(card.tagName==='BUTTON'?'　地图 ↗':''),card);
    }
    if(last<lessons.length)button('下一页',()=>shift(last));
    button('定位下一节',()=>goNow());
    button('清除本次课表',()=>{lessons=[];offset=0;source=null;show('已清除本次课表');screen.querySelector('.coursePick').focus();});
  }
  return show;
}
