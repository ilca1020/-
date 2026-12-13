/**
 * Chinese World Atlas Vector Label Engine (js/world-atlas.js)
 * Renders Retina-crisp, collision-free Chinese labels over satellite + boundary tiles:
 *   - Continents & Oceans (七大洲 / 四大洋)
 *   - 145+ Sovereign Countries & Regions in Chinese (全球国家中文名)
 *   - States / Provinces / Regions in Chinese (中国34省市区宏观层、美国50州、加拿大各省、澳大利亚各州、欧洲/日本/拉美/中东主要州省)
 */

// Format: "name,lat,lng,minZ,maxZ,priority"
// Kinds: 'continent' | 'ocean' | 'country' | 'state'

const RAW_CONTINENTS_OCEANS = [
  // Continents (kind = 'continent')
  '亚洲,47.5,92.0,2,5,100|continent',
  '欧洲,53.5,22.0,2,5,100|continent',
  '非洲,7.0,21.0,2,5,100|continent',
  '北美洲,46.5,-102.0,2,5,100|continent',
  '南美洲,-15.0,-58.0,2,5,100|continent',
  '大洋洲,-23.5,135.0,2,5,100|continent',
  '南极洲,-76.0,20.0,2,5,95|continent',
  // Oceans (kind = 'ocean')
  '太 平 洋,12.0,-162.0,2,5,90|ocean',
  '太 平 洋,18.0,156.0,2,5,90|ocean',
  '大 西 洋,18.0,-34.0,2,5,90|ocean',
  '印 度 洋,-18.0,78.0,2,5,90|ocean',
  '北 冰 洋,79.0,60.0,2,5,88|ocean',
];

