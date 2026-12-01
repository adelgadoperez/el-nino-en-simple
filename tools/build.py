"""Arma la página publicable (dist/el-nino-en-simple.html) a partir de src/."""
import json, re, base64
from pathlib import Path
R = Path(__file__).resolve().parent.parent
S = R / 'src'; A = S / 'assets'
app = (S / 'app.js').read_text()
css = (S / 'app.css').read_text()
data = json.loads((S / 'boletin.json').read_text())
geo = {'peru': json.loads((A / 'peru.min.json').read_text()), 'land': json.loads((A / 'land.min.json').read_text())}

def uri(name):
    return 'url("data:image/svg+xml;base64,' + base64.b64encode((A / name).read_bytes()).decode() + '")'
logos = (':root{--logo:%s;--logo-white:%s}\n'
         '@media (prefers-color-scheme: dark){:root:not([data-theme="light"]){--logo:var(--logo-white)}}\n'
         ':root[data-theme="dark"]{--logo:var(--logo-white)}\n') % (uri('DRPERU_Logo_Color.min.svg'), uri('DRPERU_Logo_Blanco.min.svg'))

# La cabecera se toma del propio app.js para que la página la reproduzca igual al autopublicarse
m = re.search(r"var SHELL_HEAD = '(.*?)' \+\s*'(.*?)';", app, re.S)
shell = m.group(1) + m.group(2)
assert '</script' not in app.replace('<\\/script', '')

def jtag(i, obj):
    return '<script type="application/json" id="%s">%s</script>' % (i, json.dumps(obj, ensure_ascii=False, separators=(',', ':')).replace('<', '\\u003c'))

html = (shell + '<style id="css">' + css + logos + '</style><div id="app"></div>' +
        jtag('geo', geo) + jtag('boletin', data) + '<script id="appjs">' + app + '</script>')
out = R / 'dist' / 'el-nino-en-simple.html'
out.write_text(html)
print(out, len(html.encode()) // 1024, 'KB')

# Versión web independiente (GitHub Pages): documento completo con la cabecera en <head>
RESET = (":root{color-scheme:light;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}"
         "body{margin:0}img{max-width:100%}[hidden]{display:none!important}")
desc = 'El comunicado oficial del ENFEN explicado en lenguaje sencillo, con mapas y medidas de prevención.'
og = ('<meta property="og:type" content="website"><meta property="og:title" content="El Niño en Simple – DRPERU">'
      '<meta property="og:description" content="%s"><meta property="og:image" content="og-logo.png">'
      '<link rel="icon" type="image/png" sizes="32x32" href="favicon-32.png"><link rel="apple-touch-icon" href="apple-touch-icon.png">') % desc
site = ('<!doctype html><html lang="es"><head><meta charset="utf-8">'
        '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">'
        '<style>' + RESET + '</style>' + shell + og +
        '<style id="css">' + css + logos + '</style></head><body><div id="app"></div>' +
        jtag('geo', geo) + jtag('boletin', data) + '<script id="appjs">' + app + '</script></body></html>')
(R / 'docs' / 'index.html').write_text(site)
print(R / 'docs' / 'index.html', len(site.encode()) // 1024, 'KB')
