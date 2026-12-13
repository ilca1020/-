# 卫星躲猫猫 · World Satellite Hide-and-Seek

一款**完全免费、零 API Key、手机触屏优先**的全球无字卫星图躲猫猫网页游戏（同步提供**单文件离线 HTML 版**与 **110 KB 轻量 Android APK**）。

整颗地球剥离了全部国界线、路网与地名文字——你只能依靠屋顶结构、山川走向、河道纹理、动态比例尺与冷热雷达，把藏在地球角落的好友或世界奇观一步步揪出来。

---

## 核心特性

- **零 API Key · 全球高清卫星图 + 一键开关国界/省界/地名图层**
  - 中国境内及全球宏观视角直连**高德纯净卫星瓦片（`style=6`）**与**高德透明行政界线/中文地名层（`style=8`）**，国内免翻墙秒开。
  - 海外高缩放级别自动通过**中国多边形边界路由 + Canvas 像素空白瓦片检测**无缝切换至全球公开航拍影像与全球行政边界地名透明层，彻底消除海外放大变灰块的问题。
  - 右侧悬浮控制栏内置**「地名 / 无字」一键开关**，既可开启国界、省界、国家名与城市地名辅助搜寻，也可一键切回纯净无字卫星地球（左上角侦察镜始终保持无字谜面防剧透）。
- **专为手机单手打造的防误触交互**
  - **中心轨道瞄准准星**：随意单指拖拽、双指缩放卫星地球绝不误触，将目标对准中央双描边准星后再由大拇指发射探测针。
  - **光学卫星侦察镜**：左上角悬浮展示躲藏点局部无字卫星视角（带四角光学取景框与按纬度实时换算的地面比例尺），点击即可展开切换三级高空视野（近景 → 街区 → 地貌）。
  - **冷热雷达 + 战争迷雾切割**：6 发雷达热力弹匣实时反馈球面距离、冷热温度与「升温/降温」趋势；进入 `160 km` 滚烫区自动绘出**近距测距环**；配合每局 2 次**南北 / 东西战争迷雾切割**步步封锁半个地球。
- **三大零服务器玩法模式**
  1. **奇观抓捕（单人闯关）**：内置 12 处国内外震撼俯视卫星奇观（北京故宫、新疆特克斯八卦城、福建田螺坑土楼、甘肃敦煌熔盐塔式光热电站、三亚凤凰岛、吉萨金字塔、迪拜棕榈岛、意大利帕尔马诺瓦星城、美国飞机坟场、大阪仁德天皇陵、荷兰布尔坦赫水城、撒哈拉之眼）。
  2. **我来躲藏（好友对战）**：在地球任意陆地/岛屿选点藏身（内置离屏 Canvas 纯海水/无特征防耍赖拦截），可添加暗号提示、**方向随机旋转（90°/180°/270°）**、**黑白侦察照伪装**，支持**同手机递给身旁朋友抓**或生成**加盐加密 `whs1.` 暗号链接/口令**发到微信群对战。
  3. **暗号对战**：直接粘贴好友发来的整段微信挑战口令即可展开搜捕（Android APK 支持自动识别剪贴板口令）。

---

## 快速开始

### 方式一：单文件 HTML 双击即玩（零依赖，无需本地服务器）

直接下载仓库中的单文件版本并在电脑或手机浏览器打开即可：

- [`dist/world-hide-and-seek.html`](dist/world-hide-and-seek.html)（中文副本：[`dist/卫星躲猫猫-单文件版.html`](dist/卫星躲猫猫-单文件版.html)）

### 方式二：安装 Android APK（110 KB，支持系统分享与震动反馈）

下载已签名的轻量安卓安装包，发送到手机直接安装（兼容 Android 7.0 ~ Android 15+）：

- [`dist/world-hide-and-seek-v1.4.0.apk`](dist/world-hide-and-seek-v1.4.0.apk)（中文副本：[`dist/卫星躲猫猫-v1.4.0.apk`](dist/卫星躲猫猫-v1.4.0.apk)）

