from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from datetime import datetime
from typing import Dict

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


class ConnectionManager:
    """Хранит активные соединения: username -> WebSocket"""

    def __init__(self):
        self.active_connections: Dict[str, WebSocket] = {}

    async def connect(self, username: str, websocket: WebSocket):
        await websocket.accept()
        self.active_connections[username] = websocket

    def disconnect(self, username: str):
        self.active_connections.pop(username, None)

    async def send_personal(self, message: dict, websocket: WebSocket):
        await websocket.send_json(message)

    async def broadcast(self, message: dict):
        """Рассылка всем активным клиентам"""
        dead = []
        for username, connection in self.active_connections.items():
            try:
                await connection.send_json(message)
            except Exception:
                dead.append(username)
        for username in dead:
            self.disconnect(username)


manager = ConnectionManager()


def make_message(msg_type: str, text: str, username: str = "system") -> dict:
    return {
        "type": msg_type,
        "username": username,
        "text": text,
        "timestamp": datetime.now().strftime("%H:%M:%S"),
    }


@app.websocket("/ws/{username}")
async def websocket_endpoint(websocket: WebSocket, username: str):
    await manager.connect(username, websocket)

    await manager.broadcast(
        make_message("system", f"Пользователь {username} подключился к чату")
    )

    try:
        while True:
            data = await websocket.receive_json()
            text = (data.get("text") or "").strip()
            if not text:
                continue
            await manager.broadcast(
                make_message("message", text, username)
            )
    except WebSocketDisconnect:
        manager.disconnect(username)
        await manager.broadcast(
            make_message("system", f"Пользователь {username} покинул чат")
        )