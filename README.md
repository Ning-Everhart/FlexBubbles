# FlexBubbles · 跨平台高自由度参数化聊天气泡工坊

一套基于矢量绘制、MIT 开源的跨平台聊天气泡引擎与可视化定制工坊。  
采用**「一份跨端 JSON 配方 + 多端共享离线矢量绘制 + 离线圆体字形路径」**架构，力求减少静态九宫格图片在长短句下的拉伸变形，并在不同设备间尽量保持一致的视觉呈现：

- **20 种本体框型**：小猫、圆耳熊、长耳兔、小狐狸、考拉、小猪、小狮子、法式曲奇蕾丝、复古邮票、呆毛团子、软萌小角、奶糕皇冠、蝴蝶结礼盒、软萌猫爪垫、趴趴长条小猫、趴趴长条小狗、绵绵云朵、自由圆角、内凹票根、星图手稿。
- **107 款软萌手绘矢量挂件（17 大主题）**：涵盖游乐园、节日限定（圣诞/新年/中秋/万圣/生日）、甜品与小蛋糕、夏夜祭典、宇宙甜梦、森系野餐、像素糖果、海洋梦境、秋冬暖绒、手账魔法、水果萌团、治愈日常小物、通用麻薯萌宠以及中英通用可爱小字符/小铭牌。
- **41 套开箱即用预设**：支持有边框 / 无边框果冻柔影、iPhone 光谱滑点 + 三轨拉杆取色器（内置纯银流光调色）、6 种动物眼睛 Wink 表情（全局与四角独立切换）、逐角横纵偏移微调（`−24 ~ +24px`），增删任意挂件时底层边框自动避让与完整补全。
- **跨端视觉统一**：Web / H5 / PWA / 酒馆 (SillyTavern) / 小手机 / iOS SwiftUI / Android Jetpack Compose 共用同一份离线 SVG 矢量渲染核心与离线开源圆体字形路径（源泉圆体 Bold + Quicksand Bold）。

## 快速开始

### 1. 离线试搭与一键导出
无需安装依赖或启动服务器，直接用浏览器双击打开 [`web/index.html`](web/index.html) 即可开始自由搭配（若部署到 GitHub Pages，直接访问在线页面即可）：

- **下载所选可编辑包 (`.zip`)**：一键打包当前搭配的精简离线渲染器 `skin/`、独立挂件 `elements/*.svg`、可改 `recipe.json`、离线试改页 `preview.html`、服务端 SVG/PNG 生成脚本 `render.cjs`，以及 iOS Swift Package 与 Android Compose 接入脚本。
- **下载独立 SVG / 单件包**：可单独选中任意角落挂件或裸气泡底框导出。
- **一键复制五端代码**：支持酒馆 / 小手机纯 CSS 免脚本版、固定尺寸同图纯 CSS、动态 JS 版、通用 JSON、iOS SwiftUI 与 Android Compose。

> 💡 使用固定尺寸 CSS 时，铭牌建议不超过 5 个汉字，窄屏或两侧都有挂件时，请尽量避免将挂件向外拖得太远。

### 2. 服务端输出 SVG / PNG
在导出的所选气泡包目录内：
```bash
# 输出矢量 SVG（宽、高为正文框尺寸，四周自带 84px 透明留量）
node render.cjs recipe.json 220 64 received > bubble.svg

# 安装可选依赖 sharp 后，输出 1x/2x/3x 高清 PNG
npm install
node render.cjs recipe.json 220 64 received --png > bubble.png
```

### 3. iOS (SwiftUI) 与 Android (Jetpack Compose)
- **iOS**：通过 Swift Package Manager 直接添加本仓库（或导出的气泡包目录），调用 `.flexBubble(recipe, isSender: true)` 即可，离线 `FlexSkin` 资源会自动打包进模块。
- **Android**：在导出的气泡包内执行 `node prepare-android.cjs 你的Compose模块目录`，将 `FlexBubble.kt` 与 `assets/FlexSkin/` 拷入项目后调用 `FlexBubble(FlexBubbleRecipe.fromJson(json), isSender = true) { Text(msg) }`。

### 4. 二次开发与资源同步
修改 `web/flex-bubbles.js`、`web/flex-bubbles.css`、原生桥接代码或 `tools/` 模板后，在仓库根目录运行：
```bash
python3 tools/assemble.py
```
即可一键同步工坊离线包资源、iOS `Resources/FlexSkin` 与 Android `assets/FlexSkin`。

## 开源许可
- 本项目代码与内置矢量图形采用 **MIT License**（见 [LICENSE](LICENSE)）。
- 离线铭牌字形路径取自开源的源泉圆体（GenSenRounded Bold）与 Quicksand Bold，遵循 SIL OFL 1.1 许可；压缩打包使用 JSZip（MIT/GPLv3）与 pako（MIT），许可全文均附于 `web/portable/` 与 `web/vendor/`。
