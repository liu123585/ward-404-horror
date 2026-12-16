# 河南科技大学 GTA · 开元风云

基于 Three.js r169 的开元校区互动漫游。全部运行资源在本地，不需要构建。当前交付为本地工作区，未推送、未部署。

## 运行

在项目目录执行 `node server.mjs` 或双击「启动游戏.bat」，浏览器打开 http://127.0.0.1:4040/ 。已有服务器时直接刷新。使用支持 WebGL 2 的浏览器。

- WASD 行走、游泳或驾驶，Shift 加速，空格跳跃、游至岸边上岸或骑车刹车。鼠标转向，左键连击，F 骑车或下车，E 互动。
- M 打开地图，驾驶时 H 按铃或鸣笛，Esc 暂停。走进图书馆电梯，按 E 选择楼层。公教楼沿正中楼梯上行，在平台掉头继续上楼或走两侧连廊。
- V 在电脑端直接保存横图。预览里可切换 9:16 竖幅并保存。手机使用拍照按钮和保存照片。
- 触屏设备支持同时推摇杆和滑动转向。全屏和方向锁定由浏览器决定，不支持时竖屏采用旋转布局。

## PC 车队

- 靠近 3.5 米内最近的车，按 F 接管，再按 F 在车旁下车。换地图地点不会召唤车辆。W、S 前进与倒车，A、D 转向，空格制动。
- 北门有蓝、黄、青共享单车及不同机动车。嘉园、菁园、乾园充电棚里停放带校园通行证的个人电动车，驶入棚内自动补电。单车 Shift 消耗体力，松开恢复。右下表盘在时速超过 20 公里时亮起警示。
- 加载百分比按下载完成的资源与场景构建阶段加权，首帧渲染后解锁。背景使用本地游戏实机截图 assets/bootview.jpg。保留 assets/audio/npc/voices.json 及其引用的 26 个 Gemini 录音。H 对车头前方十米内的行人触发避让，未匹配语音时使用原有提示音。
- 车流使用预设主路环线，车辆、车主与行人只在玩家附近显示。车辆碰撞使用简化的中心半径。高刷设备的实际帧率受浏览器、显卡等影响。

## 交接给 Antigravity

入口是 index.html、style.css、manifest.json、js/main.js。同步时请包含新增模块和 vendor 下的解码器、骨架工具与授权文件。仓库中的旧版 rooms.js、campus_world.js、map.js、assets.js、entity.js、audio.js 不在当前运行路径中。无需 npm 安装或编译。

| 文件 | 职责 |
| --- | --- |
| js/world.js | 地图坐标、建筑外墙、碰撞、商铺与水系 |
| js/kit.js | 光照、材质、文字纹理、合批与实例 |
| js/landmarks.js | 北门、中心馆、大鼎、步行拱桥 |
| js/landscape.js、js/details.js | 路网、行道树、灯具、街具与商铺细节 |
| js/people.js | GLB 骨骼角色、程序化步态、手脚随动与避让 |
| js/fleet.js、js/vehicles.js、js/dial.js | 车队管理、驾驶、车身模型和实时仪表 |
| js/terrain.js、assets/data/relief.bin | 地形和坡道，93 × 91 有符号小端 16 位分米值 |
| js/district.js、js/halls.js | 门禁、商业街、充电棚、车库、连续室内、楼梯、电梯 |
| js/play.js | 游泳、跳跃、追逐、碰撞与语音 |
| js/guide.js、js/sound.js | 导航与本地合成音效 |
| js/main.js | 输入、镜头、场景切换、拍照和互动 |

## 实景校准范围

保留 assets/data/haust_real_map.json 原始数据，含 192 个建筑轮廓、437 条道路、5 个水体和 8 个兴趣点。底图来源为 [© OpenStreetMap 贡献者](https://www.openstreetmap.org/copyright)。游戏延续旧版平面缩放与朝向，不能用于实地测距。用[会议中心的 OSM 建筑轮廓](https://www.openstreetmap.org/way/953701612)配准原始地图。北门参考位置约为东经 112.415615、北纬 34.609731。

## 数据与估算说明

- [Mapzen Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) 在中国区域提供 SRTM 等公开数据。本地高程从 Terrarium 13 级 6653–6654、3255–3256 四块瓦片双线性采样，网格起点为游戏坐标 (-1150, -400)，间隔 25，按行从北往南存储。用 150 米作垂直基准，对建筑地基和桥头整平，水面与水下坡度为游戏设定。原始地理坐标拟合为 lon ≈ 112.415800 + 0.000025984 × rawX，lat ≈ 34.602801 − 0.000021385 × rawZ。
- 树皮和叶簇贴图来自 Poly Haven 的 [Bark Platanus](https://polyhaven.com/a/bark_platanus) 与 [Shrub 01](https://polyhaven.com/a/shrub_01)，按 CC0 使用。请一并交接 assets/textures 中新增的 plane-bark.jpg、Diffuse.jpg 和 Alpha.jpg。
- [学校访客指引](https://xyw.haust.edu.cn/info/1059/3302.htm)列有北门、小北门、西门。南门、车行权限和闸机演示均为游戏设定，未接入摄像头或真实门禁。路口使用龙祥街名称，保留龙翔商业街作为别名。医院按关林路与学府街方位示意。
- 公教楼、工科 2、部分嘉园楼号、店铺、桥型、两处地下坡道和楼内格局均有估算。通用大厅按建筑包围盒生成，未逐栋实测，部分家具和门面没有碰撞体。教学连廊与图书馆电梯有可运行楼层，普通楼宇只做首层。门卫监视器是绘制的示意画面。NPC 四套模型复用，语音使用本地录音，无法发声时使用合成音提示。
- requestAnimationFrame 每帧渲染，物理按累计时间拆为 1/240 秒子步，单次长停顿最多推进 0.25 秒。手机横屏使用浏览器模拟验证，尚需实机复核帧率、音色与全屏兼容性。请勿宣称全设备满帧、实测 1:1 或平台审核保证。
