import { readFileSync, writeFileSync } from 'node:fs'

const read = (name) => readFileSync('dist/' + name, 'utf8')
const licenses = ['three', '@fontsource/oxanium', '@fontsource/rajdhani']
  .map((name) => readFileSync('node_modules/' + name + '/LICENSE', 'utf8'))
  .join('\n')
const base = read('index.html').replace(
  '</body>',
  () => '<script type="text/plain" id="third-party-licenses">' + licenses + '</script>\n</body>',
)
writeFileSync('dist/index.html', base)
const html = base
  .replace(
    'href="./apple-touch-icon.png"',
    `href="data:image/png;base64,${readFileSync('dist/apple-touch-icon.png', 'base64')}"`,
  )
  .replace(/<link [^>]*?href="([^"]+\.css)"[^>]*>/g, (_, file) => '<style>' + read(file) + '</style>')
  .replace(
    /<script [^>]*?src="([^"]+\.js)"[^>]*><\/script>/g,
    (_, file) => '<script type="module">' + read(file).replaceAll('</script', '<\\/script') + '</script>',
  )
if (/<(?:script|link) [^>]*?(?:src|href)="\.\/assets\//.test(html))
  throw new Error('Incomplete standalone bundle')
writeFileSync('dist/NeonRush.html', html)
