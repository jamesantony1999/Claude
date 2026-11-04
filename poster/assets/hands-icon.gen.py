# Folded hands (namaste) - organic silhouette, original geometry.
# Shaped to read like the familiar folded-hands gesture: scalloped fingertips,
# hands touching down the centre, soft curves throughout, rounded angled sleeves.
# viewBox 200x200, mirror axis x=100. Left hand authored; right hand mirrored.

HAND = ("M97.5 28"
        "C97.5 19 93.5 14.5 90 16.5"
        "C87 18.5 85.5 21.5 85 24.5"
        "C83.5 21 80 20 77.5 22.5"
        "C71.5 30 64.5 49 59 73"
        "C55 91 50.5 110 48 126"
        "C46.5 137 49.5 149 56 157"
        "C66 167 82 171 97.5 170Z")

GROOVES = [("M90.5 27C86.5 43 80.5 66 75.5 91", "3.2"),
           ("M82 33C76.5 51 69.5 74 65 99",     "2.8")]

SLEEVE_T = "translate(48,158) rotate(-38.1)"

def hand(skin, sleeve, cut, grooves=True):
    s  = f'<path d="{HAND}" fill="{skin}"/>'
    s += (f'<g transform="{SLEEVE_T}">'
          f'<rect x="-38" y="-20" width="76" height="40" rx="20" fill="{sleeve}"/></g>')
    if grooves:
        s += "".join(
            f'<path d="{d}" fill="none" stroke="{cut}" stroke-width="{w}" '
            f'stroke-linecap="round" opacity=".55"/>' for d, w in GROOVES)
    return s

def icon(skin, sleeve, cut, grooves=True):
    return ('<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" role="img" '
            'aria-label="Folded hands in greeting">'
            f'<g>{hand(skin, sleeve, cut, grooves)}</g>'
            f'<g transform="translate(200,0) scale(-1,1)">{hand(skin, sleeve, cut, grooves)}</g>'
            '</svg>')

NAVY="#0d1b3e"; GOLD="#c9a227"; GOLD2="#e6c76a"; GOLD3="#f0dda0"
VAR = {
 "A  light hands / gold sleeves": icon(GOLD2, GOLD,  NAVY),
 "B  gold hands / pale sleeves":  icon(GOLD,  GOLD3, NAVY),
 "C  single gold, no grooves":    icon(GOLD,  GOLD,  NAVY, grooves=False),
}
if __name__ == "__main__":
    def sz(s,p): return s.replace('<svg ', f'<svg width="{p}" height="{p}" ', 1)
    cells = "".join(
        f'<div class="box">{sz(s,180)}<div class="lbl">{n}</div>'
        f'<div class="r">{sz(s,134)}{sz(s,64)}</div></div>' for n, s in VAR.items())
    cells += ('<div class="box"><img src="emoji_1f64f.png" width="180"><div class="lbl">'
              'reference &#x1F64F;</div><div class="r"><img src="emoji_1f64f.png" width="134">'
              '<img src="emoji_1f64f.png" width="64"></div></div>')
    open('icons3.html','w').write(
      '<!doctype html><html><head><meta charset="utf-8"><style>'
      'body{background:#0d1b3e;margin:0;padding:26px;display:flex;gap:28px;align-items:flex-start}'
      '.box{text-align:center;color:#8fa0c0;font:12px sans-serif}'
      '.lbl{margin:12px 0 8px}.r{display:flex;gap:16px;align-items:center;justify-content:center}'
      'img{image-rendering:auto}</style></head><body>' + cells + '</body></html>')
    open('hands-icon.svg','w').write(VAR["A  light hands / gold sleeves"])
    print("written")
