// Parametryczny model Blade'a (Beyblade X) — silnik geometrii.
// Uzywa biblioteki Manifold (WASM), ktora gwarantuje szczelne
// (watertight) siatki — pliki STL nadaja sie prosto do slicera.
//
// UWAGA: Takara Tomy nie publikuje oficjalnych wymiarow. Wartosci
// domyslne sa orientacyjne — przed powaznym drukiem zmierz suwmiarka
// prawdziwy Blade i popraw parametry interfejsu.

// Wszystko w milimetrach.
export const DOMYSLNE = {
  srednicaZew: 50.0,       // srednica calego Blade'a (najszersze miejsce)
  wysokosc: 6.5,           // calkowita wysokosc

  kieszenSrednica: 39.0,   // wybranie od spodu, w ktore wchodzi Ratchet
  kieszenGlebokosc: 1.6,

  otworSrednica: 20.0,     // otwor centralny na wylot

  zatrzaskSzerokosc: 4.5,  // wyciecia na zatrzaski Bita (2 szt. naprzeciwko)
  zatrzaskGlebokosc: 2.5,  // o ile wyciecie wystaje promieniowo poza otwor

  prowadniceLiczba: 4,     // otwory prowadzace wyrzutni (na wylot)
  prowadniceRozstaw: 27.0, // srednica okregu rozstawu
  prowadniceDlugosc: 5.0,
  prowadniceSzerokosc: 3.0,

  skrzydlaIle: 3,          // 0 = gladki okrag (blank)
  skrzydlaWystep: 3.5,     // o ile skrzydlo wystaje ponad promien bazowy
  skrzydlaOstrosc: 2.2     // wykladnik: wiecej = ostrzejsze czubki
}

export const PRESETY = {
  'Blank (okrąg)': { skrzydlaIle: 0 },
  '3 skrzydła': { skrzydlaIle: 3, skrzydlaWystep: 3.5, skrzydlaOstrosc: 2.2 },
  '5 skrzydeł': { skrzydlaIle: 5, skrzydlaWystep: 3.0, skrzydlaOstrosc: 2.6 },
  'Piła (8 zębów)': { skrzydlaIle: 8, skrzydlaWystep: 2.2, skrzydlaOstrosc: 4.0 }
}

// --- obrysy 2D ------------------------------------------------------

// Obrys zewnetrzny: okrag albo funkcja biegunowa ze skrzydlami
function punktyObrysu (p) {
  const R = p.srednicaZew / 2
  const pts = []
  const n = 256
  const amp = (p.skrzydlaIle >= 1) ? p.skrzydlaWystep : 0
  const rBaza = R - amp
  for (let i = 0; i < n; i++) {
    const th = (2 * Math.PI * i) / n
    const garb = amp > 0
      ? Math.max(0, Math.sin(p.skrzydlaIle * th)) ** p.skrzydlaOstrosc
      : 0
    const r = rBaza + amp * garb
    pts.push([r * Math.cos(th), r * Math.sin(th)])
  }
  return pts
}

// Owalny otwor ("stadion") o dlugosci L wzdluz osi Y i szerokosci w
function punktyStadionu (L, w) {
  const r = w / 2
  const d = Math.max(0, (L - w) / 2)
  const pts = []
  const seg = 20
  if (d < 1e-9) {                            // L == w -> zwykle kolo
    for (let i = 0; i < 4 * seg; i++) {
      const a = (2 * Math.PI * i) / (4 * seg)
      pts.push([r * Math.cos(a), r * Math.sin(a)])
    }
    return pts
  }
  // kontur CCW: dolny polokrag wokol (0,-d), potem gorny wokol (0,d)
  for (let i = 0; i <= seg; i++) {
    const a = Math.PI + (Math.PI * i) / seg  // od 180 do 360 stopni
    pts.push([r * Math.cos(a), -d + r * Math.sin(a)])
  }
  for (let i = 0; i <= seg; i++) {
    const a = (Math.PI * i) / seg            // od 0 do 180 stopni
    pts.push([r * Math.cos(a), d + r * Math.sin(a)])
  }
  return pts
}

// --- bryla ----------------------------------------------------------

