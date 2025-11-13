#!/bin/bash

# Script de inicio para Ubuntu Law Python API
# Uso: ./start.sh [start|stop|restart|logs|health]

set -e

PROJECT_NAME="ubuntu-law-python"
API_PORT=8000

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
    log_info "Iniciando servicios..."
    check_docker
    check_env
    create_directories
    
    docker-compose up -d --build
    
    log_success "Servicios iniciados correctamente"
    log_info "API disponible en: http://localhost:$API_PORT"
    log_info "Documentación API: http://localhost:$API_PORT/docs"
    log_info "Health check: http://localhost:$API_PORT/health"
}

# Detener servicios
stop_services() {
    log_info "Deteniendo servicios..."
    docker-compose down
    log_success "Servicios detenidos"
}

# Reiniciar servicios
restart_services() {
    log_info "Reiniciando servicios..."
    stop_services
    sleep 2
    start_services
}

# Ver logs
show_logs() {
    log_info "Mostrando logs de los servicios..."
    docker-compose logs -f
}

# Health check
health_check() {
    log_info "Verificando estado de los servicios..."
    
    # Verificar si los contenedores están corriendo
    if docker-compose ps | grep -q "ubuntu-law-api.*Up"; then
        log_success "Contenedor ubuntu-law-api está corriendo"
        
        # Verificar endpoint de health
        if curl -f -s http://localhost:$API_PORT/health > /dev/null; then
            log_success "API responde correctamente en puerto $API_PORT"
            
            # Mostrar información del health check
            echo ""
            log_info "Información del health check:"
            curl -s http://localhost:$API_PORT/health | python3 -m json.tool
        else
            log_error "API no responde en puerto $API_PORT"
        fi
    else
        log_error "Contenedor ubuntu-law-api no está corriendo"
    fi
}

# Mostrar ayuda
show_help() {
    echo "Ubuntu Law Python API - Script de gestión"
    echo ""
    echo "Uso: $0 [comando]"
    echo ""
    echo "Comandos disponibles:"
    echo "  start    - Iniciar servicios"
    echo "  stop     - Detener todos los servicios"
    echo "  restart  - Reiniciar servicios"
    echo "  logs     - Mostrar logs en tiempo real"
    echo "  health   - Verificar estado de los servicios"
    echo "  help     - Mostrar esta ayuda"
    echo ""
    echo "Ejemplos:"
    echo "  $0 start   # Iniciar API"
    echo "  $0 health  # Verificar estado"
    echo "  $0 logs    # Ver logs en tiempo real"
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
        "health")
            health_check
            ;;
        "help"|*)
            show_help
            ;;
    esac
}

# Ejecutar función principal
main "$@" 