// 145+ World Countries & Regions in Chinese: "Name,lat,lng,minZ,maxZ,priority"
const RAW_COUNTRIES = [
  // Tier-1 Large Countries (visible right from Zoom 2-3)
  '中国,35.8,103.8,2,5,98',
  '俄罗斯,62.5,96.0,2,8,97',
  '加拿大,58.0,-106.0,2,8,97',
  '美国,39.5,-98.5,2,8,97',
  '巴西,-10.8,-52.8,2,8,96',
  '澳大利亚,-25.5,134.5,2,8,96',
  '印度,22.5,79.0,2,8,95',
  '哈萨克斯坦,48.0,67.5,2,8,93',
  '阿尔及利亚,28.0,2.6,2,8,92',
  '刚果(金),-3.2,23.5,2,8,91',
  '沙特阿拉伯,24.2,44.5,2,8,92',
  '阿根廷,-35.0,-65.0,2,8,92',
  '格陵兰,72.0,-41.0,2,8,90',
  '墨西哥,23.8,-102.5,2,8,92',
  '印度尼西亚,-2.2,117.5,2,8,91',
  '苏丹,16.0,30.0,3,8,89',
  '利比亚,27.0,17.5,3,8,89',
  '伊朗,32.5,53.7,3,8,90',
  '蒙古,46.8,103.8,3,8,90',
  '秘鲁,-9.5,-75.2,3,8,89',
  '乍得,15.3,18.7,3,8,87',
  '尼日尔,17.5,8.2,3,8,87',
  '安哥拉,-12.3,17.5,3,8,87',
  '马里,17.3,-3.8,3,8,87',
  '南非,-29.2,24.5,2,8,91',
  '哥伦比亚,3.9,-73.1,3,8,88',
  '埃塞俄比亚,8.8,39.5,3,8,88',
  '玻利维亚,-16.5,-64.5,3,8,87',
  '毛里塔尼亚,20.3,-10.5,3,9,88',
  '埃及,26.8,30.2,2,9,92',
  '坦桑尼亚,-6.3,34.9,3,8,87',
  '尼日利亚,9.4,8.2,3,8,89',
  '委内瑞拉,7.1,-66.2,3,8,87',
  '纳米比亚,-22.2,17.2,3,8,86',
  '莫桑比克,-18.5,35.3,3,8,86',
  '巴基斯坦,29.9,69.3,3,8,89',
  '土耳其,39.0,35.2,3,9,90',
  '智利,-33.5,-70.8,3,8,88',
  '赞比亚,-13.4,27.8,3,8,85',
  '缅甸,21.5,96.2,3,8,87',
  '阿富汗,33.8,66.0,3,8,87',
  '索马里,5.5,46.2,3,8,85',
  '中非,6.6,20.5,3,8,85',
  '南苏丹,7.5,30.2,3,8,85',
  '乌克兰,49.0,31.4,3,9,89',
  '马达加斯加,-19.3,46.7,3,8,87',
  '博茨瓦纳,-22.2,24.5,3,8,85',
  '肯尼亚,0.4,37.8,3,8,87',

  // Asia
  '日本,36.5,138.5,3,9,91',
  '韩国,36.4,127.8,3,9,89',
  '朝鲜,40.0,127.2,3,9,88',
  '越南,16.2,107.6,3,9,88',
  '泰国,15.5,101.0,3,9,89',
  '马来西亚,4.2,102.2,3,9,87',
  '新加坡,1.35,103.82,5,11,86',
  '菲律宾,12.8,122.0,3,9,88',
  '老挝,18.5,103.8,4,9,84',
  '柬埔寨,12.6,104.9,4,9,85',
  '文莱,4.5,114.7,5,10,80',
  '东帝汶,-8.8,125.7,5,10,78',
  '孟加拉国,23.8,90.3,4,9,86',
  '斯里兰卡,7.8,80.7,4,9,85',
  '尼泊尔,28.3,84.1,4,9,85',
  '不丹,27.5,90.4,5,9,82',
  '马尔代夫,3.4,73.2,4,10,83',
  '乌兹别克斯坦,41.6,64.2,3,8,86',
  '土库曼斯坦,39.1,59.3,3,8,85',
  '吉尔吉斯斯坦,41.4,74.6,4,8,84',
  '塔吉克斯坦,38.9,71.2,4,8,84',
  '伊拉克,33.1,43.7,3,9,87',
  '叙利亚,35.0,38.5,4,9,85',
  '约旦,31.2,36.5,4,9,84',
  '黎巴嫩,33.9,35.8,5,10,81',
  '以色列,31.4,35.0,4,10,84',
  '巴勒斯坦,31.9,35.2,6,10,80',
  '也门,15.8,47.8,3,9,86',
  '阿曼,21.2,56.8,3,9,86',
  '阿联酋,24.1,54.3,3,10,88',
  '卡塔尔,25.3,51.2,5,10,83',
  '科威特,29.3,47.6,5,10,83',
  '巴林,26.1,50.55,6,11,79',
  '格鲁吉亚,42.2,43.5,4,9,82',
  '亚美尼亚,40.2,44.9,5,9,81',
  '阿塞拜疆,40.3,47.7,4,9,82',

  // Europe
  '法国,46.6,2.3,3,9,91',
  '西班牙,40.2,-3.7,3,9,90',
  '瑞典,62.5,16.5,3,9,89',
  '挪威,61.5,9.0,3,9,89',
  '德国,51.2,10.4,3,9,91',
  '芬兰,63.5,26.2,3,9,88',
  '波兰,52.1,19.2,3,9,89',
  '意大利,42.8,12.6,3,9,91',
  '英国,54.2,-2.2,3,9,91',
  '罗马尼亚,45.9,24.9,4,9,86',
  '白俄罗斯,53.7,27.9,4,9,86',
  '希腊,39.2,22.2,4,9,87',
  '保加利亚,42.7,25.4,4,9,84',
  '冰岛,64.9,-18.8,3,9,87',
  '匈牙利,47.1,19.5,4,9,85',
  '葡萄牙,39.6,-8.1,4,9,86',
  '奥地利,47.6,14.2,4,9,85',
  '捷克,49.8,15.5,4,9,85',
  '塞尔维亚,44.2,20.9,4,9,83',
  '爱尔兰,53.3,-8.1,4,9,85',
  '立陶宛,55.3,23.9,4,9,82',
  '拉脱维亚,56.9,24.8,4,9,82',
  '克罗地亚,45.2,16.2,4,9,82',
  '波黑,44.1,17.8,5,9,80',
  '斯洛伐克,48.7,19.6,5,9,82',
  '爱沙尼亚,58.7,25.5,4,9,82',
  '丹麦,56.1,9.6,4,9,85',
  '瑞士,46.8,8.2,4,9,86',
  '荷兰,52.3,5.5,4,10,88',
  '比利时,50.6,4.6,4,10,85',
  '摩尔多瓦,47.2,28.5,5,9,80',
  '阿尔巴尼亚,41.1,20.1,5,9,80',
  '北马其顿,41.6,21.7,5,9,79',
  '斯洛文尼亚,46.1,14.8,5,9,80',
  '黑山,42.7,19.3,5,9,78',
  '卢森堡,49.75,6.1,6,10,79',

  // Africa (additional)
  '摩洛哥,31.8,-6.5,3,9,88',
  '突尼斯,34.2,9.5,4,9,85',
  '塞内加尔,14.5,-14.4,4,9,84',
  '几内亚,10.7,-10.8,4,9,82',
  '科特迪瓦,7.5,-5.5,4,9,84',
  '加纳,7.9,-1.2,4,9,84',
  '喀麦隆,5.8,12.5,4,9,85',
  '加蓬,-0.7,11.7,4,9,82',
  '刚果(布),-0.8,15.4,4,9,82',
  '乌干达,1.3,32.4,4,9,84',
  '卢旺达,-1.95,29.9,5,9,79',
  '津巴布韦,-19.0,29.5,3,9,85',
  '马拉维,-13.3,34.1,4,9,81',
  '厄立特里亚,15.3,39.0,4,9,81',
  '吉布提,11.6,42.6,5,9,79',

  // Americas & Oceania (additional)
  '古巴,21.8,-79.2,4,9,86',
  '海地,19.0,-72.5,5,9,80',
  '多米尼加,18.9,-70.4,5,9,81',
  '牙买加,18.1,-77.3,5,10,80',
  '危地马拉,15.6,-90.3,4,9,82',
  '洪都拉斯,14.8,-86.5,4,9,82',
  '尼加拉瓜,12.8,-85.2,4,9,82',
  '哥斯达黎加,10.0,-84.1,4,9,82',
  '巴拿马,8.6,-80.2,4,9,83',
  '厄瓜多尔,-1.6,-78.4,4,9,85',
  '巴拉圭,-23.4,-58.2,3,9,85',
  '乌拉圭,-32.8,-56.0,4,9,85',
  '圭亚那,4.9,-58.9,4,9,81',
  '苏里南,4.0,-56.0,4,9,81',
  '新西兰,-42.2,172.8,3,9,89',
  '巴布亚新几内亚,-6.2,145.5,3,9,86',
  '斐济,-17.8,178.0,4,10,82',
];

