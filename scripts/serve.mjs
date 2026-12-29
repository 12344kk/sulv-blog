#!/usr/bin/env node
import fs from "node:fs";
import fsp from "node:fs/promises";
import http from "node:http";
import path from "node:path";
import { execFile } from "node:child_process";
import { fileURLToPath } from "node:url";

import site from "../src/site.config.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DIST = path.join(ROOT, "dist");
const SRC = path.join(ROOT, "src");
const BUILD_SCRIPT = path.join(ROOT, "scripts", "build.mjs");
const args = process.argv.slice(2).filter((argument) => argument !== "--");

function readOption(name) {
  for (let index = 0; index < args.length; index += 1) {
    if (args[index] === `--${name}`) return args[index + 1];
    if (args[index].startsWith(`--${name}=`)) return args[index].slice(name.length + 3);
  }
  return undefined;
}

const isDev = args.includes("--dev");
const host = readOption("host") ?? process.env.HOST ?? "127.0.0.1";
const port = Number(readOption("port") ?? process.env.PORT ?? 4173);
const displayHost = host === "0.0.0.0" || host === "::" ? "localhost" : host;

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  console.error("端口号必须是 1–65535 之间的整数，例如：npm run preview -- --port 8080");
  process.exit(1);
}

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".md": "text/markdown; charset=utf-8",
  ".svg": "image/svg+xml; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
};

function runBuild() {
  return new Promise((resolve) => {
    execFile(process.execPath, [BUILD_SCRIPT], { cwd: ROOT }, (error, stdout, stderr) => {
      if (stdout) process.stdout.write(stdout);
      if (stderr) process.stderr.write(stderr);
      resolve(!error);
    });
  });
}

async function findFile(requestPath) {
  const decoded = decodeURIComponent(requestPath);
  if (decoded.includes("\0")) return null;

  const resolved = path.resolve(DIST, `.${path.posix.normalize(decoded)}`);
  if (resolved !== DIST && !resolved.startsWith(`${DIST}${path.sep}`)) return null;

  const candidates = [resolved];
  if (!path.extname(resolved)) candidates.push(`${resolved}.html`);

  for (const candidate of candidates) {
    try {
      const stat = await fsp.stat(candidate);
      if (stat.isFile()) return candidate;
      if (stat.isDirectory()) {
        const indexFile = path.join(candidate, "index.html");
        const indexStat = await fsp.stat(indexFile);
        if (indexStat.isFile()) return indexFile;
      }
    } catch {
      // 尝试下一个候选路径
    }
  }

  return null;
}

async function sendFile(response, file, method) {
  const stats = await fsp.stat(file);
  response.writeHead(200, {
    "Content-Type": MIME_TYPES[path.extname(file).toLowerCase()] ?? "application/octet-stream",
    "Content-Length": stats.size,
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "strict-origin-when-cross-origin",
  });

  if (method === "HEAD") {
    response.end();
    return;
  }

  fs.createReadStream(file).pipe(response);
}

async function sendNotFound(response, method) {
  const page = path.join(DIST, "404.html");
  try {
    const contents = await fsp.readFile(page);
    response.writeHead(404, {
      "Content-Type": "text/html; charset=utf-8",
      "Content-Length": contents.length,
      "Cache-Control": "no-store",
    });
    response.end(method === "HEAD" ? undefined : contents);
  } catch {
    response.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    response.end(method === "HEAD" ? undefined : "404 · 页面未找到");
  }
}

const server = http.createServer(async (request, response) => {
  if (request.method !== "GET" && request.method !== "HEAD") {
    response.writeHead(405, { Allow: "GET, HEAD" });
    response.end();
    return;
  }

  let pathname;
  try {
    pathname = new URL(request.url, `http://${request.headers.host ?? "localhost"}`).pathname;
  } catch {
    response.writeHead(400, { "Content-Type": "text/plain; charset=utf-8" });
    response.end("400 · 请求地址无效");
    return;
  }

  try {
    const file = await findFile(pathname);
    if (!file) {
      await sendNotFound(response, request.method);
      return;
    }
    await sendFile(response, file, request.method);
  } catch (error) {
    console.error(error);
    if (!response.headersSent) response.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" });
    response.end("500 · 服务器内部错误");
  }
});

const watchers = [];
let buildTimer;
let building = false;
let buildQueued = false;

function scheduleBuild() {
  clearTimeout(buildTimer);
  buildTimer = setTimeout(async () => {
    if (building) {
      buildQueued = true;
      return;
    }

    building = true;
    console.log("\n↻ 检测到 src/ 有改动，正在重新构建…");
    const succeeded = await runBuild();
    if (succeeded) console.log("  刷新浏览器即可看到最新内容。\n");
    building = false;

    if (buildQueued) {
      buildQueued = false;
      scheduleBuild();
    }
  }, 180);
}

function watchTree(directory) {
  const watcher = fs.watch(directory, (event, fileName) => {
    if (fileName && String(fileName).includes(".DS_Store")) return;
    scheduleBuild();
  });
  watchers.push(watcher);

  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    if (entry.isDirectory()) watchTree(path.join(directory, entry.name));
  }
}

async function ensureBuilt() {
  try {
    await fsp.access(path.join(DIST, "index.html"));
    return true;
  } catch {
    console.log("未找到 dist/，先执行一次构建…");
    return runBuild();
  }
}

let started = false;

async function start() {
  if (isDev) {
    const built = await runBuild();
    if (!built) {
      console.error("首次构建失败，请修复上面的问题后重新运行 npm run dev。");
      process.exit(1);
    }
  } else if (!(await ensureBuilt())) {
    console.error("构建失败，无法启动预览。");
    process.exit(1);
  }

  server.on("error", (error) => {
    if (error.code === "EADDRINUSE") {
      console.error(`端口 ${port} 已被占用，请换一个端口：npm run preview -- --port 8080`);
    } else {
      console.error(error);
    }
    process.exit(1);
  });

  server.listen(port, host, () => {
    started = true;
    console.log(`\n  ${site.name} · 本地预览已启动`);
    console.log(`  → http://${displayHost}:${port}/`);
    if (isDev) {
      console.log("  正在监听 src/：保存文章或改样式后会自动重新构建，刷新浏览器即可。");
    }
    console.log("  按 Ctrl+C 退出。\n");

    if (isDev) {
      watchTree(SRC);
    }
  });
}

function shutdown() {
  if (!started) process.exit(0);
  for (const watcher of watchers) watcher.close();
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 1000).unref();
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

start();
