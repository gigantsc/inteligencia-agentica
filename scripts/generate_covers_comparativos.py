"""Capas das comparações (série Hermes Agent vs X) no padrão Cyber-Classicism.

Uso:
    python scripts/generate_covers_comparativos.py [slug ...]

Sem argumentos, gera todas as capas pendentes. Prompts ficam abaixo de ~400
caracteres porque a rota antigravity do OmniRoute devolve 402 em prompts longos.
"""
import json
import os
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import generate_cover_omniroute as G  # noqa: E402

KICKER = "INTELIGÊNCIA AGÊNTICA  •  COMPARATIVO"

TARGETS = {
    "vs-openclaw": {
        "file": "hermes-agent-vs-openclaw.jpg",
        "prompt": "Dark cyber-classicism cover art, no text. Obsidian #07070A void, cyan #00E5FF and gold #DFBA6B light. A white marble bust of Hermes with winged helmet stands at a crossroads of two glowing fiber corridors; one dissolves into darkness behind him, the other burns bright ahead. Chiaroscuro, photorealistic 8k.",
        "kicker": KICKER,
        "title1": "OpenClaw ou Hermes Agent:",
        "title2": "Migrar ou Ficar em 2026?",
        "subtitle": "Memória, canais, custo operacional e o que dói na migração",
    },
    "vs-autogpt": {
        "file": "hermes-agent-vs-autogpt.jpg",
        "prompt": "Dark cyber-classicism cover art, no text. Obsidian #07070A, cyan #00E5FF, gold #DFBA6B. A white marble bust of Hermes with winged helmet watches a chaotic knot of glowing gears and looping arrows, while one clean cyan path cuts straight through the tangle toward the light. Chiaroscuro, photorealistic 8k.",
        "kicker": KICKER,
        "title1": "Hermes Agent vs. AutoGPT:",
        "title2": "Autonomia de Verdade?",
        "subtitle": "Loop infinito vs tarefa concluída com verificação",
    },
    "vs-devin": {
        "file": "hermes-agent-vs-devin.jpg",
        "prompt": "Dark cyber-classicism cover art, no text. Obsidian #07070A background, electric cyan #00E5FF and gold #DFBA6B rim light. A white marble bust of Hermes with winged helmet beside a floating holographic terminal that pours streams of code into a sealed glass sandbox cube. Chiaroscuro, photorealistic 8k.",
        "kicker": KICKER,
        "title1": "Hermes Agent vs. Devin:",
        "title2": "Quem Entrega Código?",
        "subtitle": "Agente remoto caro vs operação na sua própria máquina",
    },
    "vs-cursor": {
        "file": "hermes-agent-vs-cursor.jpg",
        "prompt": "Dark cyber-classicism cover art, no text. Obsidian #07070A, cyan #00E5FF, gold #DFBA6B. A white marble bust of Hermes with winged helmet faces a floating luminous code editor window; a thin cyan cursor beam bridges the two, while dim server racks wait in the dark behind. Chiaroscuro, photorealistic 8k.",
        "kicker": KICKER,
        "title1": "Hermes Agent vs. Cursor:",
        "title2": "Editor ou Agente 24/7?",
        "subtitle": "Ajuda enquanto você digita vs trabalho sem você olhando",
    },
    "vs-claude": {
        "file": "hermes-agent-vs-claude.jpg",
        "prompt": "Dark cyber-classicism cover art, no text. Obsidian #07070A void, cyan #00E5FF and amber-gold #DFBA6B. A white marble bust of Hermes with winged helmet beside a polished obsidian chat orb glowing warm gold; cyan filaments run from the orb into the bust, which radiates into the dark. Chiaroscuro, photorealistic 8k.",
        "kicker": KICKER,
        "title1": "Hermes Agent vs. Claude:",
        "title2": "Chatbot ou Agente?",
        "subtitle": "Raciocínio brilhante com memória que reinicia toda sessão",
    },
    "vs-gemini": {
        "file": "hermes-agent-vs-gemini.jpg",
        "prompt": "Dark cyber-classicism cover art, no text. Obsidian #07070A, cyan #00E5FF, gold #DFBA6B. A white marble bust of Hermes with winged helmet stands between a bright multicolored cloud sphere and a private obsidian vault lit by a single cyan beam; the vault side is brighter. Chiaroscuro, photorealistic 8k.",
        "kicker": KICKER,
        "title1": "Hermes Agent vs. Gemini:",
        "title2": "Ecossistema ou Soberania?",
        "subtitle": "Workspace integrado vs dados que nunca saem do seu servidor",
    },
    "vs-perplexity": {
        "file": "hermes-agent-vs-perplexity.jpg",
        "prompt": "Dark cyber-classicism cover art, no text. Obsidian #07070A, cyan #00E5FF, gold #DFBA6B. A white marble bust of Hermes with winged helmet holds a glowing magnifier over a luminous web of cited sources, cyan threads pulling knowledge down into a solid golden artifact on a stone table. Chiaroscuro, photorealistic 8k.",
        "kicker": KICKER,
        "title1": "Hermes Agent vs. Perplexity:",
        "title2": "Buscar ou Executar?",
        "subtitle": "Resposta com fonte vs trabalho feito e entregue",
    },
    "vs-copilot": {
        "file": "hermes-agent-vs-copilot.jpg",
        "prompt": "Dark cyber-classicism cover art, no text. Obsidian #07070A, cyan #00E5FF, gold #DFBA6B. A white marble bust of Hermes with winged helmet beside a floating IDE panel showing ghost autocomplete lines; cyan sparks fall from the panel onto a dark server floor below. Chiaroscuro, photorealistic 8k.",
        "kicker": KICKER,
        "title1": "Hermes Agent vs. Copilot:",
        "title2": "Autocomplete ou Operação?",
        "subtitle": "Sugestão de linha vs pipeline inteiro rodando sozinho",
    },
    "vs-windsurf": {
        "file": "hermes-agent-vs-windsurf.jpg",
        "prompt": "Dark cyber-classicism cover art, no text. Obsidian #07070A, cyan #00E5FF, gold #DFBA6B. A white marble bust of Hermes with winged helmet rides a luminous cyan wave through obsidian space, surrounded by small floating code panels and golden sparks. Chiaroscuro, photorealistic 8k.",
        "kicker": KICKER,
        "title1": "Hermes Agent vs. Windsurf:",
        "title2": "IDE ou Agente?",
        "subtitle": "Editor inteligente vs agente que opera fora do editor",
    },
    "vs-gpt4": {
        "file": "hermes-agent-vs-gpt4.jpg",
        "prompt": "Dark cyber-classicism cover art, no text. Obsidian #07070A, cyan #00E5FF, gold #DFBA6B. A white marble bust of Hermes with winged helmet plugs a glowing golden brain-core into a mechanical agent chassis wired with cyan cables, sparks of light at the junction. Chiaroscuro, photorealistic 8k.",
        "kicker": KICKER,
        "title1": "Hermes Agent vs. GPT-4:",
        "title2": "Modelo ou Agente?",
        "subtitle": "Inteligência bruta vs o corpo que executa o trabalho",
    },
    "vs-claude-code": {
        "file": "hermes-agent-vs-claude-code.jpg",
        "prompt": "Dark cyber-classicism cover art, no text. Obsidian #07070A, cyan #00E5FF, gold #DFBA6B. A white marble bust of Hermes with winged helmet in a dark terminal room, cascading cyan command lines reflected on the marble, a single golden light above. Chiaroscuro, photorealistic 8k.",
        "kicker": KICKER,
        "title1": "Hermes Agent vs. Claude Code:",
        "title2": "Sessão ou Operação?",
        "subtitle": "Coding profundo no terminal vs continuidade fora dele",
    },
}


