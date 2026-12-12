/**
 * Curated Global & Chinese Satellite Wonders (12 Levels)
 * - Chinese locations use GCJ-02 coordinates aligned directly with Amap style=6 satellite tiles.
 * - Overseas locations use WGS-84 coordinates aligned with global aerial satellite tiles.
 */

const PI = Math.PI;
const AXIS = 6378245.0;
const EE = 0.00669342162296594323;

function transformLat(x, y) {
  let ret = -100.0 + 2.0 * x + 3.0 * y + 0.2 * y * y + 0.1 * x * y + 0.2 * Math.sqrt(Math.abs(x));
  ret += ((20.0 * Math.sin(6.0 * x * PI) + 20.0 * Math.sin(2.0 * x * PI)) * 2.0) / 3.0;
  ret += ((20.0 * Math.sin(y * PI) + 40.0 * Math.sin((y / 3.0) * PI)) * 2.0) / 3.0;
  ret += ((160.0 * Math.sin((y / 12.0) * PI) + 320 * Math.sin((y * PI) / 30.0)) * 2.0) / 3.0;
  return ret;
}

function transformLng(x, y) {
  let ret = 300.0 + x + 2.0 * y + 0.1 * x * x + 0.1 * x * y + 0.1 * Math.sqrt(Math.abs(x));
  ret += ((20.0 * Math.sin(6.0 * x * PI) + 20.0 * Math.sin(2.0 * x * PI)) * 2.0) / 3.0;
  ret += ((20.0 * Math.sin(x * PI) + 40.0 * Math.sin((x / 3.0) * PI)) * 2.0) / 3.0;
  ret += ((150.0 * Math.sin((x / 12.0) * PI) + 300.0 * Math.sin((x / 30.0) * PI)) * 2.0) / 3.0;
  return ret;
}

export function wgs84ToGcj02(lat, lng) {
  let dLat = transformLat(lng - 105.0, lat - 35.0);
  let dLng = transformLng(lng - 105.0, lat - 35.0);
  const radLat = (lat / 180.0) * PI;
  let magic = Math.sin(radLat);
  magic = 1 - EE * magic * magic;
  const sqrtMagic = Math.sqrt(magic);
  dLat = (dLat * 180.0) / (((AXIS * (1 - EE)) / (magic * sqrtMagic)) * PI);
  dLng = (dLng * 180.0) / ((AXIS / sqrtMagic) * Math.cos(radLat) * PI);
  return { lat: +(lat + dLat).toFixed(6), lng: +(lng + dLng).toFixed(6) };
}

const tekes = wgs84ToGcj02(43.2176, 81.8427);
const tulou = wgs84ToGcj02(24.5861, 117.0586);
const dunhuangSolar = wgs84ToGcj02(40.0632, 94.4263);

