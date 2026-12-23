import { createServer } from 'node:http'
import { readFileSync, readdirSync } from 'node:fs'
import { join, extname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { gzipSync } from 'node:zlib'

const env = process.env
const port = Number(env.PORT || 3000)
const domain = env.RAILWAY_PUBLIC_DOMAIN
const onRailway = env.RAILWAY_PROJECT_ID || env.RAILWAY_ENVIRONMENT_ID || env.RAILWAY_DEPLOYMENT_ID || domain
const expires = env.EXPIRES_AT ? Date.parse(env.EXPIRES_AT) : onRailway ? Date.now() + 86400000 : Infinity
if (Number.isNaN(expires)) throw new Error('EXPIRES_AT debe ser una fecha ISO válida')
const mime = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.woff2': 'font/woff2',
  '.mp3': 'audio/mpeg',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.ico': 'image/x-icon'
}

// The build is small. Index only regular files in dist, never paths from the request.
const files = new Map()
const root = fileURLToPath(new URL('./dist/', import.meta.url))
for (const entry of readdirSync(root, { recursive: true, withFileTypes: true })) {
  if (!entry.isFile()) continue
  const path = join(entry.parentPath || entry.path, entry.name)
  const key = '/' + path.slice(root.length).replaceAll('\\', '/')
  const type = mime[extname(path)]
  if (!type) continue
  let body = readFileSync(path)
  if (key === '/index.html') {
    const origin = domain ? 'https://' + domain : ''
    body = Buffer.from(body.toString().replaceAll('%OG_URL%', origin))
  }
  const gzip = type.startsWith('text/') ? gzipSync(body) : null
  files.set(key, { body, type, gzip })
}
if (!files.has('/index.html')) throw new Error('Falta dist/index.html. Ejecuta npm run build.')

function audioRange(header, size) {
  const parts = /^bytes=(\d*)-(\d*)$/i.exec(header)
  if (!parts || (!parts[1] && !parts[2])) return null
  const start = parts[1] ? Number(parts[1]) : Math.max(0, size - Number(parts[2]))
  const end = parts[1] && parts[2] ? Math.min(size - 1, Number(parts[2])) : size - 1
  return start <= end ? [start, end] : null
}

const server = createServer((req, res) => {
  res.setHeader('X-Robots-Tag', 'noindex, nofollow, noarchive')
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('Cache-Control', 'no-store')
  if (Number.isFinite(expires)) res.setHeader('X-Expires-At', new Date(expires).toISOString())
  if (Date.now() >= expires) return res.writeHead(410).end()
  if (req.method !== 'GET' && req.method !== 'HEAD') return res.writeHead(405, { Allow: 'GET, HEAD' }).end()
  const key = req.url.split('?')[0]
  const file = files.get(key === '/' ? '/index.html' : key)
  if (!file) return res.writeHead(404).end()

  let { body, type, gzip } = file
  res.setHeader('Content-Type', type)
  if (type === 'audio/mpeg') {
    res.setHeader('Accept-Ranges', 'bytes')
    if (req.headers.range && req.method === 'GET') {
      const range = audioRange(req.headers.range, body.length)
      if (!range) return res.writeHead(416, { 'Content-Range': 'bytes */' + body.length }).end()
      const [start, end] = range
      res.statusCode = 206
      res.setHeader('Content-Range', 'bytes ' + start + '-' + end + '/' + body.length)
      body = body.subarray(start, end + 1)
    }
  } else if (gzip) {
    res.setHeader('Vary', 'Accept-Encoding')
    if (/(?:^|,)\s*gzip\s*(?:,|$)/i.test(req.headers['accept-encoding'] || '')) {
      body = gzip
      res.setHeader('Content-Encoding', 'gzip')
    }
  }
  res.setHeader('Content-Length', body.length)
  res.end(req.method === 'HEAD' ? undefined : body)
})

function stop() {
  server.close(() => process.exit(0))
  setTimeout(() => server.closeAllConnections(), 1500).unref()
}

function scheduleExpiry() {
  const remaining = expires - Date.now()
  if (remaining <= 0) return stop()
  setTimeout(scheduleExpiry, Math.min(remaining, 86400000)).unref()
}

if (Date.now() >= expires) process.exit(0)
server.listen(port, '0.0.0.0', () => {
  console.log('Servidor listo en el puerto', port)
  if (Number.isFinite(expires)) {
    console.log('Cierre programado para', new Date(expires).toISOString())
    scheduleExpiry()
  }
})
process.once('SIGTERM', stop)
process.once('SIGINT', stop)
