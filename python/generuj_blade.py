# -*- coding: utf-8 -*-
"""
GENERATOR BLADE'A (Beyblade X) — szablon parametryczny
=======================================================
UWAGA: Takara Tomy NIE publikuje oficjalnych rysunków technicznych.
Wszystkie wymiary ponizej to punkt startowy oparty na tym, co wiadomo
publicznie (srednica ~50 mm) + rozsadne zalozenia konstrukcyjne.
PRZED drukiem "na powaznie" zmierzcie suwmiarka prawdziwy Blade
i poprawcie liczby ponizej, potem uruchomcie skrypt jeszcze raz:

    python3 generuj_blade.py

Skrypt tworzy:
  - beyblade_x_blade_szablon.step / .stl   (czysty "blank" do projektowania)
  - beyblade_x_blade_przyklad.step / .stl  (przyklad z 3 skrzydlami)
  - blade_interfejs.dxf                    (przekroj 2D do wstawienia w Fusion)
"""

import math
import cadquery as cq

# ============================================================
# PARAMETRY — WSZYSTKO W MILIMETRACH. TU ZMIENIACIE WYMIARY.
# ============================================================

# --- Bryla glowna -------------------------------------------
SREDNICA_ZEW   = 50.0   # srednica calego Blade'a (zmierz: najszersze miejsce)
WYSOKOSC       = 6.5    # calkowita wysokosc Blade'a (zmierz suwmiarka!)

# --- Kieszen na Ratchet (wybranie od spodu) -----------------
KIESZEN_SREDNICA  = 39.0  # srednica wybrania, w ktore wchodzi talerz Ratchetu
KIESZEN_GLEBOKOSC = 1.6   # glebokosc wybrania od dolnej plaszczyzny

# --- Otwor centralny (przechodzi Ratchet + zatrzaski Bita) --
OTWOR_SREDNICA = 20.0     # srednica otworu na wylot (zmierz w prawdziwym Blade!)

# --- Wyciecia na zatrzaski Bita (2 szt., naprzeciwko siebie)-
ZATRZASK_SZEROKOSC = 4.5  # szerokosc wyciecia
ZATRZASK_GLEBOKOSC = 2.5  # o ile wyciecie wystaje promieniowo poza otwor

# --- Otwory prowadzace wyrzutni (4 szt. od gory, na wylot) --
PROWADNICE_LICZBA   = 4
PROWADNICE_ROZSTAW  = 27.0  # srednica okregu, na ktorym leza otwory
PROWADNICE_DLUGOSC  = 5.0   # dlugosc owalnego otworu (stycznie do okregu)
PROWADNICE_SZEROKOSC = 3.0  # szerokosc owalnego otworu

# --- Kosmetyka ----------------------------------------------
FAZA_GORNA = 0.5   # fazka gornej krawedzi (0 = brak)

# --- Przyklad z 3 skrzydlami --------------------------------
SKRZYDLA_ILE   = 3
SKRZYDLA_WYSTEP = 3.5   # o ile skrzydlo wystaje poza promien bazowy
SKRZYDLA_PROMIEN_BAZOWY = 21.5  # 21.5 + 3.5 = 25 -> max srednica 50 mm


# ============================================================
# GEOMETRIA (nie trzeba nic zmieniac ponizej)
# ============================================================

def wytnij_interfejs(bryla: cq.Workplane) -> cq.Workplane:
    """Wycina od spodu kieszen na Ratchet, otwor centralny z wycieciami
    na zatrzaski Bita oraz otwory prowadzace wyrzutni."""
    # 1) kieszen na Ratchet — od dolu (z=0) w gore
    kieszen = (cq.Workplane("XY")
               .circle(KIESZEN_SREDNICA / 2)
               .extrude(KIESZEN_GLEBOKOSC))
    bryla = bryla.cut(kieszen)

    # 2) otwor centralny na wylot
    otwor = (cq.Workplane("XY").workplane(offset=-1)
             .circle(OTWOR_SREDNICA / 2)
             .extrude(WYSOKOSC + 2))
    bryla = bryla.cut(otwor)

    # 3) dwa wyciecia na zatrzaski Bita (jeden przelotowy prostokat)
    dlugosc_przez = OTWOR_SREDNICA + 2 * ZATRZASK_GLEBOKOSC
    zatrzaski = (cq.Workplane("XY").workplane(offset=-1)
                 .rect(dlugosc_przez, ZATRZASK_SZEROKOSC)
                 .extrude(WYSOKOSC + 2))
    bryla = bryla.cut(zatrzaski)

    # 4) owalne otwory prowadzace wyrzutni, na wylot,
    #    obrocone o 45 stopni wzgledem zatrzaskow
    for i in range(PROWADNICE_LICZBA):
        kat = 45 + i * (360 / PROWADNICE_LICZBA)
        slot = (cq.Workplane("XY").workplane(offset=-1)
                .slot2D(PROWADNICE_DLUGOSC, PROWADNICE_SZEROKOSC, 90)
                .extrude(WYSOKOSC + 2)
                .translate((PROWADNICE_ROZSTAW / 2, 0, 0))
                .rotate((0, 0, 0), (0, 0, 1), kat))
        bryla = bryla.cut(slot)

    return bryla


