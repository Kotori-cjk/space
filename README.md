<div align="center">

# Kotori's Colorful Seika

<p><em>Learning is a colorful journey</em><br>林间书屋风格的互动书桌学习空间 · 学科资料库 · 每日待办手账</p>

<p>
  <a href="https://kotori-cjk.github.io/space/">在线访问</a> ·
  <a href="https://kotori-cjk.github.io/">返回 Kotori Homepage</a> ·
  <a href="https://github.com/Kotori-cjk/HomePageEditor">HomePageEditor</a>
</p>

<p><img src="docs/readme-cover.png" alt="Colorful Seika Space 插画" width="760"></p>
<p><sub>樱影落窗，灯暖卷开——把日常课业、思维笔记与珍藏画册收进同一张随页面生长的林间木桌。</sub></p>

</div>

---

## 概览

`Colorful Seika` 是一座独立运行的个人学习书房，以「**林间互动书桌**」为核心意象重构阅读与记录体验：木纹抽屉收纳着各门学科，桌前羊皮手账由真实翻页引擎驱动，窗畔台灯掌管白昼与夜读切换，合上抽屉后还可在桌面摊开精装跨页影集。

学科书架、多页读本与附件保存在本机浏览器的 `IndexedDB`，可经 [HomePageEditor](https://github.com/Kotori-cjk/HomePageEditor) 编排，随 JSON 备份一起迁移。原有学科的笔记与任务可选择通过 GitHub Secret Gist 同步。

---

## 书房风物与交互美学 · 迦勒底见习簿

公开版在没有个人学科资料时展示七个示例抽屉和示例待办，关闭书桌链接。导入个人学科资料后恢复正常入口。示例只用于展示，不参与备份或同步。

以型月（TYPE-MOON / Fate/Grand Order）世界观搭建的虚构书房演示（画面中的学科、人物、日程与插画均为本地演示素材）：

### 1. 白日书桌 · 木质抽屉、手账待办与分形花藤

拉开「每日任务」木抽屉，桌面随之摊开一份线装手账。同一视野内收拢了**月度完成热力日历**、**24 小时内临近截止提醒**与**任务索引**；点击右上角红色羽毛笔会轻盈摇晃，页面支持底部按钮和键盘左右方向键翻页，纵向滚动只浏览当前页。

顶栏木绿菜单条内嵌了由 **L-System 分形文法**（`lindenmayer.js`）生长的双色常春藤与五瓣花朵：鼠标滑过时顶栏金属光晕与藤蔓产生 3D 视差微倾，轻点粉花或白花还会使其绽放。桌面木纹亦会随文档内容向下自然铺展，长短页滚到底始终纹理不断。

![白天的 Space 书桌，顶部人物与台灯完整露出，木质抽屉展开每日任务手账与 2016-12-22 示巴观测待办](docs/demo/chaldea-tasks.png)

### 2. 拨亮台灯 · 昼夜光影流转与纸页翻折

轻点窗前「台灯」开关，书房即刻从晨光切入暖灯夜读——室内光影收敛至灯罩晕影，手账纸面同步转为温和护眼的深色羊皮纸。点击左侧任意学科抽屉，抽屉会平滑探出并点亮绿底圆点标签，书页由 **OpenPageFlip** 渲染立体翻折动画，在多页学科读本与「写笔记」（Markdown、KaTeX 公式与剪贴板贴图）间自在翻阅。

![夜间台灯模式下展开特异点记录抽屉，书页显示第七特异点乌鲁克灵脉观测手记与完整发布控件](docs/demo/chaldea-notes.png)

### 3. 合上抽屉 · 桌面精装影集与跨页画册

将所有抽屉推进木柜，一张象牙白精装影集便显露于桌面。点击「翻开影集」，即可依据你上传并选中的背景插画原始比例，以双页跨页形式舒展装裱于书页之间，还原纸脊中缝折痕与立体纸边，点击「合上影集」再度归位。

![桌面精装影集对开摊开，双页展示盛装步上宅邸阶梯的四位型月女主](docs/demo/chaldea-album.png)

<details>
<summary><b>交互与美学工艺细节一览</b></summary>

| 模块 | 实现位置 | 体验细节 |
| --- | --- | --- |
| **林间木纹与抽屉书架** | `theme/book-room/folio.js` · `folio.css` | 抽屉滑出位移动画、纸质标签点亮、`desk-wood.webp` 随页面高度纵向铺满 |
| **立体纸页翻折** | `theme/book-room/vendor/openpageflip.js` | 任务总览/详情与学科读本/笔记双面切叶，使用翻页按钮和左右方向键 |
| **L-System 顶栏藤蔓** | `theme/book-room/vines.js` | 分形文法生成枝叶与可点击绽放的五瓣花朵，随指针移动产生光斑与 3D 视差 |
| **桌面台灯与羽毛笔** | `theme/book-room/folio.js` | 一键联动全站深浅色与室内灯晕；书页旁羽毛笔点击可触发轻晃动效 |
| **自适应跨页影集** | `theme/book-room/folio.css` · `folio.js` | 自动读取背景原图宽高比（`--album-ratio`）展开双页跨页与书脊阴影 |
| **无障碍与动效克制** | `theme/seika.js` · `folio.css` | 全面尊重系统 `prefers-reduced-motion` 与站内动效开关，关动效后直切无闪烁 |

</details>

---

## 像素学习小屋与日式庭院 · `/space/house/`

点击书房桌面或影集旁的**红色羽毛笔**，即可触发翻页转场并走进独立的可漫游三维体素空间 [`/space/house/`](https://kotori-cjk.github.io/space/house/)（本段演示延续「迦勒底见习簿」的虚构场景设定，画面中的房间名与门牌均为示例主题，不包含实际课程或跳转链接）：

<div align="center">
  <p><img src="docs/demo/house-cabin-cover.jpg" alt="北欧风格壁炉像素小屋主视觉图" width="760"></p>
  <p><sub>橡木横梁、石砌炉火、菱纹织毯与夜幕松窗——在暖意融融的北欧风格体素木屋内开启沉浸研习。</sub></p>
</div>

### 1. 北欧风壁炉客厅 · 阅读角、日常书桌与七间主题卧室

推门步入木屋一层的「**暖灯客厅**」，砖石壁炉内跃动着四帧像素火光，炉前深红布艺沙发面向壁炉而设，入座后可切换到低视角静听炉火、环视室内；窗畔与桌前的台灯洒下暖橙光晕，木书桌上摊开的「每日任务」书卷直接联动当天待办记录（支持同源读取或选择本地备份 JSON）。沿壁炉旁的木质拱廊深入，两侧错落排列七间独立陈设的主题卧室（演示中依次为**示巴观测、特异点记录、英灵召唤、魔术礼装、灵子转移、秘迹研习、工房备忘**），每间均配有定制色木门、专属床榻、书架、窗景与桌椅；客厅墙侧与走廊口亦设有三座传送信标门（演示门牌：**迦勒底藏书、示巴观测室、灵脉试炼**）。

![像素学习小屋暖灯客厅：石砌壁炉、几何地毯、暖灯案几、每日任务书桌、走廊拱门与迦勒底主题小地图](docs/demo/chaldea-house-lobby.png)

![壁炉阅读角实机近景：像素火光、红丝绒沙发、满墙橡木书架与迦勒底藏书木门牌](docs/demo/chaldea-house-hearth.png)

### 2. 推开南门 · 池泉回游日式庭院与山水茶室

拉开客厅南端木门踏入扩建后的**回游式日式庭院**：青蓝水池泛着流动波纹，近岸铺设可涉水走入的石阶（踏入水池后视角会轻柔下沉并微降移速），池心点缀着苔藓踏脚石、荷叶莲花与三尾摆尾游弋的锦鲤；朱漆拱桥跨水相连，庭院另一侧是由白砂与苔石构成的**枯山水砂庭**，外围还有四片翠竹林、十六盏石灯笼、榻榻米障子茶室、南侧流水溪径与小瀑布以及观景木亭。满园樱树随风飘落像素花瓣，抬头可见远山青黛、浮云流转与盘旋飞鸟，入园后还会响起轻柔的环境鸟鸣。

![回游式日式庭院实景：苔石踏脚石、游弋锦鲤、朱漆拱桥、茶室、樱树与浮云远山](docs/demo/chaldea-house-garden.png)

<details>
<summary><b>枯山水实景与三维漫游工艺细节一览</b></summary>

![枯山水白砂石庭、翠竹林、石灯笼与日式庭院围墙实景](docs/demo/chaldea-house-zen.png)

| 模块 | 实现位置 | 体验细节 |
| --- | --- | --- |
| **桌面漫游与触屏控制** | `voxel-study-cabin-preview/cabin.js` | 支持指针锁定 `WASD` 移动、`空格` 跳跃、`E` / 点击开关房门与入座；触屏自动切换摇杆与交互键 |
| **壁炉木屋与走廊卧室** | `voxel-study-cabin-preview/world.js` | 客厅四帧动态火苗、床铺书架书桌细部建模、七间主题卧室与实时位置小地图联动 |
| **回游日式庭院** | `voxel-study-cabin-preview/garden.js` | 池泉水池、涉水台阶与踏石、朱漆拱桥、枯山水、茶室、瀑布溪径、观景亭、锦鲤与落樱动画 |
| **WebGL 2 着色与材质** | `renderer.js` · `art.js` | 最多 8 盏动态点光源与 12 组简化阴影、水波焦散、程序化木纹织毯图集与 [Kenney Voxel Pack CC0](voxel-study-cabin-preview/assets/KENNEY-CC0.txt) 纹理 |

</details>

---

## 核心特性与数据流转

- **本地优先书架**：支持自定义主题抽屉与页面分组；笔记支持 Markdown、KaTeX 公式、剪贴板贴图与 Obsidian / NotebookLM 快捷跳转；新版主题页面与附件全部保存在浏览器 `IndexedDB`。
- **每日任务与提醒**：支持按日期或学科分类索引待办、月度完成度热力图与本地到期通知（`task-notification-sw.js`）。
- **跨设备同步与备份**：可选 Google Drive 或 GitHub Secret Gist 同步原有学科的笔记与任务。Google Drive 可另选同步自定义背景。完整 JSON 备份还可迁移学科目录、页面和附件。

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/workflow-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset="docs/workflow-light.svg">
  <img src="docs/workflow-light.svg" alt="Colorful Seika Space 数据与同步流转">
</picture>

---

## 路由与公开边界

| 路由 | 页面 | 说明 |
| --- | --- | --- |
| `/space/` | Colorful Seika 主页 | 林间互动书桌、手账阅读器与每日待办手账 |
| `/space/house/` | Seika 像素学习小屋 | 壁炉客厅、七间主题卧室与回游式日式庭院 |
| `/space/code-analysis/` | Code Analysis | 代码诊断与思维沉淀工作台 |

> 公开构建（`npm run build:public`）仅将白名单静态资源打包至 `.public-pages/`；本机私有页面与个人资料预设均不进入 GitHub Pages 产物。

---

## 学科资料维护

通过同级的 [HomePageEditor](https://github.com/Kotori-cjk/HomePageEditor) 维护可携带的学科资料包：

1. 在 `HomePageEditor` 运行 `npm run editor`，打开 `http://localhost:8000/editor/` 并在顶部切换至 **Space** 模式，通过「管理学科」完成新增、排序、归档或恢复。
2. 选中学科后点击「新增页面」，可编写 Markdown、导入本地 `.md` / `.txt` 正文、添加资料链接与可下载附件。
3. 在学科编辑中指定「卡片跳转地址」，或点击「编辑项目链接」配置侧栏项目的名称、跳转目标与本机可见范围。
4. 点击「导出资料包」生成 JSON；在目标学习站打开 **设置 → 数据管理 → 导入学科资料包** 即可阅读。编辑器亦支持重新导入资料包继续维护；若需迁移全部笔记、任务与贴图，请使用「导出数据 / 导入数据」。

---

## 本机预览与公开构建

```powershell
npm ci
npm test
npm run preview
```

- **本机预览**：运行 `npm run preview` 后访问 `http://127.0.0.1:8000/`（也可用 `npm run preview -- --port=8001`）。通过本机访问口令校验后，可进入全部桌面、手账与独立小屋场景；若已导入资料包，同路径将优先显示自定义主题标题。
- **本机私有入口配置**：如在本机或局域网另起端口提供私有站点，可在「设置 → 私有学习入口」保存对应的 Space 根地址，配置仅保存在当前浏览器中。
- **公开产物验证**：
  ```powershell
  npm run build:public
  npm run preview -- --public
  ```
- **Gist 同步打包**：运行 `npm run build` 重新生成浏览器端 `sync/github-gist-sync.bundle.js`。

---

## 跨设备同步与前端门禁

### 用 Codex 或 Antigravity 写笔记

在 Space 仓库运行 `node scripts/agent-notes.mjs setup`。用桌面版 Chrome 或 Edge 打开 Space，连接 Google Drive，然后在「设置 → Agent 笔记」选择命令输出的收件目录。保持该标签页开启。刷新页面后需重新开启收件。

在 Space 仓库中，Codex 和 Antigravity 可使用 [space-notes skill](.agents/skills/space-notes/SKILL.md)。也可直接调用 CLI。

```powershell
node scripts/agent-notes.mjs status
node scripts/agent-notes.mjs subjects
node scripts/agent-notes.mjs append --subject ID --title "章节小结" --file "草稿.md" --category "章节笔记"
```

包含 Obsidian 内嵌图片的笔记可加 `--image-dir "原图目录"`，同步时保留原图。成功回执包含笔记 ID、图片数和 `synced:true`。Drive 未连接或授权过期会返回 `DRIVE_NOT_CONNECTED`。CLI 通过本机目录传输 JSON，由 Space 使用当前授权保存到 Drive 的应用数据目录。写入只追加指定笔记。自定义学科中通过 Agent 写入的笔记也随 Drive 同步，另一台设备需导入同一份学科目录才能看到对应抽屉。

<details>
<summary><b>Google Drive 跨设备同步说明</b></summary>

1. 在「设置 → 跨设备同步」选择 Google Drive，点击「连接 Google Drive」。每台设备使用同一个 Google 账号授权。授权失效后在 Space 重新连接。
2. 第一次同步时，在有资料的设备选择「上传到 Drive」，在其他设备选择「从 Drive 下载」。笔记、任务和相关贴图保存在 Space 专用的 Drive 应用数据目录。[Google Drive 应用数据目录说明](https://developers.google.com/workspace/drive/api/guides/appdata)
3. 同步自定义背景时，请在需要传输图库的设备分别勾选「同步自定义背景图库」。下载会合并本机已有背景。学科资料包和完整附件通过本地 JSON 备份迁移。
4. 切换同步服务会暂停原连接。回到某个服务后，先选择一次同步方向。GitHub 令牌仍保存在当前浏览器中。

自行部署时，在 Google Cloud 启用 Drive API，创建类型为 Web application 的 OAuth 客户端，将站点源填入授权 JavaScript 来源。本站的生产来源是 `https://kotori-cjk.github.io`。测试模式下将自己的 Google 账号加入测试用户。可在 Space 设置中填写客户端 ID，也可在 `sync-config.js` 中设置 `googleDriveClientId` 和对应的 `googleDriveOrigin`。[Google OAuth 客户端配置说明](https://developers.google.com/identity/oauth2/web/guides/get-google-api-clientid)

</details>

<details>
<summary><b>GitHub Secret Gist 跨设备同步说明</b></summary>

1. 创建 Fine-grained 令牌，资源所有者选自己的账号，账户权限 **Gists** 设为 **Read and write**。也可以创建仅勾选 `gist` 的 Classic 令牌。权限错配时可在设置中选择「更换令牌」。
2. 在各台设备的 Space 设置中连接同一个 GitHub 账号。页面会读取该账号的 Secret Gist，首次同步时创建它。令牌只保存在当前设备的浏览器中。
3. 同步覆盖原有学科笔记、NotebookLM 链接、通用及原有学科任务、相关贴图和音乐。首次接入第二台设备或两端均有变更时，页面会提示选择拉取或上传方向。
4. 背景图库随完整 JSON 备份迁移。若原设备仍存有未列入图库的图片，可在「设置 → 背景图片 → 找回本机图片」中选回，再点击「在影集中查看」。

</details>

<details>
<summary><b>本机静态前端门禁与密码修改</b></summary>

- 源码目录的私有 HTML 入口会校验登录状态，通过后在当前浏览器保持 7 天并自动返回原深层地址。
- 仓库只存储随机盐与 PBKDF2-SHA-256 派生哈希（`gate-config.js`），不保存明文密码；门禁状态同样不进入 Gist 同步快照。
- 本机修改访问密码：
  ```powershell
  powershell -ExecutionPolicy Bypass -File tools/set-password.ps1
  ```
- 注意：此机制属于静态前端门禁，资源文件本身仍可通过源码或绕过脚本直接访问。

</details>

---

## 致谢与关联

- 插画与房间素材授权见 [theme/room-assets/README.md](theme/room-assets/README.md)
- 互动书桌开源依赖（MIT）：[OpenPageFlip](theme/book-room/vendor/openpageflip.LICENSE.txt) · [Lindenmayer](theme/book-room/vendor/lindenmayer.LICENSE.txt)
- 配套站点与工具：[Kotori Homepage](https://github.com/Kotori-cjk/Kotori-cjk.github.io) · [HomePageEditor](https://github.com/Kotori-cjk/HomePageEditor)
