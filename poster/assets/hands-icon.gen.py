# Folded hands (namaste) - line-art icon. Original geometry, drawn to the
# proportions of the client's reference: tall slim hands, long outer contours
# running into the forearms, inner thumb strokes, central inverted-V palms.
# viewBox 200 x 236, mirror axis x=100.

SW = "11"

def paths(mirror=False):
    def m(d):            # mirror a path's x coords about x=100
        if not mirror: return d
        out=[]; 
        import re
        toks=re.split(r'([MCLZ])', d)
        return d          # handled by transform instead
    return None

OUTER = ("M87 6"
         "C76 14 64 34 56 58"
         "C48 82 43.5 108 43 132"
         "C42.8 142 43.5 150 45.5 156.5"
         "L7 185")

THUMB = "M90 50C84 62 74 84 66 114"

CENTRE = ("M50 230"
          "C62 214 78 196 86 182"
          "C90 175 94 166 95 150"
          "C95.5 130 95.5 110 95.5 95"
          "C95.5 85 92 74 91 62"
          "C90 52 95 36 100 30"
          "C105 36 110 52 109 62"
          "C108 74 104.5 85 104.5 95"
          "C104.5 110 104.5 130 105 150"
          "C106 166 110 175 114 182"
          "C122 196 138 214 150 230")

def icon(col="#c9a227", sw=SW):
    g = (f'<g fill="none" stroke="{col}" stroke-width="{sw}" '
         f'stroke-linecap="round" stroke-linejoin="round">')
    g += f'<path d="{OUTER}"/><path d="{THUMB}"/>'
    g += f'<g transform="translate(200,0) scale(-1,1)"><path d="{OUTER}"/><path d="{THUMB}"/></g>'
    g += f'<path d="{CENTRE}"/></g>'
    return ('<svg viewBox="0 0 200 236" xmlns="http://www.w3.org/2000/svg" role="img" '
            'aria-label="Folded hands in greeting">' + g + '</svg>')

if __name__ == "__main__":
    import sys
    VAR = {"sw 10": icon(sw="10"), "sw 11": icon(sw="11"), "sw 12": icon(sw="12")}
    def sz(s,h): return s.replace('<svg ', f'<svg height="{h}" ', 1)
    cells = "".join(f'<div class="box">{sz(s,240)}<div class="lbl">{n}</div></div>'
                    for n,s in VAR.items())
    cells += ('<div class="box"><img src="ref_line.png" height="240"><div class="lbl">'
              'reference</div></div>')
    open('icons4.html','w').write(
      '<!doctype html><html><head><meta charset="utf-8"><style>'
      'body{background:#0d1b3e;margin:0;padding:24px;display:flex;gap:36px;align-items:flex-start}'
      '.box{text-align:center;color:#8fa0c0;font:12px sans-serif}.lbl{margin-top:12px}'
      'img{filter:invert(72%) sepia(60%) saturate(560%) hue-rotate(5deg) brightness(92%)}'
      '</style></head><body>' + cells + '</body></html>')
    open("hands-icon.svg","w").write(icon(sw="11"))
    print("written")