// States / Provinces / First-level Admin Divisions in Chinese: "Name,lat,lng,minZ,maxZ,priority,inChina"
const RAW_STATES = [
  // ---- China All 34 Provincial Divisions (Z4..Z6 clear provincial atlas labels) ----
  '新疆,41.2,84.8,4,6,77,1',
  '西藏,31.6,88.2,4,6,77,1',
  '内蒙古,43.8,113.8,4,6,76,1',
  '青海省,35.5,96.0,4,6,76,1',
  '四川省,30.3,102.4,4,6,77,1',
  '黑龙江省,47.6,128.0,4,6,76,1',
  '甘肃省,38.2,100.6,4,6,75,1',
  '云南省,24.6,101.2,4,6,76,1',
  '广西,23.9,108.6,4,6,75,1',
  '湖南省,27.5,111.6,4,6,75,1',
  '陕西省,35.5,108.9,4,6,75,1',
  '河北省,38.7,115.5,4,6,75,1',
  '吉林省,43.6,126.2,4,6,75,1',
  '湖北省,31.1,112.2,4,6,75,1',
  '广东省,23.5,113.4,4,6,77,1',
  '贵州省,26.8,106.8,4,6,74,1',
  '江西省,27.6,115.6,4,6,74,1',
  '河南省,33.9,113.5,4,6,76,1',
  '山西省,37.6,112.2,4,6,74,1',
  '山东省,36.2,118.3,4,6,77,1',
  '辽宁省,41.3,122.7,4,6,75,1',
  '安徽省,31.9,117.1,4,6,74,1',
  '福建省,26.0,117.9,4,6,75,1',
  '江苏省,33.1,119.7,4,6,76,1',
  '浙江省,29.1,120.1,4,6,75,1',
  '重庆市,29.8,107.4,4,6,74,1',
  '宁夏,37.3,106.1,4,6,72,1',
  '台湾省,23.7,121.0,4,6,75,1',
  '海南省,19.2,109.7,4,6,74,1',
  '北京市,40.1,116.4,4,6,78,1',
  '天津市,39.2,117.3,5,7,74,1',
  '上海市,31.2,121.5,5,7,76,1',
  '香港,22.3,114.2,5,7,75,1',
  '澳门,22.2,113.5,6,7,73,1',

  // ---- United States: All 50 States in Chinese (Z4..Z10) ----
  '加利福尼亚州,36.8,-119.5,4,10,78,0',
  '得克萨斯州,31.5,-99.3,4,10,78,0',
  '阿拉斯加州,64.2,-152.5,4,10,77,0',
  '蒙大拿州,47.0,-109.6,4,10,74,0',
  '新墨西哥州,34.4,-106.1,5,10,74,0',
  '亚利桑那州,34.2,-111.7,4,10,77,0',
  '内华达州,39.3,-116.6,5,10,74,0',
  '科罗拉多州,39.0,-105.5,5,10,74,0',
  '俄勒冈州,43.9,-120.6,5,10,74,0',
  '怀俄明州,43.0,-107.5,5,10,73,0',
  '密歇根州,44.3,-84.6,5,10,74,0',
  '明尼苏达州,46.3,-94.3,5,10,73,0',
  '犹他州,39.3,-111.7,5,10,73,0',
  '爱达荷州,44.2,-114.5,5,10,73,0',
  '堪萨斯州,38.5,-98.3,5,10,73,0',
  '内布拉斯加州,41.5,-99.8,5,10,73,0',
  '南达科他州,44.4,-100.2,5,10,72,0',
  '华盛顿州,47.4,-120.5,4,10,75,0',
  '北达科他州,47.5,-100.5,5,10,72,0',
  '佛罗里达州,28.4,-81.8,4,10,77,0',
  '俄克拉荷马州,35.5,-97.5,5,10,72,0',
  '密苏里州,38.4,-92.5,5,10,73,0',
  '佐治亚州,32.7,-83.4,5,10,74,0',
  '威斯康星州,44.6,-89.7,5,10,72,0',
  '伊利诺伊州,40.0,-89.2,5,10,75,0',
  '艾奥瓦州,42.1,-93.5,5,10,72,0',
  '纽约州,42.9,-75.5,4,10,77,0',
  '北卡罗来纳州,35.6,-79.4,5,10,73,0',
  '阿肯色州,34.9,-92.4,5,10,71,0',
  '亚拉巴马州,32.8,-86.8,5,10,71,0',
  '路易斯安那州,31.0,-92.0,5,10,72,0',
  '密西西比州,32.7,-89.7,5,10,71,0',
  '宾夕法尼亚州,40.9,-77.8,5,10,74,0',
  '俄亥俄州,40.4,-82.8,5,10,73,0',
  '弗吉尼亚州,37.5,-78.8,5,10,73,0',
  '田纳西州,35.8,-86.3,5,10,72,0',
  '肯塔基州,37.5,-85.3,5,10,72,0',
  '印第安纳州,39.9,-86.3,5,10,72,0',
  '缅因州,45.3,-69.2,5,10,72,0',
  '南卡罗来纳州,33.9,-80.9,5,10,71,0',
  '西弗吉尼亚州,38.6,-80.6,6,10,70,0',
  '马里兰州,39.1,-76.8,6,10,70,0',
  '夏威夷州,20.8,-156.5,4,10,75,0',
  '马萨诸塞州,42.3,-71.8,6,10,72,0',
  '佛蒙特州,44.0,-72.7,6,10,69,0',
  '新罕布什尔州,43.7,-71.6,6,10,69,0',
  '新泽西州,40.1,-74.5,6,10,71,0',
  '康涅狄格州,41.6,-72.7,6,10,70,0',
  '特拉华州,39.0,-75.5,7,10,68,0',
  '罗得岛州,41.7,-71.5,7,10,68,0',

  // ---- Canada Provinces & Territories ----
  '不列颠哥伦比亚省,54.0,-125.0,4,9,75,0',
  '艾伯塔省,54.5,-115.0,4,9,74,0',
  '萨斯喀彻温省,54.5,-106.0,4,9,73,0',
  '马尼托巴省,55.0,-97.5,4,9,73,0',
  '安大略省,50.5,-86.0,4,9,76,0',
  '魁北克省,52.5,-71.5,4,9,76,0',
  '新斯科舍省,45.0,-63.2,5,9,71,0',
  '新不伦瑞克省,46.6,-66.4,5,9,71,0',
  '纽芬兰与拉布拉多省,53.2,-60.5,4,9,72,0',
  '育空地区,63.8,-135.5,4,9,72,0',
  '西北地区,64.5,-119.0,4,9,73,0',
  '努纳武特地区,66.5,-96.0,4,9,73,0',

  // ---- Australia States & Territories ----
  '西澳大利亚州,-25.5,122.0,4,9,76,0',
  '北领地,-19.5,133.5,4,9,75,0',
  '南澳大利亚州,-30.0,135.5,4,9,75,0',
  '昆士兰州,-22.5,144.5,4,9,76,0',
  '新南威尔士州,-32.5,147.0,4,9,76,0',
  '维多利亚州,-36.8,144.3,5,9,74,0',
  '塔斯马尼亚州,-42.0,146.6,5,9,73,0',

  // ---- Brazil, Mexico, Argentina Major States ----
  '亚马孙州,-4.2,-64.5,4,9,74,0',
  '帕拉州,-4.8,-52.5,4,9,73,0',
  '马托格罗索州,-13.0,-56.0,4,9,73,0',
  '巴伊亚州,-12.5,-41.7,5,9,73,0',
  '米纳斯吉拉斯州,-18.5,-44.5,5,9,73,0',
  '圣保罗州,-22.3,-48.8,5,10,75,0',
  '里约热内卢州,-22.4,-42.8,6,10,74,0',
  '瓜纳华托州,20.9,-101.0,6,10,72,0',
  '尤卡坦州,20.7,-89.1,5,10,72,0',
  '巴塔哥尼亚,-44.5,-68.5,4,8,73,0',

  // ---- Europe, Middle East, Africa, Russia, India, Japan Major States / Regions ----
  '西伯利亚,61.0,88.0,3,6,74,0',
  '远东联邦区,62.0,136.0,3,6,74,0',
  '英格兰,52.5,-1.5,5,10,75,0',
  '苏格兰,56.8,-4.2,5,10,75,0',
  '威尔士,52.3,-3.8,6,10,72,0',
  '北爱尔兰,54.6,-6.8,6,10,71,0',
  '巴伐利亚州,48.8,11.5,5,10,74,0',
  '北莱茵-威斯特法伦州,51.5,7.5,6,10,72,0',
  '巴登-符腾堡州,48.5,9.0,6,10,71,0',
  '法兰西岛大区,48.7,2.4,6,10,74,0',
  '普罗旺斯大区,43.9,6.0,6,10,73,0',
  '诺曼底大区,49.1,0.1,6,10,71,0',
  '加泰罗尼亚,41.7,1.6,5,10,74,0',
  '安达卢西亚,37.5,-4.6,5,10,73,0',
  '伦巴第大区,45.6,9.8,6,10,73,0',
  '威尼托大区,45.5,11.9,6,10,73,0',
  '弗留利-威尼斯朱利亚,46.1,13.1,6,11,73,0',
  '托斯卡纳大区,43.4,11.2,6,10,73,0',
  '西西里岛,37.6,14.1,5,10,74,0',
  '格罗宁根省,53.2,6.7,6,11,74,0',
  '北荷兰省,52.6,4.8,6,11,73,0',
  '南荷兰省,52.0,4.5,6,11,73,0',
  '北海道,43.5,142.8,4,10,76,0',
  '东京都,35.7,139.6,6,11,77,0',
  '大阪府,34.6,135.5,6,11,76,0',
  '冲绳县,26.5,127.9,5,10,74,0',
  '拉贾斯坦邦,26.8,73.5,5,9,73,0',
  '马哈拉施特拉邦,19.5,75.5,5,9,73,0',
  '北方邦,26.9,80.8,5,9,73,0',
  '泰米尔纳德邦,11.0,78.5,5,9,72,0',
  '迪拜酋长国,25.0,55.3,6,11,76,0',
  '阿布扎比酋长国,23.7,53.8,5,10,75,0',
  '吉萨省,29.3,30.2,6,11,75,0',
  '阿德拉尔省,20.8,-11.8,5,10,75,0',
];

