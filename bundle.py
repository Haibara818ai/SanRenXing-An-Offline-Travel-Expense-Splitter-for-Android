"""Build a single offline page. Only packaged script hashes are allowed."""
from covers import cover_css
from pathlib import Path
from hashlib import sha256
from base64 import b64encode
import sys

assets=Path('assets')
out=Path(sys.argv[1])
out.mkdir(exist_ok=True)
html=(assets/'index.html').read_text()
html=html.replace('<link rel="stylesheet" href="ui.css">','<style>'+(assets/'ui.css').read_text()+cover_css()+'</style>')
hashes=[]
for name in ('ledger.js','ui.js','start.js'):
    source=(assets/name).read_text()
    assert '</script' not in source.lower()
    digest=b64encode(sha256(source.encode()).digest()).decode()
    hashes.append("'sha256-"+digest+"'")
    html=html.replace('<script src="'+name+'"></script>','<script>'+source+'</script>')
html=html.replace("script-src 'self'",'script-src '+' '.join(hashes))
(out/'index.html').write_text(html)
