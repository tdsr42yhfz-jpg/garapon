"""Regenerate the five standalone pages from index.html without a runtime dependency."""
import argparse
import re
from pathlib import Path

root = Path(__file__).resolve().parent.parent
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--check', action='store_true', help='fail on stale output instead of writing')
args = parser.parse_args()
source = (root / 'index.html').read_text(encoding='utf-8')
version = re.search(r'name="app-version" content="([0-9.]+)"', source)[1]
build = re.search(r'name="app-build" content="([0-9.a-z-]+)"', source)[1]
if not build.startswith(version + '-') or f"const build='{build}'" not in (root / 'sw.js').read_text(encoding='utf-8'):
    raise SystemExit('Service worker build mismatch')
if f"const release='{version}'" not in (root / 'sw.js').read_text(encoding='utf-8'):
    raise SystemExit('Service worker version mismatch')
if f'v{version}</div>' not in source or f'抽選会 {version} ' not in (root / 'admin.js').read_text(encoding='utf-8'):
    raise SystemExit('Version label mismatch')

def inline(match):
    tag, path, ver = match.groups()
    if ver != build:
        raise SystemExit('Version mismatch in ' + path)
    text = (root / path).read_text(encoding='utf-8')
    element = 'style' if tag.startswith('link') else 'script'
    return f'<{element}>{text}</{element}>'

html = re.sub(r'<(link rel="stylesheet" href|script src)="([\w.-]+)\?v=([0-9.a-z-]+)">(?:</script>)?', inline, source)
if '<script src=' in html or 'rel="stylesheet"' in html:
    raise SystemExit('Unversioned style or script')
login = html.replace('aria-labelledby="loginTitle" hidden', 'aria-labelledby="loginTitle"')
login = login.replace('<title>ガラポン抽選会', '<title>管理者ログイン | ガラポン抽選会')
for name in ['grades', 'settings', 'inventory', 'start', 'lottery']:
    output = root / (name + '.html')
    expected = html if name in ('start','lottery') else login
    if args.check:
        if not output.is_file() or output.read_text(encoding='utf-8') != expected:
            raise SystemExit('Stale ' + output.name)
    else:
        output.write_text(expected, encoding='utf-8')
print('OK', version, '5 HTML bundles')
