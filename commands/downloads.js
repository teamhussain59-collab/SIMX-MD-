const MAX_BYTES = 25 * 1024 * 1024;

export const downloadCommandNames = ['download', 'downloadinfo', 'downloadimage', 'downloadaudio', 'downloadvideo', 'downloaddocument'];

function validateUrl(value) {
  let url;
  try { url = new URL(String(value || '').trim()); } catch { throw new Error('Usage: .download <https://direct-file-url>'); }
  if (!['http:', 'https:'].includes(url.protocol)) throw new Error('Only HTTP and HTTPS URLs are supported.');
  const host = url.hostname.toLowerCase();
  if (host === 'localhost' || host.endsWith('.localhost') || host === '::1' || /^(127\.|10\.|192\.168\.|169\.254\.)/.test(host) || /^172\.(1[6-9]|2\d|3[01])\./.test(host)) throw new Error('Private or local network URLs are blocked.');
  return url;
}

async function head(url) {
  const response = await fetch(url, { method: 'HEAD', redirect: 'follow' });
  if (!response.ok) throw new Error(`Remote server returned ${response.status}.`);
  const length = Number(response.headers.get('content-length') || 0);
  if (length > MAX_BYTES) throw new Error('File is larger than the 25 MB limit.');
  return { response, length, type: (response.headers.get('content-type') || 'application/octet-stream').split(';')[0].toLowerCase() };
}

export async function downloadInfo(args) {
  const url = validateUrl(args);
  const { length, type } = await head(url);
  return `URL: ${url.href}\nType: ${type}\nSize: ${length ? `${(length / 1024 / 1024).toFixed(2)} MB` : 'Unknown (streamed)'}`;
}

export async function fetchDownload(args, mode = 'download') {
  const url = validateUrl(args);
  const response = await fetch(url, { redirect: 'follow' });
  if (!response.ok) throw new Error(`Remote server returned ${response.status}.`);
  const type = (response.headers.get('content-type') || 'application/octet-stream').split(';')[0].toLowerCase();
  const length = Number(response.headers.get('content-length') || 0);
  if (length > MAX_BYTES) throw new Error('File is larger than the 25 MB limit.');
  if (mode !== 'download' && !type.startsWith(`${mode}/`)) throw new Error(`The URL is not a ${mode} file; detected ${type}.`);
  const buffer = Buffer.from(await response.arrayBuffer());
  if (buffer.length > MAX_BYTES) throw new Error('File is larger than the 25 MB limit.');
  const name = decodeURIComponent(url.pathname.split('/').pop() || `simx-download.${type.split('/')[1] || 'bin'}`).replace(/[^\w.-]/g, '_').slice(-80);
  return { buffer, type, name };
}
