import { build } from 'esbuild'
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'

const result = await build({
  entryPoints: ['src/main.mjs'],
  bundle: true,
  minify: true,
  target: 'es2020',
  format: 'iife',
  write: false,
  legalComments: 'inline',
})
const page = readFileSync('src/viewer.html', 'utf8')
const license = readFileSync('node_modules/three/LICENSE', 'utf8')
const local = readFileSync('LICENSE', 'utf8')
const js = result.outputFiles[0].text.replace(/<\/script/gi, '<\\/script')
mkdirSync('dist', { recursive: true })
writeFileSync(
  'dist/index.html',
  page.replace('/* BUNDLE */', () => '/*\n' + local + '\nThree.js\n' + license + '\n*/\n' + js),
)
console.log('Wrote dist/index.html')
