import os
import shutil
import sys

def sync():
    src_base = r"D:\DevCod\inteligencia-agentica"
    dst_base = r"\\100.97.222.112\D\projetos\inteligencia-agentica"
    
    if not os.path.exists(dst_base):
        print(f"⚠️ Destino {dst_base} não acessível no momento (rede/VPN offline ou caminho não montado). Continuando com indexnow e git.")
        return False
        
    excluded_dirs = {"data", "templates", "partials", "scripts", "node_modules", ".git", ".hermes"}
    required_dirs = ["static", "blog", "tags", "content", "gtm", "ferramentas-hermes-agent"]
    dirs_to_copy = [d for d in required_dirs if os.path.isdir(os.path.join(src_base, d))]

    # Descobre automaticamente as pastas de páginas na raiz (artigos legados,
    # cases, ao-vivo, produtos etc.) para não depender de lista manual.
    for name in sorted(os.listdir(src_base)):
        full = os.path.join(src_base, name)
        if name in excluded_dirs or name in dirs_to_copy:
            continue
        if os.path.isdir(full) and os.path.exists(os.path.join(full, "index.html")):
            dirs_to_copy.append(name)

    files_to_copy = ["index.html", "site.config.js", "sitemap.xml", "llms.txt", "llms-full.txt", "feed.xml", "robots.txt", "_redirects", "video-inicial.mp4", "papai-noel-miguel.mp4", "guardiao-miguel.mp4", "fada-maria.mp4"]

    import subprocess

    print(f"📦 {len(dirs_to_copy)} diretórios para sincronizar (assets primeiro)")
    for d in dirs_to_copy:
        src_dir = os.path.join(src_base, d)
        dst_dir = os.path.join(dst_base, d)
        if os.path.exists(src_dir):
            subprocess.run(["robocopy", src_dir, dst_dir, "/E"], shell=True)
            print(f"✅ Sincronizado diretório: {d}")
            
    for f in files_to_copy:
        src_file = os.path.join(src_base, f)
        dst_file = os.path.join(dst_base, f)
        if os.path.exists(src_file):
            shutil.copy2(src_file, dst_file)
            print(f"✅ Sincronizado arquivo: {f}")
            
    print("🚀 Sincronização com o servidor concluída com sucesso!")
    return True

if __name__ == "__main__":
    sync()
