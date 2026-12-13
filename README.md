# 卫星躲猫猫 · World Satellite Hide-and-Seek

<p align="center">
  <strong>完全免费 · 零 API Key · 手机触屏优先的真实高清卫星地图世界躲猫猫游戏</strong><br/>
  自带「中文世界地图（145+ 国家与全球省州 + 国界省界）」一键开关、大洲→省市逐级缩小提示、冷热雷达测距与微信暗号对战。<br/>
  同步提供 <strong>单文件离线 HTML（双击即玩）</strong> 与 <strong>140 KB 超轻量 Android APK</strong>。
</p>

<p align="center">
  <img alt="Version" src="https://img.shields.io/badge/version-v1.4.0-00d4ff?style=flat-square" />
  <img alt="API Key" src="https://img.shields.io/badge/API%20Key-Zero%20%E9%9B%B6%E5%AF%86%E9%92%A5-10b981?style=flat-square" />
  <img alt="Mobile First" src="https://img.shields.io/badge/Mobile-Touch%20First-ff7a38?style=flat-square" />
  <img alt="Android APK" src="https://img.shields.io/badge/Android%20APK-140%20KB-3ddc84?style=flat-square" />
  <img alt="License" src="https://img.shields.io/badge/License-MIT-94a3b8?style=flat-square" />
</p>

---

## 游戏实机截图（v1.4.0）

<table>
  <tr>
    <td align="center" width="33%">
      <img src="docs/screenshots/01-world-atlas.png" width="230" alt="中文世界地图与全球高清卫星" /><br/>
      <strong>① 中文世界地图 + 高清卫星</strong><br/>
      <sub>七大洲/四大洋/145+ 国家 · 国界省界一键开关</sub>
    </td>
    <td align="center" width="33%">
      <img src="docs/screenshots/02-clue-scope.png" width="230" alt="光学卫星侦察镜" /><br/>
      <strong>② 无字卫星侦察镜</strong><br/>
      <sub>近景 → 街区 → 地貌三级视野 + 实时比例尺</sub>
    </td>
    <td align="center" width="33%">
      <img src="docs/screenshots/03-radar-fog.png" width="230" alt="冷热雷达测距与半球迷雾切割" /><br/>
      <strong>③ 冷热雷达 + 战争迷雾切割</strong><br/>
      <sub>距离方向箭头 + 球面测距环 + 半球封锁</sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="33%">
      <img src="docs/screenshots/04-narrowing-shandong.png" width="230" alt="大洲到省市逐级缩小提示" /><br/>
      <strong>④ 逐级缩小范围提示</strong><br/>
      <sub>亚洲 › 中国 › 山东省 › 青岛市 + 偏移搜索圈</sub>
    </td>
    <td align="center" width="33%">
      <img src="docs/screenshots/05-usa-states.png" width="230" alt="全球国家与州名中文标注" /><br/>
      <strong>⑤ 全球国家与州名标注</strong><br/>
      <sub>中国 34 省 + 美国 50 州 + 全球主要省州</sub>
    </td>
    <td align="center" width="33%">
      <img src="docs/screenshots/06-hide-mode.png" width="230" alt="我来躲藏与微信暗号对战" /><br/>
      <strong>⑥ 好友躲藏 + 微信暗号</strong><br/>
      <sub>旋转伪装 / 黑白侦察照 · 一键发微信群开抓</sub>
    </td>
  </tr>
</table>

---

## 核心特色

### 1. 零 API Key · 全球双源高清卫星图 + 中文世界地图一键开关
- **国内秒开 + 全球高清**：中国境内及全球宏观视角直连**高德无字卫星影像（`style=6`）**与**高德透明中文边界地名层（`style=8`）**；海外高缩放层级自动通过**中国精确多边形边界路由 + Canvas 空白瓦片像素检测**无缝切换全球高清航拍影像，彻底告别海外放大灰块。
- **高 DPI 中文世界地图引擎（`world-atlas.js`）**：基于 Canvas 60fps 防碰撞绘制**七大洲、四大洋、145+ 国家中文名、中国 34 省市区、美国 50 州以及加拿大/澳大利亚/欧洲/日本/拉美主要省州**，配合国界线与省界线，就像翻开一本高清卫星世界地图。
- **随时切换「地名 / 无字」**：点击右侧悬浮按钮即可自由开关国界、省界与地名标注；左上角**光学侦察镜始终保持纯无字卫星谜面**，既好找又不剧透。

### 2. 渐进式「大范围 → 小范围」位置提示（不再大海捞针）
- 内置离线全球与全国省市行政数据库（无需联网接口），支持 **4 级逐级缩小**：
  - 例如：`亚洲` → `亚洲 › 中国` → `亚洲 › 中国 › 山东省` → `亚洲 › 中国 › 山东省 › 青岛市`
- 每次点击底部 **「缩小范围」** 自动解锁下一级行政区，并在地图上生成随机偏移的**虚线搜索参考圈**，让新手也能循序渐进锁定藏身处。

### 3. 专为手机单手打造的防误触轨道 HUD 与雷达战术
- **中心瞄准准星防误触**：单指拖拽、双指缩放绝不误放针，对准中央双描边准星后单手大拇指即可发射雷达针。
- **地图直显距离与方向箭头**：每发雷达针直接在地图气泡上显示精确球面距离与动态旋转方向箭头（如 `112 km ↖`），近距自动绘制 **96 顶点真球面测距环**（无高纬度墨卡托变形）。
- **南北 / 东西战争迷雾切割**：每局 2 次半球迷雾切割技能，直接把不含目标的半个地球拉上暗色轨道迷雾幕布，步步压缩包围圈。