def blade_szablon() -> cq.Workplane:
    """Czysty okragly 'blank' — do niego Adam dorysuje wlasny obrys."""
    b = cq.Workplane("XY").circle(SREDNICA_ZEW / 2).extrude(WYSOKOSC)
    b = wytnij_interfejs(b)
    if FAZA_GORNA > 0:
        try:
            b = b.faces(">Z").chamfer(FAZA_GORNA)
        except Exception:
            pass  # fazka to tylko kosmetyka
    return b


def obrys_skrzydel():
    """Punkty obrysu z gladkimi 'skrzydlami' (funkcja biegunowa)."""
    pts = []
    n = 360
    for i in range(n):
        th = 2 * math.pi * i / n
        # 3 lagodne garby; wykladnik zaostrza czubki skrzydel
        garb = max(0.0, math.sin(SKRZYDLA_ILE * th)) ** 2.2
        r = SKRZYDLA_PROMIEN_BAZOWY + SKRZYDLA_WYSTEP * garb
        pts.append((r * math.cos(th), r * math.sin(th)))
    return pts


def blade_przyklad() -> cq.Workplane:
    """Przykladowy blade z 3 skrzydlami — pokazuje, ze szablon dziala."""
    pts = obrys_skrzydel()
    b = (cq.Workplane("XY").polyline(pts).close().extrude(WYSOKOSC))
    b = wytnij_interfejs(b)
    if FAZA_GORNA > 0:
        try:
            b = b.faces(">Z").chamfer(FAZA_GORNA)
        except Exception:
            pass
    return b


def zapisz(bryla: cq.Workplane, nazwa: str):
    cq.exporters.export(bryla, f"{nazwa}.step")
    cq.exporters.export(bryla, f"{nazwa}.stl",
                        tolerance=0.01, angularTolerance=0.1)
    v = bryla.val().Volume()  # mm3
    print(f"{nazwa}: objetosc {v/1000:.1f} cm3, "
          f"masa z PLA ~{v*0.00124:.1f} g (metalowy Blade wazy ~30-36 g)")


def zapisz_dxf():
    """Prosty DXF z okregami interfejsu — do 'Insert DXF' w Fusion 360."""
    import ezdxf
    doc = ezdxf.new()
    msp = doc.modelspace()
    msp.add_circle((0, 0), SREDNICA_ZEW / 2)      # obrys zewnetrzny
    msp.add_circle((0, 0), KIESZEN_SREDNICA / 2)  # kieszen na Ratchet
    msp.add_circle((0, 0), OTWOR_SREDNICA / 2)    # otwor centralny
    msp.add_circle((0, 0), PROWADNICE_ROZSTAW / 2)  # okrag rozstawu prowadnic
    # prostokat zatrzaskow Bita
    a = (OTWOR_SREDNICA / 2 + ZATRZASK_GLEBOKOSC)
    s = ZATRZASK_SZEROKOSC / 2
    msp.add_lwpolyline([(-a, -s), (a, -s), (a, s), (-a, s)], close=True)
    doc.saveas("blade_interfejs.dxf")
    print("blade_interfejs.dxf zapisany")


if __name__ == "__main__":
    zapisz(blade_szablon(), "beyblade_x_blade_szablon")
    zapisz(blade_przyklad(), "beyblade_x_blade_przyklad")
    zapisz_dxf()
    print("Gotowe!")
