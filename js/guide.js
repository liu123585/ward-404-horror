import { tilt } from './world.js';
export function fromAtlas(u,v){
  const c=Math.cos(tilt),s=Math.sin(tilt),dx=(u-1800)/1.5,dz=(v-480)/1.5;
  return {x:dx*c-dz*s,z:dx*s+dz*c};
}
export function guide(w, points) {
  const map = document.createElement('canvas');
  map.width = map.height = 3600;
  const g = map.getContext('2d'),
    c = Math.cos(tilt),
    s = Math.sin(tilt);
  const X = (x, z) => 1800 + 1.5 * (x * c + z * s),
    Z = (x, z) => 480 + 1.5 * (z * c - x * s);
  g.fillStyle = '#b6d2a3';
  g.fillRect(0, 0, 3600, 3600);
  function poly(pts, color, width = 0) {
    g.beginPath();
    pts.forEach(([x, z], i) => g[i ? 'lineTo' : 'moveTo'](X(x, z), Z(x, z)));
    if (width) {
      g.strokeStyle = color;
      g.lineWidth = width;
      g.lineJoin = 'round';
      g.lineCap = 'round';
      g.stroke();
    } else {
      g.fillStyle = color;
      g.fill();
    }
  }
  for (let a of w.waters) poly(a.pts, a.schematic ? '#8fbfd0' : '#569ec1');
  for (const [i,a] of w.roads.entries()) if(i!==78&&i!==79) poly(a.pts, '#fffef2', 1.65 * a.w);
  for (const crossing of w.bridges) for(const span of crossing.carriageways ?? [crossing]) {
    poly([span.a,span.b], crossing.schematic ? '#536f78' : '#806c55', span.width * 1.5 + 2);
    poly([span.a,span.b], crossing.schematic ? '#e0e7dd' : '#f2dcac', span.width * 1.5);
  }
  const circle = (x, z, r) =>
    Array.from({ length: 81 }, (_, i) => [
      x + Math.cos((i * Math.PI) / 40) * r,
      z + Math.sin((i * Math.PI) / 40) * r,
    ]);
  const flag=w.flagRing;
  poly(flag.path(-flag.width/2-.35),'#c0cf97');
  const square=(x,z,r,col)=>poly([[x-r,z-r],[x+r,z-r],[x+r,z+r],[x-r,z+r]],col);
  const court=w.flagCourt,{bowl}=court, {x:fx,z:fz}=w.flag;
  poly([[fx,flag.z-flag.b+8],[fx,fz],[flag.x+flag.a-8,fz]],'#e0d9cb',15);
  poly(circle(bowl.x,bowl.z,bowl.radius),'#afa392');
  poly(circle(bowl.x,bowl.z,bowl.radii.at(-1)),'#e1d4c4');
  poly(circle(bowl.x,bowl.z,21.5),'#cfad95');
  poly(circle(bowl.x,bowl.z,19.5),'#ead8c9');
  square(fx,fz,court.half,'#e0d9cb');
  for(const [u,v] of court.beds)square(fx+u,fz+v,court.bed/2,'#789453');
  square(fx,fz,court.deck,'#903e35');
  const zD=w.dingZ,{a:aD,b:bD}=w.dingSquare;
  poly([[-aD,zD-bD],[aD,zD-bD],[aD,zD+bD],[-aD,zD+bD]], '#decebc');
  if(w.garden) {
    const {x,z,a,b}=w.garden;
    poly([[x-a,z-b],[x+a,z-b],[x+a,z+b],[x-a,z+b]],'#d9bfbb');
  }
  for (const chain of w.perimeter) poly(chain, '#59725a', 2.8);
  for(const path of w.market.paths) {
    poly(path,'#f2e0c9',8);
    g.setLineDash([5,3]);
    poly(path,'#926243',4);
    g.setLineDash([]);
  }
  for(const {mouth:[x,z]} of w.market.flights) poly(circle(x,z,3.4),'#784b37');
  // Differentiate the surface walk from the elevated connectors. Use the
  // walkable geometry so a moved doorway cannot leave a stale line behind.
  if(w.academicWalk)poly(w.academicWalk,'#fff4cf',7);
  for(const [color,pad] of [['#305766',2.5],['#97c7cf',0]]){
    for(const l of w.academicLinks??[]){
      const extend=(end,point)=>end?[end.x,end.z]:point;
      poly([extend(l.endA,l.a),extend(l.endB,l.b)],color,3*l.half+pad);
    }
  }
  for (let a of w.buildings) poly(a.pts, '#b69079');
  for (const q of w.fields) {
    const {x,z,a,b}=q;
    if(q.kind==='track') {
      const path=[];
      for(const s of [-1,1]) for(let i=0;i<=30;i++) {
        const t=i*Math.PI/30;
        path.push([x+s*41*Math.cos(t),z+s*(42.19+41*Math.sin(t))]);
      }
      poly([...path,path[0]],'#bc593e',15);
      poly([[x-31,z-51],[x+31,z-51],[x+31,z+51],[x-31,z+51]],'#4d8b4b');
      poly([[x-31,z],[x+31,z]],'#fff8de',1.35);
      poly(circle(x,z,9.15),'#fff8de',1.35);
    } else {
      poly([[x-a,z-b],[x+a,z-b],[x+a,z+b],[x-a,z+b]],q.kind==='tennis'?'#3d84ab':'#ce7d47');
      poly([[x-a,z],[x+a,z]],'#fff8de',1.35);
    }
  }
  for (const q of Object.values(w.courts)) {
    const {x, z, a, b} = q;
    if(q.courtA!=null){
      const c=Math.cos(q.yaw),s=Math.sin(q.yaw);
      const point=(u,v)=>[x+c*u+s*v,z-s*u+c*v];
      poly([point(-a,-b),point(a,-b),point(a,b),point(-a,b)],'#628577');
      poly([point(-a,0),point(a,0)],'#fff8de',.95);
    }else poly([[x-a, z-b], [x+a, z-b], [x+a, z+b], [x-a, z+b]], q === w.courts.hall ? '#527a8a' : '#bf6a45');
    if (q === w.courts.court) {
      poly([[x-a, z], [x+a, z]], '#fff8de', 1.35);
      poly(circle(x, z, 2.1), '#fff8de', 1.35);
    }
  }
  poly(
    [
      [-210, 48],
      [-76, 48],
      [-76, 178],
      [-210, 178],
    ],
    '#788d99',
  );
  poly(
    [
      [-34, 0],
      [34, 0],
    ],
    '#687d84',
    11,
  );
  // Keep the underground layer distinct without covering the campus with
  // ordinary storefront dots. The directory still uses the full POI data.
  for (const p of w.pois) {
    if (p.zone !== 'underground') continue;
    const place=w.market.sourcePin.get(p)??w.stops.find(s=>s.poi===p)??p;
    g.fillStyle = '#60428e';
    g.beginPath();
    g.arc(X(place.x, place.z), Z(place.x, place.z), 3.2, 0, Math.PI * 2);
    g.fill();
  }
  // Keep both sides of the avenue labeled before nearby lift/lab entries
  // consume their slots. Offset only the text; the pins stay on the buildings.
  const buildingPins=w.buildings.filter(b=>/^(?:工科[12]|公教[1-5])号楼$/.test(b.name)).map(b=>
    ({name:b.name,x:b.c[0],z:b.c[1],mark:true,labelRise:b.entryHall?.66:0}));
  const labels = [
    ...buildingPins,
    ...points.filter(q=>!/^公教[1-5](?:号楼|—|南向)/.test(q.name)),
    ...w.waters.flatMap((water) => water.labels ?? []),
    ...w.stops,
    ...w.buildings
      .filter((b) => b.name && b.labelPart !== false)
      .map((b) => ({ name: b.name, x: b.c[0], z: b.c[1] })),
  ];
  return (el, player, zoomed = false, selected = null, atlas = null) => {
    const size = zoomed ? 960 : Math.round(el.clientWidth * 2.35);
    if (!size) return;
    if (el.width !== size) el.width = el.height = size;
    const p = el.getContext('2d'),
      r = size / 2,
      rx = X(player.x, player.z),
      rz = Z(player.x, player.z);
    const width = zoomed ? (atlas?.width??3390) : 460,
      u = size / width,
      cx = zoomed ? (atlas?.cx??1800) : rx,
      cz = zoomed ? (atlas?.cz??1680) : rz;
    p.fillStyle = '#b6d2a3';
    p.fillRect(0, 0, size, size);
    p.drawImage(map, cx - width / 2, cz - width / 2, width, width, 0, 0, size, size);
    const used = [],
      fs = zoomed ? 26 : Math.max(25, Math.min(32, size * 0.091));
    const compassRadius = Math.min(27, Math.max(17, size * 0.077));
    const compassInset = compassRadius + 5;
    const compass = zoomed ? [] : [
      ['北', r, compassInset], ['东', size - compassInset, r],
      ['南', r, size - compassInset], ['西', compassInset, r],
    ];
    const nearCompassText = (x, y, len) => compass.some(([, a, b]) =>
      Math.hypot(Math.max(0, Math.abs(x - a) - len / 2),
        Math.max(0, Math.abs(y - b) - fs * 0.53)) < compassRadius + 4);
    p.font = '700 ' + fs + 'px Microsoft YaHei';
    p.textAlign = 'center';
    p.textBaseline = 'middle';
    p.lineWidth = fs * 0.21;
    p.lineJoin = 'round';
    const coarse=zoomed&&width>2350, medium=zoomed&&width>1300, displayed=new Set();
    const district=/^(开元北门|小北门|西门|南门|开元图书馆|图书馆|主体育场|开元主体育场|会议中心|国旗广场|世纪广场|太学桥|琴湖|明湖|金水桥|乾园餐厅|嘉园餐厅|菁园餐厅|农医教学楼|博园|牡丹广场|文科组团|工科组团|公教楼|公教[1-5]号楼)$/;
    for (const q of labels) {
      let x = r + (X(q.x, q.z) - cx) * u,
        y = r + (Z(q.x, q.z) - cz) * u;
      if (x < 0 || x > size || y < 0 || y > size || (!zoomed && Math.hypot(x - r, y - r) > r - 10)) continue;
      const name = q.name.includes('第一附属医院')
          ? q.name
          : q.name.replace('进入', '').replace('河南科技大学', '').split(' · ')[0],
        len = p.measureText(name).width;
      if(q.checkpoint&&(!zoomed||medium))continue;
      if(coarse&&(!district.test(name)||displayed.has(name)||used.length>=23))continue;
      if(medium&&!coarse&&(!district.test(name)&&!/[楼馆场桥园湖门路]$/.test(name)))continue;
      if((medium||/^公教[1-5]号楼$/.test(name))&&displayed.has(name))continue;
      if(q.mark||q.checkpoint||points.includes(q)) {
        if(q.checkpoint||q.done) {
          p.fillStyle=q.checkpoint?(q.done?'#387c59':'#209685'):'#547874';
          p.beginPath();
          p.arc(x, y, 7, 0, 7);
          p.fill();
        }
        y -= fs*(1+(zoomed?(q.labelRise??0):0));
      }
      if (!zoomed && Math.abs(x - r) < len / 2 + 20 && Math.abs(y - r) < fs + 20) y = r + fs * 1.67;
      if (!zoomed && Math.hypot(Math.abs(x - r) + len * 0.5, Math.abs(y - r) + fs * 0.51) > r - 3) continue;
      if (nearCompassText(x, y, len)) continue;
      if (used.some(([a, b, l]) => Math.abs(x - a) < (len + l) / 2 + 8 && Math.abs(y - b) < fs * 1.32))
        continue;
      used.push([x, y, len]);
      displayed.add(name);
      p.strokeStyle = '#fffef3';
      p.fillStyle = '#20383b';
      p.strokeText(name, x, y);
      p.fillText(name, x, y);
    }
    // Non-destructive mission overlay: active destination stays on the radar rim.
    p.save();
    const pins = w.missionPins ?? [];
    const dist = (q) => Math.hypot(q.x - player.x, q.z - player.z);
    const nearest = pins.reduce((a, b) => !a || dist(b) < dist(a) ? b : a, null);
    for (const q of pins) {
      let dx = (X(q.x, q.z) - cx) * u, dz = (Z(q.x, q.z) - cz) * u;
      const d = Math.hypot(dx, dz), radius = zoomed ? 17 : Math.max(17, fs * 0.85);
      if(zoomed && (Math.abs(dx)>r+radius||Math.abs(dz)>r+radius))continue;
      if (!zoomed && d > r - radius - 5) {
        if (!q.active && q !== nearest) continue;
        const k = (r - radius - 5) / d;
        dx *= k;
        dz *= k;
      }
      if (!zoomed && compass.some(([, a, b]) => Math.hypot(r + dx - a, r + dz - b) < compassRadius + radius + 5)) {
        const k = Math.max(0, Math.min(1, (r - compassInset - compassRadius - radius - 5) / Math.hypot(dx, dz)));
        dx *= k;
        dz *= k;
      }
      if (q.active) {
        p.beginPath();
        p.moveTo(r + (rx - cx) * u, r + (rz - cz) * u);
        p.lineTo(r + dx, r + dz);
        p.strokeStyle = '#ffae16';
        p.lineWidth = 6;
        p.setLineDash([13, 9]);
        p.stroke();
        p.setLineDash([]);
      }
      p.beginPath();
      p.arc(r + dx, r + dz, radius, 0, Math.PI * 2);
      p.fillStyle = '#ffdc51';
      p.fill();
      p.strokeStyle = '#6d3d10';
      p.lineWidth = 3;
      p.stroke();
      p.font = '900 ' + radius * 1.28 + 'px Arial';
      p.fillStyle = '#502f03';
      p.fillText(q.index, r + dx, r + dz + 1);
    }
    p.restore();
    if (!zoomed) {
      p.save();
      p.font = '800 ' + Math.round(compassRadius * 1.09) + 'px Microsoft YaHei, sans-serif';
      p.textAlign = 'center'; p.textBaseline = 'middle'; p.lineWidth = 2.6;
      for (const [dir, x, y] of compass) {
        p.beginPath(); p.arc(x, y, compassRadius, 0, Math.PI * 2);
        p.fillStyle = dir === '北' ? '#71340f' : '#172b3b';
        p.strokeStyle = dir === '北' ? '#ffe7a9' : '#f6fbff';
        p.fill(); p.stroke();
        p.fillStyle = dir === '北' ? '#ffe7a9' : '#f6fbff';
        p.fillText(dir, x, y + 1);
      }
      p.restore();
    }
    p.save();
    p.translate(r + (rx - cx) * u, r + (rz - cz) * u);
    p.rotate(Math.PI - player.yaw - tilt);
    const arrowScale = zoomed ? 0.73 : Math.min(1.22, Math.max(0.82, size / 340));
    p.scale(arrowScale, arrowScale);
    p.beginPath(); p.moveTo(0, -34); p.lineTo(18, 18);
    p.lineTo(0, 10); p.lineTo(-18, 18); p.closePath();
    p.lineJoin = 'round'; p.strokeStyle = '#122538'; p.lineWidth = 10; p.stroke();
    p.strokeStyle = '#fff'; p.lineWidth = 6; p.stroke();
    p.fillStyle = '#0561d4'; p.fill();
    p.beginPath(); p.moveTo(0, -24); p.lineTo(0, 4);
    p.strokeStyle = '#83eeff'; p.lineWidth = 3.5; p.lineCap = 'round'; p.stroke();
    p.restore();
    if (zoomed && selected) {
      const px = r + (X(selected.x, selected.z) - cx) * u,
        pz = r + (Z(selected.x, selected.z) - cz) * u;
      p.beginPath();
      p.arc(px, pz, 22, 0, Math.PI * 2);
      p.fillStyle = '#0561d4';
      p.fill();
      p.lineWidth = 6;
      p.strokeStyle = 'white';
      p.stroke();
      p.beginPath();
      p.arc(px, pz, 8, 0, Math.PI * 2);
      p.fillStyle = 'white';
      p.fill();
    }
  };
}
