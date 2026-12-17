"""Render scripted Indonesian sentences locally. No child audio or text is used."""
import json
from pathlib import Path
import subprocess
import sys

import lameenc
import numpy as np
from piper_tts import PiperVoice, SynthesisConfig

ROOT = Path(__file__).resolve().parents[1]


def render(voice, text):
    settings = SynthesisConfig(length_scale=1.12, volume=0.86)
    chunks = list(voice.synthesize(text, syn_config=settings))
    rate = chunks[0].sample_rate
    pcm = np.concatenate([chunk.audio_int16_array for chunk in chunks])
    voiced = np.flatnonzero(np.abs(pcm) > 150)
    if len(voiced) == 0:
        raise ValueError(text)
    pcm = pcm[max(0, voiced[0]-rate//20):voiced[-1]+rate//9]
    encoder = lameenc.Encoder()
    encoder.set_in_sample_rate(rate)
    encoder.set_bit_rate(48)
    encoder.set_channels(1)
    encoder.set_quality(2)
    return encoder.encode(pcm.tobytes()) + encoder.flush()


def main(model, reuse=False):
    phrases = json.loads(subprocess.check_output(['node', ROOT/'scripts/phrases.mjs']))
    voice = PiperVoice.load(model)
    old_index = json.loads((ROOT/'src/indonesia.json').read_text(encoding='utf8')) if reuse else {}
    old_audio = (ROOT/'src/indonesia.bin').read_bytes() if reuse else b''
    audio = bytearray()
    index = {}
    for i, phrase in enumerate(phrases):
        start = len(audio)
        if phrase in old_index:
            left, right = old_index[phrase]
            audio.extend(old_audio[left:right])
        else:
            audio.extend(render(voice, phrase))
        index[phrase] = [start, len(audio)]
        if i % 25 == 0:
            print(i, '/', len(phrases), flush=True)
    (ROOT/'src/indonesia.bin').write_bytes(audio)
    (ROOT/'src/indonesia.json').write_text(
        json.dumps(index, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    print(len(index), 'clips,', len(audio), 'bytes')


if __name__ == '__main__':
    main(sys.argv[1], '--reuse' in sys.argv[2:])
