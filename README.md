# 李东晓 — 个人作品集

🌐 **在线演示（Netlify）**：[https://lidongxiao-portfolio.netlify.app](https://lidongxiao-portfolio.netlify.app)

零构建、纯原生、可离线打开的完整个人作品集与全部独立交互作品合集。打开根目录 `index.html` 即可浏览 **李东晓个人主页**，并通过目录/演示预览进入 **FloatingIsland**、**GAIA**、**AirLink** 与 **Creative Universe（6 件互动作品）**。

## 目录结构

```text
Vincent-Portfolio/
├── index.html                  # 主页（完整个人作品集，含 FloatingIsland / GAIA 内嵌体验）
├── resume.html                 # 独立简历页
├── README.md                   # 交接与部署说明
├── styles/                     # 主页样式表（9 个 CSS 文件）
├── scripts/                    # 主页脚本（9 个 JS 文件）
├── assets/                     # 主页字体、图标、WebP 图片及 12 支作品预览视频
└── projects/                   # 全部 7 个独立交互子项目（各自独立目录）
    ├── embed.js                # iframe 通讯桥（ESC 关闭、标题同步、← Portfolio 返回）
    ├── fonts/                  # Creative Universe 共享本地字体与授权
    ├── airlink/                # AirLink 多智能体纸飞机通信演示（已采用修复版 replayRelay）
    ├── unfolded/               # 01 Unfolded — 折纸环面 & 动态排版海报
    ├── experiments/            # 02 Experiments — 四幕物理与流体实验室
    ├── after-hours/            # 03 After Hours · Snowlight — 3D 圣诞音乐小屋
    │   └── assets/holiday-room.png
    ├── the-long-way/           # 04 The Long Way — 复古美式公路旅行
    ├── beyond-the-frame/       # 05 Beyond the Frame — 3D 网页剖面与液态铬三叶结
    └── portal/                 # 06 Portal — 镜湖五门空间画廊
```

## 快速打开与部署

- **本地静态服务（推荐，体验最完整）**：
  ```bash
  cd Vincent-Portfolio
  python3 -m http.server 8766
  ```
  浏览器打开 `http://127.0.0.1:8766/`。
- **本地直开**：也可直接双击根目录 `index.html`（`file://` 同样支持主页及子项目内嵌桥接）。
- **线上部署（Netlify / GitHub Pages / Vercel）**：
  - 仓库已内置 `netlify.toml`，直接执行 `netlify deploy --prod --dir=.`（或连接 GitHub 仓库 `https://github.com/LdxLmx` 自动发布），无需 `npm install` 或任何构建步骤。
  - 同样可直接推送到 GitHub Pages / Vercel / Cloudflare Pages。
- **GitHub 主页**：[https://github.com/LdxLmx](https://github.com/LdxLmx)

## 交接要点

- **AirLink 最新版整合**：已使用修复后的 `airlink/`（导出 `window.replayRelay` 并修复文案），移除冗余 `airlink-live/`、`hud.css`、`hud-view.js` 与测试脚本。
- **全站双向导航闭环**：所有 7 个独立子项目既可从主页弹窗进入，也可通过 URL 独立访问；右上角 `Index` / `目录` 均已打通 **`← Portfolio`**（内嵌时平滑关闭弹窗，独立打开时跳回主页 `#catalog`）以及 `01`–`06` 互跳（返回 Portal 时自动聚焦对应 `#1`–`#5` 拱门）。
- **资源归档规范**：原 `after-hours/previews/holiday-room.png` 已移入 `projects/after-hours/assets/holiday-room.png`；所有开发期 `previews/`、`backups/`、`test.html` 与 `.DS_Store` 已剔除。
- **公开发布前提醒**：确认 [resume.html](resume.html) 与 [projects/unfolded/index.html](projects/unfolded/index.html) 中的联系邮箱（`1678234603@qq.com`）是否为你要公开的地址。
