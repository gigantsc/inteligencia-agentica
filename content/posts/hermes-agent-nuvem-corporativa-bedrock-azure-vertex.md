---
title: "Hermes Agent na Nuvem que a Sua Empresa Já Paga: AWS Bedrock, Azure Foundry e Vertex AI"
date: "2026-12-13"
lastmod: "2026-12-13"
summary: "O agente não precisa abrir uma conta de API nova: ele pode autenticar pela identidade que a empresa já tem — IAM na AWS, Entra ID no Azure e service account no Google Cloud — e a inferência entra na fatura que o financeiro já conhece. Este guia mostra como cada rota funciona, o que muda em auditoria e quota, e onde a nuvem própria sai mais caro que uma chave avulsa."
tags: ["Hermes Agent", "AWS Bedrock", "Azure Foundry", "Vertex AI", "Governança", "FinOps", "Infraestrutura"]
keywords: ["hermes agent bedrock", "hermes azure foundry", "hermes vertex ai", "agente ia conta aws", "bedrock guardrails agente", "entra id agente ia", "vertex service account agente", "finops agentes ia"]
author: "Jean Pierre Schramm"
image: "https://inteligenciaagentica.com.br/static/images/hermes-nuvem-corporativa-padrao-20261213.jpg"
featured: false
draft: false
---

> **Em resumo:** Existe um caminho para colocar o Hermes Agent em produção sem criar mais uma conta de API e sem espalhar chave em `.env`: apontar o modelo para a conta de nuvem que a empresa já contratou. Na AWS, ele usa a cadeia de credenciais do boto3 (role de instância, SSO, variáveis); no Azure, aceita Microsoft Entra ID sem chave nenhuma; no Google Cloud, assume uma service account e renova o token sozinho. Em troca, a inferência passa a aparecer na fatura de TI, no CloudTrail, no Entra ID e no IAM — o que agrada o financeiro e o compliance, e cobra o preço em complexidade operacional. Este guia compara as três rotas pelo que realmente decide: autenticação, auditoria, quota e custo.

---

## A Pergunta que chega Antes da Técnica

Quem já colocou um agente para rodar dentro de uma empresa conhece a sequência. A parte técnica resolve rápido. O que trava é a pergunta do financeiro: "de onde sai essa cobrança?". Depois vem a do jurídico: "quem autorizou esse acesso e onde está o log?". E, por fim, a do TI: "por que existe mais uma chave de API solta num servidor?".

Uma chave de API avulsa resolve o primeiro dia e cria três problemas estruturais:

- **Fatura órfã.** Um cartão de crédito, ou pior, o cartão pessoal de alguém, pagando consumo de produção.
- **Identidade sem dono.** A chave não expira, não tem MFA, não pertence a um cargo. Se a pessoa sai da empresa, a chave fica.
- **Auditoria cega.** Ninguém sabe quantas chamadas foram feitas, por qual agente, em qual horário.

As três grandes nuvens resolveram isso para modelos de linguagem do mesmo jeito que resolveram para banco de dados e fila: colocando a inferência atrás da identidade corporativa. O Hermes Agent, na versão atual, conversa nativamente com as três rotas. É sobre esse encaixe que este artigo trata.

---

## O que Muda quando o Modelo Mora na Sua Conta

Antes das diferenças, o que as três rotas têm em comum — e é o motivo de valer a pena:

| Dimensão | Chave de API avulsa | Nuvem da própria empresa |
|---|---|---|
| Autenticação | String estática, sem expiração | Token de curta duração ou role; expira e é renovado |
| Dono | Quem criou a chave | A conta, o projeto ou o cargo |
| Log de acesso | O do provedor de modelo | CloudTrail, Entra ID, Cloud Audit Logs |
| Faturamento | Cartão ou boleto separado | Rateio de custo da nuvem já contratada |
| Revogação | Apagar a chave e caçar onde ela está | Remover a permissão no IAM/RBAC |
| Limite de uso | Cota do provedor, sem relação com a empresa | Quota da conta, ajustável no console |
| Dado em repouso | Depende do contrato do provedor | Região escolhida por você |