// M = zainicjalizowany modul Manifold ({ Manifold, CrossSection })
export function zbudujBlade (M, opcje) {
  const { Manifold, CrossSection } = M
  const p = Object.assign({}, DOMYSLNE, opcje)
  const H = p.wysokosc

  // 1) bryla bazowa
  const obrys = new CrossSection([punktyObrysu(p)])
  let blade = Manifold.extrude(obrys, H)

  // 2) kieszen na Ratchet — od spodu
  blade = blade.subtract(
    Manifold.cylinder(p.kieszenGlebokosc + 1, p.kieszenSrednica / 2,
      p.kieszenSrednica / 2, 128).translate([0, 0, -1])
  )

  // 3) otwor centralny — na wylot
  blade = blade.subtract(
    Manifold.cylinder(H + 2, p.otworSrednica / 2,
      p.otworSrednica / 2, 128).translate([0, 0, -1])
  )

  // 4) wyciecia na zatrzaski Bita (jeden przelotowy prostokat = 2 wyciecia)
  blade = blade.subtract(
    Manifold.cube([p.otworSrednica + 2 * p.zatrzaskGlebokosc,
      p.zatrzaskSzerokosc, H + 2], true).translate([0, 0, H / 2])
  )

  // 5) otwory prowadzace wyrzutni, obrocone o 45 stopni wzgledem zatrzaskow
  const ile = Math.max(0, Math.round(p.prowadniceLiczba))
  if (ile > 0) {
    const slot2D = new CrossSection(
      [punktyStadionu(p.prowadniceDlugosc, p.prowadniceSzerokosc)])
    for (let i = 0; i < ile; i++) {
      const katDeg = 45 + (i * 360) / ile
      const slot = Manifold.extrude(slot2D, H + 2)
        .translate([p.prowadniceRozstaw / 2, 0, -1])
        .rotate([0, 0, katDeg])
      blade = blade.subtract(slot)
    }
  }

  return blade
}

// Objetosc bryly w mm3 (do szacowania masy wydruku)
export function objetoscMM3 (manifold) {
  if (typeof manifold.volume === 'function') return manifold.volume()
  const props = manifold.getProperties()
  return props.volume
}

// --- eksport STL ----------------------------------------------------

// Zamienia siatke Manifolda na binarny STL (ArrayBuffer).
// Dziala i w przegladarce, i w Node (uzywa DataView).
export function meshDoSTL (mesh, nazwa = 'beyblade-x-blade') {
  const nTri = mesh.triVerts.length / 3
  const buf = new ArrayBuffer(84 + nTri * 50)
  const dv = new DataView(buf)
  const naglowek = ('Generator Blade X: ' + nazwa).slice(0, 79)
  for (let i = 0; i < naglowek.length; i++) dv.setUint8(i, naglowek.charCodeAt(i))
  dv.setUint32(80, nTri, true)
  const vp = mesh.vertProperties
  const np = mesh.numProp
  let o = 84
  for (let t = 0; t < nTri; t++) {
    const i0 = mesh.triVerts[3 * t]
    const i1 = mesh.triVerts[3 * t + 1]
    const i2 = mesh.triVerts[3 * t + 2]
    const ax = vp[np * i0]; const ay = vp[np * i0 + 1]; const az = vp[np * i0 + 2]
    const bx = vp[np * i1]; const by = vp[np * i1 + 1]; const bz = vp[np * i1 + 2]
    const cx = vp[np * i2]; const cy = vp[np * i2 + 1]; const cz = vp[np * i2 + 2]
    const ux = bx - ax; const uy = by - ay; const uz = bz - az
    const vx = cx - ax; const vy = cy - ay; const vz = cz - az
    let nx = uy * vz - uz * vy
    let ny = uz * vx - ux * vz
    let nz = ux * vy - uy * vx
    const len = Math.hypot(nx, ny, nz) || 1
    nx /= len; ny /= len; nz /= len
    const f = [nx, ny, nz, ax, ay, az, bx, by, bz, cx, cy, cz]
    for (let k = 0; k < 12; k++) dv.setFloat32(o + 4 * k, f[k], true)
    dv.setUint16(o + 48, 0, true)
    o += 50
  }
  return buf
}
