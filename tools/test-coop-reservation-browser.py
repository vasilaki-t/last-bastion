"""Local-only regression: real three-browser reservation blocks launch until resume or expiry."""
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


def resume_case(browser):
    contexts, pages, errors = start_lobby(browser, relay_url(14))
    host, guest, third = pages
    old_id = third.evaluate("()=>window.__testWelcomeIds[0]")
    drop(third, contexts[2])
    assert_reserved(host, guest)
    host.wait_for_timeout(3800)  # More than the normal 3-second automatic start.
    assert_reserved(host, guest)
    contexts[2].set_offline(False)
    third.wait_for_function("()=>window.__testWelcomeIds.length>=2", timeout=14000)
    assert third.evaluate("()=>window.__testWelcomeIds.at(-1)") == old_id
    assert_started(pages, 3)
    ids = host.evaluate("()=>__net().start.players")
    assert len(set(ids)) == 3 and old_id in ids
    for pg in pages:
        if pg.locator("#storyOv").is_visible():
            pg.locator("#stSkip").click()
    host.locator("#wave").click()
    for pg in pages:
        pg.wait_for_function("()=>__g().wave>=1&&__g().tick>160", timeout=30000)
    hashes = [dict(pg.evaluate("()=>Array.from(__net().hashes.entries())")) for pg in pages]
    common = set(hashes[0]) & set(hashes[1]) & set(hashes[2])
    assert common and all(len({h[k] for h in hashes}) == 1 for k in common), hashes
    drop(third, contexts[2])
    for pg in [host, guest]:
        pg.wait_for_function("()=>!document.querySelector('#netWait').hidden")
        assert pg.evaluate("()=>{const r=document.querySelector('#netWait').getBoundingClientRect();return r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight}")
        assert pg.locator("#netLeave").is_visible()
    assert not errors, errors
    print("resume: actual 1280 RU + 320 EN + 844 EN, reserved >3s launch paused; same ID, all 3 launched, matching hashes, wait panel inside viewport", flush=True)
    for ctx in contexts:
        ctx.close()


def expiry_case(browser):
    contexts, pages, errors = start_lobby(browser, relay_url(6))
    host, guest, third = pages
    drop(third, contexts[2])
    assert_reserved(host, guest)
    host.wait_for_timeout(3200)
    assert_reserved(host, guest)
    assert_started([host, guest], 2)
    assert len(set(host.evaluate("()=>__net().start.players"))) == 2
    host.wait_for_timeout(1100)
    for pg in [host, guest]:
        assert pg.evaluate("()=>__g()?.playerCount===2&&!__net().desync")
        assert pg.locator("#coopOv").is_hidden()
        assert pg.locator("#netWait").is_hidden()
    assert not errors, errors
    print("expiry: blocked during reservation, then fresh two-player launch, no stale disconnected player", flush=True)
    for ctx in contexts:
        ctx.close()


