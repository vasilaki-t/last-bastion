import asyncio
import json
import unittest
from contextlib import suppress

from websockets.asyncio.client import connect
from websockets.asyncio.server import serve
from websockets.exceptions import ConnectionClosed, InvalidStatus

from relay import Relay, MAX_SIZE

ORIGIN = "https://vasilaki-t.github.io"


class RelayTest(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        self.relay = Relay(resume_seconds=0.4)
        self.server = await serve(self.relay.handler, "127.0.0.1", 0, origins=[ORIGIN], max_size=MAX_SIZE, close_timeout=0.5)
        self.url = f"ws://127.0.0.1:{self.server.sockets[0].getsockname()[1]}"
        self.task = asyncio.create_task(self.relay.broadcast_loop())
        self.sockets = []

    async def asyncTearDown(self):
        for ws in self.sockets:
            await ws.close()
        self.task.cancel()
        with suppress(asyncio.CancelledError):
            await self.task
        self.server.close()
        await self.server.wait_closed()

    async def dial(self, mode, room="ABC123", **extra):
        ws = await connect(self.url, origin=ORIGIN)
        self.sockets.append(ws)
        await ws.send(json.dumps(dict(t="hello", mode=mode, room=room, **extra)))
        reply = json.loads(await asyncio.wait_for(ws.recv(), 2))
        return ws, reply

    async def peers(self, ws, predicate):
        for _ in range(25):
            msg = json.loads(await asyncio.wait_for(ws.recv(), 2))
            if msg.get("t") == "peers" and predicate(msg["peers"]):
                return msg["peers"]
        self.fail("never received desired snapshot")

    async def list_rooms(self, expedition=False):
        ws = await connect(self.url, origin=ORIGIN)
        self.sockets.append(ws)
        await ws.send(json.dumps({"t":"list","expedition":expedition}))
        return json.loads(await asyncio.wait_for(ws.recv(),2))

    async def test_room_discovery_is_opt_in_mode_specific_and_never_exposes_credentials(self):
        host, h = await self.dial("create", room="OPEN12")
        private, pr = await self.dial("create", room="HIDE12")
        guest, g = await self.dial("join", room="HIDE12")
        await private.send(json.dumps({"t":"state","state":{"lobby":{"expedition":False,"rules":36}}}))
        await guest.send(json.dumps({"t":"state","state":{"lobby":{"expedition":False,"rules":36,"listed":True}}}))
        await self.peers(private,lambda p: g["peer"] in p and p[g["peer"]].get("lobby",{}).get("listed"))
        self.assertEqual((await self.list_rooms())["rooms"],[])
        await host.send(json.dumps({"t":"state","state":{"lobby":{"expedition":False,"rules":36,"listed":True,"bonus":{"str":6}}}}))
        await self.peers(host,lambda p:p[h["peer"]].get("lobby",{}).get("listed"))
        rows=(await self.list_rooms())["rooms"]
        self.assertEqual(rows,[{"code":"OPEN12","players":1,"expedition":False,"rules":36}])
        self.assertNotIn(h["token"],json.dumps(rows));self.assertNotIn(h["peer"],json.dumps(rows))
        self.assertEqual((await self.list_rooms(True))["rooms"],[])
        exp, e = await self.dial("create",room="EXPD12")
        await exp.send(json.dumps({"t":"state","state":{"lobby":{"expedition":True,"rules":36,"listed":True,"plan":{"route":"crystal","difficulty":"normal","contract":"scout"}}}}))
        await self.peers(exp,lambda p:p[e["peer"]].get("lobby",{}).get("listed"))
        self.assertEqual((await self.list_rooms(True))["rooms"],[{"code":"EXPD12","players":1,"expedition":True,"rules":36,"route":"crystal","difficulty":"normal"}])
        await host.send(json.dumps({"t":"state","state":{"lobby":{"expedition":False,"rules":36,"listed":True},"start":{"gid":"active"}}}))
        await self.peers(host,lambda p:p[h["peer"]].get("start"))
        self.assertEqual((await self.list_rooms())["rooms"],[])
        for _ in range(3):
            await self.dial("join",room="EXPD12")
        self.assertEqual((await self.list_rooms(True))["rooms"],[])

    async def test_four_independent_connections_and_room_isolation(self):
        host, h = await self.dial("create")
        self.assertEqual(h["t"], "welcome")
        guests = [await self.dial("join") for _ in range(3)]
        ids = {h["peer"], *(w["peer"] for _, w in guests)}
        x, r = await self.dial("join")
        self.assertEqual(r["code"], "room-full")
        other, o = await self.dial("create", room="ZYX987")
        await host.send(json.dumps({"t":"state","state":{"lobby":{"hero":"warrior"}}}))
        for ws, w in guests:
            await ws.send(json.dumps({"t":"state","state":{"lobby":{"hero":"mage"}}}))
            self.assertEqual(w["lead"], h["peer"])
        for ws in [host,*(x[0] for x in guests)]:
            peers = await self.peers(ws, lambda p: set(p)==ids and all("lobby" in s for s in p.values()))
            self.assertNotIn(o["peer"], peers)
            self.assertNotIn("token", json.dumps(peers))
        peers = await self.peers(other, lambda p: len(p)==1)
        self.assertEqual(set(peers), {o["peer"]})

    async def test_resume_identity_without_leaking_secret_and_rejects_bad_token(self):
        host,h = await self.dial("create")
        guest,g = await self.dial("join")
        await guest.send(json.dumps({"t":"state","state":{"net":{"gid":"g","seq":2,"upTo":4,"cmds":[]}}}))
        await self.peers(host, lambda p: p.get(g["peer"],{}).get("net",{}).get("seq")==2)
        await guest.close()
        await self.peers(host, lambda p: g["peer"] not in p)
        _, bad = await self.dial("resume", peer=g["peer"], token="fake")
        self.assertEqual(bad["code"], "invalid-resume")
        guest2, g2 = await self.dial("resume", peer=g["peer"], token=g["token"])
        self.assertEqual(g2,g)
        p=await self.peers(host, lambda p: g["peer"] in p)
        self.assertEqual(p[g["peer"]]["net"]["seq"], 2)
        await guest2.send(json.dumps({"t":"state","state":{"net":{"gid":"g","seq":3,"upTo":5,"cmds":[]}}}))
        p=await self.peers(host, lambda p: p.get(g["peer"],{}).get("net",{}).get("seq")==3)
        self.assertEqual(p[g["peer"]]["net"]["upTo"],5)

    async def test_expired_members_release_slots_and_host_expiry_closes_room(self):
        host, h = await self.dial("create")
        guest, g = await self.dial("join")
        _, busy = await self.dial("resume", peer=g["peer"], token=g["token"])
        self.assertEqual(busy["code"], "already-connected")
        await guest.close()
        await self.peers(host, lambda p: g["peer"] not in p)
        await asyncio.sleep(0.6)
        _, expired = await self.dial("resume", peer=g["peer"], token=g["token"])
        self.assertEqual(expired["code"], "invalid-resume")
        other, o = await self.dial("join")
        self.assertEqual(o["t"], "welcome")
        await host.close()
        while True:
            m = json.loads(await asyncio.wait_for(other.recv(), 2))
            if m.get("t") == "error":
                break
        self.assertEqual(m["code"], "room-closed")
        _, fresh = await self.dial("create")
        self.assertEqual(fresh["t"], "welcome")

    async def test_no_guest_start_and_match_join_blocked(self):
        host,h = await self.dial("create")
        guest,g = await self.dial("join")
        await host.send(json.dumps({"t":"state","state":{"start":{"gid":"start"}}}))
        await self.peers(guest, lambda p: p.get(h["peer"],{}).get("start",{}).get("gid")=="start")
        _, bad = await self.dial("join")
        self.assertEqual(bad["code"],"match-in-progress")
        await guest.send(json.dumps({"t":"state","state":{"start":{"gid":"spoof"}}}))
        while True:
            m=json.loads(await guest.recv())
            if m.get("t")=="error":break
        self.assertEqual(m["code"],"not-host")

    async def test_rejects_wrong_origin_and_releases_host_room(self):
        with self.assertRaises(InvalidStatus):
            await connect(self.url,origin="https://example.invalid")
        host,h=await self.dial("create")
        guest,g=await self.dial("join")
        await host.send(json.dumps({"t":"leave"}))
        while True:
            m=json.loads(await guest.recv())
            if m.get("t")=="error":break
        self.assertEqual(m["code"],"room-closed")
        other,o=await self.dial("create")
        self.assertEqual(o["t"],"welcome")

    async def test_grace_metadata_and_voluntary_exit_finishes_active_match(self):
        host,h=await self.dial("create")
        guest,g=await self.dial("join")
        self.assertEqual(h["resumeMs"],400)
        await host.send(json.dumps({"t":"state","state":{"start":{"gid":"active","players":[h["peer"],g["peer"]]}}}))
        await self.peers(guest,lambda p: p.get(h["peer"],{}).get("start",{}).get("gid")=="active")
        await guest.close()
        while True:
            m=json.loads(await asyncio.wait_for(host.recv(),2))
            if m.get("t")=="peers" and g["peer"] in m.get("reconnect",{}):
                self.assertGreater(m["reconnect"][g["peer"]],0)
                self.assertLessEqual(m["reconnect"][g["peer"]],400)
                self.assertNotIn("token",json.dumps(m))
                break
        guest2,r=await self.dial("resume",peer=g["peer"],token=g["token"])
        self.assertEqual(r,g)
        await guest2.send(json.dumps({"t":"leave"}))
        while True:
            m=json.loads(await asyncio.wait_for(host.recv(),2))
            if m.get("t")=="error":break
        self.assertEqual(m["code"],"match-player-left")

    async def test_expired_active_guest_ends_match_instead_of_waiting_forever(self):
        host,h=await self.dial("create")
        guest,g=await self.dial("join")
        await host.send(json.dumps({"t":"state","state":{"start":{"gid":"active"}}}))
        await self.peers(guest,lambda p: p.get(h["peer"],{}).get("start",{}).get("gid")=="active")
        await guest.close()
        while True:
            m=json.loads(await asyncio.wait_for(host.recv(),2))
            if m.get("t")=="error":break
        self.assertEqual(m["code"],"match-player-left")
        _,fresh=await self.dial("create")
        self.assertEqual(fresh["t"],"welcome")


if __name__=="__main__":
    unittest.main()
