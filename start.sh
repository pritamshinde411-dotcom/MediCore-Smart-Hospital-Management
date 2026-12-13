#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
command -v node >/dev/null || { echo 'Node.js is required.'; exit 1; }
command -v python3 >/dev/null || { echo 'Python 3 is required.'; exit 1; }
command -v javac >/dev/null || { echo 'JDK (javac) is required.'; exit 1; }
mkdir -p build/java
javac -d build/java services/java/OperationsService.java
python3 services/analytics.py & PY_PID=$!
java -cp build/java medicore.OperationsService & JAVA_PID=$!
node server.js & NODE_PID=$!
cleanup(){ kill "$PY_PID" "$JAVA_PID" "$NODE_PID" 2>/dev/null || true; }
trap cleanup EXIT INT TERM
sleep 2
if command -v xdg-open >/dev/null; then xdg-open http://127.0.0.1:3000 >/dev/null 2>&1 || true; fi
wait "$NODE_PID"
