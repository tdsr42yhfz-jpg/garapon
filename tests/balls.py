"""Run in an isolated Playwright profile. No production URLs or data."""
import os
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

from playwright.sync_api import sync_playwright


class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


with ThreadingHTTPServer(('127.0.0.1', 0), Handler) as server, sync_playwright() as pw:
    threading.Thread(target=server.serve_forever, daemon=True).start()
    if os.getenv('WEBKIT_PATH'):
        browser = pw.webkit.launch(executable_path=os.environ['WEBKIT_PATH'])
    else:
        browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
    page = browser.new_page(viewport={'width': 820, 'height': 1180}, has_touch=True, is_mobile=True)
    errors = []
    page.on('pageerror', lambda exc: errors.append(str(exc)))
    page.on('dialog', lambda d: d.accept())
    js, wait, tap = page.evaluate, page.wait_for_function, page.tap
    page.goto(f'http://127.0.0.1:{server.server_port}/')
    wait('!busy')

    def setup():
        tap('#gear')
        page.fill('#unlock input', js('config.pin'))
        tap('#unlock .primary')
        tap('[data-tab="1"]')
        tap('#ballPicker summary')

    def save():
        tap('#save')
        wait('!admin.open&&!busy&&!loading')
        page.reload()
        wait('!busy')

    def business_data():
        return js("""async()=>{
          const e=active(state)
          return [e.inventory,e.counts,e.total,e.c.prizes.map(p=>[p.id,p.rate,p.balls,p.initial]),await getRows(e.id)]
        }""")

    js("""async()=>{
      await write(s=>{
        const e=active(s)
        delete e.c.ballFinish
        e.c.duration=1
        e.c.delay=1
        for(const p of e.c.prizes){
          if(p.miss)continue
          p.limited=true;p.initial=8;e.inventory[p.id]=8
        }
        return s
      })
      await commitDraw();await acknowledge();apply()
    }""")
    assert js('!checkConfig(active(state).c)')
    before = business_data()
    assert js('ballSurface(config)') == 'normal'
    # Old single-finish events must keep that appearance on untouched grades.
    js("async()=>{await write(s=>{active(s).c.ballFinish='metal';return s});apply()}")
    setup()
    def finishes(selector):
        return page.locator(selector+' .ball').evaluate_all('items=>items.map(el=>el.dataset.finish)')
    assert finishes('.ballGrades') == ['metal']*5
    assert js("!checkConfig(ev.c)")
    assert js("!!checkConfig({...ev.c,prizes:ev.c.prizes.map(p=>({...p,ballFinish:'bad'}))})")
    for i in range(12):
        tap(f'[data-action="swatch:{i}"]')
        assert js('ev.c.prizes[0].color') == js(f'ballPresets[{i}][1]')
    tap('[data-action="swatch:0"]')
    tap('[data-action="ballGrade:old1"]')
    page.fill('#ballHex', '#badxy')
    assert page.is_disabled('#save') and page.is_visible('#hexHint')
    page.fill('#ballHex', '12aB3c')
    assert js('ev.c.prizes[1].color') == '#12ab3c' and page.is_enabled('#save')
    tap('[data-action="ballGrade:old2"]')
    page.fill('#ballColor', '#7c1530')
    assert page.input_value('#ballHex') == '#7C1530'
    tap('[data-action="finish:dimple"]')
    assert finishes('.ballGrades') == ['metal','metal','dimple','metal','metal']
    tap('[data-action="ballGrade:old4"]')
    tap('[data-action="finish:normal"]')
    expected = ['metal','metal','dimple','metal','normal']
    assert finishes('.ballGrades') == expected
    tap('[data-action="ballGrade:old2"]')
    assert page.get_attribute('[data-action="finish:dimple"]','aria-pressed') == 'true'
    assert page.input_value('#ballHex') == '#7C1530'
    tap('#ballPicker .ballDemo')
    page.wait_for_selector('#demo[open] .prize .ball[data-finish=metal]')
    assert js("document.querySelectorAll('#demo .prize .ball')[2].style.getPropertyValue('--ball')") == '#7c1530'
    assert finishes('#demo .prizes') == expected
    tap('#endPreview')
    save()
    assert finishes('#game .prizes') == expected and business_data() == before
    assert js('config.prizes.map(p=>p.color).slice(0,3)') == ['#ffc31a', '#12ab3c', '#7c1530']
    first = js('state.active')
    print('PASS presets, HEX, picker, preview, reload and unchanged history/stock')
    setup()
    tap('[data-action="finish:dimple"]')
    tap('#cancel')
    wait('!admin.open')
    assert finishes('#game .prizes') == expected
    setup()
    page.locator('#eventChoice').evaluate("el=>el.closest('details').open=true")
    tap('[data-action="duplicate"]')
    wait('draft.active!==state.active&&!loading')
    tap('#ballPicker summary')
    tap('[data-action="finish:dimple"]')
    tap('[data-action="swatch:8"]')
    save()
    assert finishes('#game .prizes') == ['dimple']+expected[1:] and js('config.prizes[0].color') == '#ff6baf'
    assert js("state.events[0].c.ballFinish==='metal'&&state.events[0].c.prizes[0].color==='#ffc31a'")
    print('PASS cancel, duplicate and event-specific colours')
    for index, m in [(0, 'dimple'), (0, 'metal'), (2, 'dimple'), (4, 'normal')]:
        if m == 'metal':
            setup()
            page.locator('#eventChoice').evaluate("el=>el.closest('details').open=true")
            page.select_option('#eventChoice', first)
            wait('draft.active!==state.active&&!loading')
            save()
            assert business_data() == before
        assert finishes('#game .prizes')[index] == m
        # Pin the test ticket to the first entry in the grade's interval.
        js('''i=>{
          const ticketNo=distribution(active(state)).list.slice(0,i).reduce((n,p)=>n+p.weight,0)
          ticket=()=>ticketNo
        }''', index)
        previous = business_data()
        tap('#game .start')
        js('draw();draw()')
        page.wait_for_selector('#game .marble[visibility=visible]')
        assert page.get_attribute('#game .marble', 'data-finish') == m
        if m != 'normal':
            assert page.get_attribute('#game .marble image', 'href') == f'ball-{m}.png'
        page.wait_for_selector(f'#result .ball[data-finish={m}]')
        won = js('state.pending.p')
        assert js("document.querySelector('#result .ball').style.getPropertyValue('--ball')") == won['color']
        assert won['id'] == f'old{index}'
        if m != 'normal':
            assert js("document.querySelector('#game .marble circle[fill]').getAttribute('fill')") == won['color']
        assert js("Math.abs(game.querySelector('.marble').transform.baseVal[0].matrix.f-outlets.walnut.ground)<.01")
        page.reload()
        page.wait_for_selector(f'#result .ball[data-finish={m}]')
        assert js('state.pending.p') == won
        wait("result.querySelector('p').classList.contains('ready')")
        tap('#result')
        wait('!busy')
        after = business_data()
        assert after[2] == previous[2] + 1 and len(after[4]) == len(previous[4]) + 1
        assert after[0][won['id']] == previous[0][won['id']] - 1
        assert after[3] == previous[3]
        print('PASS', m, 'flight, tray, award, pending restore and exactly one draw')
    setup()
    tap('[data-tab="0"]')
    js("stepGrade(document.querySelector('[data-pid=old2]'),-1)")
    tap('[data-tab="1"]')
    tap('#ballPicker summary')
    assert finishes('.ballGrades') == ['metal','dimple','metal','metal','normal']
    assert js("ev.c.prizes[1].id==='old2' && ev.c.prizes[1].color==='#7c1530'")
    save()
    assert finishes('#game .prizes') == ['metal','dimple','metal','metal','normal']
    print('PASS finishes and colours follow grade IDs after sorting')
    assert not errors, errors
    browser.close()
    server.shutdown()
