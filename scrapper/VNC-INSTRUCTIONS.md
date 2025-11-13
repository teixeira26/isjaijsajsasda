# 📺 Ver el Navegador Docker con VNC

Este documento explica cómo visualizar el navegador de Playwright ejecutándose dentro del contenedor Docker.

## 🎯 Configuración Actual

El contenedor ahora incluye:
- **Xvfb**: Display virtual en `:99` (permite `headless=false`)
- **x11vnc**: Servidor VNC en puerto `5900` para visualización remota
- **Fluxbox**: Window manager ligero

## 🚀 Opción 1: VNC desde tu máquina local

### 1. Construir y ejecutar el contenedor

```bash
cd /home/terauser/Documentos/Repositorios/ubuntu/ubuntu-law-scrapper
docker-compose down
docker-compose build --no-cache
docker-compose up
```

### 2. Instalar un cliente VNC

**En Ubuntu/Linux:**
```bash
sudo apt-get install tigervnc-viewer
```

**En macOS:**
```bash
brew install --cask vnc-viewer
```

**En Windows:**
Descarga [RealVNC Viewer](https://www.realvnc.com/en/connect/download/viewer/)

### 3. Conectar al VNC

```bash
vncviewer localhost:5900
```

O abre tu cliente VNC y conecta a: `localhost:5900`

**No necesitas contraseña** - el servidor VNC está configurado sin password para desarrollo.

## 🌐 Opción 2: VNC desde EC2 (servidor remoto)

### 1. En el servidor EC2, asegúrate que el puerto 5900 esté abierto

Edita el security group de EC2 para permitir:
- Puerto 5900 (VNC)
- Desde tu IP o 0.0.0.0/0 (menos seguro)

### 2. Construir y ejecutar

```bash
cd /path/to/ubuntu-law-scrapper
docker-compose down
docker-compose build --no-cache
docker-compose up -d
```

### 3. Crear túnel SSH (más seguro)

Desde tu máquina local:
```bash
ssh -L 5900:localhost:5900 usuario@tu-servidor-ec2.amazonaws.com
```

Luego conecta con VNC a `localhost:5900`

### 4. O conectar directamente

```bash
vncviewer tu-servidor-ec2.amazonaws.com:5900
```

## 🔍 Verificar que VNC está funcionando

```bash
# Ver logs del contenedor
docker logs ubuntu-law-api

# Deberías ver:
# 📺 Iniciando servidor VNC en puerto 5900...
# ✅ VNC iniciado - Conéctate con: localhost:5900
```

## ⚙️ Configuración

### Activar/Desactivar VNC

Edita `docker-compose.yml`:

```yaml
environment:
  - ENABLE_VNC=true   # true = activado, false = desactivado
```

### Cambiar resolución de pantalla

Edita `Dockerfile`, línea del Xvfb:

```bash
Xvfb :99 -screen 0 1920x1080x24  # Cambia 1920x1080 a tu resolución
```

## 🎨 Lo que verás

Cuando conectes con VNC, verás:
- ✅ El escritorio virtual de Fluxbox
- ✅ El navegador Chromium abriéndose cuando se ejecute un scraping con `headless=false`
- ✅ El CAPTCHA cargándose en tiempo real
- ✅ Las interacciones de Playwright

## 🐛 Debugging

### El navegador no aparece

1. Verifica que `PLAYWRIGHT_HEADLESS=false` en `.env`
2. Verifica que `ENABLE_VNC=true` en `docker-compose.yml`
3. Revisa los logs: `docker logs ubuntu-law-api`

### VNC no se conecta

```bash
# Verificar que el puerto está expuesto
docker port ubuntu-law-api

# Debería mostrar:
# 5900/tcp -> 0.0.0.0:5900
```

### Pantalla negra en VNC

Esto es normal - espera a que se ejecute un scraping y el navegador aparecerá.

## 🎯 Ejemplo completo

```bash
# 1. Reconstruir
docker-compose build --no-cache

# 2. Iniciar
docker-compose up

# 3. En otra terminal, conectar VNC
vncviewer localhost:5900

# 4. Ejecutar un scraping (desde otra terminal o API)
curl -X POST http://localhost:8081/public/search \
  -H "Content-Type: application/json" \
  -H "X-API-Key: tu-key" \
  -d '{"jurisdiction": "2", "number": "23517", "year": "2025"}'

# 5. Ver el navegador abrirse en VNC! 🎉
```

## 💡 Tips

- El navegador aparece SOLO cuando se ejecuta un scraping
- Puedes dejar VNC conectado y ver múltiples ejecuciones
- Si `headless=true`, no verás nada (usa `headless=false`)
- El servidor VNC consume pocos recursos cuando no está en uso

## 🔒 Seguridad

⚠️ **IMPORTANTE**: Este setup es para desarrollo/debugging
- VNC sin contraseña solo es seguro en localhost
- En producción, usa túneles SSH o configura contraseña VNC
- No expongas el puerto 5900 públicamente sin autenticación
