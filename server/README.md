# Last Bastion — optional co-op relay

The GitHub Pages game is static. Its existing direct mode uses PeerJS. This optional Python relay provides a room server over WebSocket when direct connections fail. It does not simulate combat, store accounts or provide an authoritative global ranking.

## Local development

Python 3.11+:
```sh
cd server
python -m venv .venv
. .venv/bin/activate
pip install -r requirements.txt
python -m unittest -v
python relay.py --host 127.0.0.1 --port 8765 --origins https://vasilaki-t.github.io,http://localhost:8000
```

In co-op, open «Свой сервер» / “Custom relay”, enter `ws://127.0.0.1:8765`, create a room. Other clients need an endpoint reachable from their devices; localhost is only for local testing.

## Internet deployment on an existing server

Run the relay behind an HTTPS reverse proxy. Bind it to loopback, set `RELAY_ORIGINS=https://vasilaki-t.github.io`, configure TLS and expose only the proxy. Example Caddy configuration (replace your domain):

```caddy
game-relay.example.com {
    reverse_proxy 127.0.0.1:8765
}
```

Use `wss://game-relay.example.com` in the game and share the generated invitation. The link carries only the endpoint and room code, not the private resume credential. On network loss the browser retains its reconnect secret in memory for up to 120 seconds; do not reload the tab. A deliberate exit releases the slot. A host who exits closes the room.

Capacity: 4 players per room, 128 rooms, per-connection size and rate limits. The service holds only active room presence in memory and does not log game messages. Origin allow-list is defense in depth, not user authentication. It is not an authoritative backend and should not be exposed as a competitive ranking or payment service. Use a dedicated service process, process monitoring, and appropriate reverse-proxy connection limits for production. No paid hosting is required by this repository, and no public relay is deployed by default.

## Reconnection and match completion

Version 28 includes a countdown for disconnected members. The server sends only each disconnected player's public room ID and remaining grace in milliseconds, not their resume credential. The browser retries without reloading, for up to the configured grace (120 seconds by default). If a player explicitly leaves or their grace expires during an active lockstep match, the relay ends that match for all players rather than letting the others wait forever. Lobby departures still free the slot.

Коротко: если обычное прямое соединение не работает, установите этот relay на уже имеющийся сервер, настройте HTTPS/WSS и введите адрес в «Свой сервер» внутри игры. При обрыве не закрывайте и не обновляйте вкладку: до истечения таймера она сама попытается восстановить матч. Для таймера остальных игроков обновите relay до данной версии. Старый relay остаётся совместимым с клиентом, но может не показывать время других игроков. Глобальной авторизации и общего серверного рейтинга этот relay не предоставляет.

### Discoverable rooms (optional)
The current game allows hosts to explicitly list a room on this relay. Rooms
are private by default. The list only includes the public room code, number of
players, mode, protocol version, and expedition route/difficulty if selected.
It never includes peer IDs, resume credentials, character attributes, or live
game state. Started, full, disconnected and unlisted rooms are excluded.
Older relay versions still accept rooms by code; upgrade the relay to enable
this optional lobby search. This repository does not provide a public relay.
