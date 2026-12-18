// New objectives share the existing gold-beacon, HUD, gate and reward engine.
export function extraCourses(w, progress) {
  const z=(n)=>w.zones.find(q=>q.n===n);
  const stop=(name,x,z,radius=4,y=w.bridgeHeight(x,z),rule=null)=>
    ({name,x,z,y,radius,rule});
  const ref=(name,p,r=3.35,rule=null)=>stop(name,p.x,p.z,r,p.y,rule);
  const d=(q,name=q.entries[0].name)=>q.entries.find(d=>d.name===name)??q.entries[0];
  const at=(q,door)=>{const D=d(q,door);return stop(q.n,D.x+D.dx*6,D.z+D.dz*6);};
  const courseType=['公教','文科','工科','农医'];
  const lesson=(type)=>w.services.find(s=>s.syllabus?.subject===type&&s.y!=null);
  const cafes=['嘉园餐厅','菁园餐厅','乾园餐厅'];
  const shared=(n)=>z(n).shared[0];
  const checked=(event,value,message)=>()=>{
    if(!progress.state.events.has(event+':'+value)) return message;
    return '';
  };
  const m=w.market,g=w.garden,L=w.lift;
  const [south,east,north]=m.flights;
  const [sx,sz]=south.bottom, [ex,ez]=east.bottom, [nx,nz]=north.bottom;
  const B=(name,p,r)=>stop(name,...p,r,m.floor);
  const S=(name,p,r)=>stop(name,...p,r,m.y);
  const common=[
    {
      id:'library-five',name:'五层馆藏巡礼',prize:135,start:stop('图书馆',-161,45,2.6),
      route:L.levels.map((y,i)=>stop('图书馆 '+(i+1)+'F · 直梯出门上前打卡',L.x,L.z-L.depth-3.9,2.9,y)),
    },
    {
      id:'four-classes',name:'四门课的校园路',prize:170,start:at(z('公教1号楼')),
      route:courseType.map(type=>ref(type+' · 完成一堂示例课',lesson(type),3.1,
        checked('course',type,'进教室按 E 答题；地图可查课程'))),
    },
    {
      id:'meal-trio',name:'三园同桌',prize:165,start:at(z('嘉园餐厅'),'东门'),
      route:cafes.map(n=>ref(n+' · 拼桌用餐后聊天',shared(n),3.35,()=>{
        if(!progress.state.events.has('meal:'+n)) return '先窗口选餐、取餐，坐共享桌吃完，再归还餐盘';
        return checked('share',n,'在有同学的拼桌按 E 选聊天')();
      })),
    },
    {
      id:'market-three',name:'乾园地下街 · 三门走法',prize:135,
      start:S('南门入口',south.outside,2.35),
      route:[
        B('从南门下楼进入通道',[sx,sz-1.3],2.1),B('沿通道向东，到东侧门楼梯下',[ex,ez-.7],2.3),
        S('向南上行，从东侧门出地面',east.outside,2.25),B('从东侧门回地下街',[ex,ez-.8],2.25),
        B('中段北行进岔道',[nx+3,nz],2.2),S('向西上楼、右转，北门出地面',north.outside,2.3),
      ],
    },
    {
      id:'peony-frame',name:'牡丹园留影',prize:105,start:stop(g.name,g.west.x,g.west.z,2.55),
      route:[
        stop('从西侧步道入园',g.x-9,g.z,3),
        stop('沿广场中轴走到凉亭前',g.x,g.z-8,3),
        stop('靠近凉亭，按 P 保存一张校园照',g.x,g.z-4.25,5.35,undefined,()=>progress.gardenPhoto?'':'按 P 拍照后返回漫游'),
      ],
    },
  ];
  const rounds=[
    {id:'relay-jia',label:'嘉园',p:[[-603,452],[-630,452],[-687,451.1],[-745,450.4],[-747,487],[-747,526.6],
      [-705,526.7],[-656,526.2],[-603,526.1],[-603,490],[-603,452]]},
    {id:'relay-jing',label:'菁园',p:[[-379,1278],[-379.2,1324],[-379.2,1370],[-379.2,1417],[-378.6,1435.5],[-374.9,1441.15],
      [-361.7,1437.1],[-325,1416.3],[-290,1405.7],[-290,1364],[-290.7,1316],[-290.7,1277.6],[-330,1277.8],[-379,1278]]},
    {id:'relay-qian',label:'乾园',p:[[499.2,902.7],[535,902.8],[575,902.9],[609.3,903],
      [609.9,919],[610.2,937.65],[572,937.85],[531,938.1],[499.3,937.95],[499.1,924.8],[499.2,902.7]]},
  ];
  const races=rounds.map(({id,label,p})=>{
    const yaw=Math.atan2(p[1][0]-p[0][0],p[1][1]-p[0][1]);
    return {id,name:label+'竞速 · 本地计时',race:true,yaw,prize:145,
      start:stop(label, ...p[0],3.15),
      route:p.slice(1).map((p,i)=>stop(i===rounds.find(o=>o.id===id).p.length-2?'终点':'计时门 '+(i+1),...p,4.95)),
    };
  });
  return [...common,...races];
}
