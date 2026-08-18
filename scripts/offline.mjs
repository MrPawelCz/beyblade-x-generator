// Sklada pojedynczy plik generator_offline.html (bundle wstrzykniety inline),
// ktory dziala po dwukliku, bez serwera i bez internetu.
import fs from 'node:fs'
let html = fs.readFileSync('index.html', 'utf8')
const js = fs.readFileSync('app.js', 'utf8').replace(/<\/script/gi, '<\\/script')
html = html.replace('<script type="module" src="app.js"></script>',
  '<script type="module">\n' + js + '\n</script>')
fs.writeFileSync('generator_offline.html', html)
console.log('generator_offline.html gotowy')
