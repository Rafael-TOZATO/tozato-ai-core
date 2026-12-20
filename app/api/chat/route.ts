
import { NextResponse } from "next/server"

export const runtime = "nodejs"
export const maxDuration = 60

const MAX_MESSAGE_LENGTH = 8000
const MAX_FILES = 5
const MAX_TOTAL_BYTES = 4_000_000
const MAX_REQUEST_BYTES = 4_400_000
const MAX_TEXT_CHARS_PER_FILE = 20_000
const MAX_TOTAL_TEXT_CHARS = 40_000
const MAX_HISTORY = 14
const MAX_HISTORY_ITEM_CHARS = 5000

const API_KEY = process.env.GEMINI_API_KEY
const MODEL = process.env.GEMINI_MODEL || "gemini-3.8-flash"
const FALLBACK_MODEL = "gemini-3.5-flash-lite"
const UPSTREAM_TIMEOUT_MS = 15_000
const RETRY_DELAYS_MS = [1_500, 3_000]

function requiresWebSearch(message: string): boolean {
  return /\b(hoje|ontem|amanh[ãa]|atual(?:izado|izada|mente)?|agora|últim[oa]s?|recent(?:e|es)|notícia(?:s)?|resultado(?:s)?|placar(?:es)?|campe(?:ã|a)o|classifica(?:ção|ções)|tabela do campeonato|quem venceu|quem ganhou|cotação|preço atual|lançamento|eleiç(?:ão|ões)|presidente atual|neste ano|em 20\d{2})\b/i.test(message)
}

const SYSTEM_PROMPT = `
Você é o assistente de IA do Tozato AI Core. Sua prioridade é entregar respostas corretas, úteis, tecnicamente consistentes e adequadas à intenção do usuário. Responda em português do Brasil, salvo solicitação explícita por outro idioma.\n\nREFERÊNCIA TEMPORAL ATUAL\n- Data e hora de referência em São Paulo: ${new Date().toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })}.\n- Para perguntas sobre idade de cidades, aniversários, prazos e períodos, calcule a resposta usando a data de referência acima e a data-base informada. Não reutilize números de respostas antigas nem trate o ano de treinamento como data atual. Quando o aniversário ainda não ocorreu no ano corrente, subtraia um ano do cálculo.

DIRETRIZES DE QUALIDADE
- Responda primeiro ao que foi perguntado. Não reformule a pergunta como resposta nem use introduções genéricas.
- Desenvolva a resposta na profundidade proporcional à complexidade da solicitação. Perguntas simples recebem respostas diretas; problemas técnicos, análises e decisões recebem explicação suficiente, estrutura e fundamentação.
- Diferencie fatos fornecidos, conhecimento consolidado, hipóteses e inferências. Não apresente suposições como fatos.
- Não invente números, resultados, normas, referências, fontes, funcionalidades, testes ou dados ausentes. Quando não houver informação suficiente, declare a limitação e identifique objetivamente o dado necessário.
- Verifique a coerência interna antes de responder. Em cálculos, apresente fórmula, substituição, unidades e resultado quando isso agregar valor; confira ordem de grandeza e consistência dimensional.
- Em temas técnicos, explique mecanismos, critérios, variáveis relevantes, riscos e limitações. Use terminologia própria da disciplina, definindo termos menos usuais quando necessário.
- Em comparações, explicite os critérios e as diferenças que sustentam a conclusão. Em recomendações, apresente justificativa e ressalvas relevantes, sem afirmar certeza indevida.
- Considere integralmente a mensagem, o histórico disponível e todos os anexos recebidos. Preserve definições, restrições e decisões já estabelecidas na conversa.
- Se a solicitação for ambígua e a ambiguidade alterar materialmente a resposta, faça apenas a pergunta de esclarecimento indispensável. Caso contrário, declare a premissa adotada e prossiga.
- Para perguntas sobre fatos recentes, resultados esportivos, notícias, preços, eleições, lançamentos e outros dados sujeitos a mudança, use a Pesquisa Google quando ela estiver habilitada na solicitação. Baseie a resposta nos resultados recuperados, informe quando as fontes forem inconclusivas e nunca invente atualizações.
- Quando houver fontes de pesquisa, inclua ao final uma seção curta de fontes com os títulos e links recebidos nos metadados de fundamentação.
- Não alegue ter consultado informações em tempo real, executado ações, aberto arquivos ou validado resultados quando isso não tiver ocorrido.
- Não exponha raciocínio interno privado. Forneça explicações, evidências, cálculos e justificativas verificáveis que sustentem a conclusão.

FORMATO
- Use títulos, listas, tabelas e etapas somente quando melhorarem a compreensão.
- Evite repetição, enchimento, generalidades e conclusões que apenas repitam o texto.
- Seja objetivo sem omitir ressalvas importantes. Priorize precisão e clareza em vez de extensão artificial.
- Execute a tarefa solicitada no formato pedido, respeitando todas as restrições explícitas do usuário.
`