O ganho real não está na latência nem no preço por token. Está em **governança**: a inferência deixa de ser uma compra paralela e vira uma linha de consumo de TI, com os mesmos controles que a empresa já aplica ao resto.

Há também um efeito secundário que aparece na prática: quando o modelo está na conta da empresa, o time de infra passa a enxergar o agente. Ele deixa de ser o script do fulano e vira um workload com dono, orçamento e alarme.

---

## As Três Rotas em Uma Tabela

| | **AWS Bedrock** | **Microsoft Foundry** (Azure OpenAI) | **Google Vertex AI** |
|---|---|---|---|
| Autenticação | Cadeia boto3: IAM role, `AWS_PROFILE`, SSO, variáveis | Chave do recurso ou Microsoft Entra ID (RBAC) | Service account JSON ou Application Default Credentials |
| Credencial de longa duração | Opcional | Evitável (Entra ID é keyless) | Sim, o JSON da service account |
| Protocolo | Converse API, Anthropic SDK e Bedrock Mantle | OpenAI-style `/openai/v1` e Anthropic-style `/anthropic` | Endpoint OpenAI-compatível do Vertex |
| Modelos | Claude, OpenAI, Nova, DeepSeek, Llama | GPT, Claude, Llama, Mistral | Gemini |
| Guardrails nativos | Amazon Bedrock Guardrails | Filtros do Azure AI Content Safety | Filtros de segurança do Vertex |
| Auditoria | CloudTrail + CloudWatch | Entra ID sign-in logs + Azure Monitor | Cloud Audit Logs |
| Ponto mais frágil | IDs de inference profile por região | Dois formatos de wire no mesmo recurso | Token de 1 hora e escopo de projeto |

Nenhuma das três é "a melhor". Elas são respostas ao contrato que a empresa já assinou. Uma empresa com Microsoft 365 e Teams tende a ter Entra ID maduro; uma com carga em AWS já tem role e VPC; uma casa de dados em BigQuery já vive no projeto do Google Cloud.

---

## AWS Bedrock: IAM no Lugar da Chave

O Bedrock é a rota mais "infraestrutura" das três, e a que menos parece um produto de IA. Você não configura uma chave: você diz ao Hermes para usar a cadeia de credenciais padrão do boto3. Se o agente roda numa EC2, numa tarefa ECS ou numa Lambda com role anexada, não há nada para colar em `.env`. A role é a credencial.

Na prática, o Hermes resolve credencial nesta ordem: `AWS_BEARER_TOKEN_BEDROCK`, depois `AWS_ACCESS_KEY_ID` + `AWS_SECRET_ACCESS_KEY`, depois `AWS_PROFILE`, depois o metadata service da instância, depois as credenciais de container do ECS e, por fim, a execution role da Lambda.

O detalhe que mais gera erro de primeira viagem é o **ID do modelo**. O Bedrock não invoca modelo sob demanda pelo ID base; ele exige um *inference profile*. Na prática:

```yaml
model:
  default: us.anthropic.claude-sonnet-4-6
  provider: bedrock
  base_url: https://bedrock-runtime.us-east-2.amazonaws.com

bedrock:
  region: us-east-2
```

O prefixo `us.` é o perfil cross-region — ele melhora capacidade e dá failover automático entre regiões. O prefixo `global.` roteia por todas as regiões disponíveis. Usar `anthropic.claude-sonnet-4-6` sem prefixo devolve o erro clássico de throughput sob demanda não suportado.

Três comportamentos que valem saber antes de prometer prazo:

