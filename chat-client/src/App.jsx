import { useEffect, useRef, useState } from "react";
import "./App.css";

export default function App() {
  const [username, setUsername] = useState("");
  const [joined, setJoined] = useState(false);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [status, setStatus] = useState("disconnected");

  const wsRef = useRef(null);
  const bottomRef = useRef(null);

  const connect = () => {
    const name = username.trim();
    if (!name) return;

    const ws = new WebSocket(`ws://localhost:8000/ws/${encodeURIComponent(name)}`);
    wsRef.current = ws;

    ws.onopen = () => {
      setStatus("connected");
      setJoined(true);
    };

    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      setMessages((prev) => [...prev, data]);
    };

    ws.onclose = () => {
      setStatus("disconnected");
      setJoined(false);
    };

    ws.onerror = () => setStatus("error");
  };

  const sendMessage = (e) => {
    e.preventDefault();
    const text = input.trim();
    if (!text || wsRef.current?.readyState !== WebSocket.OPEN) return;
    wsRef.current.send(JSON.stringify({ text }));
    setInput("");
  };

  const disconnect = () => {
    wsRef.current?.close();
    wsRef.current = null;
    setMessages([]);
  };

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  if (!joined) {
    return (
      <div className="login">
        <h2>Вход в чат</h2>
        <input
          placeholder="Введите имя пользователя"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && connect()}
        />
        <button onClick={connect}>Подключиться</button>
        {status === "error" && <p className="error">Ошибка подключения</p>}
      </div>
    );
  }

  return (
    <div className="chat">
      <header>
        <span>Вы: <b>{username}</b></span>
        <span className={`dot ${status}`}>{status}</span>
        <button onClick={disconnect}>Выйти</button>
      </header>

      <div className="messages">
        {messages.map((m, i) => (
          <div
            key={i}
            className={m.type === "system" ? "msg system" : "msg user"}
          >
            {m.type === "system" ? (
              <em>{m.text}</em>
            ) : (
              <>
                <b>{m.username}</b>{" "}
                <span className="time">[{m.timestamp}]</span>
                <div>{m.text}</div>
              </>
            )}
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      <form onSubmit={sendMessage} className="input-row">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Сообщение..."
        />
        <button type="submit">Отправить</button>
      </form>
    </div>
  );
}