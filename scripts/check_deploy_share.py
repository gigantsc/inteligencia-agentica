"""Diagnostico rapido do share SMB de deploy (rodar em cron)."""
import os
import socket

HOST = "100.97.222.112"
PATHS = [
    r"\\100.97.222.112\D\projetos",
    r"\\100.97.222.112\D\projetos\inteligencia-agentica",
]

for port in (445, 139):
    s = socket.socket()
    s.settimeout(3)
    try:
        s.connect((HOST, port))
        print(f"porta {port}: aberta")
    except Exception as exc:  # noqa: BLE001
        print(f"porta {port}: {exc}")
    finally:
        s.close()

for p in PATHS:
    try:
        entries = os.listdir(p)
        print(f"{p}: OK ({len(entries)} entradas)")
    except Exception as exc:  # noqa: BLE001
        print(f"{p}: {type(exc).__name__}: {exc}")
