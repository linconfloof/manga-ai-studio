const agentInfo = {
  writer: ["Scénariste IA", "Ton scénariste personnel.", "Construis une histoire originale, développe tes idées et prépare les grands arcs de ton manga."],
  character: ["Personnages IA", "Crée des personnages inoubliables.", "Imagine leurs personnalités, leurs objectifs, leurs relations et leur évolution."],
  world: ["Univers IA", "Bâtis un monde qui te ressemble.", "Définis les lieux, les cultures, les règles et les mystères de ton univers."],
  artist: ["Direction artistique IA", "Donne une identité visuelle à ton manga.", "Prépare des descriptions de scènes, de cadrages, de décors et d'ambiances."],
  editor: ["Éditeur IA", "Améliore ton œuvre.", "Vérifie la cohérence, le rythme, les dialogues et la qualité de ton scénario."]
};

let currentAgent = "writer";
const messages = document.querySelector("#messages");
const input = document.querySelector("#userInput");
const form = document.querySelector("#chatForm");
const sendButton = document.querySelector("#sendButton");

function addMessage(text, who) {
  const row = document.createElement("div");
  row.className = `message ${who}`;
  const avatar = document.createElement("div");
  avatar.className = "avatar";
  avatar.textContent = who === "user" ? "✦" : "漫";
  const bubble = document.createElement("div");
  bubble.className = "bubble";
  bubble.textContent = text;
  row.append(avatar, bubble);
  messages.append(row);
  messages.scrollTop = messages.scrollHeight;
}

document.querySelectorAll(".nav").forEach(button => {
  button.addEventListener("click", () => {
    currentAgent = button.dataset.agent;
    document.querySelectorAll(".nav").forEach(item => item.classList.toggle("active", item === button));
    const [name, title, description] = agentInfo[currentAgent];
    document.querySelector("#chatAgentName").textContent = name;
    document.querySelector("#agentTitle").textContent = title;
    document.querySelector("#agentDescription").textContent = description;
    messages.innerHTML = "";
    addMessage(`Bonjour ! Je suis ton ${name.toLowerCase()}. Comment puis-je t'aider sur ton manga ?`, "assistant");
  });
});

document.querySelectorAll(".suggestion").forEach(button => {
  button.addEventListener("click", () => {
    input.value = button.textContent;
    input.focus();
  });
});

form.addEventListener("submit", async event => {
  event.preventDefault();
  const message = input.value.trim();
  if (!message) return;
  addMessage(message, "user");
  input.value = "";
  sendButton.disabled = true;
  addMessage("Je réfléchis à ton idée…", "assistant");
  const waiting = messages.lastElementChild;

  try {
    const projectName = document.querySelector("#projectName").value.trim();
    const response = await fetch("/api/agent", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        agent: currentAgent,
        message,
        projectContext: projectName ? `Nom du projet : ${projectName}` : ""
      })
    });
    const data = await response.json();
    waiting.remove();
    if (!response.ok) throw new Error(data.error || "Erreur du serveur.");
    addMessage(data.reply, "assistant");
  } catch (error) {
    waiting.remove();
    addMessage(`Impossible de contacter l'agent : ${error.message}\nVérifie que le serveur est lancé et que la clé API est configurée.`, "assistant");
  } finally {
    sendButton.disabled = false;
    input.focus();
  }
});

document.querySelector("#saveProject").addEventListener("click", () => {
  const project = {
    name: document.querySelector("#projectName").value.trim(),
    savedAt: new Date().toISOString()
  };
  localStorage.setItem("manga-ai-project", JSON.stringify(project));
  alert("Nom du projet sauvegardé sur cet appareil !");
});

const saved = localStorage.getItem("manga-ai-project");
if (saved) {
  try { document.querySelector("#projectName").value = JSON.parse(saved).name || ""; } catch {}
}

document.querySelector("#clearChat").addEventListener("click", () => {
  messages.innerHTML = "";
  addMessage("Nouvelle discussion ! Présente-moi ton idée.", "assistant");
});


