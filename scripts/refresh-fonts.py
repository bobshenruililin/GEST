"""Bundle the exact Chinese glyphs in the game. Run after adding Chinese copy.

Requires fonttools and network access. This is an authoring tool, not a build step.
Fonts come from Google Fonts; the Noto SIL license is in public/fonts/noto-license.txt.
"""
from pathlib import Path
from urllib.request import urlopen, Request
from urllib.parse import urlencode
from fontTools.ttLib import TTFont
import re

root = Path(__file__).resolve().parents[1]
source = ''.join(p.read_text() for p in (root / 'src').glob('*.tsx'))
source += (root / 'src/copy.ts').read_text() + (root / 'src/rules.ts').read_text()
characters = sorted({c for c in source if 0x3000 <= ord(c) <= 0x9fff or 0xff00 <= ord(c) <= 0xffef})
url = 'https://fonts.googleapis.com/css2?' + urlencode({
    'family': 'Noto Sans TC:wght@400;700', 'text': ''.join(characters), 'display': 'swap'
})
css = urlopen(Request(url, headers={'User-Agent': 'Mozilla/5.0'})).read().decode()
for block in css.split('@font-face')[1:]:
    weight = re.search(r'font-weight:\s*(\d+)', block).group(1)
    source_url = re.search(r'src:\s*url\(([^)]+)\)', block).group(1)
    name = 'noto-tc-bold.woff' if weight == '700' else 'noto-tc.woff'
    output = root / 'public/fonts' / name
    output.write_bytes(urlopen(source_url).read())
    missing = [c for c in characters if ord(c) not in TTFont(output).getBestCmap()]
    if missing:
        raise RuntimeError(f'{name}: missing {"".join(missing)}')
    print(f'{name}: {len(characters)} glyphs verified, {output.stat().st_size} bytes')
(root / 'docs/chinese-font-characters.txt').write_text(''.join(characters) + '\n')