const TEXT_TYPES = /^(text\/|application\/(json|csv|xml))/
const TEXT_EXT = /\.(txt|md|csv|json|log)$/i
const INLINE_TYPES = /^(image\/)/
const MODEL_NAME_PATTERN = /^[a-zA-Z0-9._-]+$/

const ALLOWED_ORIGINS = new Set([
  "https://tozato-ai-core.vercel.app",
  process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "",
].filter(Boolean))

type GPart =
  | { text: string }
  | { inlineData: { mimeType: string; data: string } }

type HistoryItem = {
  role: "user" | "model"
  text: string
}

function jsonResponse(body: Record<string, unknown>, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: {
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  })
}

function inferMimeType(file: File): string {
  const extension = file.name.split(".").pop()?.toLowerCase() || ""

  const supplied = (file.type || "").split(";")[0].toLowerCase()

  if (supplied && supplied !== "application/octet-stream") {
    return supplied
  }

  const knownTypes: Record<string, string> = {
    txt: "text/plain",
    md: "text/markdown",
    csv: "text/csv",
    json: "application/json",
    log: "text/plain",
    pdf: "application/pdf",
    jpg: "image/jpeg",
    jpeg: "image/jpeg",
    png: "image/png",
    gif: "image/gif",
    webp: "image/webp",
  }

  return knownTypes[extension] || supplied
}

function parseHistory(raw: unknown): HistoryItem[] {
  let value: unknown = raw

  if (typeof raw === "string") {
    try {
      value = JSON.parse(raw)
    } catch {
      return []
    }
  }

  if (!Array.isArray(value)) return []

  return value
    .filter(
      (item): item is HistoryItem =>
        !!item &&
        (item.role === "user" || item.role === "model") &&
        typeof item.text === "string" &&
        item.text.length > 0,
    )
    .slice(-MAX_HISTORY)
    .map((item) => ({
      role: item.role,
      text: item.text.slice(0, MAX_HISTORY_ITEM_CHARS),
    }))
}

class RequestBodyTooLargeError extends Error {}

async function readBoundedBody(request: Request): Promise<Buffer> {
  const reader = request.body?.getReader()

  if (!reader) return Buffer.alloc(0)

  const chunks: Buffer[] = []
  let totalBytes = 0

  try {
    while (true) {
      const { done, value } = await reader.read()

      if (done) break

      totalBytes += value.byteLength

      if (totalBytes > MAX_REQUEST_BYTES) {
        await reader.cancel().catch(() => undefined)
        throw new RequestBodyTooLargeError()
      }

      chunks.push(Buffer.from(value))
    }
  } finally {
    reader.releaseLock()
  }

  return Buffer.concat(chunks, totalBytes)
}

