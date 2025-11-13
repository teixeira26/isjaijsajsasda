#!/usr/bin/env python3
"""
Script para verificar la configuración del sistema Ubuntu Law Python

Uso:
    python check_config.py
"""

import os
from dotenv import load_dotenv

def validate_environment():
    """
    Valida que todas las variables de entorno requeridas estén configuradas
    """
    load_dotenv()
    
    required_vars = [
        'AWS_ACCESS_KEY_ID',
        'AWS_SECRET_ACCESS_KEY', 
        'AWS_REGION',
        'AWS_BUCKET_NAME',
        'MONGO_CONNECTION_STRING'
    ]
    
    optional_vars = [
        'MONGO_DATABASE_NAME',
        'USERNAME',
        'PASSWORD',
        'LOGIN_URL'
    ]
    
    missing_vars = []
    configured_vars = []
    
    print("🔍 Validando configuración de variables de entorno...")
    print("=" * 60)
    
    # Verificar variables requeridas
    for var in required_vars:
        value = os.getenv(var)
        if not value:
            missing_vars.append(var)
            print(f"❌ {var}: NO CONFIGURADA")
        else:
            configured_vars.append(var)
            # Mostrar valor parcialmente oculto para seguridad
            if 'KEY' in var or 'PASSWORD' in var or 'CONNECTION' in var:
                display_value = value[:8] + "..." if len(value) > 8 else "***"
            else:
                display_value = value
            print(f"✅ {var}: {display_value}")
    
    # Verificar variables opcionales
    print("\n📋 Variables opcionales:")
    for var in optional_vars:
        value = os.getenv(var)
        if value:
            if 'PASSWORD' in var:
                display_value = "***"
            else:
                display_value = value
            print(f"✅ {var}: {display_value}")
        else:
            print(f"⚪ {var}: No configurada (opcional)")
    
    print("=" * 60)
    
    if missing_vars:
        print(f"\n❌ ERROR: Faltan {len(missing_vars)} variables requeridas:")
        for var in missing_vars:
            print(f"   • {var}")
        print("\n💡 Solución:")
        print("   1. Copia el archivo: cp env.example .env")
        print("   2. Edita el archivo .env con tus credenciales")
        print("   3. Asegúrate de configurar todas las variables marcadas como REQUERIDAS")
        return False
    
    print(f"✅ Configuración válida! {len(configured_vars)} variables requeridas configuradas")
    return True

def main():
    print("🔧 Ubuntu Law Python - Verificador de Configuración")
    print("=" * 60)
    
    if validate_environment():
        print("\n🎉 ¡Configuración completa y válida!")
        print("✅ El scraper está listo para ejecutarse")
        print("\n📋 Próximos pasos:")
        print("   • Para test de MongoDB: python test_mongo_connection.py")
        print("   • Para diagnóstico de DB: python debug_sync.py")
        print("   • Para scraper único: python main.py")
        print("   • Para scraper paralelo: python main.py parallel")
        print("   • Para scraper seguro: python run_scraper_safe.py")
    else:
        print("\n❌ Configuración incompleta")
        print("🔧 El scraper NO puede ejecutarse hasta que se corrijan los errores")
        print("\n📋 Pasos para corregir:")
        print("   1. cp env.example .env")
        print("   2. Edita .env con tus credenciales")
        print("   3. Ejecuta nuevamente: python check_config.py")
        exit(1)

if __name__ == "__main__":
    main() 