def chapter_result_case(browser):
    contexts, pages, errors = start_lobby(browser, relay_url(20))
    host, guest, third = pages
    assert_started(pages, 3)
    # Inject a deterministic win at a common future lockstep tick. This isolates
    # real result-screen/network behavior without a many-minute chapter battle.
    tick = max(pg.evaluate("()=>__g().tick") for pg in pages) + 35
    for pg in pages:
        pg.evaluate('''tick=>{const g=__g(),step=g.step.bind(g);g.step=()=>{
          if(g.tick>=tick){g.state='won';g.events.push({t:'gameOver',won:true,wave:g.lastWave});return;}step();
        };}''', tick)
        if pg.locator("#storyOv").is_visible():
            pg.locator("#stSkip").click()
    for pg in pages:
        pg.wait_for_function("()=>__g().state==='won'&&!document.querySelector('#end').hidden", timeout=40000)
    # A co-op win records that party size only, not a solo hero-card victory.
    for pg, hero in zip(pages, ["warrior","mage","niva"]):
        record = pg.evaluate("()=>JSON.parse(localStorage.getItem('lb_records_scoped_v2'))")
        assert record[f"{hero}|v4-normal|p3c"]["won"] is True
        assert f"{hero}|v4-normal|c" not in record
        assert f"{hero}|v4-normal|p1c" not in record
        assert not pg.locator(f"#heroes [data-rec={hero}]").evaluate("e=>e.classList.contains('won')")
    # The actual classic group result retains party size in the battle journal.
    for pg,hero in zip(pages,["warrior","mage","niva"]):
        row=pg.evaluate("()=>JSON.parse(localStorage.getItem('lb_history_v1')).runs[0]")
        assert row["mode"]=="coop" and row["partySize"]==3 and row["hero"]==hero
    real_row=host.evaluate("()=>JSON.parse(localStorage.getItem('lb_history_v1')).runs[0]")
    old = host.evaluate("()=>__net().start.gid")
    host.wait_for_function("()=>!document.querySelector('#nextMap').disabled")
    drop(third, contexts[2])
    host.wait_for_function("()=>document.querySelector('#nextMap').disabled&&document.querySelector('#nextMap').textContent.includes('Старт приостановлен')")
    guest.wait_for_function("()=>document.querySelector('#nextMap').textContent.includes('Start paused')")
    # The handler itself must also reject a stale or synthetic button click.
    host.evaluate("()=>document.querySelector('#nextMap').onclick()")
    assert host.evaluate("()=>__net().start.gid") == old
    contexts[2].set_offline(False)
    third.wait_for_function("()=>window.__testWelcomeIds.length>=2", timeout=17000)
    host.wait_for_function("()=>!document.querySelector('#nextMap').disabled")
    host.locator("#nextMap").click()
    for pg in pages:
        pg.wait_for_function("old=>__g().chapter.id===2&&__net().start.gid!==old", arg=old, timeout=20000)
        assert not pg.evaluate("()=>__net().desync")
    assert not errors, errors
    print("chapter result: reservation blocks advance, then all three begin chapter 2 after reconnect", flush=True)
    # Reopen the actual saved journal in a separate browser. Seed historical
    # comparison fixtures alongside the real recorded three-player result.
    ctx=browser.new_context(viewport={"width":320,"height":568},locale="en-US")
    pg=ctx.new_page()
    old_row={k:v for k,v in real_row.items() if k!="partySize"}
    old_row.update(id="legacy-unknown",wave=49)
    two=dict(real_row,id="known-two",partySize=2,wave=27)
    four=dict(real_row,id="known-four",partySize=4,wave=45)
    history=json.dumps({"version":1,"runs":[real_row,old_row,two,four]})
    pg.add_init_script(INIT+"localStorage.setItem('lb_history_v1',"+json.dumps(history)+");")
    pg.goto((ROOT/"docs/index.html").as_uri())
    pg.locator("#journalBtn").click()
    pg.locator("#journalBest").click()
    pg.locator("#journalMode").select_option("coop")
    pg.locator("#journalDiff").select_option("v4-normal")
    for size,score in [("2",27),("3",real_row["wave"]),("4",45),("legacy",49)]:
        pg.locator("#journalTeam").select_option(size)
        assert pg.locator("#journalRows .journalRow").count()==1
        assert str(score) in pg.locator("#journalRows .journalScore").first.text_content()
        if size=="legacy":assert "Size not recorded" in pg.locator("#journalRows").text_content()
    ctx.close()
    print("classic journal: real three-player result and 2/4/unknown-size fixtures rank separately",flush=True)
    for ctx in contexts:
        ctx.close()


