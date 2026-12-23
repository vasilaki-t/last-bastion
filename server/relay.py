"""Small in-memory WebSocket presence relay for Last Bastion.

It forwards game snapshots, not authoritative combat or global scores.
Run on a trusted server behind HTTPS/WSS; the game origin is allow-listed.
"""
from __future__ import annotations

import argparse
import asyncio
import json
import os
import re
import secrets
import time
from dataclasses import dataclass, field
from typing import Any

from websockets.asyncio.server import ServerConnection, serve
from websockets.exceptions import ConnectionClosed

ROOM_CODE = re.compile(r"^(?:[A-Z0-9]{4}|[A-Z0-9]{6})$")
MAX_SIZE = 64 * 1024
MAX_ROOMS = 128
RESUME_SECONDS = 120
MAX_PLAYERS = 4
MAX_LISTED_ROOMS = 32
ROUTES = {"meadow", "winter", "ash", "swamp", "desert", "sunken", "crystal"}
DIFFICULTIES = {"easy", "normal", "hard", "hell"}
STATE_KEYS = {"lobby", "start", "net"}


def decode(raw: str | bytes) -> dict[str, Any]:
    if not isinstance(raw, str):
        raise ValueError("text-only")
    def bad_constant(_value: str) -> None:
        raise ValueError("non-finite")
    data = json.loads(raw, parse_constant=bad_constant)
    if not isinstance(data, dict):
        raise ValueError("object-required")
    return data


def encode(data: dict[str, Any]) -> str:
    return json.dumps(data, ensure_ascii=False, separators=(",", ":"), allow_nan=False)


@dataclass
class Player:
    id: str
    token: str
    ws: ServerConnection | None = None
    ready: bool = False
    state: dict[str, Any] = field(default_factory=dict)
    seen: float = field(default_factory=time.monotonic)


@dataclass
class Room:
    code: str
    lead: str
    players: dict[str, Player] = field(default_factory=dict)
    dirty: bool = True


