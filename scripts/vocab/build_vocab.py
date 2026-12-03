# Ghép vocab_src.txt (chủ đề, nghĩa, emoji) + CEFR-J (cấp độ) + CMUdict (IPA) + Tatoeba (câu ví dụ) -> app/src/vocab.json
import csv, json, re, sys, os
HERE = os.path.dirname(os.path.abspath(__file__))
D = os.path.join(HERE, 'src_data')
OUT = sys.argv[1]
EXTRA = os.path.join(HERE, 'examples_extra.txt')  # câu ví dụ tự viết cho từ Tatoeba không có: word|ex|exVi

LV = {'A1': 0, 'A2': 1, 'B1': 2, 'B2': 3}
cefr = {}
for r in csv.DictReader(open(os.path.join(D, 'cefrj.csv'), encoding='utf-8')):
    for h in r['headword'].split('/'):
        k = h.strip().lower()
        cefr[k] = min(cefr.get(k, 9), LV.get(r['CEFR'], 9))

V = {'AA': 'ɑ', 'AE': 'æ', 'AH': 'ʌ', 'AO': 'ɔ', 'AW': 'aʊ', 'AY': 'aɪ', 'EH': 'ɛ', 'ER': 'ɝ', 'EY': 'eɪ', 'IH': 'ɪ', 'IY': 'i', 'OW': 'oʊ', 'OY': 'ɔɪ', 'UH': 'ʊ', 'UW': 'u'}
C = {'B': 'b', 'CH': 'tʃ', 'D': 'd', 'DH': 'ð', 'F': 'f', 'G': 'ɡ', 'HH': 'h', 'JH': 'dʒ', 'K': 'k', 'L': 'l', 'M': 'm', 'N': 'n', 'NG': 'ŋ', 'P': 'p', 'R': 'r', 'S': 's', 'SH': 'ʃ', 'T': 't', 'TH': 'θ', 'V': 'v', 'W': 'w', 'Y': 'j', 'Z': 'z', 'ZH': 'ʒ'}
CLUSTERS = {'st', 'sp', 'sk', 'sm', 'sn', 'sw', 'sl', 'pl', 'pr', 'tr', 'kl', 'kr', 'bl', 'br', 'fl', 'fr', 'gr', 'gl', 'dr', 'tw', 'kw', 'θr', 'ʃr'}
cmu = {}
for line in open(os.path.join(D, 'cmudict.dict'), encoding='utf-8'):
    w, *ph = line.split('#')[0].split()
    if '(' not in w: cmu[w] = ph

def ipa_word(w):
    ph = cmu.get(w.lower())
    if not ph: return None
    out, nvow = [], sum(p[-1].isdigit() for p in ph)
    for i, p in enumerate(ph):
        if p[-1].isdigit():
            base, s = p[:-1], p[-1]
            sym = 'ə' if (base == 'AH' and s == '0') else 'ɚ' if (base == 'ER' and s == '0') else V[base]
            if s == '1' and nvow > 1:  # dấu trọng âm trước phụ âm đầu của âm tiết
                k = 0
                while k < len(out) and out[-1 - k][1] == 'C': k += 1
                if k < len(out):  # có nguyên âm phía trước: phụ âm đầu = 1, hoặc 2 nếu là cụm như "st", "pr"
                    k = min(k, 2 if k >= 2 and out[-2][0] + out[-1][0] in CLUSTERS else 1)
                out.insert(len(out) - k, ('ˈ', 'S'))
            out.append((sym, 'V'))
        else:
            out.append((C[p], 'C'))
    return ''.join(x for x, _ in out)

IPA_FIX = {'stomachache': '/ˈstʌməkeɪk/', 'toothache': '/ˈtuθeɪk/', 'earache': '/ˈɪreɪk/', 'duvet': '/duˈveɪ/', 'hairdryer': '/ˈhɛrdraɪɚ/', 'pullover': '/ˈpʊloʊvɚ/', 'tracksuit': '/ˈtræksut/', 'cashpoint': '/ˈkæʃpɔɪnt/', 'windsurfing': '/ˈwɪndsɝfɪŋ/', 'webcam': '/ˈwɛbkæm/'}  # CMUdict không có

def ipa(w):
    if w in IPA_FIX: return IPA_FIX[w]
    parts = [ipa_word(x) for x in re.split(r"[ \-]", w.replace("'s", "s"))]
    return '/' + ' '.join(parts) + '/' if all(parts) else ''

pairs = json.load(open(os.path.join(D, 'pairs.json'), encoding='utf-8'))
cands = [(e, v) for e, v in pairs.items() if 4 <= len(e.split()) <= 12 and '"' not in e]
NAMES = re.compile(r'\b(Tom|Mary|John|Ken|Jack|Mike|Sami|Layla)\b')

def example(w):
    cs = w[0].isupper()
    suf = r"(s|d)?" if w.endswith('e') else r"(s|es|ed|ing)?"  # không để "crow" + "d" thành "crowd"
    pat = re.compile(r'(?<![\w-])' + re.escape(w) + suf + r"(?![\w-])", 0 if cs else re.I)
    best = None
    for e, v in cands:
        m = pat.search(e)
        if not m or (w == 'May' and m.start() == 0): continue
        score = abs(len(e.split()) - 6) + (3 if NAMES.search(e) else 0) + (0 if m.group(1) is None else 1)
        if best is None or score < best[0]: best = (score, e, v)
    return best[1:] if best else None

extra = {}
if os.path.exists(EXTRA):
    for line in open(EXTRA, encoding='utf-8'):
        if line.strip():
            w, e, v = line.rstrip('\n').split('|'); extra[w] = (e, v)

topics, seen, problems = [], set(), []
for line in open(os.path.join(HERE, 'vocab_src.txt'), encoding='utf-8'):
    line = line.rstrip('\n')
    if not line: continue
    if line.startswith('#'):
        tid, name, icon = line[1:].split('|')
        cur = next((t for t in topics if t['id'] == tid), None)  # cùng id lần nữa = thêm từ vào chủ đề đã có
        if not cur: cur = {'id': tid, 'name': name, 'icon': icon, 'words': []}; topics.append(cur)
        continue
    w, vi, e = line.split('|')
    k = w.lower()
    if k in seen: problems.append(f'trùng: {w}'); continue
    if k not in cefr: problems.append(f'không có trong CEFR-J: {w}'); continue
    seen.add(k)
    ex = extra.get(w) or example(w)
    if not ex: problems.append(f'thiếu ví dụ: {w}'); ex = ('', '')
    p = ipa(w)
    if not p: problems.append(f'thiếu IPA: {w}')
    cur['words'].append({'e': e or cur['icon'], 'w': w, 'ipa': p, 'vi': vi, 'ex': ex[0], 'exVi': ex[1], 'lv': min(cefr[k], 2)})

json.dump(topics, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
n = sum(len(t['words']) for t in topics)
print(len(topics), 'chủ đề,', n, 'từ;', {l: sum(x['lv'] == l for t in topics for x in t['words']) for l in (0, 1, 2)})
print('\n'.join(problems))
# tự kiểm tra
assert ipa_word('banana') == 'bəˈnænə', ipa_word('banana')
assert ipa_word('tomorrow').startswith('təˈm'), ipa_word('tomorrow')
assert all(len(t['words']) >= 10 for t in topics), [t['id'] for t in topics if len(t['words']) < 10]
