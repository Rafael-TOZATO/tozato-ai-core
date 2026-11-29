<p align="center">
  <img src="tozato-ai-core-banner.gif" alt="Tozato AI Core — Engenharia 4.0 e Inteligência Artificial" title="Tozato AI Core — Engenharia 4.0 e Inteligência Artificial" width="100%">
</p>

<p align="center">
  Hub Profissional de Engenharia de Software, QA Automotivo/Industrial, Governança de Dados e Inteligência Artificial Local.
</p>

<p align="center">
  <a href="https://nextjs.org/">
    <img src="https://img.shields.io/badge/Next.js-16.4.5-000000?style=for-the-badge&logo=next.js&logoColor=white" alt="Next.js 16.4.5">
  </a>
  <a href="https://www.typescriptlang.org/">
    <img src="https://img.shields.io/badge/TypeScript-5.9-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript 5.9">
  </a>
  <a href="https://ollama.com/">
    <img src="https://img.shields.io/badge/Ollama-Local%20AI-FF6F61?style=for-the-badge&logo=ollama&logoColor=white" alt="Ollama Local AI">
  </a>
  <a href="https://github.com/Rafael-TOZATO/tozato-ai-core/actions/workflows/nextjs-ci.yml">
    <img src="https://img.shields.io/github/actions/workflow/status/Rafael-TOZATO/tozato-ai-core/nextjs-ci.yml?branch=main&label=Quality%20Gate&style=for-the-badge&logo=githubactions&logoColor=white" alt="Quality Gate">
  </a>
  <a href="https://github.com/Rafael-TOZATO/tozato-ai-core/actions/workflows/codeql.yml">
    <img src="https://img.shields.io/github/actions/workflow/status/Rafael-TOZATO/tozato-ai-core/codeql.yml?branch=main&label=CodeQL&style=for-the-badge&logo=github&logoColor=white" alt="CodeQL">
  </a>
  <a href="https://github.com/Rafael-TOZATO/tozato-ai-core/security">
    <img src="https://img.shields.io/badge/Secret%20Protection-Ativo-2E8B57?style=for-the-badge&logo=github&logoColor=white" alt="Secret Protection Ativo">
  </a>
</p>

<p align="center">
  <a href="https://tozato-ai-core.vercel.app/">
    <img src="https://img.shields.io/badge/Acessar%20Aplicativo-Tozato%20AI%20Core-0F172A?style=for-the-badge&logo=vercel&logoColor=white" alt="Acessar Aplicativo Tozato AI Core">
  </a>
</p>

## 📌 Visão Geral & Arquitetura

O **Tozato Dev Hub** é uma plataforma distribuída que integra portfólio executivo, central de validações técnicas, métricas de qualidade e um assistente conversacional otimizado para engenharia de software e análise de dados.

Projetado sob os pilares *Privacy-First* e *Offline-First*, o ecossistema permite alternar entre uma interface web de alta disponibilidade (Edge Deployment via Vercel) e um pipeline de inferência 100% local executado via **Ollama API (v1)** com a família de modelos **Qwen3.5 9B**. Essa abordagem híbrida garante processamento autônomo, elimina custos por consumo de API comercial e assegura total conformidade e soberania sobre os dados.

## 📑 Dossiê Técnico & Documentação de Arquitetura

A documentação executiva completa do projeto — incluindo topologia de rede, testes de latência, consumo de VRAM e diretrizes de implantação em ambiente corporativo — está anexada diretamente ao repositório:

📄 **[Acessar Dossiê Técnico em PDF — Agente de Código Offline](./Dossie%20Tecnico%20-%20Agente%20de%20Codigo%20Offline%20%281%29.pdf)**

## 🚀 Guia de Implantação e Execução Offline

### Pré-requisitos de Hardware & Runtime
* **Ollama Runtime**: Instalação ativa no ambiente local.
* **Recursos de Memória**: Mínimo de 16 GB de RAM/VRAM (24 GB recomendado para processamento com janela de contexto estendida de 65.536 tokens).
* **Storage**: ~7.5 GB para o checkpoint do modelo `qwen3.5:9b`.

### 1. Servidor de Inferência Local (Ollama Endpoint)
Em um terminal dedicado, inicialize o modelo com parâmetros de contexto estendido e isolamento de nuvem:

```bash
ollama pull qwen3.5:9b
OLLAMA_HOST=127.0.0.1:11434 OLLAMA_NO_CLOUD=1 OLLAMA_CONTEXT_LENGTH=65536 ollama serve
