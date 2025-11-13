#!/bin/bash

# Script de inicio para Ubuntu Law Python API con Cron
# Uso: ./start_cron.sh [start|stop|restart|logs|health|cron-logs|cron-status]

set -e

PROJECT_NAME="ubuntu-law-python-cron"
API_PORT=8081

# Colores para output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Funciones de utilidad
log_info() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

log_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

log_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Verificar que Docker esté instalado
check_docker() {
    if ! command -v docker &> /dev/null; then
        log_error "Docker no está instalado. Por favor instala Docker primero."
        exit 1
    fi
    
    if ! command -v docker-compose &> /dev/null; then
        log_error "Docker Compose no está instalado. Por favor instala Docker Compose primero."
        exit 1
    fi
}

# Verificar que el archivo .env existe
check_env() {
    if [ ! -f .env ]; then
        log_error "Archivo .env no encontrado. Copiando desde env.example..."
        if [ -f env.example ]; then
            cp env.example .env
            log_warning "Archivo .env creado desde env.example. Por favor configura tus variables de entorno."
            exit 1
        else
            log_error "No se encontró env.example. Por favor crea un archivo .env con las variables necesarias."
            exit 1
        fi
    fi
}

# Crear directorios necesarios
create_directories() {
    log_info "Creando directorios necesarios..."
    mkdir -p logs data
}

# Iniciar servicios
start_services() {
    log_info "Iniciando servicios con cron job..."
    check_docker
    check_env
    create_directories
    
    docker-compose -f docker-compose.cron.yml up -d --build
    
    log_success "Servicios iniciados correctamente"
    log_info "API disponible en: http://localhost:$API_PORT"
    log_info "Documentación API: http://localhost:$API_PORT/docs"
    log_info "Health check: http://localhost:$API_PORT/health"
    log_info "Cron job configurado para ejecutar cada 5 horas"
    log_info "Ver logs del cron: ./start_cron.sh cron-logs"
}

# Detener servicios
stop_services() {
    log_info "Deteniendo servicios..."
    docker-compose -f docker-compose.cron.yml down
    log_success "Servicios detenidos"
}

# Reiniciar servicios
restart_services() {
    log_info "Reiniciando servicios..."
    stop_services
    sleep 2
    start_services
}

# Ver logs generales
show_logs() {
    log_info "Mostrando logs de los servicios..."
    docker-compose -f docker-compose.cron.yml logs -f
}

# Ver logs específicos del cron
show_cron_logs() {
    log_info "Mostrando logs del contenedor (incluye cron jobs)..."
    log_info "Los logs del cron aparecen con prefijo [CRON] en CloudWatch"
    docker-compose -f docker-compose.cron.yml logs -f
}

# Verificar estado del cron
check_cron_status() {
    log_info "Verificando estado del cron job..."
    
    if docker ps | grep -q "ubuntu-law-api-cron"; then
        log_success "Contenedor está corriendo"
        
        # Verificar si cron está ejecutándose
        if docker exec ubuntu-law-api-cron ps aux | grep -q "[c]ron"; then
            log_success "Cron daemon está activo"
            
            # Mostrar configuración del cron
            log_info "Configuración del cron job:"
            docker exec ubuntu-law-api-cron crontab -l
            
            log_info "Los logs del cron aparecen en CloudWatch con prefijo [CRON]"
        else
            log_error "Cron daemon no está corriendo"
        fi
    else
        log_error "Contenedor no está corriendo"
    fi
}

# Health check
health_check() {
    log_info "Verificando estado de los servicios..."
    
    if docker ps | grep -q "ubuntu-law-api-cron.*Up"; then
        log_success "Contenedor ubuntu-law-api-cron está corriendo"
        
        if curl -f -s http://localhost:$API_PORT/health > /dev/null; then
            log_success "API responde correctamente en puerto $API_PORT"
            
            echo ""
            log_info "Información del health check:"
            curl -s http://localhost:$API_PORT/health | python3 -m json.tool
        else
            log_error "API no responde en puerto $API_PORT"
        fi
    else
        log_error "Contenedor ubuntu-law-api-cron no está corriendo"
    fi
}

# Ejecutar scraper manualmente
run_scraper_manual() {
    log_info "Ejecutando scraper manualmente..."
    
    if docker ps | grep -q "ubuntu-law-api-cron"; then
        docker exec ubuntu-law-api-cron /app/run_cron_scraper.sh
        log_success "Scraper ejecutado manualmente"
    else
        log_error "Contenedor no está corriendo"
    fi
}

# Mostrar ayuda
show_help() {
    echo "Ubuntu Law Python API con Cron - Script de gestión"
    echo ""
    echo "Uso: $0 [comando]"
    echo ""
    echo "Comandos disponibles:"
    echo "  start       - Iniciar servicios con cron"
    echo "  stop        - Detener todos los servicios"
    echo "  restart     - Reiniciar servicios"
    echo "  logs        - Mostrar logs generales en tiempo real"
    echo "  cron-logs   - Mostrar logs del cron job"
    echo "  cron-status - Verificar estado del cron"
    echo "  health      - Verificar estado de los servicios"
    echo "  run-scraper - Ejecutar scraper manualmente"
    echo "  help        - Mostrar esta ayuda"
    echo ""
    echo "Ejemplos:"
    echo "  $0 start       # Iniciar API con cron"
    echo "  $0 cron-logs   # Ver logs del cron"
    echo "  $0 run-scraper # Ejecutar scraper ahora"
}

# Función principal
main() {
    case "${1:-help}" in
        "start")
            start_services
            ;;
        "stop")
            stop_services
            ;;
        "restart")
            restart_services
            ;;
        "logs")
            show_logs
            ;;
        "cron-logs")
            show_cron_logs
            ;;
        "cron-status")
            check_cron_status
            ;;
        "health")
            health_check
            ;;
        "run-scraper")
            run_scraper_manual
            ;;
        "help"|*)
            show_help
            ;;
    esac
}

# Ejecutar función principal
main "$@" 