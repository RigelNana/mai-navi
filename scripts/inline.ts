import { readFileSync, writeFileSync } from 'node:fs'
const read = (name: string) => readFileSync('dist/' + name, 'utf8')
let html = read('index.html')
html = html
  .replace(
    /<script [^>]*src="\.\/([^"]+)"><\/script>/,
    (_, path) =>
      '<script type="module">' + read(path).replaceAll('</script', '<\\/script') + '</script>',
  )
  .replace(/<link [^>]*href="\.\/([^"]+\.css)">/, (_, path) => '<style>' + read(path) + '</style>')
if (html.includes('="./assets/')) throw new Error('Unbundled asset')
writeFileSync('dist/MaiNavi-Go.html', html)
