// Local check of the project path. Only the compiled HTML is served.
import { createServer } from 'node:http'
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

export const route = '/electrochemical-flow-cell-explorer/'
export async function preview(port = 0) {
  const html = readFileSync(new URL('../docs/index.html', import.meta.url))
  const server = createServer((req, res) => {
    const path = req.url.split('?')[0]
    if (![route, route + 'index.html'].includes(path) || !['GET', 'HEAD'].includes(req.method)) {
      res.writeHead(404)
      res.end()
      return
    }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' })
    res.end(html)
  })
  await new Promise((resolve, reject) => server.on('error', reject).listen(port, '127.0.0.1', resolve))
  return { server, url: 'http://127.0.0.1:' + server.address().port + route }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { url } = await preview(Number(process.env.PORT || 4173))
  console.log('Loopback preview', url)
}
