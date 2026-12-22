"""Offline checks for anchors, assets, privacy and basic semantic structure."""
from collections import Counter
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit
import re

ROOT = Path(__file__).resolve().parents[1]


class Document(HTMLParser):
    def __init__(self):
        super().__init__()
        self.elements = []

    def handle_starttag(self, tag, attrs):
        self.elements.append((tag, dict(attrs)))


html = (ROOT / 'index.html').read_text(encoding='utf-8')
doc = Document()
doc.feed(html)
errors = []
ids = [a['id'] for _, a in doc.elements if 'id' in a]
errors += [f'Duplicate ID: {key}' for key, count in Counter(ids).items() if count > 1]
for tag, attrs in doc.elements:
    for attr in ('href', 'src'):
        value = attrs.get(attr, '')
        if not value:
            continue
        if value.startswith('#'):
            if value[1:] not in ids:
                errors.append(f'Missing fragment: {value}')
        elif value.startswith('https://'):
            if tag == 'a' and not {'noopener', 'noreferrer'}.issubset(set(attrs.get('rel', '').split())):
                errors.append(f'Unsafe external link: {value}')
        elif value.startswith('mailto:'):
            if value not in {'mailto:gpapagiannis@rezosbrands.com', 'mailto:ion.papg@gmail.com'}:
                errors.append(f'Unexpected public email link: {value}')
        elif value.startswith(('http:', 'javascript:')):
            errors.append(f'Unexpected URL scheme: {value}')
        elif not (ROOT / urlsplit(value).path).is_file():
            errors.append(f'Missing local resource: {value}')
    if tag == 'img' and 'alt' not in attrs:
        errors.append('Image without alternative text')
    if tag == 'svg' and attrs.get('aria-hidden') != 'true':
        errors.append('Decorative SVG exposed to assistive technology')

css = (ROOT / 'css/styles.css').read_text(encoding='utf-8')
for asset in re.findall(r'url\([\'"]?([^\)\'\"]+)', css):
    if not (ROOT / 'css' / asset).is_file():
        errors.append(f'Missing CSS asset: {asset}')
for font in (ROOT / 'assets/fonts').glob('*.woff2'):
    if font.read_bytes()[:4] != b'wOF2':
        errors.append(f'Invalid WOFF2 file: {font.name}')
if sum(tag == 'h1' for tag, _ in doc.elements) != 1:
    errors.append('Expected exactly one H1')
public_emails = {'gpapagiannis@rezosbrands.com', 'ion.papg@gmail.com'}
for address in re.findall(r'[\w.+-]+@[\w.-]+\.[a-z]{2,}', html, re.I):
    if address.lower() not in public_emails:
        errors.append(f'Unexpected public email address: {address}')
if re.search(r'lorem ipsum|placeholder|coming soon|href=[\'"]#[\'"]', html, re.I):
    errors.append('Placeholder content found')
for phrase in ('Project Coordinator', 'datetime="2026-09-14"', 'October 2025 – September 2026',
               'Research period: 2020–2024', 'MY FARM'):
    if phrase not in html:
        errors.append(f'Missing confirmed content: {phrase}')
# Verify the eight REZOS project cards and their filter categories.
expected_projects = {
    'inloop': 'horizon', 'trust-agdata': 'horizon', 'transcend': 'horizon',
    'holo-edit': 'horizon', 'myfarm': 'erasmus', 'foodtrust-ai': 'erasmus',
    'recea': 'erasmus', 'harvest': 'erasmus',
}
eu_cards = [(a.get('id'), a['data-project']) for tag, a in doc.elements
            if tag == 'article' and a.get('data-project') in {'horizon', 'erasmus'}]
if len(eu_cards) != len(expected_projects) or dict(eu_cards) != expected_projects:
    errors.append('EU project portfolio does not match the eight approved entries')
featured = [a.get('id') for tag, a in doc.elements if tag == 'article' and a.get('data-featured') == 'true']
if featured != ['inloop', 'foodtrust-ai', 'trust-agdata', 'recea']:
    errors.append('Featured project selection is incorrect')
for required in ('project-more', 'publication-more', 'glance-programmes', 'glance-stages'):
    if required not in ids:
        errors.append(f'Missing compact portfolio control: {required}')
if html.index('<section id="career-journey"') > html.index('<section id="projects"'):
    errors.append('Career journey should precede projects')
if re.search(r'(?:drive|docs)\.google\.com', html, re.I):
    errors.append('Private Google Drive or Docs link found')
if 'prefers-reduced-motion' not in css or ':focus-visible' not in css:
    errors.append('Missing reduced-motion or visible-focus styles')

if errors:
    raise SystemExit('\n'.join(errors))
print(f'PASS: {len(ids)} unique IDs; fragment links and local assets resolve.')
print('PASS: external-link attributes, WOFF2 signatures, heading, image alt attributes and icon semantics.')
print('PASS: only existing public emails; no dummy content; established role/date/project checks.')
print('PASS: reduced-motion and keyboard-focus styles present.')
print('Browser, screen-reader and external destination checks remain separate.')

