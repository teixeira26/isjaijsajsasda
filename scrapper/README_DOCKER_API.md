# Ubuntu Law Python - Docker & API Setup

## 🚀 Resumen

Este proyecto ahora incluye:

1. **🐳 Dockerización completa** - Contenedor para fácil despliegue
2. **🌐 API REST** - Endpoints para consultas públicas y gestión del scraper
3. **💊 Health Check** - Monitoreo del estado de los servicios
4. **⚙️ Configuración flexible** - Timeouts y parámetros ajustables

## 📋 Requisitos

- Docker y Docker Compose
- Archivo `.env` configurado
- Credenciales de AWS S3 y MongoDB

## 🛠️ Instalación y Configuración

### 1. Configurar Variables de Entorno

```bash
# Copiar archivo de ejemplo
cp env.example .env

# Editar con tus credenciales
nano .env
```

Asegúrate de configurar:
```env
AWS_ACCESS_KEY_ID=tu_access_key
AWS_SECRET_ACCESS_KEY=tu_secret_key
AWS_REGION=us-east-1
AWS_BUCKET_NAME=tu-bucket-name
MONGO_CONNECTION_STRING=mongodb+srv://usuario:password@cluster.mongodb.net/
MONGO_DATABASE_NAME=tu-database
```

### 2. Hacer Ejecutable el Script de Inicio

```bash
chmod +x start.sh
```

## 🚀 Uso

### Iniciar Servicios

```bash
./start.sh start
```

### Otros Comandos

```bash
./start.sh stop      # Detener servicios
./start.sh restart   # Reiniciar servicios
./start.sh logs      # Ver logs en tiempo real
./start.sh health    # Verificar estado
./start.sh help      # Mostrar ayuda
```

## 🌐 API REST

### Endpoints Disponibles

#### 1. Health Check
```bash
GET /health
```

Respuesta:
```json
{
  "status": "healthy",
  "timestamp": "2024-01-15T10:30:00",
  "version": "1.0.0",
  "services": {
    "mongodb": "connected",
    "aws_s3": "configured",
    "target_website": "accessible",
    "scraper": "idle"
  }
}
```

#### 2. Consulta Pública de Expedientes
```bash
POST /search/public
Content-Type: application/json

{
  "jurisdiccion": "1",
  "numero": "123456",
  "anio": "2023"
}
```

Respuesta:
```json
{
  "success": true,
  "data": {
    "expediente": "123456/2023",
    "jurisdiccion": "CIV - Cámara Nacional de Apelaciones en lo Civil",
    "jurisdiccion_codigo": "1",
    "info": {
      "encontrado": true,
      "detalles": {...},
      "actuaciones": [...],
      "partes": [...]
    }
  },
  "timestamp": "2024-01-15T10:30:00"
}
```

#### 3. Lista de Jurisdicciones
```bash
GET /jurisdicciones
```

#### 4. Estado del Scraper
```bash
GET /scraper/status
```

#### 5. Iniciar Scraper
```bash
POST /scraper/start
```

### Ejemplos de Uso de la API

```bash
# Health check
curl http://localhost:8000/health

# Consulta pública
curl -X POST http://localhost:8000/search/public \
  -H "Content-Type: application/json" \
  -d '{
    "jurisdiccion": "1",
    "numero": "123456",
    "anio": "2023"
  }'

# Ver jurisdicciones disponibles
curl http://localhost:8000/jurisdicciones

# Iniciar scraper
curl -X POST http://localhost:8000/scraper/start
```

## ⚙️ Scraper Configurable

### Uso Básico

```bash
# Activar entorno virtual
source .venv/bin/activate

# Scraper básico
python run_scraper_configurable.py

# Modo rápido (sin PDFs, timeout corto)
python run_scraper_configurable.py --quick

# Modo producción (paralelo, timeout largo)
python run_scraper_configurable.py --production
```

### Opciones Avanzadas

```bash
# Timeout personalizado de 45 minutos
python run_scraper_configurable.py --processing-timeout 45

# Modo paralelo con 4 workers
python run_scraper_configurable.py --mode parallel --workers 4

# Saltar descarga de PDFs para ir más rápido
python run_scraper_configurable.py --skip-pdfs

# Límite de expedientes por usuario
python run_scraper_configurable.py --max-expedientes 50

# Configuración completa
python run_scraper_configurable.py \
  --mode parallel \
  --workers 3 \
  --max-pages 20 \
  --processing-timeout 60 \
  --max-expedientes 100 \
  --verbose
```

