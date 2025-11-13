@echo off
cd /d %~dp0

REM Verificar si el contenedor está corriendo
docker-compose ps ubuntu-law-api | findstr "Up" > nul
if errorlevel 1 (
    echo El contenedor no está corriendo. Iniciando...
    docker-compose up -d ubuntu-law-api
    timeout /t 30 /nobreak
)

REM Ejecutar el scraper
docker-compose exec -T ubuntu-law-api python main.py >> logs\cron_scraper.log 2>&1 