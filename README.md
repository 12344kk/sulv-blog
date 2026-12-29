# 素履 · SU LÜ

一个用 Markdown 书写的极简个人博客：**首页文章列表 + 文章详情 + 关于页**。浅色留白、纸感暖白、宋体标题，全站响应式，纯静态、无后端、无运行时第三方依赖，也不加载任何外部字体或 CDN 资源。

![素履首页预览](docs/preview-home.png)

## 包含什么

- **首页**：大标题开场、文章索引、3 篇示例文章、摘句区与页脚。
- **文章详情**：由 Markdown 在构建时生成独立 HTML；包含阅读进度条、首字下沉、章节编号、引用、列表、表格、代码块与上一篇 / 下一篇文章导航。
- **关于页**：作者介绍、窗边书桌插画、近况清单与来信入口。
- **示例文章**：3 篇完整中文随笔，覆盖日常、阅读、城市观察三种主题。
- **额外细节**：移动端折叠菜单、滚动显现动画、代码块一键复制、`prefers-reduced-motion` 适配、打印样式、自定义 404 页、favicon。
- **开箱即用**：构建产物已生成在 `dist/`，可直接部署；首页、文章页、关于页的链接和资源全部使用相对路径，既支持子目录部署，也能直接双击打开。
- **搜索收录准备**：在 `src/site.config.mjs` 填入公开网址后，会自动生成 canonical、JSON-LD、`sitemap.xml`、`feed.xml` 与 `robots.txt`，并支持 Google / Bing / 百度的站长验证 meta 标签。上线与提交步骤见 [DEPLOY.md](DEPLOY.md)。

> 示例中的作者「林见月」、文章、关于页信息与邮箱 `hello@example.com` 均为演示数据，可自由替换成你自己的内容。

## 快速开始

环境要求：**Node.js 18 或更高版本**（本项目在 Node.js 18.20.4 下完成构建与预览）。

```bash
# 1. 安装构建期唯一的依赖（Markdown 解析器 marked）
npm install

# 2. 构建静态站点，输出到 dist/
npm run build

# 3. 启动本地预览服务器
npm run dev
```

打开终端提示的地址：<http://127.0.0.1:4173/>。

`npm run dev` 会先构建，再监听 `src/` 目录：修改文章、样式或模板后自动重新构建，刷新浏览器即可看到更新（不是热更新）。

其他常用命令：

```bash
# 只启动预览服务（要求 dist/ 已存在，否则会先自动构建）
npm run preview

# 换端口 / 允许局域网访问
npm run dev -- --port 4174
npm run preview -- --host 0.0.0.0 --port 8080
```

也可以不启动服务器，直接用浏览器打开 `dist/index.html`，文章页、关于页的样式、图片和交互都能正常工作。自定义 404 页使用站点根路径，请通过本地服务器或已部署的网站访问它。

## 写一篇文章

在 `src/content/posts/` 下新建一个 `.md` 文件，例如 `slow-sunday.md`，它会生成 `dist/posts/slow-sunday.html`。

文件名只能包含**小写字母、数字和连字符**，它会成为文章网址的一部分。文章会按 `date` 从新到旧自动排序，阅读时长与字数也会自动计算。

### Front matter 格式

```md
---
title: "一个人的周日"
description: "显示在首页列表与文章顶部的一段摘要。"
date: "2027-01-03"
category: "日常随笔"
tags: [日常, 周末, 慢生活]
cover: "assets/covers/paper.svg"
coverAlt: "描述封面插画的替代文本"
---

正文从这里开始。
```

| 字段 | 是否必填 | 说明 |
| --- | --- | --- |
| `title` | 必填 | 文章标题 |
| `description` | 必填 | 首页摘要、页面描述与社交分享描述 |
| `date` | 必填 | `YYYY-MM-DD`，用于排序与展示；建议加引号 |
| `category` | 可选 | 分类，缺省为「随笔」 |
| `tags` | 可选 | 字符串数组，支持 `[标签一, 标签二]` 或多行 `- 标签` 写法 |
| `cover` | 可选 | 封面路径，必须位于 `src/assets/` 下，例如 `assets/covers/paper.svg`；不填则列表只显示文字 |
| `coverAlt` | 可选 | 封面替代文本 |

构建时会校验必填字段、日期格式、文件名和资源路径；写错时会给出明确的文件与字段提示，而不是生成一个损坏的页面。

### 正文写法

正文使用 GitHub Flavored Markdown，支持标题、段落、加粗 / 斜体、链接、引用、有序 / 无序列表、表格、行内代码、围栏代码块、图片与分割线。正文中的标题请从 `##` 开始（页面大标题由 front matter 的 `title` 自动生成），`##` 会自动带上 `01`、`02` 这样的章节编号。

- **插入图片**：把图片放进 `src/assets/images/`，然后在 Markdown 里写 `![图片说明](/assets/images/example.jpg)`。
- **站内链接**：可以写 `[瓦尔登湖](/posts/walden.html)` 或 `[关于我](/about.html)`。
- **外链**：正常写完整的 `https://...` 地址即可。

上面的站内绝对路径会在构建时自动改写为相对路径，所以 `dist/` 放在域名根目录、子目录，或者直接用 `file://` 打开时都能正常跳转。

### 关于页