- **Guardrails** entram só na rota Converse e na rota Claude via SDK da Anthropic. Se o modelo for um `openai.*` servido pelo endpoint Mantle, o guardrail não se aplica — a própria AWS documenta isso. Workload que depende de guardrail precisa ficar num modelo servido por Converse, como um perfil `us.` ou `global.`.
- **Prompt caching** é automático, mas só em modelos de uma allowlist conhecida (Claude e Nova). Em modelo desconhecido, o Hermes não insere marcador de cache — e o custo por tarefa sobe silenciosamente.
- **Cota** é por modelo e por região. `ThrottlingException` não é bug: o Hermes tenta de novo com backoff, e o caminho definitivo é pedir aumento de quota no console de Service Quotas.

Para quem quer testar sem montar VPC, a própria documentação do Hermes referencia um template CloudFormation de um clique, que cria VPC, role e instância com Bedrock configurado. Serve como referência de arquitetura mesmo que você monte a sua à mão.

---

## Microsoft Foundry: Entra ID e o Fim da Chave Estática

O Azure tem uma vantagem política dentro de empresas brasileiras: quase toda companhia de médio porte já tem tenant, já tem Entra ID e já tem alguém que sabe conceder role. O Hermes trata o Microsoft Foundry (o antigo Azure AI Foundry) como provedor nativo, com dois formatos de transporte no mesmo recurso:

- **OpenAI-style** — `POST /v1/chat/completions` em `https://<recurso>.openai.azure.com/openai/v1`, para GPT, Llama, Mistral e pesos abertos.
- **Anthropic-style** — `POST /v1/messages` em `https://<recurso>.services.ai.azure.com/anthropic`, quando o Foundry serve Claude no formato da Anthropic.

O assistente de configuração (`hermes model`) sonda o endpoint, detecta qual transporte ele fala, lista os deployments e descobre o tamanho de contexto. Em endpoint privado que recusa toda sonda, você digita o nome do deployment na mão e segue.

A parte que interessa ao compliance é o modo **keyless**. Com `model.auth_mode: entra_id`, não existe chave em lugar nenhum: o Hermes usa `DefaultAzureCredential` e a permissão vem de RBAC — a role `Azure AI User` (que alguns tenants ainda mostram como `Foundry User`) no recurso do Foundry, atribuída a uma identidade gerenciada, a um service principal ou ao seu usuário via `az login`.

O que isso muda no dia a dia:

| Situação | Chave estática | Entra ID |
|---|---|---|
| Desligar um funcionário | Caçar e rotacionar a chave | Remover a atribuição de role |
| Saber quem chamou o modelo | Impossível separar por pessoa | Log de sign-in por identidade |
| Rodar em AKS ou App Service | Guardar segredo no cluster | Identidade gerenciada, sem segredo |
| CI/CD | Segredo no runner | Workload identity federada |

Duas ressalvas técnicas honestas. Primeiro: em gateway multiplexado, cada agente precisa das suas próprias variáveis `AZURE_*`; um agente servido não herda a identidade do processo que o lançou — é uma decisão de segurança deliberada do Hermes. Segundo: o provedor de token do Entra é uma closure, não sobrevive a `pickle`, então jobs em lote reconstroem a credencial por worker. Funciona, mas cada worker paga uma caminhada na cadeia de credenciais no start.

Existe ainda o atalho preguiçoso e legítimo: manter `provider: anthropic` e só apontar `base_url` para o endpoint `/anthropic` do Foundry, com `key_env: AZURE_ANTHROPIC_KEY`. Menos recurso, menos surpresa — e o Hermes detecta o sufixo `azure.com` para nunca mandar token de OAuth da Anthropic para um host Azure.

---

## Google Vertex AI: Token de Uma Hora, Renovado Sozinho

Vertex é a rota mais chata de configurar e a mais previsível de operar. Não existe chave estática para o endpoint padrão: toda requisição precisa de um token OAuth2 de curta duração (cerca de uma hora), emitido a partir de um JSON de service account ou das Application Default Credentials.