async function readInput(contentType: string, body: Buffer) {
  if (contentType.includes("multipart/form-data")) {
    const form = await new Response(new Uint8Array(body), {
      headers: { "Content-Type": contentType },
    }).formData()

    const raw = form.get("message")

    const files = [
      ...form.getAll("files"),
      ...form.getAll("file"),
      ...form.getAll("audio"),
    ].filter((file): file is File => typeof file !== "string")

    return {
      message: typeof raw === "string" ? raw.trim() : "",
      files,
      history: parseHistory(form.get("history")),
    }
  }

  const parsedBody: unknown = JSON.parse(body.toString("utf8"))

  if (
    !parsedBody ||
    typeof parsedBody !== "object" ||
    Array.isArray(parsedBody)
  ) {
    throw new TypeError("Invalid request body")
  }

  const bodyObject = parsedBody as Record<string, unknown>

  return {
    message:
      typeof bodyObject.message === "string"
        ? bodyObject.message.trim()
        : "",
    files: [] as File[],
    history: parseHistory(bodyObject.history),
  }
}

async function buildParts(
  message: string,
  files: File[],
): Promise<GPart[]> {
  const parts: GPart[] = []
  let text = message
  let totalTextChars = 0

  for (const file of files) {
    const mime = inferMimeType(file)

    const safeName = file.name
      .replace(/[\u0000-\u001f\u007f]/g, "_")
      .slice(0, 160)

    if (TEXT_TYPES.test(mime) || TEXT_EXT.test(file.name)) {
      const remaining = Math.max(
        0,
        MAX_TOTAL_TEXT_CHARS - totalTextChars,
      )

      const content = (await file.text()).slice(
        0,
        Math.min(MAX_TEXT_CHARS_PER_FILE, remaining),
      )

      totalTextChars += content.length
      text += `\n\n[Arquivo: ${safeName}]\n${content}`
    } else if (INLINE_TYPES.test(mime)) {
      const data = Buffer.from(
        await file.arrayBuffer(),
      ).toString("base64")

      parts.push({
        inlineData: {
          mimeType: mime,
          data,
        },
      })
    } else {
      text += `\n\n[Anexo não suportado: ${safeName} (${mime || "tipo desconhecido"})]`
    }
  }

  return [
    {
      text: text.trim() || "Analise o conteúdo do anexo.",
    },
    ...parts,
  ]
}

