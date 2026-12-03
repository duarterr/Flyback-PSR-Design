"""Gera um HTML único (CSS, dados e scripts embutidos) a partir de index.html.

Uso:  python ferramentas/empacotar.py   →   dist/Projeto_Flyback_PSR.html
Útil para mandar a página a alguém num arquivo só. A versão modular (index.html + pastas)
continua sendo a de trabalho: edite js/dados/*.js para mudar as bibliotecas.
"""
import pathlib, re

raiz = pathlib.Path(__file__).resolve().parent.parent
html = (raiz / "index.html").read_text(encoding="utf-8")

def css(m):
    return "<style>\n" + (raiz / m.group(1)).read_text(encoding="utf-8") + "\n</style>"

def js(m):
    codigo = (raiz / m.group(1)).read_text(encoding="utf-8").replace("</script", "<\\/script")
    return f"<script>/* {m.group(1)} */\n{codigo}\n</script>"

html = re.sub(r'<link rel="stylesheet" href="([^"]+)">', css, html)
html = re.sub(r'<script src="([^"]+)"></script>', js, html)
saida = raiz / "dist" / "Projeto_Flyback_PSR.html"
saida.parent.mkdir(exist_ok=True)
saida.write_text(html, encoding="utf-8")
print(saida, f"{len(html) / 1024:.0f} kB")
