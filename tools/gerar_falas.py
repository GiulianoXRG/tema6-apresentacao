"""Extrai das <aside class="notes"> do index.html as falas de cada slide e grava js/falas.js.
Rode de novo sempre que mudar alguma fala:  python3 tools/gerar_falas.py
"""
import json, os, re
from bs4 import BeautifulSoup

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
html = open(os.path.join(ROOT, 'index.html'), encoding='utf-8').read()
soup = BeautifulSoup(html, 'html.parser')
TITULOS = {'capa': 'Capa', 'grafico': 'Gráfico das prestações', 'central-a': 'Soma das prestações',
           'central-b': 'Valor presente = R$ 600 mil', 'conclusao': 'Conclusão'}
out = []
for s in soup.select('.slides > section'):
    notes = s.find('aside', class_='notes')
    sid = s.get('id', '')
    h = s.find(['h2', 'h1'])
    title = TITULOS.get(sid) or (h.get_text(' ', strip=True) if h else sid)
    num = s.select_one('footer .num')
    who = ''
    if notes and notes.find('strong'):
        who = notes.find('strong').get_text(strip=True)
    n_frag = len(s.select('.fragment'))
    out.append({'id': sid, 'title': re.sub(r'\s+', ' ', title), 'num': num.get_text(strip=True) if num else '',
                'who': who, 'frags': n_frag, 'notes': notes.decode_contents().strip() if notes else ''})
with open(os.path.join(ROOT, 'js', 'falas.js'), 'w', encoding='utf-8') as f:
    f.write('/* Gerado por tools/gerar_falas.py a partir das notas do index.html. */\n')
    f.write('window.TEMA6_FALAS = ' + json.dumps(out, ensure_ascii=False, indent=1) + ';\n')
print(len(out), 'slides;', [(o['id'], o['frags'], o['who']) for o in out])
