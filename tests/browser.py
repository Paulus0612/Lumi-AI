import json
import os
import subprocess
import socket
import threading
import time

import uvicorn
from playwright.sync_api import sync_playwright

sock = socket.socket()
sock.bind(('127.0.0.1', 0))
server = uvicorn.Server(uvicorn.Config('backend.main:app', log_level='warning'))
threading.Thread(target=server.run, kwargs={'sockets': [sock]}, daemon=True).start()
for _ in range(100):
    if server.started:
        break
    time.sleep(.05)
assert server.started
url = 'http://127.0.0.1:' + str(sock.getsockname()[1])
materials = json.loads(subprocess.check_output([
    'node', '--input-type=module', '-e',
    "import {topics} from './frontend/src/brain.mjs';console.log(JSON.stringify(topics))"
]))
words = {row[0]: row[1] for rows in materials.values() for row in rows}

# Speech and webcam events are simulated. The bundled MP3s play through real Web Audio.
mock = """
window.calls=0
window.cameraCalls=0
window.cameraStops=0
window.overlap=false
window.SpeechRecognition=class {
  start(){
    if(window.talking || window.listening)window.overlap=true
    window.last=this
    window.listening=true
    window.calls++
  }
  abort(){ window.listening=false; this.aborted=true }
}
window.SpeechSynthesisUtterance=class {
  constructor(text){this.text=text}
}
Object.defineProperty(window,'speechSynthesis',{value:{
  getVoices(){return [{lang:'en-US',name:'English',voiceURI:'en'},
                      {lang:'id-ID',name:'Contoh',voiceURI:'id'}]},
  speak(message){
    if(window.listening)window.overlap=true
    window.spoken=message
    window.talking=true
    message.onstart()
  },
  cancel(){window.talking=false}
}})
window.complete=()=>{window.talking=false;spoken.onend()}
navigator.mediaDevices.getUserMedia=async options=>{
  if(options.audio!==false)throw Error('Unexpected audio stream')
  window.cameraCalls++
  const stream = new MediaStream()
  stream.getTracks=()=>[{stop(){window.cameraStops++}}]
  return stream
}
"""

