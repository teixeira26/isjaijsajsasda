"""
Configuración específica para Docker
Detecta automáticamente el entorno Docker y configura Playwright en modo headless
"""
import os
import logging

def is_docker_environment():
    """Detecta si estamos ejecutando dentro de un contenedor Docker"""
    try:
        # Verificar archivo .dockerenv
        if os.path.exists('/.dockerenv'):
            return True

        # Verificar cgroup
        with open('/proc/1/cgroup', 'rt') as ifh:
            return 'docker' in ifh.read()
    except:
        return False

def get_playwright_config():
    """
    Retorna la configuración de Playwright apropiada para el entorno
    """
    # Verificar variable de entorno explícita
    headless_env = os.environ.get('PLAYWRIGHT_HEADLESS', '').lower()
    if headless_env in ['true', '1', 'yes']:
        return {'headless': True}
    elif headless_env in ['false', '0', 'no']:
        return {'headless': False}

    # Auto-detectar basado en el entorno
    if is_docker_environment():
        logging.info("🐳 Entorno Docker detectado - configurando Playwright en modo headless")
        return {'headless': True}
    else:
        logging.info("💻 Entorno local detectado - configurando Playwright en modo headless")
        return {'headless': True}

def configure_browser_args():
    """
    Retorna argumentos adicionales del navegador para Docker
    """
    if is_docker_environment():
        return {
            'args': [
                '--no-sandbox',
                '--disable-setuid-sandbox',
                '--disable-dev-shm-usage',
                '--disable-gpu',
                '--no-first-run',
                '--no-zygote',
                '--single-process',
                '--disable-background-timer-throttling',
                '--disable-backgrounding-occluded-windows',
                '--disable-renderer-backgrounding'
            ]
        }
    return {}

def get_full_browser_config():
    """
    Retorna la configuración completa del navegador
    """
    config = get_playwright_config()
    config.update(configure_browser_args())
    return config

# Para compatibilidad con imports directos
BROWSER_CONFIG = get_full_browser_config()
IS_DOCKER = is_docker_environment()

if __name__ == "__main__":
    print("Docker Config Test:")
    print(f"Docker Environment: {IS_DOCKER}")
    print(f"Browser Config: {BROWSER_CONFIG}")
