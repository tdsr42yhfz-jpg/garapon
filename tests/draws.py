"""Run from the repository root with Python, Playwright and Chromium."""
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
    page = browser.new_page(viewport={"width":820, "height":1180}, has_touch=True)
    page.set_default_timeout(300000)
    page.goto(f'http://127.0.0.1:{server.server_port}/')
    page.wait_for_function('!busy')
    stats = page.evaluate("""async()=>{
        await write(s=>{
            const e=active(s)
            s.general.animate=false
            e.c.sound=false
            for(const p of e.c.prizes){
                p.limited=true
                p.initial=20
                e.inventory[p.id]=20
            }
            return s
        })
        apply()
        const el=game.querySelector('.start'),results=[]
        const delay=ms=>new Promise(r=>setTimeout(r,ms))
        const wait=async fn=>{
            for(let i=0;i<500;i++){
                if(fn())return
                await delay(10)
            }
            throw Error('timeout '+results.length)
        }
        for(let i=0;i<100;i++){
            el.click();el.click();draw();draw()
            await wait(()=>state.pending?.until)
            result.click()
            if(!busy||result.hidden||active(state).total!==i+1)throw Error('duplicate or timer')
            results.push(state.pending.p.id)
            await delay(Math.max(0,state.pending.until-Date.now())+5)
            if(result.hidden)throw Error('premature dismissal')
            result.click();result.click()
            await wait(()=>!busy)
            if(!result.hidden)throw Error('result')
        }
        const e=active(state),rows=await getRows(e.id)
        if(e.seq!==100||rows.length!==100||!rows.every((r,i)=>r.id===results[i]))throw Error('history')
        if(!el.disabled||stopped(e)!=='抽選終了')throw Error('stock')
        return e.counts
    }""")
    assert len(stats)==5 and all(value==20 for value in stats.values()), stats
    page.reload()
    page.wait_for_function('!busy')
    assert page.evaluate("""async()=>{
        const e=active(state)
        return e.total===100&&(await getRows(e.id)).length===100&&!state.pending&&
            e.c.prizes.every(p=>!p.enabled||remaining(e,p)===0&&e.counts[p.id]===20)
    }""")
    print('PASS 100 draws, repeated input, 2s lockout, order, counts and zero stock after reload', stats)
    browser.close()
    server.shutdown()