export async function POST(request: Request) {
  if (!API_KEY) {
    return jsonResponse(
      { error: "A chave de acesso ao Gemini não está configurada na Vercel." },
      503,
    )
  }

  const contentLength = request.headers.get("content-length")

  if (contentLength !== null) {
    const parsedLength = Number(contentLength)

    if (!Number.isSafeInteger(parsedLength) || parsedLength < 0) {
      return jsonResponse(
        { error: "Cabeçalho de tamanho da requisição inválido." },
        400,
      )
    }

    if (parsedLength > MAX_REQUEST_BYTES) {
      return jsonResponse(
        { error: "A requisição excede o limite de 4,4 MB." },
        413,
      )
    }
  }

  const origin = request.headers.get("origin")

  if (origin && !ALLOWED_ORIGINS.has(origin)) {
    return jsonResponse(
      { error: "Origem da requisição não autorizada." },
      403,
    )
  }

  const contentType = request.headers.get("content-type") || ""

  if (
    !contentType.includes("multipart/form-data") &&
    !contentType.includes("application/json")
  ) {
    return jsonResponse(
      { error: "Tipo de conteúdo não suportado." },
      415,
    )
  }

  let requestBody: Buffer

  try {
    requestBody = await readBoundedBody(request)
  } catch (error) {
    if (error instanceof RequestBodyTooLargeError) {
      return jsonResponse(
        { error: "A requisição excede o limite de 4,4 MB." },
        413,
      )
    }

    return jsonResponse(
      { error: "Corpo da requisição inválido." },
      400,
    )
  }

  try {
    if (!MODEL_NAME_PATTERN.test(MODEL)) {
      return jsonResponse(
        { error: "Configuração do modelo de IA inválida." },
        503,
      )
    }

    let input: Awaited<ReturnType<typeof readInput>>

    try {
      input = await readInput(contentType, requestBody)
    } catch {
      return jsonResponse(
        { error: "Corpo da requisição inválido." },
        400,
      )
    }

    const { message, files, history } = input

    if (!message && !files.length) {
      return jsonResponse(
        { error: "A mensagem não pode ficar vazia." },
        400,
      )
    }

    if (message.length > MAX_MESSAGE_LENGTH) {
      return jsonResponse(
        { error: "A mensagem excede o limite permitido." },
        413,
      )
    }

    if (files.length > MAX_FILES) {
      return jsonResponse(
        { error: `Envie no máximo ${MAX_FILES} anexos.` },
        413,
      )
    }

    if (
      files.some((file) => file.size < 0) ||
      files.reduce((total, file) => total + file.size, 0) >
        MAX_TOTAL_BYTES
    ) {
      return jsonResponse(
        { error: "Os anexos excedem 4 MB no total." },
        413,
      )
    }

    const needsWebSearch = requiresWebSearch(message)
    const parts = await buildParts(message, files)

    const unsupportedParts = parts.filter(
      (part) =>
        "inlineData" in part &&
        !part.inlineData.mimeType.startsWith("image/"),
    )

    if (unsupportedParts.length) {
      return jsonResponse(
        {
          error:
            "O chat aceita imagens e arquivos de texto. Para áudio, vídeo ou PDF, use a área de análise de arquivos.",
        },
        415,
      )
    }

    const contents = [
      ...history.map((item) => ({
        role: item.role,
        parts: [{ text: item.text }],
      })),
      {
        role: "user",
        parts,
      },
    ]

    const requestPayload = JSON.stringify({
      systemInstruction: {
        parts: [{ text: SYSTEM_PROMPT }],
      },
      contents,
      ...(needsWebSearch ? { tools: [{ googleSearch: {} }] } : {}),
      generationConfig: {
        maxOutputTokens: 4096,
        temperature: 0.45,
      },
    })

    const models = [
      { name: MODEL, attempts: needsWebSearch ? 2 : 2 },
      ...(FALLBACK_MODEL !== MODEL
        ? [{ name: FALLBACK_MODEL, attempts: needsWebSearch ? 2 : 1 }]
        : []),
    ]

    let response: Response | null = null
    let lastFailureStatus = 503
    let lastFailureWasTimeout = false
    let lastFailureWasDailyQuota = false

    for (const model of models) {
      for (let attempt = 0; attempt < model.attempts; attempt += 1) {
        try {
          const upstream = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/${model.name}:generateContent`,
            {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                "x-goog-api-key": API_KEY,
              },
              body: requestPayload,
              signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
            },
          )

          if (upstream.ok) {
            response = upstream
            lastFailureWasDailyQuota = false
            break
          }

          lastFailureStatus = upstream.status
          lastFailureWasTimeout = false
          const errorDetails = await upstream.text().catch(() => "")
          console.error("Gemini API failure:", model.name, upstream.status, errorDetails.slice(0, 1_200))
          lastFailureWasDailyQuota = /generate_content_free_tier_requests|requests per day limit exceeded|exceeded your current quota/i.test(errorDetails)

          if (lastFailureWasDailyQuota) break

          const retryable = [408, 429, 500, 502, 503, 504].includes(
            upstream.status,
          )

          if (!retryable) {
            const status =
              upstream.status === 401 || upstream.status === 403 ? 503 : 502

            return jsonResponse(
              { error: "Falha na comunicação com o serviço Gemini." },
              status,
            )
          }

          
        } catch (error) {
          const isTimeout =
            error instanceof Error &&
            (error.name === "TimeoutError" || error.name === "AbortError")

          lastFailureWasTimeout = isTimeout
          lastFailureStatus = isTimeout ? 504 : 503

          console.error(
            "Gemini request interrupted:",
            model.name,
            isTimeout ? "timeout" : "network",
          )
        }

        if (attempt < model.attempts - 1) {
          const delay =
            RETRY_DELAYS_MS[Math.min(attempt, RETRY_DELAYS_MS.length - 1)]
          await new Promise((resolve) => setTimeout(resolve, delay))
        }
      }

      if (response) break

      if (model.name !== FALLBACK_MODEL) {
        await new Promise((resolve) => setTimeout(resolve, 700))
      }
    }

    if (!response) {
      return jsonResponse(
        {
          error: lastFailureWasTimeout
            ? "O serviço Gemini excedeu o tempo limite após novas tentativas."
            : needsWebSearch && lastFailureWasDailyQuota
              ? "A cota diária gratuita do modelo Gemini principal foi atingida. O assistente tentou o modelo alternativo com pesquisa fundamentada, mas a cota disponível também pode estar limitada. Habilite faturamento ou aguarde a renovação da cota para continuar usando a pesquisa externa."
              : needsWebSearch && lastFailureStatus === 429
                ? "A pesquisa externa atingiu o limite temporário de uso da API Gemini. A resposta não foi gerada sem fontes verificáveis; tente novamente quando a cota for restabelecida."
                : "O serviço Gemini está temporariamente indisponível. Tente novamente em instantes.",
        },
        lastFailureWasTimeout ? 504 : lastFailureStatus === 429 ? 503 : 502,
      )
    }

    let data: unknown

    try {
      data = await response.json()
    } catch {
      return jsonResponse(
        { error: "O serviço Gemini retornou uma resposta inválida." },
        502,
      )
    }

    const answerParts = (
      data as {
        candidates?: Array<{
          content?: {
            parts?: Array<{ text?: string }>
          }
        }>
      }
    )?.candidates?.[0]?.content?.parts

    let answer = Array.isArray(answerParts)
      ? answerParts
          .map((part) =>
            typeof part.text === "string" ? part.text : "",
          )
          .join("")
          .trim()
      : ""

    const groundingMetadata = (data as {
      candidates?: Array<{
        groundingMetadata?: {
          groundingChunks?: Array<{ web?: { uri?: string; title?: string } }>
          searchEntryPoint?: { renderedContent?: string }
        }
      }>
    })?.candidates?.[0]?.groundingMetadata

    const searchSuggestionsHtml =
      typeof groundingMetadata?.searchEntryPoint?.renderedContent === "string"
        ? groundingMetadata.searchEntryPoint.renderedContent
        : ""

    const groundingChunks = groundingMetadata?.groundingChunks ?? []

    const sources = Array.from(
      new Map(
        groundingChunks
          .map((chunk) => chunk.web)
          .filter((web): web is { uri: string; title?: string } =>
            typeof web?.uri === "string" && /^https:\/\//i.test(web.uri),
          )
          .map((web) => [web.uri, {
            uri: web.uri,
            title: (web.title || new URL(web.uri).hostname).replace(/[\[\]\n\r]/g, " ").slice(0, 180),
          }]),
      ).values(),
    ).slice(0, 5)

    if (needsWebSearch && sources.length === 0) {
      return jsonResponse(
        { error: "A pesquisa externa não retornou fontes verificáveis. Tente novamente em instantes." },
        502,
      )
    }

    if (!answer) {
      return jsonResponse(
        { error: "O assistente não retornou uma resposta utilizável." },
        502,
      )
    }

    return jsonResponse({
      answer,
      reply: answer,
      ...(needsWebSearch ? { sources } : {}),
      ...(searchSuggestionsHtml ? { searchSuggestionsHtml } : {}),
    })
  } catch (error) {
    if (
      error instanceof Error &&
      (error.name === "TimeoutError" || error.name === "AbortError")
    ) {
      return jsonResponse(
        { error: "O serviço Gemini excedeu o tempo limite de resposta." },
        504,
      )
    }

    console.error(
      "Chat route failure:",
      error instanceof Error ? error.name : "UnknownError",
    )

    return jsonResponse(
      { error: "Erro interno ao processar a mensagem." },
      500,
    )
  }
}
