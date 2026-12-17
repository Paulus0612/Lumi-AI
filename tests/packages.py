"""Verify package parity, PIN, pairing, offline fallback and Android bridge events."""
import hashlib
import json
import subprocess
import time
from pathlib import Path
from urllib.request import urlopen
from zipfile import ZipFile

from playwright.sync_api import expect, sync_playwright

root = Path(__file__).resolve().parents[1]
out = root / 'releases'
origin = 'http://127.0.0.1:28765/'
gateway = 'https://lumi-device-paulus0612.vinc-9215.chatgpt.site/api/'
model = json.loads((root/'model-ai/artifacts/intent.json').read_text(encoding='utf8'))
version = json.loads((root/'frontend/package.json').read_text(encoding='utf8'))['version']
for checksum in (out/'SHA256SUMS.txt').read_text().splitlines():
    digest, filename = checksum.split()
    for folder in (out, out/('v'+version)):
        assert hashlib.sha256((folder/filename).read_bytes()).hexdigest()==digest

state = {'revoked': False, 'online': True, 'linked': False}
token = 'c'*64


def device_api(route):
    request = route.request
    if not state['online']:
        return route.abort('internetdisconnected')
    path = request.url[len(gateway):]
    headers = {'Access-Control-Allow-Origin': origin.rstrip('/'),
               'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
               'Access-Control-Allow-Headers': 'Content-Type'}
    if request.method=='OPTIONS':
        return route.fulfill(status=204, headers=headers)
    if path=='model':
        return route.fulfill(json=model, headers=headers)
    assert request.method=='POST'
    data = request.post_data_json
    if path=='device/pair' and data=={'code':'ABCD2345WXYZ'} and not state['linked']:
        state['linked'] = True
        return route.fulfill(json={'token':token}, headers=headers)
    if path=='device/sync' and not state['revoked']:
        assert state['linked'] and data['token']==token and set(data)=={'token','words'}
        return route.fulfill(json={'words':data['words']|1}, headers=headers)
    return route.fulfill(status=401, json={}, headers=headers)


server = subprocess.Popen([out/'Lumi-AI-Windows.exe', '--verify'])
try:
    for _ in range(25):
        assert server.poll() is None, 'Windows package failed to start'
        try:
            with urlopen(origin, timeout=1) as r:
                assert b'Lumi AI' in r.read()
                break
        except OSError:
            time.sleep(.1)
    else:
        raise RuntimeError('No local response')
    with ZipFile(out/'Lumi-AI-Android.apk') as apk:
        assert apk.testzip() is None
        assert 'classes.dex' in apk.namelist()
        for path in apk.namelist():
            if path.startswith('assets/'):
                with urlopen(origin+path[7:],timeout=4) as response:
                    assert apk.read(path)==response.read(),path
    with sync_playwright() as p:
        browser=p.chromium.launch()
        page=browser.new_page(viewport={'width':390,'height':840})
        page.route(gateway+'**',device_api)
        page.set_default_timeout(12000)
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.add_init_script("""
        window.LumiAndroid={
          available:()=>true,
          listen:id=>{window.active=id},
          cancel:id=>{if(window.active===id)window.active=null},
          say:(id,text)=>{window.address=text;setTimeout(()=>window.onLumiName?.(id),100)},
          quiet:()=>{}
        }
        """)
        page.goto(origin)
        assert page.is_visible('#start') or page.wait_for_selector('#start')
        page.click('#parent')
        page.fill('[name=newPin]','652389')
        page.fill('[name=confirm]','652389')
        page.click('form.pin button')
        page.wait_for_selector('#stats')
        assert not page.evaluate("JSON.stringify(localStorage).includes('652389')")
        expect(page.locator('.service-info')).to_contain_text('dari server')
        page.fill('#pair-code','abcd-2345-wxyz')
        page.click('#cloud-pair')
        expect(page.locator('#cloud-status')).to_contain_text('Tersinkron')
        expect(page.locator('#stats')).to_contain_text('Buah 1/10')
        assert not page.evaluate('value=>JSON.stringify(localStorage).includes(value)',token)
        page.click('#close')
        page.reload()
        page.click('#parent')
        assert not page.is_visible('#stats')
        page.fill('[name=pin]','652380')
        page.click('form.pin button')
        page.wait_for_selector('form.pin [role=alert]')
        assert not page.is_visible('#stats')
        page.fill('[name=pin]','652389')
        page.click('form.pin button')
        page.wait_for_selector('#stats')
        expect(page.locator('#cloud-status')).to_contain_text('Tersinkron')
        state['revoked']=True
        page.click('#cloud-check')
        expect(page.locator('#cloud-status')).to_contain_text('Koneksi perangkat berakhir')
        expect(page.locator('#pair-code')).to_be_visible()
        state['online']=False
        page.click('#cloud-check')
        expect(page.locator('.service-info')).to_contain_text('Mode luring')
        page.click('#close')
        page.click('#start')
        page.click('#approve')
        page.wait_for_function('!!window.active')
        page.evaluate("onLumiSpeech(active,'result','Davin')")
        page.wait_for_function("window.address==='Hai, Davin!'")
        page.wait_for_selector('.speaking .mouth[data-sync]')
        assert 'Davin' in page.inner_text('#prompt')
        page.click('#back')
        assert 'Davin' not in page.inner_text('body')
        assert not page.evaluate("JSON.stringify(localStorage).includes('Davin')")
        assert not errors,errors
        browser.close()
    print('OK: release hashes, EXE server, APK assets, PIN, pairing, reload, revocation, offline model, voice and nickname')
finally:
    if server.poll() is None:
        server.terminate()
    server.wait(timeout=5)
