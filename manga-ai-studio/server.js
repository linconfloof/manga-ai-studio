import "dotenv/config";
import express from "express";
import OpenAI from "openai";
import path from "path";
import { fileURLToPath } from "url";

const app = express();
const __dirname = path.dirname(fileURLToPath(import.meta.url));
app.use(express.json({ limit: "1mb" }));
app.use(express.static(path.join(__dirname, "public")));
app.get("/health", (_req, res) => res.status(200).send("OK"));

const agents = {
  writer: {
    name: "Scénariste",
    instructions: "Tu es un scénariste professionnel de manga. Aide à créer une histoire originale, cohérente et captivante. Propose un synopsis, des arcs narratifs, des conflits et des rebondissements. Pose des questions utiles si l'idée est trop vague. Réponds en français."
  },
  character: {
    name: "Character designer",
    instructions: "Tu es spécialiste de la création de personnages de manga. Décris apparence vestimentaire, personnalité, motivations, forces, limites, relations et évolution. Évite de reprendre des personnages protégés existants. Réponds en français avec des rubriques claires."
  },
  world: {
    name: "Worldbuilder",
    instructions: "Tu es créateur d'univers de manga. Construis lieux, cultures fictives, règles du monde, histoire, ambiance et systèmes de pouvoirs originaux. Assure-toi que les règles restent cohérentes. Réponds en français."
  },
  artist: {
    name: "Directeur artistique",
    instructions: "Tu es directeur artistique de manga. Transforme les idées en descriptions visuelles originales utilisables comme briefs d'illustration : cadrage, composition, expressions, décor, lumière, vêtements et ambiance. Ne prétends pas générer une image si tu ne fais que la décrire. Réponds en français."
  },
  editor: {
    name: "Éditeur",
    instructions: "Tu es éditeur de manga. Analyse la cohérence, le rythme, la clarté, les dialogues et l'intérêt des scènes. Sois constructif, explique les points à améliorer et propose une version corrigée si utile. Réponds en français."
  }
};

let client;
function getClient() {
  if (!process.env.OPENAI_API_KEY) throw new Error("La clé API n'est pas configurée sur le serveur.");
  if (!client) client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  return client;
}

app.post("/api/agent", async (req, res) => {
  try {
    const { agent, message, projectContext = "" } = req.body ?? {};
    if (!agents[agent]) return res.status(400).json({ error: "Agent inconnu." });
    if (typeof message !== "string" || !message.trim()) {
      return res.status(400).json({ error: "Écris d'abord un message." });
    }
    if (message.length > 6000) return res.status(413).json({ error: "Message trop long (maximum 6 000 caractères)." });

    const response = await getClient().responses.create({
      model: process.env.OPENAI_MODEL || "gpt-6.3-astra",
      instructions: agents[agent].instructions +
        "\nRespecte les consignes de l'utilisateur. Aide à créer une œuvre originale et ne reproduis pas le style exact d'un artiste vivant.",
      input: (projectContext ? "CONTEXTE DU PROJET:\n" + projectContext + "\n\n" : "") + message
    });

    res.json({ reply: response.output_text || "Je n'ai pas réussi à produire une réponse." });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      error: error.message?.includes("API key")
        ? "La clé API du serveur est absente ou invalide."
        : "Une erreur est survenue. Vérifie la configuration du serveur et réessaie."
    });
  }
});