class Relay:
    def __init__(self, resume_seconds: float = RESUME_SECONDS):
        self.rooms: dict[str, Room] = {}
        self.resume_seconds = resume_seconds

    async def reject(self, ws: ServerConnection, code: str) -> None:
        await ws.send(encode({"t": "error", "code": code}))
        await ws.close(code=1008, reason=code)

    def listed_rooms(self, expedition: bool) -> list[dict[str, Any]]:
        """Only an explicitly listed host lobby with a free slot is discoverable.
        Never expose peers, resume credentials, hero attributes or game frames."""
        result = []
        for room in self.rooms.values():
            lead = room.players.get(room.lead)
            if lead is None or lead.ws is None or not lead.ready or len(room.players) >= MAX_PLAYERS or lead.state.get("start"):
                continue
            lobby = lead.state.get("lobby")
            if not isinstance(lobby, dict) or lobby.get("listed") is not True or lobby.get("expedition") is not expedition:
                continue
            rules = lobby.get("rules")
            if type(rules) is not int or not 1 <= rules <= 100000000:
                continue
            item: dict[str, Any] = {"code": room.code, "players": len(room.players), "expedition": expedition, "rules": rules}
            if expedition:
                plan = lobby.get("plan")
                if not isinstance(plan, dict) or not isinstance(plan.get("route"), str) or plan.get("route") not in ROUTES or not isinstance(plan.get("difficulty"), str) or plan.get("difficulty") not in DIFFICULTIES:
                    continue
                item["route"], item["difficulty"] = plan["route"], plan["difficulty"]
            result.append(item)
            if len(result) >= MAX_LISTED_ROOMS:
                break
        return result

    async def handler(self, ws: ServerConnection) -> None:
        room: Room | None = None
        player: Player | None = None
        intentional = False
        try:
            hello = decode(await asyncio.wait_for(ws.recv(), timeout=10))
            if hello.get("t") == "list":
                if type(hello.get("expedition")) is not bool:
                    await self.reject(ws, "invalid-list")
                    return
                await ws.send(encode({"t": "rooms", "version": 1, "rooms": self.listed_rooms(hello["expedition"])}))
                await ws.close()
                return
            if hello.get("t") != "hello":
                await self.reject(ws, "hello-required")
                return
            mode, code = hello.get("mode"), hello.get("room")
            if not isinstance(code, str) or not ROOM_CODE.fullmatch(code) or mode not in {"create", "join", "resume"}:
                await self.reject(ws, "invalid-room")
                return
            room = self.rooms.get(code)
            if mode == "create":
                if room is not None:
                    await self.reject(ws, "room-exists")
                    return
                if len(self.rooms) >= MAX_ROOMS:
                    await self.reject(ws, "server-full")
                    return
                player = Player(secrets.token_hex(12), secrets.token_urlsafe(32))
                room = Room(code, player.id, {player.id: player})
                self.rooms[code] = room
            elif room is None:
                await self.reject(ws, "room-not-found")
                return
            elif mode == "join":
                if len(room.players) >= MAX_PLAYERS:
                    await self.reject(ws, "room-full")
                    return
                lead = room.players.get(room.lead)
                if lead is None or lead.ws is None or not lead.ready:
                    await self.reject(ws, "host-offline")
                    return
                if lead.state.get("start"):
                    await self.reject(ws, "match-in-progress")
                    return
                player = Player(secrets.token_hex(12), secrets.token_urlsafe(32))
                room.players[player.id] = player
            else:
                pid, token = hello.get("peer"), hello.get("token")
                if not isinstance(pid, str) or not isinstance(token, str) or not pid.isascii() or not token.isascii() or len(pid)>48 or len(token)>96:
                    await self.reject(ws, "invalid-resume")
                    return
                player = room.players.get(pid)
                if player is None or not secrets.compare_digest(player.token, token):
                    player = None
                    await self.reject(ws, "invalid-resume")
                    return
                if player.ws is not None:
                    player = None
                    await self.reject(ws, "already-connected")
                    return
                if time.monotonic() - player.seen > self.resume_seconds:
                    player = None
                    await self.reject(ws, "resume-expired")
                    return
            # Reserve identity before the first await, so concurrent resume attempts cannot both win.
            # Until welcome is sent, this socket is excluded from every snapshot.
            player.ws = ws
            player.ready = False
            await ws.send(encode({"t": "welcome", "peer": player.id, "token": player.token, "lead": room.lead, "resumeMs": round(self.resume_seconds*1000)}))
            player.ready = True
            player.seen = time.monotonic()
            room.dirty = True
            credits, last = 120.0, time.monotonic()
            async for raw in ws:
                now = time.monotonic()
                credits = min(120.0, credits + (now - last) * 120)
                last = now
                if credits < 1:
                    await self.reject(ws, "rate-limit")
                    return
                credits -= 1
                packet = decode(raw)
                if packet.get("t") == "leave":
                    intentional = True
                    break
                state = packet.get("state")
                if packet.get("t") != "state" or not isinstance(state, dict):
                    await self.reject(ws, "invalid-state")
                    return
                if not set(state).issubset(STATE_KEYS) or any(not isinstance(v, dict) for v in state.values()):
                    await self.reject(ws, "invalid-state")
                    return
                if player.id != room.lead and "start" in state:
                    await self.reject(ws, "not-host")
                    return
                # Enforce byte bound even when JSON encoding differs from the received frame.
                if len(encode(state).encode("utf-8")) > MAX_SIZE - 128:
                    await self.reject(ws, "state-too-large")
                    return
                player.state = state
                player.seen = now
                room.dirty = True
        except (ConnectionClosed, asyncio.TimeoutError):
            pass
        except (ValueError, TypeError, RecursionError):
            try:
                await self.reject(ws, "invalid-json")
            except ConnectionClosed:
                pass
        finally:
            if room is not None and player is not None and player.ws is ws:
                greeted = player.ready
                player.ws = None
                player.ready = False
                player.seen = time.monotonic()
                room.dirty = True
                if intentional or (not greeted and mode in {"create", "join"}):
                    room.players.pop(player.id, None)
                    if player.id == room.lead:
                        await self.close_room(room)
                    elif room.players.get(room.lead) and room.players[room.lead].state.get("start"):
                        # A voluntary departure ends a lockstep match rather than
                        # leaving every remaining player waiting indefinitely.
                        await self.close_room(room, "match-player-left")

    async def close_room(self, room: Room, reason: str = "room-closed") -> None:
        if self.rooms.get(room.code) is not room:
            return
        del self.rooms[room.code]
        async def notify(player: Player) -> None:
            if player.ws is not None:
                try:
                    await self.reject(player.ws, reason)
                except ConnectionClosed:
                    pass
        await asyncio.gather(*(notify(p) for p in room.players.values()), return_exceptions=True)

    async def broadcast_room(self, room: Room, now: float) -> None:
        if self.rooms.get(room.code) is not room:
            return
        if any(pid == room.lead and p.ws is None and now - p.seen > self.resume_seconds
               for pid, p in room.players.items()):
            await self.close_room(room)
            return
        for pid, player in tuple(room.players.items()):
            if player.ws is None and now - player.seen > self.resume_seconds:
                if room.players.get(room.lead) and room.players[room.lead].state.get("start"):
                    await self.close_room(room, "match-player-left")
                    return
                del room.players[pid]
                room.dirty = True
        if not room.dirty:
            return
        room.dirty = False
        active = [(p.id, p.ws, p.state) for p in room.players.values() if p.ws is not None and p.ready]
        # Only public player IDs and remaining grace, never resume credentials.
        reconnect = {pid: max(0, round((self.resume_seconds-(now-p.seen))*1000))
                     for pid,p in room.players.items() if p.ws is None}
        message = encode({"t": "peers", "peers": {pid: state for pid, _, state in active},
                          "reconnect": reconnect})

        async def send(ws: ServerConnection) -> None:
            try:
                await asyncio.wait_for(ws.send(message), 1)
            except (ConnectionClosed, asyncio.TimeoutError):
                try:
                    await ws.close(code=1013, reason="slow-connection")
                except ConnectionClosed:
                    pass

        await asyncio.gather(*(send(ws) for _, ws, _ in active if ws is not None), return_exceptions=True)

    async def broadcast_loop(self) -> None:
        # Slow clients in one room must not delay every other room.
        tasks: dict[str, asyncio.Task[None]] = {}
        try:
            while True:
                await asyncio.sleep(0.035)
                now = time.monotonic()
                for code, task in tuple(tasks.items()):
                    if task.done():
                        await asyncio.gather(task, return_exceptions=True)
                        del tasks[code]
                for room in tuple(self.rooms.values()):
                    if room.code not in tasks:
                        tasks[room.code] = asyncio.create_task(self.broadcast_room(room, now))
        finally:
            for task in tasks.values():
                task.cancel()
            await asyncio.gather(*tasks.values(), return_exceptions=True)

async def run(host: str, port: int, origins: list[str]) -> None:
    relay = Relay()
    async with serve(relay.handler, host, port, origins=origins, max_size=MAX_SIZE,
                     ping_interval=10, ping_timeout=10, close_timeout=2, max_queue=32):
        print(f"Last Bastion relay listening on {host}:{port}", flush=True)
        await relay.broadcast_loop()


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--host", default=os.getenv("RELAY_HOST", "127.0.0.1"))
    parser.add_argument("--port", type=int, default=int(os.getenv("RELAY_PORT", "8765")))
    parser.add_argument("--origins", default=os.getenv("RELAY_ORIGINS", "https://vasilaki-t.github.io"))
    args = parser.parse_args()
    asyncio.run(run(args.host, args.port, [s.strip() for s in args.origins.split(",") if s.strip()]))


if __name__ == "__main__":
    main()
