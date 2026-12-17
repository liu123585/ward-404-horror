import http from 'http';
import { spawn } from 'node:child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 4040;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.gltf': 'model/gltf+json',
  '.glb': 'model/gltf-binary',
  '.bin': 'application/octet-stream',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.wav': 'audio/wav',
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg',
  '.svg': 'image/svg+xml'
};

const server = http.createServer((req, res) => {
  const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
  const relPath = (urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, ''));
  const safePath = path.normalize(relPath).replace(/^(\.\.[/\\])+/, '');
  const filePath = path.join(__dirname, safePath);

  if (!filePath.startsWith(__dirname)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  fs.stat(filePath, (err, stat) => {
    if (err || !stat.isFile()) {
      res.writeHead(404);
      res.end('Not Found');
      return;
    }
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, {
      'Content-Type': MIME[ext] || 'application/octet-stream',
      'Cache-Control': ext === '.html' ? 'no-store' : 'no-cache'
    });
    fs.createReadStream(filePath).pipe(res);
  });
});

const autoOpen = process.platform === 'win32' && process.argv.includes('--open');
function openGame() {
  const url = 'http://127.0.0.1:' + PORT + '/';
  const opener = spawn('explorer.exe', [url], { detached: true, stdio: 'ignore', windowsHide: true });
  opener.on('error', () => console.log('请手动打开 ' + url));
  opener.unref();
}

server.on('error', (err) => {
  if (autoOpen && err.code === 'EADDRINUSE') {
    console.log('本地端口已占用，正在检查是否已启动游戏…');
    const check = http.get('http://127.0.0.1:' + PORT + '/', (response) => {
      let html = '';
      response.setEncoding('utf8');
      response.on('data', (chunk) => { if (html.length < 8192) html += chunk; });
      response.on('end', () => {
        if (html.includes('开元风云')) openGame();
        else console.log('请关闭占用端口的其他程序后重试。');
      });
    });
    check.setTimeout(3000, () => check.destroy(new Error('请求超时')));
    check.on('error', () => console.log('无法连接到已有服务。'));
    return;
  }
  console.error(err.message);
  process.exitCode = 1;
});

server.listen(PORT, '127.0.0.1', () => {
  if (autoOpen) openGame();
  console.log(`\n========================================`);
  console.log(`  河南科技大学 · 开元风云 已启动`);
  console.log(`  请在浏览器打开: http://localhost:${PORT}`);
  console.log(`  按 Ctrl+C 可关闭本地服务器`);
  console.log(`========================================\n`);
});
