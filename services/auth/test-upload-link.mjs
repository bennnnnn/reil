// Loopback QA link. Only large binary request bodies are bandwidth-limited.
import http from 'node:http';
import { Transform } from 'node:stream';
let rejectNextSample = process.env.VEIL_FIRST_UPLOAD_FAIL === '1';
const server = http.createServer((req, res) => {
  if (req.method === 'GET' && req.url === '/__veil_test_link') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end('{"service":"veil-local-upload-test-link"}');
    return;
  }
  if (
    rejectNextSample &&
    req.method === 'POST' &&
    req.url === '/api/local/files' &&
    req.headers['x-veil-name'] === 'Transfer%20sample.bin'
  ) {
    rejectNextSample = false;
    req.resume();
    res.writeHead(503);
    res.end();
    return;
  }
  const up = http.request(
    { hostname: '127.0.0.1', port: 4384, path: req.url, method: req.method, headers: req.headers },
    (r) => {
      res.writeHead(r.statusCode, r.headers);
      r.pipe(res);
    },
  );
  up.on('error', () => {
    if (!res.headersSent) res.writeHead(502);
    res.end();
  });
  req.on('aborted', () => up.destroy());
  if (
    req.method === 'POST' &&
    req.headers['content-type'] === 'application/octet-stream' &&
    Number(req.headers['content-length']) >= 8 * 1024 * 1024
  ) {
    const limiter = new Transform({
      transform(data, enc, cb) {
        setTimeout(() => cb(null, data), data.length / 1250);
      },
    });
    req.pipe(limiter).pipe(up);
  } else req.pipe(up);
});
server.listen(4381, '127.0.0.1');