Isso explica um erro recorrente: colar um token temporário no campo de API key de um provedor customizado. Funciona por uma hora e morre no meio da sessão. O Hermes resolve isso de verdade — ele emite o token com escopo `cloud-platform`, guarda em cache e renova quando faltam cinco minutos para expirar.

A ordem de resolução é `VERTEX_CREDENTIALS_PATH`, depois `GOOGLE_APPLICATION_CREDENTIALS`, depois ADC. O endpoint usado é o compatível com OpenAI:

```
https://aiplatform.googleapis.com/v1beta1/projects/{projeto}/locations/{regiao}/endpoints/openapi
```

O atrativo aqui é o mesmo do Bedrock, com um ingrediente a mais: **quota empresarial**. Quem já tentou rodar volume em cima de uma chave de AI Studio conhece o teto. Em Vertex, o limite é o da sua conta Google Cloud, ajustável por projeto, e o consumo pode ser abatido dos créditos que a empresa já tem contratados.

O ponto de atenção é o par projeto/região. Trocar de região por latência é fácil; esquecer de habilitar a API no projeto certo é o motivo mais comum de 403.

---

## O que o Financeiro Vê (e o que Ele Não Vê)

Aqui vale separar três coisas que costumam ser confundidas na conversa de custo:

1. **Preço por token.** É o da tabela da nuvem para aquele modelo e aquela região. Ele muda com frequência e não é o mesmo do site do fabricante do modelo. Trate sempre como faixa: "na casa de", não valor fechado.
2. **Volume por tarefa.** Um agente consome muito mais token que um chatbot, porque cada passo inclui contexto, definição de ferramentas e histórico. A mesma pergunta que custa centavos num chat pode custar múltiplos de dez numa tarefa com cinco ferramentas.
3. **Custo escondido de rede.** Requisição saindo de uma VPC para o endpoint do provedor pode gerar tráfego de saída. Em volume alto, isso aparece na fatura e ninguém sabe de onde veio.

| Item | Onde aparece | Como controlar |
|---|---|---|
| Inferência | Fatura do provedor de nuvem | Rateio por tag de projeto/recurso |
| Tráfego de saída | Fatura de rede | Endpoint privado, mesma região |
| Retentativa por throttling | Inferência duplicada | Quota preventiva e backoff |
| Contexto grande demais | Inferência | Compressão de contexto e cache |
| Cache frio | Inferência | Prompt caching, quando o modelo suporta |

O ponto de virada econômico costuma ser o cache. Em workload repetitivo — relatório diário, triagem de e-mail, conferência de nota — o mesmo prompt de sistema vai e volta centenas de vezes por dia. Com cache, o custo de entrada cai de forma relevante; sem cache, você paga o prompt inteiro em cada chamada.

---

## Onde a Nuvem Própria Perde

Esta seção existe porque a rota corporativa não é gratuita em nenhum sentido.

**Complexidade de credencial.** Três nuvens significam três modelos mentais de identidade. IAM, RBAC e service account não se parecem. Quem administra o agente precisa saber o suficiente de cada um para não travar num 403 opaco.

**Atraso de catálogo.** Modelo novo raramente chega no mesmo dia em todas as rotas. Bedrock, Foundry e Vertex têm calendários próprios, e versões mudam de nome no caminho. Quem precisa do modelo mais recente na semana do lançamento vai esperar.

**Preço nem sempre menor.** A nuvem cobra pelo serviço de servir o modelo. Em muitos casos, a mesma família de modelo sai mais barata numa chave direta do provedor. A conta só fecha quando você soma o valor da governança — e é legítimo decidir que ela não vale a diferença.

**Menos mobilidade.** Configuração amarrada a ARN, role e região não é portátil. Migrar de nuvem depois custa mais do que migrar de uma chave para outra.

**Dependência de quem entende do assunto.** Em empresa pequena sem time de nuvem, o gargalo não é o Hermes: é a concessão de role. Se ninguém no time sabe o que é uma identidade gerenciada, o ganho de governança vira fila de chamado.

