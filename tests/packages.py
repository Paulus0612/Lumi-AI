"""Verify static package parity, Windows loopback, PIN and Android bridge events."""
import subprocess
import time
from pathlib import Path
from urllib.request import urlopen
from zipfile import ZipFile

from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
out = root / 'releases'
origin = 'http://127.0.0.1:28765/'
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
        page.click('#close')
        page.click('#parent')
        assert not page.is_visible('#stats')
        page.fill('[name=pin]','652380')
        page.click('form.pin button')
        page.wait_for_selector('form.pin [role=alert]')
        assert not page.is_visible('#stats')
        page.fill('[name=pin]','652389')
        page.click('form.pin button')
        page.wait_for_selector('#stats')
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
    print('OK: EXE server, APK assets, PIN, native voice bridge simulation, session-only nickname')
finally:
    if server.poll() is None:
        server.terminate()
    server.wait(timeout=5)
