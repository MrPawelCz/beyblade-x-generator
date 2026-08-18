// Test: buduje wszystkie presety i zapisuje STL do /tmp
// Uruchom: npm test
import Module from 'manifold-3d'
import fs from 'node:fs'
import { DOMYSLNE, PRESETY, zbudujBlade, objetoscMM3, meshDoSTL } from '../src/blade.mjs'

const wasm = await Module()
wasm.setup()

for (const [nazwa, params] of Object.entries(PRESETY)) {
  const t0 = Date.now()
  const blade = zbudujBlade(wasm, params)
  const status = blade.status ? blade.status() : 'ok'
  const vol = objetoscMM3(blade)
  const mesh = blade.getMesh()
  const stl = meshDoSTL(mesh, nazwa)
  const plik = '/tmp/blade_' + nazwa.replace(/[^a-z0-9]+/gi, '_') + '.stl'
  fs.writeFileSync(plik, Buffer.from(stl))
  console.log(
    `${nazwa}: status=${status}, ${Date.now() - t0} ms, ` +
    `objetosc ${(vol / 1000).toFixed(2)} cm3 (PLA ~${(vol * 0.00124).toFixed(1)} g), ` +
    `trojkatow ${mesh.triVerts.length / 3} -> ${plik}`
  )
}
console.log('Parametry domyslne:', JSON.stringify(DOMYSLNE))