export const SATELLITE_WONDERS = [
  {
    id: 'forbidden-city',
    title: '北京 · 故宫紫禁城',
    region: '亚洲 › 中国 › 北京市',
    hierarchy: ['亚洲', '中国', '北京市', '北京市中心城区'],
    difficulty: '入门',
    lat: 39.9163,
    lng: 116.3972,
    clueZoom: 16,
    captureKm: 25,
    bullseyeKm: 2.5,
    featureTag: '名胜古迹',
    hint: '方正护城河环绕的中轴对称金色宫殿群',
    story: '世界现存规模最大的木质结构古建筑群，宽达52米的筒子河在卫星俯视图中勾勒出极规整的矩形城池轮廓。',
  },
  {
    id: 'tekes-bagua',
    title: '新疆 · 特克斯八卦城',
    region: '亚洲 › 中国 › 新疆',
    hierarchy: ['亚洲', '中国', '新疆维吾尔自治区', '伊犁州特克斯县'],
    difficulty: '进阶',
    lat: tekes.lat,
    lng: tekes.lng,
    clueZoom: 15,
    captureKm: 35,
    bullseyeKm: 4,
    featureTag: '几何奇观',
    hint: '八条主干道从中心坛呈蛛网放射至四环',
    story: '世界上唯一建筑正规完好的八卦布局城市，64条街路路相通，从高空卫星俯瞰宛如一枚巨大的太极罗盘。',
  },
  {
    id: 'giza-pyramids',
    title: '埃及 · 吉萨金字塔群',
    region: '非洲 › 埃及 › 吉萨省',
    hierarchy: ['非洲', '埃及', '吉萨省', '开罗西南吉萨高原'],
    difficulty: '入门',
    lat: 29.9792,
    lng: 31.1342,
    clueZoom: 16,
    captureKm: 35,
    bullseyeKm: 3,
    featureTag: '名胜古迹',
    hint: '黄沙与密集灰白城区交界处的巨型四棱锥斜影',
    story: '胡夫、哈夫拉与孟卡拉三座金字塔呈对角线排列，紧贴开罗大都市边缘，在阳光斜射下呈现鲜明的明暗三角分界。',
  },
  {
    id: 'dunhuang-solar',
    title: '甘肃 · 敦煌熔盐塔式光热电站',
    region: '亚洲 › 中国 › 甘肃省',
    hierarchy: ['亚洲', '中国', '甘肃省', '酒泉敦煌市'],
    difficulty: '挑战',
    lat: dunhuangSolar.lat,
    lng: dunhuangSolar.lng,
    clueZoom: 14,
    captureKm: 45,
    bullseyeKm: 5,
    featureTag: '沙漠戈壁',
    hint: '苍茫戈壁滩上由上万面镜子拼出的超级同心圆',
    story: '超过1.2万面定日镜围绕260米高的吸热塔排布成直径约1.5公里的银色圆盘，在太空俯瞰如沙漠中的赛博太阳。',
  },
  {
    id: 'palm-jumeirah',
    title: '阿联酋 · 迪拜朱美拉棕榈岛',
    region: '亚洲 › 阿联酋 › 迪拜',
    hierarchy: ['亚洲', '阿联酋', '迪拜酋长国', '迪拜波斯湾海岸'],
    difficulty: '入门',
    lat: 25.1124,
    lng: 55.1390,
    clueZoom: 14,
    captureKm: 35,
    bullseyeKm: 4,
    featureTag: '沿海海岛',
    hint: '碧蓝海面上伸展出的十七片对称枝叶与新月防波堤',
    story: '完全由沙石填海筑成的人工群岛，外围11公里长的弧形防波堤将海浪隔绝在外，是宇航员肉眼可见的人造地标。',
  },
  {
    id: 'tianluokeng-tulou',
    title: '福建 · 南靖田螺坑土楼群',
    region: '亚洲 › 中国 › 福建省',
    hierarchy: ['亚洲', '中国', '福建省', '漳州市南靖县'],
    difficulty: '挑战',
    lat: tulou.lat,
    lng: tulou.lng,
    clueZoom: 18,
    captureKm: 40,
    bullseyeKm: 4,
    featureTag: '山林梯田',
    hint: '翠绿梯田山坳里“四圆拱一方”的环形瓦顶',
    story: '俗称“四菜一汤”，由一座方楼步云楼居中、三座圆楼与一座椭圆楼环绕，在山林卫星图中如同降落的飞碟编队。',
  },
  {
    id: 'palmanova',
    title: '意大利 · 帕尔马诺瓦星形城',
    region: '欧洲 › 意大利 › 乌迪内省',
    hierarchy: ['欧洲', '意大利', '弗留利-威尼斯朱利亚大区', '乌迪内省帕尔马诺瓦'],
    difficulty: '挑战',
    lat: 45.9054,
    lng: 13.3099,
    clueZoom: 15,
    captureKm: 45,
    bullseyeKm: 4,
    featureTag: '几何奇观',
    hint: '农田正中央长着九只尖角的雪花几何堡垒',
    story: '1593年威尼斯共和国建造的理想军事要塞，拥有完美的正九边形星芒棱堡与正六边形中心广场。',
  },
  {
    id: 'tucson-boneyard',
    title: '美国 · 图森飞机坟场',
    region: '北美洲 › 美国 › 亚利桑那州',
    hierarchy: ['北美洲', '美国', '亚利桑那州', '图森市东南郊'],
    difficulty: '进阶',
    lat: 32.1523,
    lng: -110.8355,
    clueZoom: 16,
    captureKm: 45,
    bullseyeKm: 4,
    featureTag: '机场港口',
    hint: '红褐色旱地里密密麻麻列队的数百架白色机翼',
    story: '戴维斯-蒙森空军基地利用沙漠干燥坚硬的碱性土壤露天封存了四千余架退役飞机，构成壮观的几何金属阵列。',
  },
  {
    id: 'daisen-kofun',
    title: '日本 · 大阪仁德天皇陵',
    region: '亚洲 › 日本 › 大阪府',
    hierarchy: ['亚洲', '日本', '大阪府', '堺市城区'],
    difficulty: '进阶',
    lat: 34.5637,
    lng: 135.4876,
    clueZoom: 15,
    captureKm: 35,
    bullseyeKm: 3.5,
    featureTag: '名胜古迹',
    hint: '密集街区正中央被三重水渠包裹的巨型绿树钥匙孔',
    story: '全长486米的前方后圆坟，平面恰似一把古老的锁孔，唯有从高空卫星俯视才能看清其完整对称轮廓。',
  },
  {
    id: 'sanya-phoenix',
    title: '海南 · 三亚凤凰岛',
    region: '亚洲 › 中国 › 海南省',
    hierarchy: ['亚洲', '中国', '海南省', '三亚市三亚湾'],
    difficulty: '进阶',
    lat: 18.2405,
    lng: 109.4940,
    clueZoom: 16,
    captureKm: 35,
    bullseyeKm: 3.5,
    featureTag: '沿海海岛',
    hint: '热带海湾里由跨海大桥牵引的修长梭形人工岛',
    story: '坐落于三亚湾阳光海岸礁盘之上的人工岛屿，岛上五座流线型帆船状建筑在海面上投下独特的锯齿阴影。',
  },
  {
    id: 'bourtange',
    title: '荷兰 · 布尔坦赫五角水城',
    region: '欧洲 › 荷兰 › 格罗宁根省',
    hierarchy: ['欧洲', '荷兰', '格罗宁根省', '布尔坦赫（德荷边境）'],
    difficulty: '硬核',
    lat: 53.0066,
    lng: 7.1920,
    clueZoom: 16,
    captureKm: 50,
    bullseyeKm: 4,
    featureTag: '几何奇观',
    hint: '翠绿草甸与双层护城河层层嵌套的五角星村落',
    story: '建于1593年的沼泽星形防御工事，层层叠叠的五角水系与绿植土堤交错，宛如大地上的翡翠勋章。',
  },
  {
    id: 'sahara-eye',
    title: '毛里塔尼亚 · 撒哈拉之眼',
    region: '非洲 › 毛里塔尼亚 › 阿德拉尔省',
    hierarchy: ['非洲', '毛里塔尼亚', '阿德拉尔省', '瓦丹古城东北沙漠'],
    difficulty: '进阶',
    lat: 21.1240,
    lng: -11.4016,
    clueZoom: 11,
    captureKm: 90,
    bullseyeKm: 18,
    featureTag: '几何奇观',
    hint: '金色荒漠深处直径近五十公里的蓝色同心圆环岩层',
    story: '又称理查特结构，由穹隆岩层经数亿年风蚀剥露出的巨大同心圆靶心，早期太空舱宇航员常拿它作为轨道地标。',
  },
];
