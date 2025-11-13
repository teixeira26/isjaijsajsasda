#!/bin/bash
# Script helper para ejecutar con Xvfb (permite headless=false en servidores)
# Útil para desarrollo local o testing

set -e

echo "🖥️ Iniciando Xvfb en display :99..."
Xvfb :99 -screen 0 1920x1080x24 -ac +extension GLX +render -noreset &
XVFB_PID=$!
export DISPLAY=:99

echo "✅ Xvfb iniciado (PID: $XVFB_PID)"
echo "⏳ Esperando 2 segundos para que Xvfb esté listo..."
sleep 2

echo "🚀 Ejecutando comando: $@"
"$@"

# Cleanup
echo "🧹 Deteniendo Xvfb..."
kill $XVFB_PID 2>/dev/null || true
echo "✅ Listo"
