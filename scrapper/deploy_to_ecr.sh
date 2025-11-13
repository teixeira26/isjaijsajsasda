#!/bin/bash

# Script para buildear y subir imagen Docker a AWS ECR
# Uso: ./deploy_to_ecr.sh [OPTIONS]

set -e

# Colores para output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuración por defecto
AWS_REGION="us-east-1"
ECR_REPOSITORY="ubuntu-law-python"
IMAGE_TAG="latest"
DOCKERFILE="Dockerfile.cron"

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

# Función para mostrar ayuda
show_help() {
    echo "Script para deployar Ubuntu Law Python a AWS ECR"
    echo ""
    echo "Uso: $0 [OPTIONS]"
    echo ""
    echo "Opciones:"
    echo "  --region REGION          AWS Region (default: us-east-1)"
    echo "  --repository REPO        ECR Repository name (default: ubuntu-law-python)"
    echo "  --tag TAG               Image tag (default: latest)"
    echo "  --dockerfile FILE       Dockerfile to use (default: Dockerfile.cron)"
    echo "  --account-id ID         AWS Account ID (required)"
    echo "  --help                  Mostrar esta ayuda"
    echo ""
    echo "Variables de entorno requeridas:"
    echo "  AWS_ACCESS_KEY_ID       AWS Access Key"
    echo "  AWS_SECRET_ACCESS_KEY   AWS Secret Key"
    echo ""
    echo "Ejemplos:"
    echo "  $0 --account-id 123456789012"
    echo "  $0 --account-id 123456789012 --region us-west-2 --tag v1.0.0"
    echo "  $0 --account-id 123456789012 --repository my-law-app"
}

# Parsear argumentos
while [[ $# -gt 0 ]]; do
    case $1 in
        --region)
            AWS_REGION="$2"
            shift 2
            ;;
        --repository)
            ECR_REPOSITORY="$2"
            shift 2
            ;;
        --tag)
            IMAGE_TAG="$2"
            shift 2
            ;;
        --dockerfile)
            DOCKERFILE="$2"
            shift 2
            ;;
        --account-id)
            AWS_ACCOUNT_ID="$2"
            shift 2
            ;;
        --help)
            show_help
            exit 0
            ;;
        *)
            log_error "Opción desconocida: $1"
            show_help
            exit 1
            ;;
    esac
done

# Verificar que se proporcionó el Account ID
if [ -z "$AWS_ACCOUNT_ID" ]; then
    log_error "AWS Account ID es requerido. Usa --account-id"
    show_help
    exit 1
fi

# Construir URI completa del ECR
ECR_URI="${AWS_ACCOUNT_ID}.dkr.ecr.${AWS_REGION}.amazonaws.com"
FULL_IMAGE_NAME="${ECR_URI}/${ECR_REPOSITORY}:${IMAGE_TAG}"

# Verificar que Docker está instalado
check_docker() {
    if ! command -v docker &> /dev/null; then
        log_error "Docker no está instalado"
        exit 1
    fi
}

# Verificar que AWS CLI está instalado
check_aws_cli() {
    if ! command -v aws &> /dev/null; then
        log_error "AWS CLI no está instalado"
        exit 1
    fi
}

# Verificar que el Dockerfile existe
check_dockerfile() {
    if [ ! -f "$DOCKERFILE" ]; then
        log_error "Dockerfile no encontrado: $DOCKERFILE"
        exit 1
    fi
}

# Login a ECR
ecr_login() {
    log_info "Haciendo login a ECR..."
    aws ecr get-login-password --region $AWS_REGION | docker login --username AWS --password-stdin $ECR_URI
    if [ $? -eq 0 ]; then
        log_success "Login a ECR exitoso"
    else
        log_error "Falló el login a ECR"
        exit 1
    fi
}

# Crear repositorio ECR si no existe
create_ecr_repo() {
    log_info "Verificando si el repositorio ECR existe..."
    
    if aws ecr describe-repositories --repository-names $ECR_REPOSITORY --region $AWS_REGION &> /dev/null; then
        log_success "Repositorio ECR ya existe: $ECR_REPOSITORY"
    else
        log_info "Creando repositorio ECR: $ECR_REPOSITORY"
        aws ecr create-repository --repository-name $ECR_REPOSITORY --region $AWS_REGION
        if [ $? -eq 0 ]; then
            log_success "Repositorio ECR creado exitosamente"
        else
            log_error "Falló la creación del repositorio ECR"
            exit 1
        fi
    fi
}

# Buildear imagen Docker
build_image() {
    log_info "Buildeando imagen Docker..."
    echo "Dockerfile: $DOCKERFILE"
    echo "Imagen: $FULL_IMAGE_NAME"
    
    docker build -f $DOCKERFILE -t $FULL_IMAGE_NAME .
    
    if [ $? -eq 0 ]; then
        log_success "Build completado exitosamente"
    else
        log_error "Falló el build de la imagen"
        exit 1
    fi
}

# Subir imagen a ECR
push_image() {
    log_info "Subiendo imagen a ECR..."
    
    docker push $FULL_IMAGE_NAME
    
    if [ $? -eq 0 ]; then
        log_success "Imagen subida exitosamente a ECR"
    else
        log_error "Falló la subida de la imagen"
        exit 1
    fi
}

# Mostrar información del deployment
show_deployment_info() {
    echo ""
    log_success "🎉 DEPLOYMENT COMPLETADO 🎉"
    echo ""
    echo "📋 Información del deployment:"
    echo "  🏷️  Imagen: $FULL_IMAGE_NAME"
    echo "  🌍 Región: $AWS_REGION"
    echo "  📦 Repositorio: $ECR_REPOSITORY"
    echo "  🏷️  Tag: $IMAGE_TAG"
    echo ""
    echo "📖 Para usar en ECS/Fargate:"
    echo "  Imagen URI: $FULL_IMAGE_NAME"
    echo ""
    echo "📖 Para actualizar ECS Service:"
    echo "  aws ecs update-service --cluster <CLUSTER> --service <SERVICE> --force-new-deployment --region $AWS_REGION"
}

# Función principal
main() {
    log_info "🚀 Iniciando deployment a AWS ECR"
    echo ""
    echo "Configuración:"
    echo "  AWS Account ID: $AWS_ACCOUNT_ID"
    echo "  Región: $AWS_REGION"
    echo "  Repositorio: $ECR_REPOSITORY"
    echo "  Tag: $IMAGE_TAG"
    echo "  Dockerfile: $DOCKERFILE"
    echo ""
    
    # Verificaciones previas
    check_docker
    check_aws_cli
    check_dockerfile
    
    # Proceso de deployment
    ecr_login
    create_ecr_repo
    build_image
    push_image
    
    # Información final
    show_deployment_info
}

# Ejecutar función principal
main 