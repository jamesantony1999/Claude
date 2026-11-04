# Namaste / welcoming joined hands - original geometry, authored from scratch.
# viewBox 200x200, mirror axis x=100. Left hand drawn; right hand mirrored.

HAND = ("M96 16C96 8 83 6 79 14C70 33 60 60 54 85C50 100 46.5 110 50.6 118"
        "L37.7 149.5C36.3 152.5 37.6 156 40.8 157L73 166.5C76 167.4 79 165.6 79.6 162.6"
        "L89.4 134L96 122Z")
FING = ["M90 24C84 42 76 68 70 94",
        "M82 33C75.5 52 67 78 62 102",
        "M73.5 46C67 63 60 84 56.5 106"]
CUFF_T = "translate(50.2,174.1) rotate(22.4)"

def hand(fill, cut, op=".85", lw="3.4", fingers=3):
    s  = f'<path d="{HAND}" fill="{fill}"/>'
    s += (f'<g transform="{CUFF_T}">'
          f'<rect x="-26" y="-13" width="52" height="26" rx="11" fill="{fill}"/>'
          f'<circle cx="-14" cy="0" r="4.6" fill="{cut}" opacity="{op}"/></g>')
    s += (f'<g fill="none" stroke="{cut}" stroke-width="{lw}" stroke-linecap="round" opacity="{op}">'
          + "".join(f'<path d="{d}"/>' for d in FING[:fingers]) + '</g>')
    return s

def icon(fl, fr, cut, fingers=3):
    return (f'<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" role="img" '
            f'aria-label="Two hands joined in greeting">'
            f'<g>{hand(fl, cut, fingers=fingers)}</g>'
            f'<g transform="translate(200,0) scale(-1,1)">{hand(fr, cut, fingers=fingers)}</g></svg>')

NAVY="#0d1b3e"; GOLD="#c9a227"; GOLD2="#e6c76a"
variants={
 "A  single gold":   icon(GOLD, GOLD, NAVY, 3),
 "B  two-tone gold": icon(GOLD2, GOLD, NAVY, 3),
 "C  two-tone, 2 lines": icon(GOLD2, GOLD, NAVY, 2),
}
cells=[]
for name,svg in variants.items():
    cells.append('<div class="box">%s<div class="lbl">%s</div><div class="r">%s%s</div></div>'%(
        svg.replace('<svg ','<svg width="180" height="180" ',1), name,
        svg.replace('<svg ','<svg width="124" height="124" ',1),
        svg.replace('<svg ','<svg width="64" height="64" ',1)))
open('icons2.html','w').write(
 '<!doctype html><html><head><meta charset="utf-8"><style>'
 'body{background:#0d1b3e;margin:0;padding:26px;display:flex;gap:30px;align-items:flex-start}'
 '.box{text-align:center;color:#8fa0c0;font:12px sans-serif}'
 '.lbl{margin:12px 0 6px}.r{display:flex;gap:18px;align-items:center;justify-content:center}'
 '</style></head><body>'+"".join(cells)+'</body></html>')
open("hands-icon.svg","w").write(variants["B  two-tone gold"])
print("written")
