import axios from 'axios';

export default async function handler(req, res) {
// CORS configuration
res.setHeader('Access-Control-Allow-Origin', '*');
res.setHeader(
'Access-Control-Allow-Methods',
'GET, POST, PUT, PATCH, DELETE, OPTIONS, HEAD'
);
res.setHeader(
'Access-Control-Allow-Headers',
'Content-Type, Authorization, X-Requested-With, Accept'
);
res.setHeader('Access-Control-Max-Age', '86400');

// Handle preflight
if (req.method === 'OPTIONS') {
return res.status(204).end();
}

// Ambil target URL dari path
let rawPath = req.url.split('?')[0].slice(1);

// Perbaiki format https:/ menjadi https://
rawPath = rawPath.replace(/^(https?):/(?!/)/i, '$1://');

let targetUrl;

try {
targetUrl = new URL(decodeURIComponent(rawPath));

if (!['http:', 'https:'].includes(targetUrl.protocol)) {
  throw new Error('Invalid protocol');
}

} catch {
return res.status(400).json({
success: false,
error: 'Invalid target URL'
});
}

try {
const headers = { ...req.headers };

// Jangan teruskan header internal
[
  'host',
  'connection',
  'content-length',
  'accept-encoding',
  'origin',
  'referer'
].forEach(key => delete headers[key]);

const response = await axios({
  method: req.method,
  url: targetUrl.href,
  headers,
  data: ['GET', 'HEAD'].includes(req.method)
    ? undefined
    : req.body,
  responseType: 'arraybuffer',
  timeout: 25000,
  maxRedirects: 5,
  validateStatus: () => true
});

// Forward response headers
const contentType = response.headers['content-type'];

if (contentType) {
  res.setHeader('Content-Type', contentType);
}

return res.status(response.status).send(response.data);

} catch (err) {
console.error('[CORS PROXY]', err.message);

return res.status(502).json({
  success: false,
  error: 'Proxy request failed',
  detail: err.message
});

}
}
