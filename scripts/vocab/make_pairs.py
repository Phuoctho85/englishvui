# Ghép cặp câu Anh–Việt từ bản xuất Tatoeba -> src_data/pairs.json  {câu Anh: câu Việt}
import bz2, json, os
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'src_data')
vie = {l.split('\t')[0]: l.rstrip('\n').split('\t')[2] for l in bz2.open(os.path.join(D, 'vie_sentences.tsv.bz2'), 'rt', encoding='utf-8')}
links = [l.split() for l in bz2.open(os.path.join(D, 'vie-eng_links.tsv.bz2'), 'rt')]
need = {e for _, e in links}
eng = {}
for l in bz2.open(os.path.join(D, 'eng_sentences.tsv.bz2'), 'rt', encoding='utf-8'):
    p = l.rstrip('\n').split('\t')
    if p[0] in need: eng[p[0]] = p[2]
pairs = {}
for v, e in links:
    if v in vie and e in eng and eng[e] not in pairs: pairs[eng[e]] = vie[v]
json.dump(pairs, open(os.path.join(D, 'pairs.json'), 'w', encoding='utf-8'), ensure_ascii=False)
print(len(pairs), 'cặp câu')
