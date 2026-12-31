# 李东晓 · 个人作品集

[主页](https://lidongxiao-portfolio.netlify.app/) · [作品目录](https://lidongxiao-portfolio.netlify.app/#catalog) · [中文简历](https://lidongxiao-portfolio.netlify.app/resume.html) · [English résumé](https://lidongxiao-portfolio.netlify.app/resume.html?lang=en)

我在厦门寻找 AI 实习机会，关注 AI 产品与应用开发。这个站点收录了产品原型、团队项目和六件创意编程作品。

## 浏览作品

首页顶部点左上角的 V 可重播灰烬开场，按 Esc 或点 SKIP 可跳过。系统开启「减少动态效果」时直接显示页面。

从 Work 卡片或 INDEX 目录点选作品，先播放预览。有交互页面的作品可再点画面或「进入项目」。返回按钮和 Esc 可退出。页面内的智能体通信、审批与系统指标均为演示。

| 编号 | 入口 | 内容 |
| --- | --- | --- |
| 01 | [FloatingIsland](https://lidongxiao-portfolio.netlify.app/#island) | macOS 浮窗交互演示 |
| 02 | [GAIA](https://lidongxiao-portfolio.netlify.app/#gaia) | 九个子系统的协作原型，开发中 |
| 03 | [AirLink](projects/airlink/index.html) | 模拟单条消息收发与回执 |
| 04 | [屿智协同](https://lidongxiao-portfolio.netlify.app/#yuzhi) | 团队项目的攻防推演录像 |
| 05 | [ArrayCockpit](https://lidongxiao-portfolio.netlify.app/#array) | 存储阵列管理演示录像 |
| 06 | [V / Workspace](https://lidongxiao-portfolio.netlify.app/#site) | 个人网站的交互录像 |
| 07 | [Unfolded](projects/unfolded/index.html) | 折纸和动态海报 |
| 08 | [Experiments](projects/experiments/index.html) | 四组物理交互实验 |
| 09 | [After Hours](projects/after-hours/index.html) | 五声部圣诞音乐工作室 |
| 10 | [The Long Way](projects/the-long-way/index.html) | 交互驾驶和公路明信片 |
| 11 | [Beyond the Frame](projects/beyond-the-frame/index.html) | 拆解、调整和导出海报 |
| 12 | [Portal](projects/portal/index.html) | 五扇门通往前五件创意作品 |

## 本地运行

完整下载后直接打开 `index.html`，或在仓库根目录运行以下命令，再访问 [本地主页](http://127.0.0.1:8766/)。

```sh
python3 -m http.server 8766 --bind 127.0.0.1
```

无需构建。主页依赖 `styles/`、`scripts/` 和 `assets/`。七个子站放在 `projects/`，共享字体、嵌入通信脚本和部分绘图代码，请保留相对目录结构。独立子仓库另带所需的共享资源。

打开 `resume.html` 后可切换语言。选择打印，纸张设为 A4 纵向，缩放 100%，关闭浏览器页眉和页脚。导出的 PDF 使用公网链接，本地网页使用相对链接。