function parseAtlasEntries() {
  const list = [];

  for (const row of RAW_CONTINENTS_OCEANS) {
    const [left, kind] = row.split('|');
    const [name, lat, lng, minZ, maxZ, prio] = left.split(',');
    list.push({
      name,
      lat: Number(lat),
      lng: Number(lng),
      minZ: Number(minZ),
      maxZ: Number(maxZ),
      priority: Number(prio),
      kind,
      inChina: false,
    });
  }

  for (const row of RAW_COUNTRIES) {
    const [name, lat, lng, minZ, maxZ, prio] = row.split(',');
    list.push({
      name,
      lat: Number(lat),
      lng: Number(lng),
      minZ: Number(minZ),
      maxZ: Number(maxZ),
      priority: Number(prio),
      kind: 'country',
      inChina: name === '中国',
    });
  }

  for (const row of RAW_STATES) {
    const [name, lat, lng, minZ, maxZ, prio, inCn] = row.split(',');
    list.push({
      name,
      lat: Number(lat),
      lng: Number(lng),
      minZ: Number(minZ),
      maxZ: Number(maxZ),
      priority: Number(prio),
      kind: 'state',
      inChina: inCn === '1',
    });
  }

  // Sort strictly descending by priority so major labels claim space first
  list.sort((a, b) => b.priority - a.priority);
  return list;
}

