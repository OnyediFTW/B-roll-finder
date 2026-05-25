require("dotenv").config();

const path = require("path");
const express = require("express");

const app = express();
const PORT = 3000;

app.use(express.json({ limit: "2mb" }));

app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});

app.post("/analyze", async (req, res) => {
  try {
    const { script } = req.body;

    if (!script || typeof script !== "string") {
      return res.status(400).json({ error: "Please provide a script." });
    }

    if (!process.env.ANTHROPIC_API_KEY) {
      return res.status(500).json({ error: "Missing ANTHROPIC_API_KEY in .env." });
    }

    const prompt = `You are a b-roll expert for video creators. Analyze this script and break it into 3-6 meaningful segments. For each segment provide 3 specific search keywords for finding b-roll footage.

Return ONLY valid JSON, no other text:
{
  "segments": [
    {
      "text": "short quote from the script (max 80 chars)",
      "theme": "2-4 word theme label",
      "keywords": ["keyword1", "keyword2", "keyword3"]
    }
  ]
}

Script:
${script}`;

    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "x-api-key": process.env.ANTHROPIC_API_KEY,
        "anthropic-version": "2023-06-01",
        "content-type": "application/json"
      },
      body: JSON.stringify({
        model: "claude-sonnet-4-5",
        max_tokens: 1000,
        temperature: 0.3,
        messages: [
          {
            role: "user",
            content: prompt
          }
        ]
      })
    });

    const data = await response.json();

    if (!response.ok) {
      console.error("Claude API error:", data);
      return res.status(response.status).json({
        error: data?.error?.message || "Claude API request failed."
      });
    }

    const textBlock = data.content?.find((block) => block.type === "text");
    const rawText = textBlock?.text?.replace(/```json|```/g, "").trim();

    if (!rawText) {
      return res.status(500).json({ error: "Claude returned an empty response." });
    }

    let parsed;
    try {
      const cleaned = rawText.replace(/```json|```/g, "").trim();
      parsed = JSON.parse(rawText);
    } catch (parseError) {
      console.error("Invalid JSON from Claude:", rawText);
      return res.status(500).json({
        error: "Claude returned invalid JSON. Try again with a clearer script."
      });
    }

    if (!Array.isArray(parsed.segments)) {
      return res.status(500).json({ error: "Claude response did not include segments." });
    }

    res.json(parsed);
  } catch (error) {
    console.error("/analyze error:", error);
    res.status(500).json({ error: "Failed to analyze script." });
  }
});

app.post("/search", async (req, res) => {
  try {
    const { keyword } = req.body;

    if (!keyword || typeof keyword !== "string") {
      return res.status(400).json({ error: "Please provide a keyword." });
    }

    if (!process.env.PEXELS_API_KEY) {
      return res.status(500).json({ error: "Missing PEXELS_API_KEY in .env." });
    }

    const url = new URL("https://api.pexels.com/videos/search");
    url.searchParams.set("query", keyword);
    url.searchParams.set("per_page", "5");
    url.searchParams.set("orientation", "landscape");

    const response = await fetch(url, {
      headers: {
        Authorization: process.env.PEXELS_API_KEY
      }
    });

    const data = await response.json();

    if (!response.ok) {
      console.error("Pexels API error:", data);
      return res.status(response.status).json({
        error: data?.error || "Pexels API request failed."
      });
    }

    const videos = (data.videos || []).slice(0, 5).map((video) => ({
      thumbnail: video.image,
      title: keyword,
      url: video.url,
      duration: video.duration
    }));

    res.json({ videos });
  } catch (error) {
    console.error("/search error:", error);
    res.status(500).json({ error: "Failed to search Pexels videos." });
  }
});

app.listen(PORT, () => {
  console.log(`B-Roll Finder running at http://localhost:${PORT}`);
});