> 提示：若通过微信「文件传输助手」发送 APK，微信会自动在文件名末尾追加 `.1`（变成 `.apk.1`），在手机文件管理中删掉末尾 `.1` 即可正常安装。

### 方式三：部署到 GitHub Pages / Cloudflare Pages（手机微信点开即玩）

项目为纯静态前端文件（无需 Node.js 编译）：

1. **GitHub Pages**：进入仓库 `Settings` → `Pages` → `Build and deployment` 选择 `Deploy from a branch`，分支选 `main` / `/ (root)`，保存后 1 分钟即可获得永久免费 `https://<用户名>.github.io/<仓库名>/` 链接。
2. **Cloudflare Pages / 腾讯云 EdgeOne Pages**：直接拖入本项目根目录即可一键上线，支持微信直接分享 `#c=whs1...` 暗号直达链接。

### 方式四：Windows 本地开发调试

```powershell
# 无需安装 Node.js 或 Python，直接用内置 PowerShell 静态服务启动：
powershell -ExecutionPolicy Bypass -File .\start-server.ps1 -Port 8765
# 浏览器打开 http://127.0.0.1:8765/
```

---

## 技术架构与目录结构

```text
world-hide-and-seek/
├── index.html                  # 主入口页面（移动端优先语义结构）
├── styles.css                  # 轨道侦察仪视觉体系与响应式样式
├── js/
│   ├── app.js                  # 游戏主状态机、雷达/迷雾交互与 Android 原生桥接
│   ├── tiles.js                # 免 Key 国内外混合卫星路由、边界图层与海面检测
│   ├── world-atlas.js          # 中文世界地图矢量注记层（七大洲/四大洋/145+国家/全球省州防碰撞标注）
│   ├── geo-hints.js            # 离线大洲›国家›省州›城市逐级缩小提示引擎
│   ├── wonders.js              # 12 处全球/中国卫星奇观数据与 WGS84→GCJ02 纠偏
│   └── codec.js                # 球面测距、热力分级与加盐异或 Base64URL 暗号编解码
├── vendor/
│   ├── leaflet.js              # 本地内置 Leaflet 1.9.4（无外部脚本 CDN 依赖）
│   └── leaflet.css
├── android/
│   ├── AndroidManifest.xml     # Android 原生壳清单（minSdk 24 / targetSdk 34）
│   ├── src/.../MainActivity.java  # 虚拟 HTTPS 资源拦截、剪贴板与原生分享桥接
│   ├── res/                    # 自适应矢量图标与多密度图标
│   └── build-apk.ps1           # 命令行 APK 编译、zipalign 对齐与 v2/v3 签名脚本
├── scripts/
│   └── build-standalone-html.ps1  # 一键内联生成单文件版 HTML 脚本
├── dist/
│   ├── world-hide-and-seek.html          # 单文件双击即玩 HTML
│   ├── 卫星躲猫猫-单文件版.html            # 单文件中文名副本
│   ├── world-hide-and-seek-v1.4.0.apk    # Android 安装包
│   └── 卫星躲猫猫-v1.4.0.apk              # Android 中文名副本
└── start-server.ps1            # 零依赖 Windows PowerShell 本地预览服务
```

---

## 重新打包单文件 HTML 或 Android APK

修改源码后，可随时在项目根目录运行：

```powershell
# 1. 重新生成单文件 HTML
powershell -ExecutionPolicy Bypass -File .\scripts\build-standalone-html.ps1

# 2. 重新编译并签名 Android APK（需本机 JDK 与 Android SDK 34）
$env:ANDROID_SDK_ROOT = "你的Android SDK目录"
$env:KEYSTORE_PASS = "你的签名密码"
powershell -ExecutionPolicy Bypass -File .\android\build-apk.ps1
```

---

## 免责声明与开源协议

- 本项目仅供个人学习、地理科普与好友娱乐交流（**非商业用途**），卫星影像瓦片均实时加载自各公开瓦片服务，项目仓库本身不存储任何第三方地图数据。
- 本项目基于 [MIT License](LICENSE) 开源。