关于页的正文在 `src/content/about.md`，同样是 Markdown，支持以下 front matter 字段：

```md
---
eyebrow: "关于我 / ABOUT"
title: "页面大标题"
lead: "标题下方的一段自我介绍"
image: "assets/images/about-desk.svg"
imageAlt: "配图替代文本"
imageCaption: "图片说明文字"
---
```

左侧的「AT A GLANCE」事实栏和页尾的来信卡片在 `src/templates/about.mjs` 中；邮箱地址来自 `src/site.config.mjs`。

## 自定义站点信息

打开 [`src/site.config.mjs`](src/site.config.mjs) 修改：

- `name`、`latin`、`tagline`：站点名、拉丁字母写法与标语；
- `description`、`author`、`location`、`email`、`volume`；
- `hero`：首页大标题的两行文字、强调词与引导语；
- `journalNote`：文章索引右侧的说明；
- `quote`：首页底部的摘句及其出处链接；
- `url`：正式上线的公开网址（如 `https://sulv.example.com`）。留空时不生成 sitemap、RSS 与 canonical，但站点仍可正常构建和预览；
- `verification`：Google / Bing / 百度的 HTML 标记验证码，填好后自动输出对应的 meta 标签；
- `basePath`：仅当站点部署在子目录、又希望 404 页样式正常时设置，例如 `"/my-blog/"`。

首页和关于页中的硬编码小文案（如「在字里行间，歇一会儿。」「写封信给我」）可以直接在 `src/templates/` 中调整。

### 改配色与字体

所有设计变量集中在 [`src/assets/styles/main.css`](src/assets/styles/main.css) 顶部：

```css
:root {
  --paper: #f8f4ec;      /* 暖白纸张背景 */
  --ink: #24211c;        /* 正文墨色 */
  --accent: #ab4e32;     /* 朱砂 / 柿红强调色 */
  --font-serif: "Songti SC", "STSong", "Noto Serif CJK SC", ...;
  --font-sans: "Avenir Next", ..., "PingFang SC", ...;
}
```

字体使用系统中文字体栈，不下载网络字体：macOS 下优先宋体 / 苹方，Windows 下回退到宋体 / 微软雅黑，Linux 下回退到 Noto 系列。

## 项目结构

```text
.
├── src/
│   ├── site.config.mjs          站点信息与首页文案
│   ├── content/
│   │   ├── about.md             关于页（Markdown + front matter）
│   │   └── posts/               文章目录
│   │       ├── paper-days.md
│   │       ├── walden.md
│   │       └── city-walks.md
│   ├── templates/               HTML 模板（layout / home / post / about / 404）
│   │   └── seo.mjs              canonical / JSON-LD / sitemap / RSS 辅助
│   └── assets/
│       ├── styles/main.css      全部样式
│       ├── scripts/main.js      交互脚本
│       ├── covers/              文章封面 SVG
│       ├── images/              关于页插画等
│       └── favicon.svg
├── scripts/
│   ├── build.mjs                Markdown → 静态 HTML 生成器
│   └── serve.mjs                零依赖本地静态服务器
├── dist/                        构建产物（可直接部署）
├── docs/                        README 预览图
├── DEPLOY.md                    上线与搜索引擎收录指南
├── package.json
└── README.md
```

构建流程只用到一个构建期依赖 [`marked`](https://marked.js.org/)（固定在 `12.0.2`）。`dist/` 中是纯 HTML、CSS、JavaScript 和 SVG，没有服务端、数据库或运行时包。

## 部署

`dist/` 就是完整站点。二选一：

1. **直接上传**：把 `dist/` 里的全部内容上传到任意静态托管（Nginx、对象存储、Cloudflare Pages、Netlify、Vercel 等）。
2. **使用平台的构建流程**：构建命令填 `npm run build`，发布目录填 `dist`。

首页、文章页和关于页使用相对路径，因此放在子目录（例如 GitHub Pages 的项目页 `/my-blog/`）也能直接工作；若希望 404 页也在子目录下正确加载样式，请把 `src/site.config.mjs` 里的 `basePath` 设为 `"/my-blog/"`。

正式上线还需要填写公开网址、选择托管平台并提交搜索引擎。完整操作（Cloudflare Pages / GitHub Pages / Vercel 等部署方式，以及 Google、Bing、百度站长平台与 sitemap 提交）见 [DEPLOY.md](DEPLOY.md)。

本站没有配置评论、统计与站内搜索——它们都不影响阅读，也不需要增加运行时依赖。RSS 与 sitemap 会在填入公开网址后自动生成。

## 本地验证

- `npm run build`：应输出 6 个页面（首页、关于、404、3 篇文章）；填入 `url` 后还会生成 `sitemap.xml` 与 `feed.xml`。
- 已在 1440 / 1280 / 1024 / 820 / 768 / 390 / 320 等宽度下检查过横向溢出与主要断点。
- 在 Node.js 18.20.4 与 Chrome 中验证过：首页 / 文章 / 关于之间的跳转、移动端菜单、阅读进度条、直接打开 `dist/index.html`、Markdown 表格与代码复制。

更多页面截图见 `docs/`：`preview-home.png`（桌面首页）、`preview-post.png`（文章页）、`preview-about.png`（关于页）、`preview-mobile.png`（移动端首页）。
