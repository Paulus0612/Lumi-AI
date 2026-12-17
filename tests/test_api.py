import unittest
import json
from fastapi.testclient import TestClient
from backend.main import app, ROOT

client = TestClient(app)


class TestAPI(unittest.TestCase):
    def test_app(self):
        self.assertIn('Lumi AI', client.get('/').text)
        self.assertTrue(client.get('/api/health').json()['ok'])
        self.assertEqual(client.get('/api/model').json()['version'], 1)
        self.assertEqual(client.get('/backend/main.py').status_code, 404)

    def test_validation(self):
        for bad in ['', ' ', 'a'*161]:
            self.assertEqual(client.post('/api/predict', json={'text': bad}).status_code,422)

    def test_commands(self):
        examples = json.loads((ROOT/'model-ai/data/test.json').read_text())
        for expected, cases in examples.items():
            for phrase in cases:
                response = client.post('/api/predict',json={'text':phrase})
                self.assertEqual(response.json(), {'intent':expected}, phrase)
