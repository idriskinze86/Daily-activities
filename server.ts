import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Initialize GoogleGenAI client with the environment key
  const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      }
    }
  });

  // API endpoint for generating motivational daily summary
  app.post("/api/gemini/summary", async (req, res) => {
    try {
      const { activities, notes } = req.body;

      if (!activities || !Array.isArray(activities)) {
        res.status(400).json({ error: "Invalid activities list provided." });
        return;
      }

      if (activities.length === 0) {
        res.json({
          summary: "No activities scheduled or tracked for today. Tomorrow is a brand new day to establish control over your routine, organize your tasks, and build momentum! Create some activities to get started."
        });
        return;
      }

      const completed = activities.filter((a: any) => a.isCompleted);
      const pending = activities.filter((a: any) => !a.isCompleted);

      const prompt = `Analyze today's routine schedule and generate a highly motivational, empowering daily summary report. Keep it concise, professional, warm, and highly personalized based on the user's completed activities. Avoid clinical or dry developer jargon. Focus on actionable insights, progress, and building discipline.

Here is the data for today's routine:
- TOTAL COMPLETED ACTIVITIES: ${completed.length}
${completed.map((c: any) => `  * [COMPLETED] ${c.title} (${c.category}) at ${c.time}${c.notes ? ` - Note: ${c.notes}` : ""}`).join("\n")}

- TOTAL PENDING/UNFINISHED ACTIVITIES: ${pending.length}
${pending.map((p: any) => `  * [PENDING] ${p.title} (${p.category}) scheduled for ${p.time}${p.notes ? ` - Note: ${p.notes}` : ""}`).join("\n")}

- ADDITIONAL TODAY NOTES: ${notes || "None"}

Please return a beautifully structured Markdown summary report. It must contain:
1. **Discipline Insight**: A brief, warm reflection on their consistency today. Praise them for specific completed tasks (referring to wellness, fitness, or work category focus).
2. **Category Balance**: A tiny assessment of how balanced their categories were (e.g., if they did mostly Fitness, say they did great on active wellness; if they balanced Work and Personal, commend that).
3. **Encouragement for Pending Tasks**: Gently guide them on how to handle the unfinished or pending activities without guilt, prompting an actionable game-plan for tomorrow.
4. **Actionable Micro-Goal**: Provide exactly one tiny, concrete motivational challenge or target for tomorrow based on what they scheduled today.

Write in a highly inspiring and friendly tone. Keep the entire response within 200-250 words so it fits beautifully in a side card.`;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
      });

      res.json({ summary: response.text || "Failed to generate report." });
    } catch (error: any) {
      console.error("Gemini summary error:", error);
      res.status(500).json({ error: error.message || "Internal server error during summary generation." });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
