import { useMemo, useState } from "react";
import "./App.css";

type Role = "user" | "assistant";

type ChatMessage = {
  role: Role;
  content: string;
};

type ChatResponse = {
  reply?: string;
  error?: string;
};

export default function App() {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "assistant",
      content: "Hola Soy tu chatbot. ¿Qué quieres preguntar?",
    },
  ]);

  const [text, setText] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);

  const canSend = useMemo(
    () => text.trim().length > 0 && !loading,
    [text, loading]
  );

  const send = async () => {
    if (!canSend) return;

    const userMsg: ChatMessage = {
      role: "user",
      content: text.trim(),
    };

    const updatedMessages = [...messages, userMsg];

    setMessages(updatedMessages);
    setText("");
    setLoading(true);

    try {
      const response = await fetch(
        "http://localhost:4000/api/chat", // 🔥 CORRECCIÓN IMPORTANTE
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            messages: updatedMessages,
          }),
        }
      );

      const data: ChatResponse = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Error en la llamada de API");
      }

      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: data.reply ?? "Sin respuesta del modelo.",
        },
      ]);
    } catch (error: any) {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: `❌ ${error.message || "Error inesperado"}`,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page">
      <div className="card">
        <header className="header">
          <div>
            <h1>ChatBot UNICAH</h1>
            <p>Clase: Negocios Web</p>
          </div>
          <span className={`pill ${loading ? "pill-on" : ""}`}>
            {loading ? "Pensando..." : "Listo"}
          </span>
        </header>

        <div className="chat">
          {messages.map((msg, index) => (
            <div
              key={index}
              className={`bubble ${
                msg.role === "user" ? "user" : "bot"
              }`}
            >
              {msg.content}
            </div>
          ))}
        </div>

        <footer className="footer">
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Escribe tu mensaje…"
            onKeyDown={(e) => {
              if (e.key === "Enter") send();
            }}
          />

          <button onClick={send} disabled={!canSend}>
            Enviar
          </button>
        </footer>
      </div>
    </div>
  );
}