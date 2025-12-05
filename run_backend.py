#!/usr/bin/env python3
import subprocess
import sys

if __name__ == "__main__":
    try:
        subprocess.run([sys.executable, "backend/app.py"], check=True)
    except KeyboardInterrupt:
        print("\nBackend server stopped")
    except Exception as e:
        print(f"Error running backend: {e}")
        sys.exit(1)
