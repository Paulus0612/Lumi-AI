import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
MODEL = json.loads((ROOT / 'model-ai/artifacts/intent.json').read_text(encoding='utf8'))


def predict(text):
    words = {'ulang' if w == 'ulangi' else w for w in re.findall('[a-z]+', text.lower())}
    if not words or words.intersection({'jangan', 'bukan'}):
        return 'answer'
    ids = {i for i, word in enumerate(MODEL['vocab']) if word in words}
    scores = {}
    for label, row in MODEL['rows']:
        score = len(ids.intersection(row)) / (len(words) * len(row)) ** .5
        scores[label] = max(scores.get(label, 0), score)
    best, second = sorted(scores, key=scores.get, reverse=True)[:2]
    if scores[best] >= MODEL['threshold'] and scores[best]-scores[second] >= MODEL['margin']:
        return best
    return 'answer'
