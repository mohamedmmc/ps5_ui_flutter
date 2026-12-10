// For scripts/capture (preloaded with node -r): the game server's Date.now follows the virtual clock the capture script sets on 127.0.0.1:3999.
const http = require('http');
const real = Date.now;
let vt = null;
Date.now = () => (vt == null ? real() : vt);
http.createServer((req, res) => { const m = /v=([\d.]+)/.exec(req.url); if (m) vt = Math.round(Number(m[1])); if (/reset/.test(req.url)) vt = null; res.end(String(Date.now())); }).listen(3999, '127.0.0.1');
