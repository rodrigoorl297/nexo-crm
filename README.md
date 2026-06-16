# Nexo CRM 🚀

**Nexo CRM** é uma plataforma SaaS (Software as a Service) desenvolvida para centralizar o atendimento via WhatsApp e gerenciar leads através de um funil de vendas (Kanban) moderno e reativo.

## 🎯 Sobre o Projeto

Este projeto foi construído do zero com foco em **escalabilidade, tempo real e experiência de usuário premium (UX)**. O sistema permite que múltiplas pessoas da mesma empresa utilizem um único número de WhatsApp, distribuindo atendimentos e organizando oportunidades de vendas.

O CRM se conecta diretamente à **Evolution API** (Motor do WhatsApp) para envio e recebimento de mensagens, leitura de QR Code, e sincronização de contatos de forma 100% invisível para o cliente final.

---

## 💻 Tecnologias Utilizadas

O ecossistema do Nexo CRM é dividido em um ambiente Fullstack altamente otimizado:

*   **Frontend / Backend:** [Next.js](https://nextjs.org/) (React Framework) com Server Actions e App Router.
*   **Linguagem:** TypeScript / JavaScript (Node.js)
*   **Banco de Dados:** PostgreSQL hospedado na [Supabase](https://supabase.com/)
*   **Estilização:** Tailwind CSS (com foco em Glassmorphism, Dark Mode e Micro-interações)
*   **Motor WhatsApp:** [Evolution API](https://github.com/EvolutionAPI/evolution-api) (Dockerizado via VPS Ubuntu)
*   **Hospedagem Infra:** CloudPanel & Hostinger VPS

---

## ✨ Principais Funcionalidades

1.  **Multi-Atendimento WhatsApp:** Escaneie o QR Code uma única vez e permita que sua equipe inteira responda clientes do mesmo número.
2.  **Funil de Vendas (Kanban):** Arraste e solte leads entre etapas do funil (ex: *Novo Contato -> Em Negociação -> Fechado*).
3.  **Chat em Tempo Real:** Interface idêntica à do WhatsApp Web, com suporte a envio de texto, mídias e arquivos.
4.  **Gestão de Equipes e Permissões:** Crie usuários (Admins / Atendentes) com visões isoladas de conversas.
5.  **Dashboard Analytics:** Visão geral de métricas, leads capturados e performance do time de vendas.
6.  **Banco de Dados Nuvem:** Arquitetura relacional sólida usando PostgreSQL (Supabase) para alta disponibilidade.

---

## 🛠️ Arquitetura e Fluxo

O sistema opera em uma arquitetura de microsserviços onde a interface Node.js consome o banco de dados via conexão direta e gerencia os eventos do WhatsApp conectando-se a um servidor VPS independente rodando a Evolution API via Docker.

A segurança é garantida por Webhooks validados por Tokens JWT e variáveis de ambiente confidenciais gerenciadas remotamente.

---

## 🚀 Como Executar Localmente

### Pré-requisitos
- Node.js v18+
- NPM ou Yarn
- Servidor VPS com Evolution API rodando
- Banco de Dados PostgreSQL (Supabase)

### Instalação

1. Clone o repositório:
```bash
git clone https://github.com/SEU_USUARIO/nexo-crm.git
cd nexo-crm
```

2. Instale as dependências:
```bash
npm install
```

3. Configure o arquivo `.env`:
```env
# Banco de Dados
DB_HOST=aws-XXXX.pooler.supabase.com
DB_PASSWORD=sua-senha

# Evolution API
EVOLUTION_API_URL=http://seu-ip:8080
EVOLUTION_API_KEY=sua-chave-global
```

4. Rode as migrações para criar as tabelas no banco:
```bash
npm run migrate
npm run seed
```

5. Inicie o servidor em modo de desenvolvimento:
```bash
npm run dev
```

Acesse `http://localhost:3000` no seu navegador!

---

Desenvolvido com 💡 e ☕ para elevar a experiência de gestão de vendas e relacionamento com o cliente.