### Parámetros Disponibles

| Parámetro | Descripción | Default |
|-----------|-------------|---------|
| `--mode` | single o parallel | single |
| `--workers` | Número de workers paralelos | 3 |
| `--max-pages` | Máximo páginas por usuario | 10 |
| `--processing-timeout` | Timeout en minutos | 30 |
| `--max-expedientes` | Límite expedientes por usuario | Sin límite |
| `--skip-pdfs` | Saltar descarga de PDFs | False |
| `--verbose` | Logging detallado | False |
| `--quick` | Modo rápido predefinido | False |
| `--production` | Modo producción predefinido | False |

## 🐳 Docker

### Estructura de Contenedores

- **ubuntu-law-api**: Aplicación principal con FastAPI

### Configuración de Docker

#### docker-compose.yml
- Puerto 8000 para API
- Health checks automáticos
- Volúmenes para logs y datos

#### Dockerfile
- Python 3.9 slim
- Playwright con Chromium
- Usuario no-root para seguridad
- Dependencias optimizadas

### Comandos Docker Manuales

```bash
# Construir imagen
docker build -t ubuntu-law-api .

# Ejecutar contenedor
docker run -d \
  --name ubuntu-law-api \
  -p 8000:8000 \
  --env-file .env \
  ubuntu-law-api

# Ver logs
docker logs -f ubuntu-law-api

# Ejecutar comando dentro del contenedor
docker exec -it ubuntu-law-api bash
```



## 📊 Monitoreo

### Health Check Automático

Docker Compose incluye health checks que verifican:
- Respuesta de la API en `/health`
- Estado de MongoDB
- Estado de AWS S3
- Accesibilidad del sitio web objetivo

### Logs

```bash
# Ver logs de todos los servicios
./start.sh logs

# Ver logs específicos
docker logs ubuntu-law-api
```

### Métricas

El endpoint `/health` proporciona información sobre:
- Estado de conexiones
- Última ejecución del scraper
- Versión de la aplicación
- Timestamp de verificación

## 🚨 Solución de Problemas

### Problema: Timeout de 15 minutos

**Síntoma**: "⚠️ Timeout de 15 minutos alcanzado. Tareas pendientes: X"

**Solución**:
```bash
# Aumentar timeout a 45 minutos
python run_scraper_configurable.py --processing-timeout 45

# O modo rápido sin PDFs
python run_scraper_configurable.py --quick
```

### Problema: Variables de entorno no se cargan

**Síntoma**: Errores de conexión a MongoDB o AWS

**Solución**:
1. Verificar que `.env` existe y está bien formateado
2. Ejecutar `python check_config.py`
3. Usar el entorno virtual correcto

### Problema: Contenedor no inicia

**Síntoma**: Docker container exits immediately

**Solución**:
```bash
# Verificar logs
docker logs ubuntu-law-api

# Verificar archivo .env
./start.sh health

# Reconstruir imagen
docker-compose build --no-cache
```

### Problema: API no responde

**Síntoma**: Connection refused en puerto 8000

**Solución**:
```bash
# Verificar estado del contenedor
docker ps

# Verificar health check
./start.sh health

# Reiniciar servicios
./start.sh restart
```

## 🔄 Flujo de Trabajo Recomendado

### Desarrollo
1. `./start.sh start` - Iniciar servicios
2. Probar API en http://localhost:8000/docs
3. Ejecutar scraper con `python run_scraper_configurable.py --quick`

### Testing
1. `python check_config.py` - Verificar configuración
2. `curl http://localhost:8000/health` - Verificar API
3. Probar consulta pública con expediente conocido

### Producción
1. `./start.sh start` - Iniciar servicios
2. Usar `--production` para scraper
3. Monitorear con `./start.sh health`

## 📚 Documentación Adicional

- **API Docs**: http://localhost:8000/docs (Swagger UI)
- **Health Check**: http://localhost:8000/health

## 🤝 Contribución

Para contribuir al proyecto:

1. Fork el repositorio
2. Crear rama feature: `git checkout -b feature/nueva-funcionalidad`
3. Commit cambios: `git commit -am 'Agregar nueva funcionalidad'`
4. Push a la rama: `git push origin feature/nueva-funcionalidad`
5. Crear Pull Request

## 📄 Licencia

Este proyecto está bajo la licencia MIT. Ver archivo LICENSE para más detalles. 