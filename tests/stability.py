"""Isolated diagnostics, frame budget and 12-hour simulated idle/resume tests."""
import os
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

from playwright.sync_api import sync_playwright


class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


with ThreadingHTTPServer(('127.0.0.1', 0), Handler) as server, sync_playwright() as pw:
    threading.Thread(target=server.serve_forever, daemon=True).start()
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"))
    page = browser.new_page(viewport={"width": 820, "height": 1180}, has_touch=True, color_scheme="dark")
    errors = []
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    page.set_default_timeout(15000)
    page.add_init_script("""void function(){
        const raf=window.requestAnimationFrame
        window.sampleCalls=0
        window.requestAnimationFrame=fn=>{
            if(fn.name==='sample')sampleCalls++
            return raf.call(window,fn)
        }
    }()""")
    page.goto(f"http://127.0.0.1:{server.server_port}/")
    page.wait_for_function("!busy && !!navigator.serviceWorker.controller")
    js = page.evaluate
    assert js("!fpsMonitor.enabled && sampleCalls===0 && fpsMeter.hidden")
    page.tap("#gear")
    page.fill("#unlock input", js("config.pin"))
    page.tap("#unlock .primary")
    page.wait_for_selector(".stockLine")
    assert js("""()=>{
        document.documentElement.dataset.mode='light'
        setBusy(true)
        const solid=[admin,panel,document.querySelector('#gradeList')].every(el=>{
            const style=getComputedStyle(el)
            return style.opacity==='1'&&style.backgroundColor==='rgb(255, 255, 255)'
        })
        setBusy(false)
        return solid
    }""")
    page.tap('[data-tab="2"]')
    page.locator("summary", has_text="動作診断").click()
    page.tap("#fpsSwitch")
    page.wait_for_function("fpsValue.value.includes('FPS') && sampleCalls>1")
    print("On", js("fpsValue.value"))
    js("window.dispatchEvent(new Event('pagehide'))")
    assert js("fpsMeter.hidden")
    js("window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}))")
    page.wait_for_function("!fpsMeter.hidden && fpsValue.value.includes('ms')")
    page.tap("#fpsSwitch")
    calls = js("sampleCalls")
    page.wait_for_timeout(900)
    assert calls == js("sampleCalls") and js("!fpsMonitor.enabled && fpsMeter.hidden && !dirty")
    print("Off, no new samples")
    page.reload()
    page.wait_for_function("!busy")
    assert js("!fpsMonitor.enabled && sampleCalls===0")
    assert js("""()=>{
        const s=game.querySelector('.machine')
        for(let i=0;i<4;i++)motionStep(s,36)
        if(!s.economy)return false
        for(let i=0;i<18;i++)motionStep(s,16.67)
        return !s.economy
    }""")

    # Advance wall time between sessions. This is not a battery or heat test.
    page.clock.install()
    page.reload()
    page.wait_for_function("!busy")
    js("config.test=true;config.animate=false;config.sound=false")
    before = js("JSON.stringify(state)")
    start = js("Date.now()")
    for i in range(24):
        page.clock.fast_forward(30*60*1000)
        js("game.querySelector('.start').click();result.click()")
        assert js("busy&&!result.hidden")
        page.clock.fast_forward(2100)
        assert js("!result.hidden")
        js("result.click()")
        assert js("!busy&&result.hidden&&document.querySelectorAll('#game .rig').length===1")
    assert js("Date.now()") - start >= 12*3600000
    assert js("JSON.stringify(state)") == before
    assert js("async()=>!(await getRows(state.active)).length")
    assert not errors, errors
    print("PASS 12 simulated hours, 24 test results, no extra history")
    browser.close()
