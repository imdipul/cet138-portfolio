'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const Cinema = require('./assets/stack.js');
const dataFile = path.join(__dirname, 'data', 'bookings.json');
// Supported page, image, font and API response types.
const types = {
  html:'text/html; charset=utf-8', css:'text/css; charset=utf-8', js:'text/javascript; charset=utf-8',
  svg:'image/svg+xml', webp:'image/webp', avif:'image/avif', jpg:'image/jpeg', jpeg:'image/jpeg',
  png:'image/png', ttf:'font/ttf', woff:'font/woff', woff2:'font/woff2', ico:'image/x-icon', map:'application/json', txt:'text/plain',
  mp3:'audio/mpeg', wav:'audio/wav', json:'application/json'
};

function serveFile(url, respond) {
  const name = url === '/' ? 'index.html' : decodeURIComponent(url.slice(1));
  const ext = path.extname(name).slice(1).toLowerCase();
  const allowed = /^(?:[\w-]+\.html|(?:assets|vendor)\/(?:[\w-]+\/)*[\w.-]+)$/.test(name);
  if (!allowed || !Object.hasOwn(types, ext)) return respond(404, {error:'File not found.'});
  fs.readFile(path.join(__dirname, name), (error, bytes) => {
    if (error) respond(404, {error:'File not found.'});
    else respond(200, bytes, types[ext]);
  });
}

function transaction(file, method, route, payload) {
  const state = Cinema.load(fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : null);
  const result = Cinema.handle(state, method, route, payload);
  if (method !== 'GET' && result.status < 300) {
    fs.mkdirSync(path.dirname(file), {recursive:true});
    fs.writeFileSync(file + '.tmp', JSON.stringify(state, null, 2), 'utf8');
    fs.renameSync(file + '.tmp', file);
  }
  return result;
}

function createServer(file = dataFile) {
  return http.createServer(async (req, res) => {
    const {method, headers} = req;
    function respond(status, value, type = 'application/json; charset=utf-8') {
      const body = Buffer.isBuffer(value) ? value : Buffer.from(JSON.stringify(value));
      res.writeHead(status, {
        'Content-Type': type, 'Content-Length': body.length, 'Cache-Control':'no-store',
        'X-Cinema':'live', 'X-Content-Type-Options':'nosniff'
      });
      res.end(method === 'HEAD' ? undefined : body);
    }
    try {
      const port = req.socket.localPort;
      const suffix = port === 80 ? '' : ':' + port;
      if (!['127.0.0.1' + suffix, 'localhost' + suffix].includes(headers.host) ||
          (headers.origin && headers.origin !== 'http://' + headers.host)) {
        return respond(403, {error:'Use this local site.'});
      }
      const route = req.url.split('?')[0];
      if (!route.startsWith('/api/')) {
        if (!['GET','HEAD'].includes(method)) return respond(405, {error:'Unsupported method.'});
        return serveFile(route, respond);
      }
      let payload;
      if (['POST','PUT','DELETE'].includes(method)) {
        if (headers['content-type']?.split(';')[0] !== 'application/json') {
          return respond(415, {error:'Expected JSON.'});
        }
        let text = '';
        req.setEncoding('utf8');
        for await (const chunk of req) {
          text += chunk;
          if (text.length > 2048) return respond(413, {error:'Request too large.'});
        }
        try { payload = JSON.parse(text); }
        catch { return respond(400, {error:'Invalid JSON.'}); }
      }
      const {status, body} = transaction(file, method, route, payload);
      respond(status, body);
    } catch (error) {
      if (error instanceof URIError) return respond(400, {error:'Invalid URL.'});
      respond(503, {error:'The booking store is unavailable.'});
    }
  });
}

if (require.main === module) {
  const port = Number(process.argv[2] || 8000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    console.error('Choose a port from 1 to 65535.');
    process.exit(1);
  }
  const server = createServer();
  server.on('error', error => {
    console.error(error.code === 'EADDRINUSE' ? 'Port in use. Try node server.js ' + (port === 8000 ? 8080 : 8000) : error.message);
    process.exitCode = 1;
  });
  server.listen(port, '127.0.0.1', () => console.log('Open http://127.0.0.1:' + port + '/'));
}
module.exports = {createServer, transaction};