def main():
    keys = sys.argv[1:] or list(TARGETS)
    key = os.environ["OMI_API_KEY"]
    attempts = int(os.environ.get("COVER_ATTEMPTS", "4"))
    sleep_s = int(os.environ.get("COVER_SLEEP", "25"))
    log_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "cover_status.json")
    status = {}
    if os.path.exists(log_path):
        status = json.load(open(log_path, encoding="utf-8"))

    for name in keys:
        cfg = TARGETS[name]
        out = os.path.join(G.STATIC_DIR, cfg["file"])
        if os.path.exists(out) and os.path.getsize(out) > 100_000:
            print(f"skip {name} (já existe)", flush=True)
            status[name] = "done"
            continue
        print(f"=> {name} prompt={len(cfg['prompt'])} chars", flush=True)
        for i in range(1, attempts + 1):
            try:
                img = G.generate_base(cfg["prompt"], key)
            except Exception as exc:
                print(f"   tent {i}: {exc}", flush=True)
                status[name] = f"retry: {exc}"[:160]
                time.sleep(sleep_s)
                continue
            G.build_cover(img, cfg, out)
            size = os.path.getsize(out)
            print(f"   OK {out} ({size} bytes)", flush=True)
            status[name] = "done"
            break
        else:
            print(f"   FALHOU {name}", flush=True)
    with open(log_path, "w", encoding="utf-8") as fh:
        json.dump(status, fh, ensure_ascii=False, indent=2)
    print("status:", json.dumps(status, ensure_ascii=False), flush=True)


if __name__ == "__main__":
    main()