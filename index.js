export default async function handler(req, res) {
// CORS headers
res.setHeader('Access-Control-Allow-Origin', '');
res.setHeader(
'Access-Control-Allow-Methods',
'GET, POST, PUT, PATCH, DELETE, OPTIONS, HEAD'
);
res.setHeader(
'Access-Control-Allow-Headers',
''
);
res.setHeader('Access-Control-Max-Age', '86400');

// Preflight
if (req.method === 'OPTIONS') {
return res.status(204).end();
}

try {
// Ambil URL tujuan dari path
let rawPath = req.url.split('?')[0].slice(1);

// Normalisasi https:/ menjadi https://
rawPath = rawPath.replace(
  /^(https?):\/(?!\/)/i,
  '$1://'
);

const target = new URL(decodeURIComponent(rawPath));

if (!['http:', 'https:'].includes(target.protocol)) {
  return res.status(400).json({
    success: false,
    error: 'Invalid protocol'
  });
}

// Batasi akses ke localhost dan alamat internal
if (
  target.hostname === 'localhost' ||
  target.hostname === '127.0.0.1' ||
  target.hostname === '169.254.169.254' ||
  target.hostname.endsWith('.internal')
) {
  return res.status(403).json({
    success: false,
    error: 'Target not allowed'
  });
}

// Salin request headers
const headers = new Headers();

for (const [key, value] of Object.entries(req.headers)) {
  if (
    value &&
    ![
      'host',
      'connection',
      'content-length',
      'accept-encoding',
      'origin',
      'referer'
    ].includes(key.toLowerCase())
  ) {
    headers.set(key, Array.isArray(value) ? value.join(', ') : value);
  }
}

// Forward request
const controller = new AbortController();
const timeout = setTimeout(() => controller.abort(), 20000);

try {
  const response = await fetch(target.href, {
    method: req.method,
    headers,
    body: ['GET', 'HEAD', 'OPTIONS'].includes(req.method)
      ? undefined
      : req.body,
    redirect: 'follow',
    signal: controller.signal
  });

  // Forward response headers
  const contentType = response.headers.get('content-type');

  if (contentType) {
    res.setHeader('Content-Type', contentType);
  }

  return res.status(response.status).send(
    Buffer.from(await response.arrayBuffer())
  );

} finally {
  clearTimeout(timeout);
}

} catch (error) {
console.error('[CORS PROXY ERROR]', error);

return res.status(502).json({
  success: false,
  error: 'Proxy request failed',
  detail: error.message
});

}
}