### 4. 三大零服务器玩法模式
1. **奇观抓捕（单人 12 关）**：精选 12 处国内外高空奇观（北京故宫、新疆特克斯八卦城、福建田螺坑土楼、敦煌熔盐光热电站、三亚凤凰岛、吉萨金字塔、迪拜棕榈岛、意大利帕尔马诺瓦星城、美国飞机坟场、大阪仁德天皇陵、荷兰布尔坦赫水城、撒哈拉之眼）。
2. **我来躲藏（好友对战）**：在地球任意陆地/岛屿选点藏身（内置离屏 Canvas 纯海水防耍赖检测），支持自定义暗号提示、**90°/180°/270° 旋转伪装**、**黑白侦察照**，可**同手机递给朋友直接抓**，或生成加盐加密的 `whs1.` 挑战口令发到微信群开战。
3. **暗号对战**：直接粘贴好友发来的整段微信挑战文案即可开抓（Android APK 支持自动识别剪贴板口令）。

---

## 快速开始（4 种免费游玩方式）

### 方式一：浏览器直接在线玩（GitHub Pages）
启用本仓库 GitHub Pages（进入 [Settings → Pages](https://github.com/ilca1020/-/settings/pages) → `Deploy from a branch` → 选择 `main` / `/ (root)` 保存）后，1 分钟内即可通过下方永久免费链接在手机微信或浏览器直接开玩，并支持一键分享 `#c=whs1...` 直达暗号链接：

- **在线试玩地址**：https://ilca1020.github.io/-/

### 方式二：单文件 HTML 双击即玩（零依赖离线包）
直接下载仓库中已打包好的单文件 HTML，在电脑或手机浏览器打开即可运行（所有 JS/CSS/Leaflet 均已内联，无需服务器）：
- [`dist/world-hide-and-seek.html`](dist/world-hide-and-seek.html)
- 中文名副本：[`dist/卫星躲猫猫-单文件版.html`](dist/卫星躲猫猫-单文件版.html)

### 方式三：安装 140 KB 超轻量 Android APK
已通过 `zipalign` 对齐与 v2/v3 签名，兼容 Android 7.0 ~ Android 15+，支持系统原生分享、震动反馈与剪贴板暗号识别：
- [`dist/world-hide-and-seek-v1.4.0.apk`](dist/world-hide-and-seek-v1.4.0.apk)
- 中文名副本：[`dist/卫星躲猫猫-v1.4.0.apk`](dist/卫星躲猫猫-v1.4.0.apk)

> **小提示**：通过微信「文件传输助手」发送 APK 时，微信会自动在文件名末尾加上 `.1`（变成 `.apk.1`），在手机文件管理中删掉末尾 `.1` 即可正常安装。

### 方式四：Windows 本地一键预览
```powershell
# 无需 Node.js 或 Python，直接使用仓库内置的 PowerShell 静态服务启动：
powershell -ExecutionPolicy Bypass -File .\start-server.ps1 -Port 8765
# 打开浏览器访问 http://127.0.0.1:8765/
```

---

## 项目结构

```text
world-hide-and-seek/
├── index.html                           # 移动端优先主入口页面
├── styles.css                           # 轨道侦察仪深色 HUD 视觉与响应式样式
├── js/
│   ├── app.js                           # 主状态机、雷达/迷雾交互、逐级提示与 Android 原生桥接
│   ├── tiles.js                         # 零 API 双源卫星路由、空白瓦片检测与国界省界透明图层
│   ├── world-atlas.js                   # 高 DPI 中文世界地图防碰撞矢量标注引擎（洲/洋/国家/省州）
│   ├── geo-hints.js                     # 离线大洲›国家›省州›城市层级提示数据库与 96 点球面圆算法
│   ├── wonders.js                       # 12 处国内外高空卫星奇观数据与 GCJ-02/WGS-84 坐标纠偏
│   └── codec.js                         # 球面测距、方位角计算与加盐 XOR Base64URL 暗号编解码
├── vendor/                              # 本地内置 Leaflet 1.9.4（无外部 CDN 依赖）
├── android/                             # Android 原生 WebView 外壳源码与命令行打包签名脚本
├── scripts/
│   └── build-standalone-html.ps1        # 一键内联构建单文件版 HTML
├── docs/screenshots/                    # v1.4.0 实机高分截图
├── dist/
│   ├── world-hide-and-seek.html         # 单文件双击即玩 HTML
│   ├── 卫星躲猫猫-单文件版.html          # 单文件 HTML 中文副本
│   ├── world-hide-and-seek-v1.4.0.apk   # 140 KB 已签名 Android APK
│   └── 卫星躲猫猫-v1.4.0.apk             # Android APK 中文副本
└── start-server.ps1                     # 零依赖 Windows 本地静态服务器
```

---

## 自行重新构建

```powershell
# 1. 重新打包单文件版 HTML
powershell -ExecutionPolicy Bypass -File .\scripts\build-standalone-html.ps1

# 2. 重新编译并签名 Android APK（需本机 JDK + Android SDK 34）
$env:ANDROID_SDK_ROOT = "你的Android SDK目录"
$env:KEYSTORE_PASS = "你的签名密码"
powershell -ExecutionPolicy Bypass -File .\android\build-apk.ps1
```

---

## 免责声明与开源协议

- 本项目仅供个人学习、地理科普与好友娱乐交流（**非商业用途**），所有卫星与地图标注瓦片均由客户端实时请求公开服务，仓库不存储任何第三方地图数据。
- 基于 [MIT License](LICENSE) 开源，欢迎 Star、Fork 与二次创作！