const imageForm = document.querySelector("#imageForm");
imageForm.addEventListener("submit", async event => {
  event.preventDefault();
  const prompt = document.querySelector("#imagePrompt").value.trim();
  const status = document.querySelector("#imageStatus");
  const button = document.querySelector("#generateImage");
  const resultBox = document.querySelector("#imageResult");
  if (!prompt) return;

  button.disabled = true;
  button.textContent = "Création en cours…";
  status.textContent = "Le dessinateur IA prépare ton illustration. Cela peut prendre un moment.";
  resultBox.hidden = true;

  try {
    const response = await fetch("/api/image", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        prompt,
        size: document.querySelector("#imageSize").value,
        quality: document.querySelector("#imageQuality").value
      })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Erreur de génération.");

    const image = document.querySelector("#generatedImage");
    const download = document.querySelector("#downloadImage");
    image.src = data.image;
    download.href = data.image;
    resultBox.hidden = false;
    status.textContent = "Illustration terminée !";
  } catch (error) {
    status.textContent = `Impossible de générer l'image : ${error.message}`;
  } finally {
    button.disabled = false;
    button.textContent = "✦ Générer l'illustration";
  }
});


// Atelier de planches : cases, dialogues, génération d'illustrations et sauvegarde locale.
const comicPanels = document.querySelector("#comicPanels");
const comicTitle = document.querySelector("#comicTitle");
const characterGuide = document.querySelector("#characterGuide");
const panelCount = document.querySelector("#panelCount");

function makePanel(index) {
  const article = document.createElement("article");
  article.className = "comic-panel";
  article.innerHTML = `
    <div class="panel-number">CASE ${index + 1}</div>
    <textarea class="panel-description" rows="3" maxlength="1500" placeholder="Décris ce que l'on voit dans cette case..."></textarea>
    <div class="panel-art-placeholder">ILLUSTRATION À GÉNÉRER</div>
    <label class="dialogue-label">DIALOGUE / NARRATION</label>
    <textarea class="panel-dialogue" rows="2" maxlength="500" placeholder="Écris le texte de la bulle..."></textarea>
    <button type="button" class="generate-panel">✦ Illustrer cette case</button>
    <div class="panel-status" aria-live="polite"></div>`;
  return article;
}

function buildPanelLayout(count) {
  comicPanels.innerHTML = "";
  for (let i = 0; i < count; i++) comicPanels.append(makePanel(i));
  bindPanelButtons();
  saveComic();
}

function bindPanelButtons() {
  comicPanels.querySelectorAll(".generate-panel").forEach(button => {
    button.addEventListener("click", async () => {
      const panel = button.closest(".comic-panel");
      const description = panel.querySelector(".panel-description").value.trim();
      const dialogue = panel.querySelector(".panel-dialogue").value.trim();
      const guide = characterGuide.value.trim();
      const status = panel.querySelector(".panel-status");
      if (!description) {
        status.textContent = "Ajoute d'abord une description de la scène.";
        return;
      }
      button.disabled = true;
      button.textContent = "Création...";
      status.textContent = "Génération de la case en cours...";
      try {
        const fullPrompt = [
          "Illustration d'une case de manga en noir et blanc, encrage professionnel, trames, composition de bande dessinée.",
          "Personnage récurrent — respecter cette fiche visuelle : " + (guide || "aucune fiche fournie"),
          "Scène et cadrage : " + description,
          "Ne pas dessiner de texte, de lettres, de bulles ou de filigrane dans l'image ; les dialogues seront ajoutés séparément."
        ].join("\n\n");
        const response = await fetch("/api/image", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ prompt: fullPrompt, size: "1536x1024", quality: "medium" })
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Génération impossible.");
        let art = panel.querySelector(".panel-art");
        if (!art) {
          art = document.createElement("img");
          art.className = "panel-art";
          art.alt = "Illustration de la case";
          panel.querySelector(".panel-art-placeholder").replaceWith(art);
        }
        art.src = data.image;
        status.textContent = "Case illustrée.";
        saveComic();
      } catch (error) {
        status.textContent = error.message;
      } finally {
        button.disabled = false;
        button.textContent = "✦ Réillustrer cette case";
      }
    });
  });

  comicPanels.querySelectorAll("textarea").forEach(area => {
    area.addEventListener("input", saveComic);
  });
}

