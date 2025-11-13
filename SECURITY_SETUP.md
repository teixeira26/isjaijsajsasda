# Configuración de Seguridad y Variables de Entorno

## Variables de Entorno Requeridas

Este proyecto requiere configurar variables de entorno para funcionar correctamente. **NUNCA** incluyas valores reales de credenciales en el código fuente.

### Configuración Inicial

1. Copia el archivo de ejemplo:
   ```bash
   cp .env.example .env
   ```

2. Edita el archivo `.env` y completa con tus credenciales reales:
   ```bash
   nano .env  # o usa tu editor preferido
   ```

### Variables Críticas

#### Credenciales PJN
- `PJN_USERNAME`: Tu usuario del Poder Judicial Nacional
- `PJN_PASSWORD`: Tu contraseña del PJN

#### API Keys
- `API_KEY`: Clave de autenticación para el API interno
- `PYTHON_SCRAPPER_X_KEY_TOKEN`: Token para autenticar el scraper de Python

#### Google reCAPTCHA
- `GOOGLE_RECAPTCHA_SITE_KEY`: Site key de reCAPTCHA del PJN

#### 2Captcha
- `TWOCAPTCHA_API_KEY`: API key del servicio 2Captcha para resolver CAPTCHAs

#### MongoDB
- `MONGO_CONNECTION_STRING`: String de conexión a MongoDB (ej: `mongodb://localhost:27017`)
- `MONGO_DATABASE_NAME`: Nombre de la base de datos (default: `ubuntu-dev`)

#### AWS
- `AWS_ACCESS_KEY_ID`: Access Key de AWS
- `AWS_SECRET_ACCESS_KEY`: Secret Key de AWS
- `AWS_SECRETS_VAULT`: Nombre del vault de secretos en AWS Secrets Manager
- `AWS_S3_BUCKET`: Nombre del bucket S3 para almacenar archivos

#### IDs del Sistema
- `WORKSPACE_ID`: ID del workspace en MongoDB
- `USER_ID`: ID del usuario propietario

### Verificación

Para verificar que las variables están configuradas correctamente:

```bash
# Backend (Node.js)
cd back
npm install
npm start

# Scraper (Python)
cd scrapper
pip install -r requirements.txt
python test_batch_processing.py
```

## Seguridad

### ⚠️ IMPORTANTE

1. **NUNCA** hagas commit del archivo `.env`
2. **NUNCA** incluyas credenciales en el código fuente
3. El archivo `.gitignore` ya está configurado para ignorar `.env`
4. Usa siempre `os.getenv()` o `process.env` para acceder a variables de entorno

### Rotación de Credenciales

Si accidentalmente expones credenciales:

1. **Cambia inmediatamente** todas las contraseñas y API keys expuestas
2. Revoca los tokens de acceso comprometidos
3. Revisa el historial de git para asegurarte de que no hay credenciales
4. Considera usar herramientas como `git-secrets` o `truffleHog` para escanear el repositorio

### Buenas Prácticas

- Usa un gestor de secretos en producción (AWS Secrets Manager, HashiCorp Vault, etc.)
- Implementa rotación automática de credenciales
- Usa diferentes credenciales para desarrollo, testing y producción
- Limita los permisos de cada credencial al mínimo necesario
- Audita regularmente el acceso a las credenciales

## Archivos que NO deben ser públicos

Los siguientes archivos han sido actualizados para usar variables de entorno:

- ✅ `scrapper/config.py` - Credenciales PJN
- ✅ `scrapper/test_batch_processing.py` - API Keys y configuración
- ✅ `scrapper/batch_import_legal_cases.py` - API Keys y configuración
- ✅ `scrapper/api_server.py` - Google reCAPTCHA keys
- ✅ `scrapper/scraper/scrape_pjn_public_cases.py` - Google reCAPTCHA keys

## Soporte

Si tienes dudas sobre la configuración de seguridad, contacta al equipo de desarrollo.
