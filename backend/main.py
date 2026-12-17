from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, ConfigDict, Field
from .inference import ROOT, MODEL, predict

app = FastAPI(title='Lumi AI', version='1.0.0')


class Utterance(BaseModel):
    model_config = ConfigDict(extra='forbid')
    text: str = Field(min_length=1, max_length=160, pattern=r'\S')


@app.get('/api/health')
def health():
    return {'ok': True, 'model_version': MODEL['version'], 'samples': len(MODEL['rows'])}


@app.get('/api/model')
def model():
    return MODEL


@app.post('/api/predict')
def classify(data: Utterance):
    return {'intent': predict(data.text)}


app.mount('/', StaticFiles(directory=ROOT / 'frontend' / 'dist', html=True), name='frontend')
