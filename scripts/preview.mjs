import { readFile, stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, isAbsolute, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../public/', import.meta.url));
const host = '127.0.0.1';
const port = Number(process.env.PORT || 3000);
const contentTypes = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.woff2': 'font/woff2',
};

function sendError(response, status, message) {
  response.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8' });
  response.end(message);
}

const server = createServer(async (request, response) => {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.setHeader('Allow', 'GET, HEAD');
    sendError(response, 405, 'Method Not Allowed');
    return;
  }

  let url;
  let pathname;
  try {
    url = new URL(request.url, `http://${host}`);
    pathname = decodeURIComponent(url.pathname);
  } catch {
    sendError(response, 400, 'Bad Request');
    return;
  }

  if (pathname.includes('\\') || pathname.includes('\0') || pathname.includes(':')) {
    sendError(response, 400, 'Bad Request');
    return;
  }

  const file = resolve(root, `.${pathname}${pathname.endsWith('/') ? 'index.html' : ''}`);
  const fromRoot = relative(root, file);
  if (fromRoot === '..' || fromRoot.startsWith(`..${sep}`) || isAbsolute(fromRoot)) {
    sendError(response, 404, 'Not Found');
    return;
  }

  try {
    const info = await stat(file);
    if (info.isDirectory() && !pathname.endsWith('/')) {
      response.writeHead(308, { Location: `${url.pathname}/${url.search}` });
      response.end();
      return;
    }
    if (!info.isFile()) {
      sendError(response, 404, 'Not Found');
      return;
    }

    if (pathname.endsWith('/index.html')) {
      const directory = url.pathname.slice(0, url.pathname.lastIndexOf('/') + 1);
      response.writeHead(308, { Location: `${directory}${url.search}` });
      response.end();
      return;
    }

    const body = request.method === 'HEAD' ? undefined : await readFile(file);
    response.writeHead(200, {
      'Content-Type': contentTypes[extname(file).toLowerCase()] || 'application/octet-stream',
      'Content-Length': body?.length ?? info.size,
      'Cache-Control': 'no-store',
    });
    response.end(body);
  } catch (error) {
    if (['ENOENT', 'ENOTDIR', 'EISDIR'].includes(error.code)) {
      sendError(response, 404, 'Not Found');
      return;
    }
    console.error(error);
    sendError(response, 500, 'Internal Server Error');
  }
});

server.listen(port, host, () => {
  console.log(`Local: http://${host}:${server.address().port}/`);
});
