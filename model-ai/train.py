"""Fit a binary bag-of-words k-nearest-neighbours classifier (k=1, cosine)."""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent


def read(name):
    return json.loads((ROOT / 'data' / (name + '.json')).read_text(encoding='utf8'))


def tokens(text):
    return sorted({'ulang' if w == 'ulangi' else w for w in re.findall('[a-z]+', text.lower())})


def train():
    samples = [(label, tokens(s))
               for label, texts in read('train').items() for s in texts]
    samples = list(dict.fromkeys((label,tuple(words)) for label,words in samples))
    vocab = sorted({word for _, words in samples for word in words})
    rows = [[label, [vocab.index(w) for w in words]] for label, words in samples]
    return dict(version=1, threshold=0.76, margin=0.12, vocab=vocab, rows=rows)


if __name__ == '__main__':
    target = ROOT / 'artifacts' / 'intent.json'
    target.parent.mkdir(exist_ok=True)
    target.write_text(json.dumps(train(), indent=2) + '\n', encoding='utf8')
    print(target)
