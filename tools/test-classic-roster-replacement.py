"""Local-only: three real browser clients, leave a ready roster and rejoin as new identity."""
from contextlib import suppress
from pathlib import Path
from queue import Queue
from threading import Thread
import asyncio
import json
import os
import sys

from playwright.sync_api import sync_playwright
from websockets.asyncio.server import serve

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "server"))
from relay import Relay, MAX_SIZE  # noqa: E402


def relay_url(grace):
    q = Queue()

    async def run():
        relay = Relay(resume_seconds=grace)
        async with serve(relay.handler, "127.0.0.1", 0, origins=["null", None], max_size=MAX_SIZE, close_timeout=1) as s:
            q.put(s.sockets[0].getsockname()[1])
            await relay.broadcast_loop()

    Thread(target=lambda: asyncio.run(run()), daemon=True).start()
    return f"ws://127.0.0.1:{q.get(timeout=10)}"


INIT = """
localStorage.setItem('lb_tut','1');
window.__testRelayWires=[];window.__testWelcomeIds=[];
const NativeWebSocket=window.WebSocket;
window.WebSocket=class extends NativeWebSocket{
  constructor(...args){
    super(...args);
    if(String(args[0]).startsWith('ws://127.0.0.1:')){
      window.__testRelayWires.push(this);
      this.addEventListener('message',e=>{try{
        const m=JSON.parse(e.data);
        if(m.t==='welcome')window.__testWelcomeIds.push(m.peer);
      }catch{}});
    }
  }
};
"""


def drop(pg, ctx):
    # Close transport rather than lobby Leave; no external network or real credentials.
    pg.evaluate("()=>window.__testRelayWires.filter(w=>w.readyState===WebSocket.OPEN).at(-1).close(4005,'test-disconnect')")
    ctx.set_offline(True)


def start_lobby(browser, url, cached_guest=None):
    sizes = [(1280, 800), (320, 568), (844, 390)]
    contexts = [browser.new_context(viewport={"width": w, "height": h}, locale=("ru-RU" if i == 0 else "en-US")) for i, (w, h) in enumerate(sizes)]
    pages = [ctx.new_page() for ctx in contexts]
    errors = []
    for index,pg in enumerate(pages):
        pg.on("pageerror", lambda e: errors.append(str(e)))
        pg.add_init_script(INIT)
        pg.set_default_timeout(20000)
        pg.goto((Path(cached_guest).resolve() if cached_guest and index==2 else ROOT / "docs/index.html").as_uri())
        pg.locator("#coopBtn").click()
        pg.locator("#relayOptions summary").click()
        pg.locator("#relayUrl").fill(url)

    host, guest, third = pages
    host.locator("#roomNew").click()
    host.wait_for_function("()=>!document.querySelector('#roomShow').hidden")
    code = host.locator("#roomTxt").inner_text()
    for pg in [guest, third]:
        pg.locator("#roomCode").fill(code)
        pg.locator("#roomJoin").click()
        pg.wait_for_function("()=>!document.querySelector('#roomShow').hidden")
    for pg in pages:
        pg.wait_for_function("()=>document.querySelector('#coopList').children.length===3")
        assert pg.locator("#coopMsg").get_attribute("role") == "status"
        assert pg.locator("#coopMsg").get_attribute("aria-atomic") == "true"
    for pg, hero in zip(pages, ["warrior", "mage", "niva"]):
        pg.locator("#coopHero").select_option(hero)
        pg.locator("#coopReady").click()
    host.wait_for_function("()=>!document.querySelector('#coopStart').disabled")
    return contexts, pages, errors


def assert_reserved(host, guest):
    host.wait_for_function("()=>document.querySelector('#coopMsg').textContent.includes('Старт приостановлен')")
    guest.wait_for_function("()=>document.querySelector('#coopMsg').textContent.includes('Start paused')")
    for pg in [host, guest]:
        assert pg.locator("#coopStart").is_disabled()
        assert pg.evaluate("()=>!__g()&&!document.querySelector('#coopOv').hidden")
        assert pg.locator("#coopList > div").count() == 2


def assert_started(pages, count):
    for pg in pages:
        pg.wait_for_function(f"()=>__g()?.playerCount==={count}&&!!__net()")
        assert not pg.evaluate("()=>__net().desync")



def case(browser,baseline=False):
    url=relay_url(12)
    contexts,pages,errors=start_lobby(browser,url)
    host,guest,third=pages
    old=third.evaluate("()=>window.__testWelcomeIds[0]")
    host.wait_for_timeout(1500)
    # Voluntary Leave is terminal and immediately releases membership, not reservation.
    third.locator("#roomLeave").click()
    for p in (host,guest):
        p.wait_for_function("()=>document.querySelector('#coopList').children.length===2")
    if baseline:
        host.wait_for_function("()=>__g()?.playerCount===2",timeout=2500)
        print("BASELINE REPRO: ready 3→2 departure starts old countdown within 2.5s",flush=True)
    else:
        # The surviving players retain readiness; only auto-start deadline changes.
        host.wait_for_timeout(1600)
        assert not host.evaluate("()=>__g()"),"old countdown reused after departure"
        code=host.locator("#roomTxt").inner_text()
        third.locator("#roomCode").fill(code)
        third.locator("#roomJoin").click()
        third.wait_for_function("()=>window.__testWelcomeIds.length>=2")
        new=third.evaluate("()=>window.__testWelcomeIds.at(-1)")
        assert new!=old
        for p in pages:
            p.wait_for_function("()=>document.querySelector('#coopList').children.length===3")
        assert host.locator("#coopStart").is_disabled()
        third.locator("#coopReady").click()
        host.wait_for_function("()=>!document.querySelector('#coopStart').disabled")
        host.wait_for_timeout(1900)
        assert not host.evaluate("()=>__g()"),"stale countdown reused"
        assert_started(pages,3)
        ids=host.evaluate("()=>__net().start.players")
        assert len(set(ids))==3 and new in ids and old not in ids
        print("FIX: fresh countdown after departure, replacement new ID must ready, fresh >1.9s countdown, real 3 player match",flush=True)
        for p in pages:
            if p.locator("#storyOv").is_visible():p.locator("#stSkip").click()
        host.locator("#wave").click()
        for p in pages:p.wait_for_function("()=>__g().wave>=1&&__g().tick>160",timeout=30000)
        hashes=[dict(p.evaluate("()=>Array.from(__net().hashes.entries())")) for p in pages]
        common=set(hashes[0])&set(hashes[1])&set(hashes[2])
        assert common and all(len({h[k] for h in hashes})==1 for k in common),hashes
        print("all 3 lockstep hashes agree at",sorted(common),flush=True)
    assert not errors,errors
    for ctx in contexts:ctx.close()
if __name__=='__main__':
    import sys
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM','/tmp/chromium'),args=['--no-sandbox','--disable-webgl','--disable-gpu','--disable-dev-shm-usage'])
        case(browser,'--baseline' in sys.argv)
        browser.close()