function saveComic() {
  const data = {
    title: comicTitle.value,
    character: characterGuide.value,
    count: panelCount.value,
    panels: [...comicPanels.querySelectorAll(".comic-panel")].map(panel => ({
      description: panel.querySelector(".panel-description")?.value || "",
      dialogue: panel.querySelector(".panel-dialogue")?.value || "",
      image: panel.querySelector(".panel-art")?.src || ""
    }))
  };
  try { localStorage.setItem("manga-ai-comic", JSON.stringify(data)); } catch {
    // Les images volumineuses peuvent dépasser la capacité du stockage local.
  }
  document.querySelector("#comicPageTitle").textContent = (data.title || "MON MANGA — CHAPITRE 1").toUpperCase();
}

document.querySelector("#buildPanels").addEventListener("click", () => {
  buildPanelLayout(Number(panelCount.value));
});

[comicTitle, characterGuide].forEach(el => el.addEventListener("input", saveComic));
document.querySelector("#exportComic").addEventListener("click", () => {
  saveComic();
  window.print();
});

try {
  const savedComic = JSON.parse(localStorage.getItem("manga-ai-comic") || "null");
  if (savedComic) {
    comicTitle.value = savedComic.title || "";
    characterGuide.value = savedComic.character || "";
    panelCount.value = savedComic.count || "3";
    buildPanelLayout(Number(panelCount.value));
    (savedComic.panels || []).forEach((item, index) => {
      const panel = comicPanels.children[index];
      if (!panel) return;
      panel.querySelector(".panel-description").value = item.description || "";
      panel.querySelector(".panel-dialogue").value = item.dialogue || "";
      if (item.image) {
        const img = document.createElement("img");
        img.className = "panel-art";
        img.alt = "Illustration de la case";
        img.src = item.image;
        panel.querySelector(".panel-art-placeholder").replaceWith(img);
      }
    });
  } else {
    buildPanelLayout(3);
  }
} catch {
  buildPanelLayout(3);
}


// Manga Creator Pro : transforme une idée en storyboard modifiable.
const chapterForm = document.querySelector("#chapterForm");
chapterForm.addEventListener("submit", async event => {
  event.preventDefault();
  const button = document.querySelector("#createChapter");
  const status = document.querySelector("#chapterStatus");
  const idea = document.querySelector("#chapterIdea").value.trim();
  if (!idea) return;

  button.disabled = true;
  button.textContent = "Création du scénario...";
  status.textContent = "Le scénariste construit ton chapitre. Patiente quelques instants…";

  try {
    const response = await fetch("/api/chapter", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        idea,
        genre: document.querySelector("#chapterGenre").value,
        tone: document.querySelector("#chapterTone").value,
        count: Number(document.querySelector("#chapterPanelCount").value),
        character: characterGuide.value.trim()
      })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Génération impossible.");
    const chapter = data.chapter;

    comicTitle.value = chapter.title || "Nouveau chapitre";
    characterGuide.value = chapter.character || characterGuide.value;
    panelCount.value = String(chapter.panels.length);
    buildPanelLayout(chapter.panels.length);

    chapter.panels.forEach((item, index) => {
      const panel = comicPanels.children[index];
      panel.querySelector(".panel-description").value = item.description || "";
      panel.querySelector(".panel-dialogue").value = item.dialogue || "";
    });
    saveComic();
    status.textContent = `Chapitre « ${chapter.title} » créé ! ${chapter.summary || ""} Tu peux modifier chaque case et générer ses illustrations une par une.`;
    document.querySelector("#comicStudio").scrollIntoView({ behavior: "smooth", block: "start" });
  } catch (error) {
    status.textContent = `Erreur : ${error.message}`;
  } finally {
    button.disabled = false;
    button.textContent = "✦ Générer le chapitre";
  }
});
