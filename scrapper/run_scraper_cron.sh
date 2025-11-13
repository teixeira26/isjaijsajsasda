#!/bin/bash

# Obtener el directorio actual
SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
cd "$SCRIPT_DIR"

# Ejecutar el scraper dentro del contenedor
docker-compose exec -T ubuntu-law-api python main.py >> logs/cron_scraper.log 2>&1 