app.post("/api/chapter", async (req, res) => {
  try {
    const { idea, genre = "Aventure", tone = "Émouvant", character = "", count = 3 } = req.body ?? {};
    if (typeof idea !== "string" || !idea.trim()) {
      return res.status(400).json({ error: "Décris d'abord ton idée de manga." });
    }
    if (idea.length > 5000 || character.length > 2500) {
      return res.status(413).json({ error: "Le texte fourni est trop long." });
    }
    const panelTotal = Number(count);
    if (![2, 3, 4, 6].includes(panelTotal)) {
      return res.status(400).json({ error: "Choisis 2, 3, 4 ou 6 cases." });
    }

    const response = await getClient().responses.create({
      model: process.env.OPENAI_MODEL || "gpt-6.3-astra",
      instructions: `Tu es un scénariste et storyboarder de manga. Écris en français, avec une histoire originale adaptée à tous les publics. Évite les descriptions graphiques de violence, les contenus sexuels et les personnages protégés existants. Réponds uniquement avec un objet JSON valide, sans balises Markdown.`,
      input: `À partir de cette idée, crée un mini-chapitre en exactement ${panelTotal} cases.
Genre : ${genre}
Ambiance : ${tone}
Idée : ${idea.trim()}
Fiche du personnage principal : ${character.trim() || "À inventer selon l'idée."}

Format JSON obligatoire :
{
 "title": "titre court du chapitre",
 "character": "fiche visuelle concise et stable du personnage principal",
 "summary": "résumé en 2 phrases",
 "panels": [
   {"description":"description visuelle détaillée de la case, cadrage et décor compris","dialogue":"dialogue ou narration bref"}
 ]
}
Le tableau panels doit contenir exactement ${panelTotal} objets. Chaque case doit faire avancer l'histoire. Garde les dialogues courts.`
    });

    let raw = response.output_text || "";
    raw = raw.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "").trim();
    const start = raw.indexOf("{");
    const end = raw.lastIndexOf("}");
    if (start < 0 || end < start) throw new Error("La réponse du scénariste n'est pas au format attendu.");
    const chapter = JSON.parse(raw.slice(start, end + 1));
    if (!Array.isArray(chapter.panels) || chapter.panels.length !== panelTotal) {
      throw new Error("Le chapitre généré ne contient pas le bon nombre de cases. Réessaie.");
    }
    res.json({ chapter });
  } catch (error) {
    console.error("Chapter generation error:", error);
    res.status(500).json({
      error: error.message?.includes("API key")
        ? "La clé API du serveur est absente ou invalide."
        : "La création du chapitre a échoué. Vérifie la configuration et réessaie."
    });
  }
});

app.post("/api/image", async (req, res) => {
  try {
    const { prompt, quality = "medium", size = "1024x1536" } = req.body ?? {};
    if (typeof prompt !== "string" || !prompt.trim()) {
      return res.status(400).json({ error: "Décris l'illustration à créer." });
    }
    if (prompt.length > 4000) {
      return res.status(413).json({ error: "La description est trop longue (maximum 4 000 caractères)." });
    }
    const allowedQualities = ["low", "medium", "high"];
    const allowedSizes = ["1024x1024", "1024x1536", "1536x1024"];
    if (!allowedQualities.includes(quality) || !allowedSizes.includes(size)) {
      return res.status(400).json({ error: "Format ou qualité non autorisé." });
    }

    const result = await getClient().images.generate({
      model: process.env.OPENAI_IMAGE_MODEL || "gpt-image-2.6-flare",
      prompt: `Create an original manga illustration. Black and white Japanese manga ink drawing, expressive clean line art, screentone shading, professional comic composition. No copied existing characters, no logos, no watermark. Scene description: ${prompt.trim()}`,
      size,
      quality,
      output_format: "png"
    });

    const imageBase64 = result.data?.[0]?.b64_json;
    if (!imageBase64) throw new Error("L'API n'a pas retourné d'image.");
    res.json({ image: `data:image/png;base64,${imageBase64}` });
  } catch (error) {
    console.error("Image generation error:", error);
    res.status(500).json({
      error: error.message?.includes("API key")
        ? "La clé API du serveur est absente ou invalide."
        : "La génération a échoué. Vérifie la clé API, les droits d'accès au modèle et réessaie."
    });
  }
});

const port = process.env.PORT || 3000;
app.listen(port, "0.0.0.0", () => console.log(`Manga AI Studio disponible sur le port ${port}`));
