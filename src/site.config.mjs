/**
 * 站点信息 —— 修改这里即可换成你自己的博客。
 */
const site = {
  name: "素履",
  latin: "SU LÜ",
  tagline: "写给日常的慢笔记",
  description:
    "素履是一个关于日常、阅读与行走的个人博客。不追热点，只写值得反复看的事。",
  // 正式上线的公开网址（结尾不要带斜杠），例如 "https://sulv.example.com"。
  // 填写后才会生成 canonical、og:url、sitemap.xml 与 RSS；留空时站点仍可正常构建和预览。
  url: "https://12344kk.github.io/sulv-blog/",
  // 可选：搜索引擎站长平台的 HTML 标记验证码。填入后会自动输出对应的 meta 标签。
  verification: {
    google: "",
    bing: "",
    baidu: "",
  },
  author: "林见月",
  location: "杭州",
  email: "hello@example.com",
  volume: "二〇二六 · 冬",
  // 部署在子目录时使用，例如 "/my-blog/"。它只影响 404 页的根路径；
  // 首页、文章页和关于页全部使用相对路径，无需设置。
  basePath: "/sulv-blog/",
  hero: {
    titleLines: ["在喧闹的世界里，", "留一点"],
    titleAccent: "空白",
    lead: "这里记录阅读、散步和寻常日子里那些微小的停顿。不追热点，也不急着结论，只把值得反复想的事，慢慢写下来。",
  },
  journalNote: "关于日常、阅读与行走的缓慢记录。",
  quote: {
    lines: ["日子不是用来赶的，", "是用来过的。"],
    source: "摘自《把日子过成一张留白的纸》",
    href: "posts/paper-days.html",
  },
};

export default site;
