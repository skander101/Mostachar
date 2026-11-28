const badge = document.getElementById("ai-badge");
const banner = document.getElementById("mock-banner");

const LABELS = {
  mock: "IA : Mock",
  local_connecte: "IA : Local connecté",
  indisponible: "IA : Indisponible",
};

async function refreshStatus() {
  try {
    const response = await fetch("/ai/status");
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const status = await response.json();
    badge.textContent = LABELS[status.status] || LABELS.indisponible;
    badge.className = `badge badge-${status.status}`;
    banner.hidden = status.status !== "mock";
  } catch {
    badge.textContent = LABELS.indisponible;
    badge.className = "badge badge-indisponible";
    banner.hidden = true;
  }
}

document.getElementById("chat-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const output = document.getElementById("answer");
  output.textContent = "Recherche en cours…";
  try {
    const response = await fetch("/ai/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question: document.getElementById("question").value }),
    });
    const data = await response.json();
    output.textContent = data.answer || JSON.stringify(data, null, 2);
  } catch (error) {
    output.textContent = `Erreur : ${error}`;
  }
});

refreshStatus();
setInterval(refreshStatus, 30000);