def solo_record_case(browser):
    ctx=browser.new_context(viewport={"width":1280,"height":800},locale="en-US")
    pg=ctx.new_page()
    pg.add_init_script(INIT+'''localStorage.setItem('lb_records_v1',JSON.stringify({'warrior|v4-normal|c':{wave:49,level:9,kills:123,won:false,at:1800000000000}}));''')
    pg.goto((ROOT/"docs/index.html").as_uri())
    badge=pg.locator("#heroes [data-rec=warrior]")
    assert "Previous mixed-mode record" in badge.text_content()
    assert not badge.evaluate("e=>e.classList.contains('won')")
    pg.locator("#heroes [data-h=warrior]").click()
    pg.wait_for_function("()=>!!__g()&&!__net()")
    pg.evaluate('''()=>{const g=__g();g.step=()=>{g.state='won';g.events.push({t:'gameOver',won:true,wave:g.lastWave});};}''')
    if pg.locator("#storyOv").is_visible():pg.locator("#stSkip").click()
    pg.wait_for_function("()=>__g().state==='won'&&!document.querySelector('#end').hidden")
    records=pg.evaluate("()=>({...JSON.parse(localStorage.getItem('lb_records_v1')),...JSON.parse(localStorage.getItem('lb_records_scoped_v2'))})")
    assert records['warrior|v4-normal|c']['wave']==49
    assert records['warrior|v4-normal|p1c']['won']
    assert not any('|p3' in key for key in records)
    assert "Solo victory" in badge.text_content() and "Previous mixed-mode record" in badge.text_content()
    print("solo record: new solo win and legacy mixed record remain separately visible",flush=True)
    ctx.close()


def fresh_lobby_result_case(browser,cached_guest=None):
    contexts,pages,errors=start_lobby(browser,relay_url(20),cached_guest)
    host,guest,third=pages
    assert_started(pages,3)
    # A deterministic result event fixture; no claim of a played full battle.
    tick=max(pg.evaluate("()=>__g().tick") for pg in pages)+35
    for pg in pages:
        pg.evaluate('''tick=>{const g=__g(),step=g.step.bind(g);g.step=()=>{if(g.tick>=tick){g.state='won';g.events.push({t:'gameOver',won:true,wave:g.lastWave});return;}step();};}''',tick)
        if pg.locator("#storyOv").is_visible():pg.locator("#stSkip").click()
    for pg in pages:
        pg.wait_for_function("()=>__g().state==='won'&&!document.querySelector('#end').hidden",timeout=40000)
    old=host.evaluate("()=>__net().start.gid")
    host.locator("#again").click();host.locator("#coopBtn").click();host.locator("#coopReady").click()
    host.wait_for_function("()=>document.querySelector('#coopStart').disabled&&document.querySelector('#coopMsg').textContent.includes('предыдущем матче')")
    host.evaluate("()=>document.querySelector('#coopStart').onclick()")
    assert host.evaluate("()=>!__g()&&!__net()")
    # One guest returns and explicitly consents; third stays on result.
    guest.locator("#again").focus();guest.locator("#again").press("Enter");guest.locator("#coopBtn").click();guest.locator("#coopReady").click()
    host.wait_for_timeout(3600)
    assert host.locator("#coopStart").is_disabled()
    assert host.evaluate("()=>!__g()&&!__net()")
    assert third.evaluate("()=>__net().start.gid")==old
    third.locator("#again").focus();third.locator("#again").press("Enter");third.locator("#coopBtn").click()
    host.wait_for_function("()=>document.querySelector('#coopStart').disabled&&!document.querySelector('#coopMsg').textContent.includes('предыдущем матче')")
    assert host.evaluate("()=>!__g()")
    third.locator("#coopReady").click()
    for pg in pages:
        pg.wait_for_function("old=>__g()?.playerCount===3&&__net().start.gid!==old",arg=old,timeout=20000)
        assert not pg.evaluate("()=>__net().desync")
    ids=[pg.evaluate("()=>__net().start.gid") for pg in pages]
    assert len(set(ids))==1 and ids[0]!=old
    assert not errors,errors
    print("fresh match: every prior member returned/re-ready; identical new gid, no stale consent"+(" (cached old guest)" if cached_guest else ""),flush=True)
    for ctx in contexts:ctx.close()


with sync_playwright() as p:
    browser = p.chromium.launch(
        executable_path=os.environ.get("CHROMIUM", "/tmp/chromium"),
        args=["--no-sandbox", "--disable-webgl", "--disable-gpu", "--disable-dev-shm-usage"],
    )
    try:
        if not os.environ.get('COOP_RESULT_ONLY'):
            resume_case(browser)
            expiry_case(browser)
        chapter_result_case(browser)
        fresh_lobby_result_case(browser)
        if os.environ.get('COOP_CACHED_HTML'):fresh_lobby_result_case(browser,os.environ['COOP_CACHED_HTML'])
        solo_record_case(browser)
    finally:
        browser.close()
