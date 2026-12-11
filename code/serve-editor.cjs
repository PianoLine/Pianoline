const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');

const editor = fs.realpathSync(path.join(__dirname, '..'));
const website = fs.realpathSync(process.argv[2] || editor);
if (!fs.existsSync(path.join(website, 'index.html')) || !fs.existsSync(path.join(website, 'code/site-content.js'))) {
  throw new Error('请选择包含 index.html 和 code/site-content.js 的 Pianoline 网站目录。');
}

const editorPaths = new Set([
  '/editor.html', '/code/editor.css', '/code/editor.js', '/code/export-site.js', '/code/project-files.js'
]);
const types = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp',
  '.gif': 'image/gif', '.svg': 'image/svg+xml', '.avif': 'image/avif', '.ico': 'image/x-icon', '.bmp': 'image/bmp',
  '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.flac': 'audio/flac',
  '.mp4': 'video/mp4', '.webm': 'video/webm', '.pdf': 'application/pdf'
};

const server = http.createServer(async (request, response) => {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.writeHead(405, {Allow: 'GET, HEAD'}).end();
    return;
  }

  let file, info;
  try {
    const pathname = decodeURIComponent(new URL(request.url, 'http://127.0.0.1').pathname);
    if (pathname === '/code/editor-ready.js') {
      response.writeHead(200, {'Content-Type': types['.js'], 'Cache-Control': 'no-store'}).end('/* Pianoline editor */');
      return;
    }
    const root = editorPaths.has(pathname) ? editor : website;
    const servedPath = pathname.endsWith('/') ? pathname + 'index.html' : pathname;
    file = await fs.promises.realpath(path.resolve(root, '.' + servedPath));
    const relative = path.relative(root, file);
    if (path.isAbsolute(relative) || relative.split(path.sep).some(part => part.startsWith('.'))) throw new Error();
    info = await fs.promises.stat(file);
    if (!info.isFile()) throw new Error();
  } catch {
    response.writeHead(404).end();
    return;
  }

  let start = 0;
  let end = info.size - 1;
  let status = 200;
  const headers = {
    'Content-Type': types[path.extname(file).toLowerCase()] || 'application/octet-stream',
    'Cache-Control': 'no-store',
    'Accept-Ranges': 'bytes'
  };
  const range = /^bytes=(\d*)-(\d*)$/.exec(request.headers.range || '');
  if (range && (range[1] || range[2])) {
    if (range[1]) {
      start = Number(range[1]);
      if (range[2]) end = Math.min(end, Number(range[2]));
    } else {
      start = Math.max(0, info.size - Number(range[2]));
    }
    if (start > end) {
      response.writeHead(416, {'Content-Range': `bytes */${info.size}`}).end();
      return;
    }
    status = 206;
    headers['Content-Range'] = `bytes ${start}-${end}/${info.size}`;
  }
  headers['Content-Length'] = end - start + 1;
  response.writeHead(status, headers);
  if (request.method === 'HEAD' || !info.size) {
    response.end();
    return;
  }
  fs.createReadStream(file, {start, end}).on('error', () => response.destroy()).pipe(response);
});

server.listen(8201, '127.0.0.1', () => console.log('Pianoline 编辑器 http://127.0.0.1:8201/editor.html'));
