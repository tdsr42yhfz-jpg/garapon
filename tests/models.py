"""Verify stored model migration, preview, alignment and drop in a fresh profile."""
import os
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

from playwright.sync_api import sync_playwright


class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


models = ['wood', 'snow', 'premium', 'natural', 'darkwood', 'neo']
with ThreadingHTTPServer(('127.0.0.1', 0), Handler) as server, sync_playwright() as pw:
    threading.Thread(target=server.serve_forever, daemon=True).start()
    browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
    page = browser.new_page(viewport={'width': 820, 'height': 1180}, has_touch=True)
    errors = []
    page.on('pageerror', lambda exc: errors.append(str(exc)))
    js = page.evaluate
    wait = page.wait_for_function
    page.goto(f'http://127.0.0.1:{server.server_port}/')
    wait('!busy')
    assert js('Object.keys(models)') == models
    js("""async()=>{
      await write(s=>{
        const e=active(s)
        e.c.model='obsolete'
        const other=fresh()
        prepareInventory(other)
        other.c.model='premium'
        s.events.push(other)
        const p=e.c.prizes[0]
        p.limited=true;p.initial=4;e.inventory[p.id]=2
        e.counts[p.id]=1
        return s
      })
    }""")
    events = js('state.events')
    events[0]['c']['model'] = 'wood'
    page.reload()
    wait('!busy')
    assert js('state.events') == events

    for model in models:
        page.tap('#gear')
        page.fill('#unlock input', js('config.pin'))
        page.tap('#unlock .primary')
        page.tap('[data-tab="1"]')
        page.tap('#modelPicker summary')
        page.wait_for_selector('.models button')
        assert js("""()=>{
          const a=Array.from(document.querySelectorAll('.models button'),b=>b.getBoundingClientRect())
          return a.length===6 && a.every((r,i)=>r.y===a[i-i%2].y && r.x===a[i%2].x)
        }""")
        page.tap(f'[data-action="model:{model}"]')
        assert js("document.querySelector('.models [aria-pressed=true] svg').dataset.model") == model
        page.tap('#modelPicker [data-action="previewStock"]')
        page.wait_for_selector('#demo[open] .machine')
        assert js("document.querySelector('#demo .machine').dataset.model") == model
        page.tap('#endPreview')
        page.tap('#save')
        wait('!admin.open&&!busy&&!loading')
        page.reload()
        wait('!busy')
        assert js("game.querySelector('.machine').dataset.model") == model
        assert js('active(state).inventory') == events[0]['inventory']
        assert js('active(state).counts') == events[0]['counts']
        for width, height in [(820, 1180), (1180, 820), (390, 844), (844, 390)]:
            page.set_viewport_size({'width': width, 'height': height})
            js('()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true))))')
            assert js("""()=>{
              const s=game.querySelector('.machine'),h=s.querySelector('.handle')
              for(const angle of [0,65,180,240,360]){
                rotate(game,angle)
                const r=h.getBoundingClientRect()
                if(!h.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))return false
              }
              const o=outlets[s.dataset.outlet||s.dataset.model]
              const m=s.getScreenCTM().inverse().multiply(s.parts.port.getScreenCTM())
              if(Math.hypot(m.e-o.x,m.f-o.y)>1)return false
              marbleMotion(s,'#f33')(1.2)
              const end=s.querySelector('.marble').transform.baseVal[0].matrix
              return Math.abs(end.f-o.ground)<.1 && end.e>60 && end.e<191
            }"""), (model, width, height)
        print('PASS', model)
    assert not errors, errors
    browser.close()
    server.shutdown()