with sync_playwright() as w:
    b = w.chromium.launch(executable_path=os.getenv('CHROME_PATH') or None)
    page = b.new_page(viewport={'width': 360, 'height': 800})
    errors = []
    page.on('pageerror', lambda err: errors.append(str(err)))
    page.add_init_script(mock)
    page.set_default_timeout(6500)
    page.goto(url)

    def until_speaking():
        page.wait_for_function('window.talking === true && !window.listening')

    def listen():
        until_speaking()
        page.evaluate('complete()')
        page.wait_for_function('window.listening === true && !window.talking')

    def say(value):
        assert page.evaluate("window.listening && last.lang==='id-ID'")
        page.evaluate("v=>last.onresult({results:[[{transcript:v}]]})", value)

    # Home, local playback, changing voices and consent.
    page.locator('.friend', has_text='Bimo').click()
    page.wait_for_selector('.Bimo.speaking .mouth[data-sync]')
    assert not page.evaluate('window.talking || window.cameraCalls || window.calls')
    page.click('#audio')
    assert page.locator('#speaker option').count() == 2
    page.select_option('#style', 'Lincah')
    page.select_option('#speaker', 'id')
    page.click('#preview')
    until_speaking()
    assert page.evaluate("spoken.voice.voiceURI==='id' && spoken.pitch>1.3 && spoken.lang==='id-ID'")
    page.click('#close')
    page.click('#start')
    assert page.is_visible('dialog') and not page.evaluate('window.calls || window.cameraCalls')
    page.click('#approve')
    until_speaking()
    assert not page.evaluate('window.calls')
    assert 'aku Bimo' in page.inner_text('#prompt')
    listen()
    assert 'panggil kamu siapa' in page.inner_text('#prompt')
    say('nama saya Davin')
    until_speaking()
    assert 'Hai, Davin!' in page.inner_text('#prompt')
    assert page.evaluate("spoken.text.includes('Davin') && !JSON.stringify(localStorage).includes('Davin')")
    listen()
    assert not page.is_visible('#topics')
    page.evaluate("last.onresult({results:[Object.assign([{transcript:'keluar'}],{isFinal:false})]})")
    page.locator('.signal', has_text='Aku dengar').wait_for()
    say('ngobrol')
    page.locator('#prompt', has_text='senang, sedih').wait_for()
    listen()
    say('coba lompat')
    page.wait_for_selector('.Bimo.cheer')
    listen()
    say('apa itu gajah')
    page.locator('#prompt', has_text='belalai').wait_for()
    assert page.inner_text('#picture') == '🐘'
    listen()
    say('suara lembut')
    until_speaking()
    assert page.evaluate("spoken.rate === .75")
    listen()
    say('suara lincah')
    listen()
    say('aku mau belajar buah')
    page.locator('#prompt', has_text='Davin').wait_for()
    listen()
    say('lumi aku bingung')
    page.locator('#prompt', has_text='ucapkan').wait_for()
    listen()
    # Speech-only progression through guesses and preference questions.
    for i in range(5):
        assert f'{i+1}/5' in page.inner_text('#progress')
        say(words[page.inner_text('#picture')])
        page.locator('#prompt', has_text='Kamu suka').wait_for()
        listen()
        say('belum tahu')
        until_speaking()
        assert 'Aku belum tahu' in page.inner_text('#prompt')
        page.evaluate('complete()')
        if i < 4:
            page.locator('#progress', has_text=f'{i+2}/5').wait_for()
            listen()
    page.click('#next')
    assert 'Davin' not in page.inner_text('body')
    assert not page.evaluate('window.overlap || window.listening || window.cameraCalls')
    page.click('#parent')
    assert 'Buah 5/10' in page.inner_text('#stats')
    assert not page.is_checked('#allow')
    page.on('dialog', lambda d: d.accept())
    page.click('#clear')
    assert 'Buah 0/10' in page.inner_text('#stats')

    # Camera opt-in, interruption, late callbacks and exit by voice.
    page.check('#allow')
    page.check('#camera')
    page.click('#close')
    page.click('#start')
    page.wait_for_selector('video.self')
    listen()
    page.evaluate("""() => {
        window.previous=last
        Object.defineProperty(document,'hidden',{value:true,configurable:true})
        document.dispatchEvent(new Event('visibilitychange'))
        delete document.hidden
    }""")
    page.wait_for_selector('#resume')
    assert page.evaluate('previous.aborted && cameraStops===1')
    page.evaluate("previous.onresult({results:[[{transcript:'hewan'}]]})")
    assert 'panggil kamu siapa' in page.inner_text('#prompt')
    assert 'Davin' not in page.inner_text('body')
    page.click('#resume')
    listen()
    say('keluar')
    page.wait_for_selector('#home')
    page.wait_for_function('cameraStops===2 && !window.listening')
    page.click('#parent')
    assert not page.is_checked('#allow') and not page.is_checked('#camera')
    page.click('#close')

    # Denied permission, retry after silence, text and picture fallbacks.
    page.click('#start')
    page.click('#approve')
    listen()
    page.evaluate("last.onerror({error:'not-allowed'})")
    page.locator('.notice', has_text='ditolak').wait_for()
    page.click('#topics button')
    page.wait_for_selector('#options')
    page.click('#mic')
    listen()
    page.evaluate('last.onend()')
    listen()
    page.evaluate("last.onerror({error:'no-speech'})")
    page.wait_for_selector('#options')
    page.click('#hint')
    page.locator('#prompt', has_text='ucapkan').wait_for()
    choice = page.locator('#options button').filter(has_text=page.inner_text('#picture'))
    page.fill('#typing input', choice.inner_text().split(' ', 1)[1])
    page.click('#typing button')
    assert 'Kamu suka' in page.inner_text('#prompt')
    page.get_by_role('button', name='Belum tahu', exact=True).click()
    assert 'Aku belum tahu' in page.inner_text('#prompt')
    page.click('#next')
    page.locator('#options button').filter(has_text=page.inner_text('#picture')).click()
    page.click('#back')

    # Change friend and effect during an active exercise without losing the card.
    page.click('#start')
    page.click('#approve')
    listen()
    say('hewan')
    listen()
    card = page.inner_text('#picture')
    say('ganti ke Miko')
    page.wait_for_selector('.Miko.speaking .mouth[data-sync]')
    assert page.inner_text('#picture') == card
    page.wait_for_function('window.listening', timeout=14000)
    say('suara robot')
    page.locator('#prompt', has_text='robot').wait_for()
    page.wait_for_selector('.Miko.speaking .mouth[data-sync]')
    assert page.inner_text('#picture') == card
    page.click('#back')
    page.locator('.friend', has_text='Bimo').click()

    # Offline reload, responsive home and locally cached speech.
    page.evaluate('navigator.serviceWorker.ready.then(()=>true)')
    page.context.set_offline(True)
    page.emulate_media(reduced_motion='reduce')
    page.reload()
    for width, height in [(1366, 768), (390, 844), (320, 568)]:
        page.set_viewport_size({'width': width, 'height': height})
        page.wait_for_selector('#start')
        page.evaluate('document.fonts.ready.then(()=>true)')
        page.wait_for_function('document.body.scrollWidth<=innerWidth && document.body.scrollHeight<=innerHeight')
    page.click('#start')
    page.click('#manual')
    page.wait_for_selector('.Lumi.speaking')
    assert not page.evaluate('window.talking || window.calls')
    page.wait_for_selector('.Lumi.idle')
    page.click('#back')
    page.locator('.friend', has_text='Bimo').click()
    page.click('#audio')
    assert page.input_value('#style') == 'Lincah' and page.input_value('#speaker') == 'id'
    assert not errors, errors
    b.close()

server.should_exit = True
print('OK: hands-free session, consent, media cleanup, fallbacks, progress, mobile and offline voice')
