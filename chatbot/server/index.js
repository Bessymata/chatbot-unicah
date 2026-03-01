import "dotenv/config";
import express from "express";
import cors from "cors";
import OpenAI from "openai";
import mysql from "mysql2/promise";

const app = express();
const PORT = 4000;

app.use(cors());
app.use(express.json());

/* 🔎 Verificar que exista la API KEY */
if (!process.env.OPENAI_API_KEY) {
  console.error("❌ Falta OPENAI_API_KEY en el archivo .env");
  process.exit(1);
}

/* 🔹 Conexión a MySQL */
const db = await mysql.createConnection({
  host: "localhost",
  user: "root",
  password: "Holamundo12.", // ← ya agregada
  database: "chatbotDB",
});

console.log("✅ Conectado a MySQL");

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

/* 🔹 Endpoint de prueba */
app.get("/", (req, res) => {
  res.send("Servidor funcionando correctamente 🚀");
});

app.post("/api/chat", async (req, res) => {
  try {
    const { messages } = req.body;

    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({
        error: "Debes enviar un arreglo de mensajes válido.",
      });
    }

    const safeMessages = messages
      .filter(
        (m) =>
          m &&
          typeof m.content === "string" &&
          typeof m.role === "string"
      )
      .slice(-20)
      .map((m) => ({
        role: m.role,
        content: m.content,
      }));

    if (safeMessages.length === 0) {
      return res.status(400).json({
        error: "No hay mensajes válidos para enviar al modelo.",
      });
    }

    const response = await client.responses.create({
      model: process.env.OPENAI_MODEL || "gpt-4o-mini",
      input: [
        {
          role: "system",
          content:
            "Eres un agente amable y claro. Responde en español latino.",
        },
        ...safeMessages,
      ],
    });

    const reply = response.output_text || "Sin respuesta del modelo.";

    // 🔥 Guardar última pregunta del usuario + respuesta
    const lastUserMessage = safeMessages
      .filter((m) => m.role === "user")
      .pop();

    if (lastUserMessage) {
      await db.execute(
        "INSERT INTO messages (user_message, bot_response) VALUES (?, ?)",
        [lastUserMessage.content, reply]
      );
    }

    return res.json({ reply });

  } catch (error) {
    console.error("❌ ERROR REAL:", error);

    return res.status(500).json({
      error: "Error en la llamada a la API.",
    });
  }
});

app.listen(PORT, () => {
  console.log(`✅ Backend corriendo en http://localhost:${PORT}`);
});