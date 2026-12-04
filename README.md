<p align="center">
  <img src="tozato-ai-core-banner.gif" alt="Tozato AI Core — Engenharia 4.0 e Inteligência Artificial" title="Tozato AI Core — Engenharia 4.0 e Inteligência Artificial" width="100%"><br>
  <sub>Hub Profissional de Engenharia de Software, QA Automotivo/Industrial, Governança de Dados e Inteligência Artificial Local.</sub><br><br>
  <a href="https://nextjs.org/"><img src="https://img.shields.io/badge/Next.js-16.4.5-1E3A8A?style=flat-square&labelColor=F5EFE6&logo=next.js&logoColor=1E3A8A" alt="Next.js 16.4.5"></a>
  <a href="https://www.typescriptlang.org/"><img src="https://img.shields.io/badge/TypeScript-5.9-0284C7?style=flat-square&labelColor=F5EFE6&logo=typescript&logoColor=0284C7" alt="TypeScript 5.9"></a>
  <a href="https://ollama.com/"><img src="https://img.shields.io/badge/Ollama-Local%20AI-6D28D9?style=flat-square&labelColor=F5EFE6&logo=ollama&logoColor=6D28D9" alt="Ollama Local AI"></a><br>
  <a href="https://github.com/Rafael-TOZATO/tozato-ai-core/actions/workflows/nextjs-ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/Rafael-TOZATO/tozato-ai-core/nextjs-ci.yml?branch=main&label=Quality%20Gate&color=0284C7&style=flat-square&labelColor=F5EFE6&logo=githubactions&logoColor=0284C7" alt="Quality Gate"></a>
  <a href="https://github.com/Rafael-TOZATO/tozato-ai-core/actions/workflows/codeql.yml"><img src="https://img.shields.io/github/actions/workflow/status/Rafael-TOZATO/tozato-ai-core/codeql.yml?branch=main&label=CodeQL&color=1E3A8A&style=flat-square&labelColor=F5EFE6&logo=github&logoColor=1E3A8A" alt="CodeQL"></a>
  <a href="https://github.com/Rafael-TOZATO/tozato-ai-core/security"><img src="https://img.shields.io/badge/Secret%20Protection-Ativo-6D28D9?style=flat-square&labelColor=F5EFE6&logo=github&logoColor=6D28D9" alt="Secret Protection Ativo"></a><br><br>
  <a href="https://tozato-ai-core.vercel.app/"><img src="https://img.shields.io/badge/Tozato%20AI%20Core-Acessar%20App-0284C7?style=for-the-badge&labelColor=F5EFE6&logo=vercel&logoColor=0284C7" alt="Acessar Aplicativo Tozato AI Core"></a>
  <a href="https://rafael-tozato-hub.vercel.app/"><img src="https://img.shields.io/badge/Professional%20Technical-Hub-1E3A8A?style=for-the-badge&labelColor=F5EFE6&logo=vercel&logoColor=1E3A8A" alt="Acessar Professional Technical Hub"></a>
</p>

## 📌 Visão Geral & Arquitetura

O **Tozato Dev Hub** é uma plataforma distribuída que integra portfólio executivo, central de validações técnicas, métricas de qualidade e um assistente conversacional otimizado para engenharia de software e análise de dados.

Projetado sob os pilares *Privacy-First* e *Offline-First*, o ecossistema permite alternar entre uma interface web de alta disponibilidade (Edge Deployment via Vercel) e um pipeline de inferência 100% local executado via **Ollama API (v1)** com a família de modelos **Qwen3.5 9B**. Essa abordagem híbrida garante processamento autônomo, elimina custos por consumo de API comercial e assegura total conformidade e soberania sobre os dados.

## 📑 Dossiê Técnico & Documentação de Arquitetura

A documentação executiva completa do projeto — incluindo topologia de rede, testes de latência, consumo de VRAM e diretrizes de implantação em ambiente corporativo — está anexada diretamente ao repositório:

<p align="left">
  <a href="./Dossie%20Tecnico%20-%20Agente%20de%20Codigo%20Offline%20%281%29.pdf">
    <img src="https://img.shields.io/badge/Dossi%C3%AA%20T%C3%A9cnico%20PDF-Agente%20de%20C%C3%B3digo%20Offline-6D28D9?style=for-the-badge&labelColor=F5EFE6&logo=adobeacrobatreader&logoColor=6D28D9" alt="Acessar Dossiê Técnico em PDF — Agente de Código Offline">
  </a>
</p>

## 🚀 Guia de Implantação e Execução Offline

### Pré-requisitos de Hardware & Runtime
- **Ollama Runtime**: Instalação ativa no ambiente local.
- **Recursos de Memória**: Mínimo de 16 GB de RAM/VRAM (24 GB recomendado para processamento com janela de contexto estendida de 65.536 tokens).
- **Armazenamento**: ~7,5 GB para o checkpoint do modelo `qwen3.5:9b`.

### 1. Servidor de Inferência Local (Ollama Endpoint)
Em um terminal dedicado, inicialize o modelo com parâmetros de contexto estendido e isolamento de nuvem:

```bash
ollama pull qwen3.5:9b
OLLAMA_HOST=127.0.0.1:11434 OLLAMA_NO_CLOUD=1 OLLAMA_CONTEXT_LENGTH=65536 ollama serve