const ATLAS_LABELS = parseAtlasEntries();

function boxesOverlap(a, b) {
  return !(a.x2 < b.x1 || a.x1 > b.x2 || a.y2 < b.y1 || a.y1 > b.y2);
}

function drawRoundedCapsule(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

/**
 * Create a high-DPI, collision-free Chinese World Atlas Canvas Layer for Leaflet.
 * Mounted directly on map container (outside translate3d mapPane) for 60fps live redraw during panning.
 */
export function createChineseWorldAtlasLayer(L) {
  const AtlasCanvasLayer = L.Layer.extend({
    onAdd(map) {
      this._map = map;
      this._rafId = 0;
      this._zooming = false;
      let pane = map.getPane('atlasLabelPane');
      if (!pane) {
        pane = map.createPane('atlasLabelPane');
        pane.style.zIndex = '350';
        pane.style.pointerEvents = 'none';
      }
      const canvas = L.DomUtil.create('canvas', 'world-atlas-canvas');
      canvas.style.position = 'absolute';
      canvas.style.top = '0';
      canvas.style.left = '0';
      canvas.style.pointerEvents = 'none';
      pane.appendChild(canvas);
      this._canvas = canvas;
      this._ctx = canvas.getContext('2d');

      this._scheduleDraw = () => {
        if (this._zooming || this._rafId) return;
        this._rafId = window.requestAnimationFrame(() => {
          this._rafId = 0;
          if (!this._zooming) this._draw();
        });
      };

      this._onZoomStart = () => {
        this._zooming = true;
        if (this._ctx && this._canvas) {
          this._ctx.clearRect(0, 0, this._canvas.width, this._canvas.height);
        }
      };

      this._onZoomEnd = () => {
        this._zooming = false;
        this._draw();
      };

      map.on('move moveend viewreset resize', this._scheduleDraw, this);
      map.on('zoomstart', this._onZoomStart, this);
      map.on('zoomend', this._onZoomEnd, this);
      this._draw();
    },

    onRemove(map) {
      map.off('move moveend viewreset resize', this._scheduleDraw, this);
      map.off('zoomstart', this._onZoomStart, this);
      map.off('zoomend', this._onZoomEnd, this);
      if (this._rafId) {
        window.cancelAnimationFrame(this._rafId);
        this._rafId = 0;
      }
      if (this._canvas && this._canvas.parentNode) {
        this._canvas.parentNode.removeChild(this._canvas);
      }
      this._canvas = null;
      this._ctx = null;
      this._map = null;
    },

    _draw() {
      const map = this._map;
      const canvas = this._canvas;
      const ctx = this._ctx;
      if (!map || !canvas || !ctx) return;

      const size = map.getSize();
      const dpr = Math.min(2.5, window.devicePixelRatio || 1);
      const w = size.x;
      const h = size.y;
      if (w <= 0 || h <= 0) return;

      const topLeft = map.containerPointToLayerPoint([0, 0]);
      L.DomUtil.setPosition(canvas, topLeft);

      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
        canvas.style.width = `${w}px`;
        canvas.style.height = `${h}px`;
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const z = Math.round(map.getZoom());
      if (z > 11) return;

      const fontStack = '"HarmonyOS Sans SC", "MiSans", "PingFang SC", "Microsoft YaHei UI", sans-serif';
      const occupied = [];
      const worldOffsets = [-720, -360, 0, 360, 720];

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round';
      ctx.miterLimit = 2;

      for (const item of ATLAS_LABELS) {
        if (z < item.minZ || z > item.maxZ) continue;

        let fontSize = 13;
        let fontWeight = '700';
        let fill = '#f8fafc';
        let plateBg = 'rgba(7, 14, 23, 0.82)';
        let plateStroke = 'rgba(226, 238, 252, 0.2)';
        let padX = 6;
        let padY = 2.5;
        let usePlate = true;

        if (item.kind === 'continent') {
          fontSize = z <= 2 ? 14.5 : 16;
          fontWeight = '800';
          fill = '#fde68a';
          plateBg = 'rgba(9, 17, 28, 0.86)';
          plateStroke = 'rgba(251, 191, 36, 0.38)';
          padX = 8;
          padY = 3.5;
        } else if (item.kind === 'ocean') {
          fontSize = z <= 2 ? 12 : 13;
          fontWeight = '600';
          fill = 'rgba(147, 197, 253, 0.82)';
          usePlate = false;
        } else if (item.kind === 'country') {
          fontSize = item.priority >= 95 ? (z <= 3 ? 13 : 14.5) : (z <= 4 ? 12 : 13);
          fontWeight = '700';
          fill = '#f8fafc';
          plateBg = 'rgba(7, 14, 23, 0.82)';
          plateStroke = 'rgba(226, 238, 252, 0.22)';
          padX = 6;
          padY = 2.5;
        } else {
          // state / province
          fontSize = z <= 5 ? 11.5 : 12.5;
          fontWeight = '600';
          fill = '#dbeafe';
          plateBg = 'rgba(8, 16, 26, 0.76)';
          plateStroke = 'rgba(147, 197, 253, 0.18)';
          padX = 5;
          padY = 2;
        }

        ctx.font = `${fontWeight} ${fontSize}px ${fontStack}`;
        const textW = ctx.measureText(item.name).width;
        const halfW = textW / 2 + padX;
        const halfH = fontSize * 0.56 + padY;

        for (const offset of worldOffsets) {
          const pt = map.latLngToContainerPoint([item.lat, item.lng + offset]);
          if (pt.x < -halfW || pt.x > w + halfW || pt.y < 42 || pt.y > h - 42) {
            continue;
          }

          const box = {
            x1: pt.x - halfW - 3,
            y1: pt.y - halfH - 2,
            x2: pt.x + halfW + 3,
            y2: pt.y + halfH + 2,
          };

          let collided = false;
          for (let i = 0; i < occupied.length; i++) {
            if (boxesOverlap(box, occupied[i])) {
              collided = true;
              break;
            }
          }
          if (collided) continue;

          occupied.push(box);

          if (usePlate) {
            const rx = pt.x - halfW;
            const ry = pt.y - halfH;
            const rw = halfW * 2;
            const rh = halfH * 2;
            drawRoundedCapsule(ctx, rx, ry, rw, rh, 6);
            ctx.fillStyle = plateBg;
            ctx.fill();
            ctx.strokeStyle = plateStroke;
            ctx.lineWidth = 1;
            ctx.stroke();
            ctx.fillStyle = fill;
            ctx.fillText(item.name, pt.x, pt.y + 0.5);
          } else {
            ctx.strokeStyle = 'rgba(4, 10, 18, 0.88)';
            ctx.lineWidth = 3.2;
            ctx.strokeText(item.name, pt.x, pt.y);
            ctx.fillStyle = fill;
            ctx.fillText(item.name, pt.x, pt.y);
          }
        }
      }
    },
  });

  return new AtlasCanvasLayer();
}
