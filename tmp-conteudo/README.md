# Caixa de entrada do Muse

Jogue aqui os arquivos `.md` gerados no Muse. A esteira pega **um por dia** (o mais antigo primeiro), transforma no padrão do blog, publica em `inteligenciaagentica.com.br` e prepara as copies das redes.

## Formato aceito

Pode ser **texto puro**, sem frontmatter. Exemplo mínimo:

```md
# Título do artigo

Primeiro parágrafo que resume a ideia (vira o summary).

## Seção
Texto...
```

O que a esteira faz com o seu texto:

1. Cria o frontmatter completo (`title`, `date` = dia da publicação, `lastmod`, `summary`, `tags`, `keywords`, `author`, `image`, `draft: false`).
2. Ajusta as seções obrigatórias do padrão: abertura `> **Em resumo:**`, `## FAQ`, `## Veredito`, `## Referências` e o CTA da comunidade.
3. Gera a capa 1200x912 Cyber-Classicism com a data do dia.
4. Roda o gate de qualidade (`check_post.py`), build, deploy na VPS e IndexNow.
5. Gera as copies de Instagram, Threads, Facebook, LinkedIn e X em `content/social/<slug>/`.
6. Move o `.md` original para `_publicados/`.

## Redes sociais

O envio está **bloqueado** enquanto `social_liberado` for `false` em `.config.json`. Quando você avisar que a conta `inteligenciaagentica` está conectada no MultiPost, eu troco para `true` e a esteira passa a agendar o post do dia para **09:00** nas redes configuradas.

## Regras

- Não coloque imagem no `.md`; a capa é gerada no padrão.
- Um artigo por arquivo.
- O título pode ser `# Título` ou a primeira linha do arquivo.
- Evite conteúdo duplicado de artigo já publicado: a esteira verifica o slug antes de publicar.
