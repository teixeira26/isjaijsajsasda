# Usar imagen oficial de Playwright con Python (versión más reciente)
FROM mcr.microsoft.com/playwright/python:v1.48.0-jammy

# Variables de entorno
ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONUNBUFFERED=1
ENV PYTHONPATH=/app
ENV PIP_DISABLE_PIP_VERSION_CHECK=1
ENV PIP_NO_CACHE_DIR=1

# Variables para Node.js y threading
ENV UV_THREADPOOL_SIZE=4
ENV NODE_OPTIONS="--max-old-space-size=512 --no-deprecation"
ENV PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1

# Variables para Xvfb (permite headless=false en servidores sin pantalla)
ENV DISPLAY=:99
ENV DISPLAY_NUM=99

# Crear directorio de trabajo
WORKDIR /app

# Configurar para instalación no-interactiva
ENV DEBIAN_FRONTEND=noninteractive
ENV TZ=America/Argentina/Buenos_Aires

# Instalar x11vnc y herramientas para visualización del navegador
RUN apt-get update && apt-get install -y \
    x11vnc \
    fluxbox \
    x11-utils \
    procps \
    && rm -rf /var/lib/apt/lists/*

# Copiar requirements.txt e instalar dependencias Python
COPY requirements.txt .

# Instalar todas las dependencias incluyendo playwright
RUN python -m pip install --quiet --no-warn-script-location -r requirements.txt

# Copiar el código de la aplicación
COPY . .

# Crear directorios necesarios
RUN mkdir -p /app/logs /app/data

# Crear script de inicialización con Xvfb y VNC
RUN echo '#!/bin/bash\n\
set -e\n\
\n\
# Configurar threading para Docker\n\
export PYTHONTHREADS=1\n\
export PYMONGO_MAX_POOL_SIZE=${PYMONGO_MAX_POOL_SIZE:-5}\n\
export PYMONGO_MIN_POOL_SIZE=${PYMONGO_MIN_POOL_SIZE:-1}\n\
export UVICORN_WORKERS=1\n\
\n\
# Limpiar locks de Xvfb previos\n\
rm -f /tmp/.X99-lock /tmp/.X11-unix/X99 2>/dev/null || true\n\
\n\
# Crear directorio para Xvfb con permisos correctos\n\
mkdir -p /tmp/.X11-unix\n\
chmod 1777 /tmp/.X11-unix\n\
\n\
# Matar cualquier Xvfb previo\n\
pkill -9 Xvfb 2>/dev/null || true\n\
sleep 1\n\
\n\
# Iniciar Xvfb SIEMPRE en contenedores Docker (permite headless=false)\n\
echo "🖥️ Iniciando Xvfb en display :99..."\n\
Xvfb :99 -screen 0 1920x1080x24 -ac +extension GLX +render -noreset &\n\
XVFB_PID=$!\n\
export DISPLAY=:99\n\
\n\
# Esperar a que Xvfb esté realmente listo\n\
echo "⏳ Esperando a que Xvfb esté listo..."\n\
for i in {1..10}; do\n\
    if xdpyinfo -display :99 >/dev/null 2>&1; then\n\
        echo "✅ Xvfb iniciado correctamente (PID: $XVFB_PID)"\n\
        break\n\
    fi\n\
    sleep 1\n\
done\n\
\n\
# Iniciar servidor VNC para visualización (puerto 5900)\n\
if [ "${ENABLE_VNC}" = "true" ]; then\n\
    echo "📺 Iniciando servidor VNC en puerto 5900..."\n\
    x11vnc -display :99 -forever -nopw -quiet -bg -xkb\n\
    sleep 2\n\
    if pgrep x11vnc > /dev/null; then\n\
        echo "✅ VNC iniciado - Conéctate con: localhost:5900"\n\
        echo "   Usa: vncviewer localhost:5900"\n\
    else\n\
        echo "❌ VNC falló al iniciar - pero continuando sin VNC"\n\
    fi\n\
fi\n\
\n\
echo "   PLAYWRIGHT_HEADLESS=${PLAYWRIGHT_HEADLESS:-not set}"\n\
echo "   ENABLE_VNC=${ENABLE_VNC:-false}"\n\
\n\
if [ ! -f /app/.browsers_installed ]; then\n\
    echo "📦 Instalando navegadores de Playwright..."\n\
    export UV_THREADPOOL_SIZE=2\n\
    export NODE_OPTIONS="--max-old-space-size=256"\n\
    timeout 300 python -c "import subprocess; subprocess.run([\"python\", \"-m\", \"playwright\", \"install\", \"chromium\"], check=True)" || {\n\
        echo "⚠️ Instalación de navegadores falló, pero continuando..."\n\
    }\n\
    touch /app/.browsers_installed\n\
    echo "✅ Instalación de navegadores completada"\n\
fi\n\
\n\
echo "🚀 Iniciando aplicación..."\n\
exec "$@"' > /app/init.sh && chmod +x /app/init.sh

# Crear script de aplicación optimizado para Docker
RUN echo '#!/usr/bin/env python3\n\
import os\n\
import sys\n\
\n\
# Configurar threading específicamente para Docker\n\
os.environ["PYMONGO_MAX_POOL_SIZE"] = os.environ.get("PYMONGO_MAX_POOL_SIZE", "5")\n\
os.environ["PYMONGO_MIN_POOL_SIZE"] = os.environ.get("PYMONGO_MIN_POOL_SIZE", "1")\n\
\n\
# Importar y ejecutar la aplicación original\n\
if __name__ == "__main__":\n\
    exec(open("api_server.py").read())' > /app/api_docker.py && chmod +x /app/api_docker.py

# Exponer puertos
EXPOSE 8081
EXPOSE 5900

# NOTA: Ejecutamos como root porque Xvfb necesita crear /tmp/.X11-unix
# En producción, considera usar un usuario no-root y pre-crear los directorios

# Comando por defecto para ejecutar la API con inicialización
ENTRYPOINT ["/app/init.sh"]
CMD ["python", "api_docker.py"] 