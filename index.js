import axios from 'axios';

export default async function handler(req, res) {
  // CORS headers harus dipasang sejak awal
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader(
    'Access-Control-Allow-Methods',
    'GET, POST, PUT, PATCH, DELETE, OPTIONS'
  );
  res.setHeader(
    'Access-Control-Allow-Headers',
    'Content-Type, Authorization, X-Requested-With, Accept'
  );
  res.setHeader('Access-Control-Max-Age', '86400');

  // Tangani preflight sebelum Axios
  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }

  const { url } = req.query;

  if (!url) {
    return res.status(400).json({
      success: false,
      error: 'Missing URL parameter'
    });
  }

  let target;

  try {
    target = new URL(url);

    if (!['http:', 'https:'].includes(target.protocol)) {
      throw new Error('Invalid protocol');
    }
  } catch {
    return res.status(400).json({
      success: false,
      error: 'Invalid URL'
    });
  }

  try {
    const headers = { ...req.headers };

    // Hapus header yang tidak boleh diteruskan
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
      url: target.href,
      headers,
      data: ['GET', 'HEAD'].includes(req.method)
        ? undefined
        : req.body,
      responseType: 'arraybuffer',
      timeout: 25000,
      maxRedirects: 5,
      validateStatus: () => true
    });

    // Teruskan content type
    if (response.headers['content-type']) {
      res.setHeader(
        'Content-Type',
        response.headers['content-type']
      );
    }

    return res.status(response.status).send(response.data);

  } catch (err) {
    console.error('[CORS PROXY]', err.message);

    return res.status(502).json({
      success: false,
      error: 'Request failed',
      detail: err.message
    });
  }
}
