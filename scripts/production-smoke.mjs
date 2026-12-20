const baseUrl = process.env.BASE_URL ?? "https://tozato-ai-core.vercel.app";
const timeoutMs = 50_000;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function request(url, options = {}) {
  return fetch(url, {
    ...options,
    signal: AbortSignal.timeout(timeoutMs),
  });
}

async function checkHome() {
  let lastError;
  for (let attempt = 1; attempt <= 12; attempt += 1) {
    try {
      const response = await request(baseUrl);
      if (response.ok) {
        const html = await response.text();
        if (!html.includes("<html")) throw new Error("A página não retornou HTML válido.");
        console.log(`PASS página principal: HTTP ${response.status}`);
        return;
      }
      lastError = new Error(`Página principal retornou HTTP ${response.status}`);
    } catch (error) {
      lastError = error;
    }
    await sleep(10_000);
  }
  throw lastError ?? new Error("Página principal indisponível.");
}

async function checkChatApi() {
  const message =
    "Em 8 de dezembro de 2026, quantos anos completos terá o município de Mauá, emancipado em 8 de dezembro de 1954? Responda com o número e uma explicação curta.";
  let lastError;

  for (let attempt = 1; attempt <= 3; attempt += 1) {
    try {
      const response = await request(`${baseUrl}/api/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Origin: baseUrl,
        },
        body: JSON.stringify({ message, history: [] }),
      });

      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(`API retornou HTTP ${response.status}: ${payload.error ?? "sem detalhe"}`);
      }

      const answer = String(payload.answer ?? payload.reply ?? "").trim();
      if (!answer) throw new Error("API retornou resposta vazia.");
      if (!/\b72\b/.test(answer)) {
        throw new Error(`Resposta temporal não passou na validação: ${answer.slice(0, 500)}`);
      }

      console.log(`PASS API de chat: HTTP ${response.status}; resposta temporal validada.`);
      return;
    } catch (error) {
      lastError = error;
      if (attempt < 3) await sleep(5_000);
    }
  }

  throw lastError ?? new Error("Teste da API de chat falhou.");
}


async function checkGroundedSearch() {
  const message =
    "Quem foi o time campeão do Campeonato Brasileiro Série A de 2026? Responda objetivamente e cite as fontes consultadas.";
  const response = await request(`${baseUrl}/api/chat`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Origin: baseUrl,
    },
    body: JSON.stringify({ message, history: [] }),
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 503 && /cota diária gratuita|limite temporário de uso da API Gemini/i.test(String(payload.error ?? ""))) {
      console.log("SKIP pesquisa fundamentada: cota da API Gemini indisponível; validação funcional depende da renovação da cota ou de faturamento habilitado.");
      return;
    }
    throw new Error(`Pesquisa fundamentada retornou HTTP ${response.status}: ${payload.error ?? "sem detalhe"}`);
  }

  const answer = String(payload.answer ?? payload.reply ?? "").trim();
  if (!/Flamengo/i.test(answer)) {
    throw new Error(`Resposta esportiva não passou na validação: ${answer.slice(0, 500)}`);
  }
  if (!Array.isArray(payload.sources) || !payload.sources.some((source) => typeof source?.uri === "string" && /^https:\/\//i.test(source.uri))) {
    throw new Error("Resposta de pesquisa não apresentou fontes verificáveis.");
  }
  if (typeof payload.searchSuggestionsHtml !== "string" || !payload.searchSuggestionsHtml.trim()) {
    throw new Error("Resposta fundamentada não apresentou o bloco oficial de sugestões da Pesquisa Google.");
  }

  console.log("PASS API de chat: pesquisa Google, fontes e sugestões oficiais validadas.");
}

await checkHome();
await checkChatApi();
await checkGroundedSearch();
console.log("PASS smoke E2E de produção concluído.");
