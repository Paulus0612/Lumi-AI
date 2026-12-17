import os, threading, socket, time
import uvicorn
from playwright.sync_api import sync_playwright
sock = socket.socket()
sock.bind(('127.0.0.1',0))
server = uvicorn.Server(uvicorn.Config('backend.main:app',log_level='warning'))
threading.Thread(target=server.run,kwargs={'sockets':[sock]},daemon=True).start()
for _ in range(100):
    if server.started: break
    time.sleep(.05)
assert server.started
with sync_playwright() as w:
    b=w.chromium.launch(executable_path=os.getenv('CHROME_PATH') or None)
    page=b.new_page(viewport={'width':360,'height':800})
    page.add_init_script("""window.SpeechRecognition=class {
      start(){window.last=this;window.calls=(window.calls||0)+1}
      abort(){this.aborted=true}
    }""")
    page.set_default_timeout(4500)
    page.goto('http://127.0.0.1:'+str(sock.getsockname()[1]))
    page.select_option('#mode',index=1)
    page.click('#topics button')
    page.click('#mic')
    assert page.is_visible('dialog') and not page.evaluate('window.calls')
    page.check('#allow')
    page.click('#close')
    page.click('#mic')
    assert page.evaluate('window.calls')==1
    page.evaluate("last.onresult({results:[[{transcript:'lumi aku bingung'}]]})")
    page.locator('#prompt',has_text='ucapkan').wait_for()
    for i in range(5):
        choice=page.locator('#options button').filter(has_text=page.inner_text('#picture'))
        if i==0:
            page.click('#mic')
            page.evaluate("word=>last.onresult({results:[[{transcript:word}]]})",choice.inner_text().split(' ',1)[1])
        else:
            choice.click()
        page.click('#next')
    page.click('#next')
    page.click('#parent')
    assert 'Buah 5/10' in page.inner_text('#stats')
    assert not page.is_checked('#allow')
    page.on('dialog',lambda d:d.accept())
    page.click('#clear')
    assert 'Buah 0/10' in page.inner_text('#stats')
    page.click('#close')
    page.check('#chat')
    page.click('#topics button')
    page.click('#hint')
    page.locator('#prompt',has_text='ucapkan').wait_for()
    choice=page.locator('#options button').filter(has_text=page.inner_text('#picture'))
    page.fill('#typing input',choice.inner_text().split(' ',1)[1])
    page.click('#typing button')
    assert 'Kamu suka' in page.inner_text('#prompt')
    page.get_by_role('button',name='Belum tahu',exact=True).click()
    assert 'Aku belum tahu' in page.inner_text('#prompt')
    page.click('#back')
    page.evaluate('navigator.serviceWorker.ready.then(()=>true)')
    page.context.set_offline(True)
    page.reload()
    page.click('#topics button')
    assert page.evaluate('document.body.scrollWidth<=innerWidth')
    b.close()
server.should_exit=True
print('OK: mobile, consent, simulated microphone, session, progress, deletion, offline')
