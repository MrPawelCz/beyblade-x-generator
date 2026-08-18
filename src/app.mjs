// Generator Blade'ow (Beyblade X) — aplikacja przegladarkowa.
// Silnik geometrii: manifold-3d (WASM, wbudowany w bundle),
// podglad: three.js. Ten sam kod robi podglad i plik STL.

import Module from 'manifold-3d'
import wasmBinary from 'manifold-3d/manifold.wasm'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { DOMYSLNE, PRESETY, zbudujBlade, objetoscMM3, meshDoSTL } from './blade.mjs'

// ------------------------------------------------------------------
// Definicja pol formularza
// ------------------------------------------------------------------
const POLA = [
  { grupa: 'Kształt zewnętrzny' },
  { klucz: 'srednicaZew', label: 'Średnica zewnętrzna [mm]', min: 30, max: 60, step: 0.5 },
  { klucz: 'wysokosc', label: 'Wysokość [mm]', min: 4, max: 10, step: 0.1 },
  { klucz: 'skrzydlaIle', label: 'Liczba skrzydeł (0 = okrąg)', min: 0, max: 10, step: 1 },
  { klucz: 'skrzydlaWystep', label: 'Występ skrzydeł [mm]', min: 0, max: 8, step: 0.5 },
  { klucz: 'skrzydlaOstrosc', label: 'Ostrość skrzydeł', min: 1, max: 5, step: 0.1 },
  { grupa: 'Interfejs — zmierz suwmiarką, zanim zmienisz!' },
  { klucz: 'otworSrednica', label: 'Otwór centralny ⌀ [mm]', min: 14, max: 26, step: 0.1 },
  { klucz: 'zatrzaskSzerokosc', label: 'Zatrzaski Bita: szerokość [mm]', min: 2, max: 8, step: 0.1 },
  { klucz: 'zatrzaskGlebokosc', label: 'Zatrzaski Bita: głębokość [mm]', min: 0.5, max: 5, step: 0.1 },
  { klucz: 'kieszenSrednica', label: 'Kieszeń na Ratchet ⌀ [mm]', min: 28, max: 46, step: 0.5 },
  { klucz: 'kieszenGlebokosc', label: 'Kieszeń: głębokość [mm]', min: 0.5, max: 3, step: 0.1 },
  { klucz: 'prowadniceLiczba', label: 'Otwory wyrzutni: liczba', min: 0, max: 6, step: 1 },
  { klucz: 'prowadniceRozstaw', label: 'Otwory wyrzutni: rozstaw ⌀ [mm]', min: 20, max: 34, step: 0.5 },
  { klucz: 'prowadniceDlugosc', label: 'Otwór wyrzutni: długość [mm]', min: 3, max: 8, step: 0.5 },
  { klucz: 'prowadniceSzerokosc', label: 'Otwór wyrzutni: szerokość [mm]', min: 2, max: 5, step: 0.5 }
]

const stan = Object.assign({}, DOMYSLNE)
let wasm = null
let aktualnySTL = null
let mesh3d = null

// ------------------------------------------------------------------
// Scena three.js
// ------------------------------------------------------------------
const kontener = document.getElementById('widok')
const renderer = new THREE.WebGLRenderer({ antialias: true })
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
kontener.appendChild(renderer.domElement)

const scena = new THREE.Scene()
scena.background = new THREE.Color(0x10141c)

const kamera = new THREE.PerspectiveCamera(45, 1, 0.1, 1000)
kamera.position.set(62, 48, 62)

const sterowanie = new OrbitControls(kamera, renderer.domElement)
sterowanie.target.set(0, 3, 0)
sterowanie.enableDamping = true

scena.add(new THREE.HemisphereLight(0xffffff, 0x30363f, 1.1))
const dir1 = new THREE.DirectionalLight(0xffffff, 1.4)
dir1.position.set(60, 90, 40)
scena.add(dir1)
const dir2 = new THREE.DirectionalLight(0x88aaff, 0.5)
dir2.position.set(-50, 30, -60)
scena.add(dir2)

const siatkaPodlogi = new THREE.GridHelper(120, 24, 0x2c3442, 0x1d2330)
scena.add(siatkaPodlogi)

const material = new THREE.MeshStandardMaterial({
  color: 0x5b8cff, metalness: 0.55, roughness: 0.35
})

function dopasujRozmiar () {
  const w = kontener.clientWidth
  const h = kontener.clientHeight
  renderer.setSize(w, h, false)
  kamera.aspect = w / h
  kamera.updateProjectionMatrix()
}
window.addEventListener('resize', dopasujRozmiar)

function animuj () {
  requestAnimationFrame(animuj)
  sterowanie.update()
  renderer.render(scena, kamera)
}

