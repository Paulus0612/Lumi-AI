"""Run the learning UI on loopback with only the Python standard library."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import webbrowser

ROOT = Path(__file__).resolve().parent

class Demo(SimpleHTTPRequestHandler):
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map, '.mjs':'text/javascript'}
    def __init__(self,*args,**kwargs):
        super().__init__(*args,directory=str(ROOT/'frontend'/'dist'),**kwargs)

    def do_GET(self):
        if self.path == '/api/model':
            data = (ROOT/'model-ai/artifacts/intent.json').read_bytes()
            self.send_response(200)
            self.send_header('Content-Type','application/json')
            self.send_header('Content-Length',str(len(data)))
            self.end_headers()
            self.wfile.write(data)
        else:
            super().do_GET()

if __name__ == '__main__':
    with ThreadingHTTPServer(('127.0.0.1',8765),Demo) as http:
        url='http://127.0.0.1:8765/'
        print('Buka',url,'dan tekan Ctrl+C di terminal untuk berhenti.')
        webbrowser.open(url)
        try:
            http.serve_forever()
        except KeyboardInterrupt:
            pass
