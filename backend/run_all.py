"""
Launcher — starts all four Campus Intelligence Dashboard MCP servers simultaneously.
Usage: python run_all.py
Press Ctrl+C to shut down all servers gracefully.
"""

import subprocess
import sys
import signal
import os
from pathlib import Path

# ---------------------------------------------------------------------------
# Configuration
# ---------------------------------------------------------------------------

SERVERS = [
    {"name": "Library",    "module": "library_server",   "port": 8001, "color": "\033[94m"},  # Blue
    {"name": "Cafeteria",  "module": "cafeteria_server",  "port": 8002, "color": "\033[92m"},  # Green
    {"name": "Events",     "module": "events_server",     "port": 8003, "color": "\033[93m"},  # Yellow
    {"name": "Academics",  "module": "academics_server",  "port": 8004, "color": "\033[95m"},  # Magenta
]

RESET = "\033[0m"
BOLD = "\033[1m"

# ---------------------------------------------------------------------------
# Banner
# ---------------------------------------------------------------------------

def print_banner() -> None:
    banner = f"""
{BOLD}╔══════════════════════════════════════════════════════════╗
║         Campus Intelligence Dashboard — Backend        ║
╠══════════════════════════════════════════════════════════╣
║  Library   Server  →  http://localhost:8001              ║
║  Cafeteria Server  →  http://localhost:8002              ║
║  Events    Server  →  http://localhost:8003              ║
║  Academics Server  →  http://localhost:8004              ║
╠══════════════════════════════════════════════════════════╣
║  Press Ctrl+C to stop all servers                        ║
╚══════════════════════════════════════════════════════════╝{RESET}
"""
    print(banner)

# ---------------------------------------------------------------------------
# Main
# ---------------------------------------------------------------------------

def main() -> None:
    print_banner()

    backend_dir = Path(__file__).parent.resolve()
    processes: list[subprocess.Popen] = []

    for server in SERVERS:
        color = server["color"]
        name = server["name"]
        print(f"{color}[{name}]{RESET} Starting on port {server['port']}...")

        cmd = [
            sys.executable, "-m", "uvicorn",
            f"{server['module']}:app",
            "--host", "0.0.0.0",
            "--port", str(server["port"]),
            "--reload",
        ]

        proc = subprocess.Popen(
            cmd,
            cwd=str(backend_dir),
            stdout=subprocess.PIPE,
            stderr=subprocess.STDOUT,
        )
        processes.append(proc)
        print(f"{color}[{name}]{RESET} PID {proc.pid} — http://localhost:{server['port']}")

    print(f"\n{BOLD}All servers started. Streaming logs below...{RESET}\n")

    # --- Graceful shutdown on Ctrl+C ---
    def shutdown(signum, frame):
        print(f"\n{BOLD}Shutting down all servers...{RESET}")
        for proc, server in zip(processes, SERVERS):
            color = server["color"]
            try:
                proc.terminate()
                proc.wait(timeout=5)
                print(f"{color}[{server['name']}]{RESET} Stopped (PID {proc.pid})")
            except Exception:
                proc.kill()
                print(f"{color}[{server['name']}]{RESET} Force-killed (PID {proc.pid})")
        print(f"{BOLD}All servers stopped. Goodbye!{RESET}")
        sys.exit(0)

    signal.signal(signal.SIGINT, shutdown)
    signal.signal(signal.SIGTERM, shutdown)

    # --- Stream output from all processes ---
    import threading
    import time

    def stream_output(proc, server):
        if proc.stdout is None:
            return
        for line in iter(proc.stdout.readline, b''):
            if line:
                text = line.decode("utf-8", errors="replace").rstrip()
                print(f"{server['color']}[{server['name']}]{RESET} {text}")
        
        # When loop ends, process has likely exited
        proc.wait() # Ensure we get the return code
        print(f"\n{server['color']}[{server['name']}]{RESET} \033[91mProcess exited with code {proc.returncode}{RESET}")

    for proc, server in zip(processes, SERVERS):
        t = threading.Thread(target=stream_output, args=(proc, server), daemon=True)
        t.start()

    try:
        while True:
            time.sleep(1)
            # Exit loop if all processes have stopped
            if all(p.poll() is not None for p in processes):
                break
    except KeyboardInterrupt:
        shutdown(None, None)


if __name__ == "__main__":
    main()
