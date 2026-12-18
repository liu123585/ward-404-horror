// Prices are game balance, not real store prices. Brand references in the acceptance notes.
const item=(name,cost,color,style='tea')=>Object.freeze({name,cost,color,style});
const mixue=Object.freeze([
  item('珍珠奶茶',6,0xc68b59,'pearl'), item('茉莉奶绿',7,0xb5c399),
  item('冰鲜柠檬水',4,0xeede85,'water'), item('棒打鲜橙',7,0xffab4d,'water'),
  item('草莓摇摇奶昔',7,0xf19ab2), item('雪王雪顶咖啡',8,0x8b5a42,'coffee'),
]);
const yihe=Object.freeze([
  item('益禾烤奶',7,0xc58d60), item('薄荷奶绿',8,0xa1c4a1),
  item('茉莉白月光',8,0xede1c3), item('芋泥啵啵奶绿',9,0xb6a1ca,'pearl'),
  item('杨枝甘露',10,0xffbb57,'water'),
]);
const meizi=Object.freeze([
  item('珍珠红茶奶茶',7,0xc68b59,'pearl'), item('黑糖珍珠鲜奶',9,0xad7e54,'pearl'),
  item('芋泥鲜奶茶',9,0xbaa4cc), item('桂花乌龙轻乳茶',8,0xd5b58a),
  item('茉莉奶绿',7,0xb8ce9e), item('蜜桃乌龙果茶',8,0xf1b482,'water'),
  item('茉莉清茶',5,0xdccc85,'water'), item('百香果绿茶',8,0xf4bc54,'water'),
]);
const xiaofang=Object.freeze([
  item('茉莉鲜奶茶',7,0xe2d9a9), item('锡兰珍珠奶茶',7,0xc78f62,'pearl'),
  item('焙香乌龙奶茶',8,0xc5a27b), item('抹茶鲜奶',9,0x86a66a),
  item('葡萄茉莉果茶',8,0xb383b6,'water'), item('柠檬红茶',6,0xe8ac67,'water'),
  item('四季春清茶',5,0xc9bd75,'water'),
]);
const cotti=Object.freeze([
  item('美式咖啡',7,0x623c25,'coffee'), item('经典拿铁',8,0xba8c60,'coffee'),
  item('生椰拿铁',9,0xe0bd94,'coffee'), item('燕麦拿铁',9,0xcdab83,'coffee'),
]);
const otherTea=Object.freeze([
  item('珍珠奶茶',7,0xc9976c,'pearl'), item('茉莉奶绿',8,0xbace9b),
  item('乌龙轻乳茶',8,0xd4b18e), item('柠檬绿茶',6,0xd3cd74,'water'),
]);
const cases=[
  [/蜜雪冰城/,mixue,'品牌公开菜单参考'],
  [/益禾堂/,yihe,'品牌公开菜单参考'],
  [/美子的茶/,meizi,'游戏示例，门店实售待核实'],
  [/小芳茶事部/,xiaofang,'游戏示例，门店实售待核实'],
  [/库迪咖啡/,cotti,'游戏示例，门店实售待核实'],
  [/^1点点|^一点点|鲜茶|奶茶|饮品店/,otherTea,'游戏示例，门店实售待核实'],
];
const match=label=>cases.find(([re])=>re.test(String(label||'')));
const none=Object.freeze([]);
export const drinkMenu=label=>match(label)?.[1]||none;
export const drinkMenuNote=label=>match(label)?.[2]||'游戏示例，门店实售待核实';