// ------------------------------------------------------------------
// Budowa modelu i podgladu
// ------------------------------------------------------------------
function przebuduj () {
  const status = document.getElementById('status')
  const ostrz = document.getElementById('ostrzezenie')
  ostrz.textContent = ''
  if (stan.kieszenSrednica >= stan.srednicaZew - 2) {
    ostrz.textContent = 'Uwaga: kieszeń prawie tak duża jak cały Blade — zewnętrzny pierścień będzie bardzo cienki.'
  } else if (stan.otworSrednica >= stan.kieszenSrednica - 2) {
    ostrz.textContent = 'Uwaga: otwór centralny większy niż kieszeń — sprawdź wymiary.'
  }
  try {
    const blade = zbudujBlade(wasm, stan)
    if (blade.status && blade.status() !== 'NoError' &&
        String(blade.status()) !== '0') {
      throw new Error('Nieprawidłowa geometria: ' + blade.status())
    }
    const siatka = blade.getMesh()
    const vol = objetoscMM3(blade)
    aktualnySTL = meshDoSTL(siatka)
    if (typeof blade.delete === 'function') blade.delete()

    // pozycje wierzcholkow (xyz z ew. wiekszego kroku numProp)
    const np = siatka.numProp
    const nV = siatka.vertProperties.length / np
    const poz = new Float32Array(nV * 3)
    for (let i = 0; i < nV; i++) {
      poz[3 * i] = siatka.vertProperties[np * i]
      poz[3 * i + 1] = siatka.vertProperties[np * i + 1]
      poz[3 * i + 2] = siatka.vertProperties[np * i + 2]
    }
    let geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(poz, 3))
    geo.setIndex(new THREE.BufferAttribute(new Uint32Array(siatka.triVerts), 1))
    geo = geo.toNonIndexed()
    geo.computeVertexNormals()

    if (mesh3d) {
      scena.remove(mesh3d)
      mesh3d.geometry.dispose()
    }
    mesh3d = new THREE.Mesh(geo, material)
    mesh3d.rotation.x = -Math.PI / 2 // model ma os Z w gore, scena os Y
    scena.add(mesh3d)

    status.textContent =
      `Objętość ${(vol / 1000).toFixed(2)} cm³ · masa w PLA ~${(vol * 0.00124).toFixed(1)} g ` +
      `(metalowy oryginał: ~30–36 g) · ${siatka.triVerts.length / 3} trójkątów`
    document.getElementById('pobierz').disabled = false
  } catch (e) {
    status.textContent = 'Błąd generowania: ' + e.message
    document.getElementById('pobierz').disabled = true
  }
}

let debounceTimer = null
function przebudujWkrotce () {
  clearTimeout(debounceTimer)
  debounceTimer = setTimeout(przebuduj, 200)
}

// ------------------------------------------------------------------
// Formularz
// ------------------------------------------------------------------
function zbudujFormularz () {
  const panel = document.getElementById('pola')
  for (const pole of POLA) {
    if (pole.grupa) {
      const h = document.createElement('h3')
      h.textContent = pole.grupa
      panel.appendChild(h)
      continue
    }
    const wiersz = document.createElement('div')
    wiersz.className = 'pole'
    const label = document.createElement('label')
    label.textContent = pole.label
    const suwak = document.createElement('input')
    suwak.type = 'range'
    const liczba = document.createElement('input')
    liczba.type = 'number'
    for (const inp of [suwak, liczba]) {
      inp.min = pole.min
      inp.max = pole.max
      inp.step = pole.step
      inp.value = stan[pole.klucz]
    }
    const ustaw = (v) => {
      const val = Math.min(pole.max, Math.max(pole.min, parseFloat(v)))
      if (Number.isNaN(val)) return
      stan[pole.klucz] = val
      suwak.value = val
      liczba.value = val
      przebudujWkrotce()
    }
    suwak.addEventListener('input', () => ustaw(suwak.value))
    liczba.addEventListener('change', () => ustaw(liczba.value))
    pole._sync = () => { suwak.value = stan[pole.klucz]; liczba.value = stan[pole.klucz] }
    wiersz.append(label, suwak, liczba)
    panel.appendChild(wiersz)
  }

  const wyborPresetu = document.getElementById('preset')
  for (const nazwa of Object.keys(PRESETY)) {
    const opt = document.createElement('option')
    opt.value = nazwa
    opt.textContent = nazwa
    wyborPresetu.appendChild(opt)
  }
  wyborPresetu.value = '3 skrzydła'
  wyborPresetu.addEventListener('change', () => {
    Object.assign(stan, DOMYSLNE, PRESETY[wyborPresetu.value])
    for (const pole of POLA) if (pole._sync) pole._sync()
    przebudujWkrotce()
  })

  document.getElementById('pobierz').addEventListener('click', () => {
    if (!aktualnySTL) return
    const blob = new Blob([aktualnySTL], { type: 'model/stl' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    const skrz = stan.skrzydlaIle > 0 ? `${stan.skrzydlaIle}skrzydel` : 'blank'
    a.download = `beyblade_x_blade_${skrz}_${stan.srednicaZew}mm.stl`
    a.click()
    URL.revokeObjectURL(a.href)
  })

  document.getElementById('reset').addEventListener('click', () => {
    Object.assign(stan, DOMYSLNE)
    for (const pole of POLA) if (pole._sync) pole._sync()
    document.getElementById('preset').value = '3 skrzydła'
    przebudujWkrotce()
  })
}

// ------------------------------------------------------------------
// Start
// ------------------------------------------------------------------
async function start () {
  zbudujFormularz()
  dopasujRozmiar()
  animuj()
  wasm = await Module({ wasmBinary })
  wasm.setup()
  document.getElementById('ladowanie').style.display = 'none'
  przebuduj()
}

start().catch((e) => {
  document.getElementById('ladowanie').textContent =
    'Nie udało się uruchomić silnika 3D: ' + e.message
})