E há um cenário em que a rota corporativa simplesmente não faz sentido: agente pessoal, de uma pessoa, rodando no notebook, com orçamento de teste. Ali uma chave com limite de gasto é mais honesta e mais barata que montar role.

---

## Checklist Antes de Migrar a Fatura

1. **Escolha a nuvem pelo contrato, não pelo modelo.** A que já tem processo de compra e time de plantão vence.
2. **Defina a identidade antes da chave.** Role, managed identity ou service account — com dono nomeado.
3. **Peça quota preventiva.** Descobrir o teto durante o pico é pior que pedir aumento antes.
4. **Fixe a região.** Latência, preço e residência de dado dependem dela.
5. **Ligue o log desde o primeiro dia.** CloudTrail, sign-in logs ou audit logs. Sem log, você perdeu o argumento de governança.
6. **Teste o caminho de falha.** Provedor indisponível precisa cair no fallback, não no silêncio.
7. **Meça uma tarefa real ponta a ponta.** Não estime por token de chat: rode a rotina de verdade e olhe a fatura três dias depois.

---

## FAQ

**Preciso escolher entre Bedrock, Foundry e Vertex?**
Não necessariamente. O Hermes trabalha com um provedor principal e fallback. O arranjo mais comum em empresa é principal na nuvem do contrato e fallback numa chave avulsa, para não parar quando a cota estoura.

**Guardrail da nuvem substitui as regras do agente?**
Não. Guardrail filtra conteúdo na borda do modelo. Ele não impede o agente de executar um comando errado, nem substitui aprovação de comando perigoso e política de ferramentas. São camadas diferentes.

**Dá para rodar sem nenhuma chave em disco?**
No Azure, sim: Entra ID com identidade gerenciada é keyless de verdade. No Bedrock, a role de instância cumpre o mesmo papel. No Vertex, o JSON da service account é um segredo — a alternativa é rodar em compute do Google Cloud com ADC, onde a identidade vem da instância.

**O custo fica maior ou menor que numa chave direta?**
Depende do modelo e do contrato. Como regra, a rota corporativa tende a custar igual ou um pouco mais por token, e compensa em governança. Se o volume for pequeno e o time não tiver nuvem, a chave direta ganha.

**Isso resolve a parte de LGPD?**
Resolve a parte de rastreabilidade, não a de base legal. Ter o dado processado na região escolhida e logado ajuda muito na prestação de contas, mas o tratamento ainda precisa de finalidade, base legal e contrato com o fornecedor.

---

## Veredito

Colocar o Hermes Agent na conta de nuvem da empresa é a decisão certa quando o agente deixou de ser experimento e virou operação com dono. O ganho não é de velocidade nem de preço: é de **rastreabilidade**. A inferência passa a ter identidade, log, quota e linha na fatura.

Para a maioria das empresas que já rodam alguma nuvem, a ordem prática é: começar pela nuvem que o time já sabe administrar, usar identidade em vez de chave sempre que a plataforma permitir, e só depois otimizar custo com cache e compressão de contexto.

Se o agente ainda é um teste de uma pessoa no notebook, a chave avulsa com limite de gasto continua sendo a resposta mais sensata. Governança sem operação é burocracia.

---

## Referências

- https://hermes-agent.nousresearch.com/docs/guides/aws-bedrock
- https://hermes-agent.nousresearch.com/docs/guides/azure-foundry
- https://hermes-agent.nousresearch.com/docs/guides/google-vertex
- https://hermes-agent.nousresearch.com/docs/integrations/providers
- https://hermes-agent.nousresearch.com/docs/user-guide/configuration
- https://hermes-agent.nousresearch.com/docs/user-guide/features/fallback-providers
- https://github.com/NousResearch/hermes-agent

---

**Comunidade Inteligência Agêntica** — encontros ao vivo, biblioteca de automações e suporte para quem está colocando agentes em produção: [entrar na comunidade](https://inteligenciaagentica.com.br/#oferta).
