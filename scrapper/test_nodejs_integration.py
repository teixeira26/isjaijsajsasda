#!/usr/bin/env python3
"""
Script de prueba para la integración con Node.js
Permite probar el endpoint de importación sin necesidad del backend Node.js
"""

import requests
import json
import time
import os
from datetime import datetime
from dotenv import load_dotenv

# Cargar variables de entorno
load_dotenv()

# Configuración
API_BASE_URL = f"http://localhost:{os.getenv('PORT', 8081)}"
NODEJS_API_KEY = os.getenv('NODEJS_API_KEY', 'test-api-key')

def test_health_check():
    """Probar el health check del API"""
    print("🏥 Probando health check...")
    
    try:
        response = requests.get(f"{API_BASE_URL}/health", timeout=10)
        response.raise_for_status()
        
        data = response.json()
        print("✅ Health check exitoso:")
        print(f"   Estado: {data['status']}")
        print(f"   Servicios: {data['services']}")
        return True
        
    except Exception as e:
        print(f"❌ Error en health check: {e}")
        return False

def test_import_endpoint():
    """Probar el endpoint de importación"""
    print("\n📥 Probando endpoint de importación...")
    
    # Datos de prueba
    test_data = {
        "pjnFileId": "507f1f77bcf86cd799439011",
        "userId": "507f1f77bcf86cd799439012",
        "workspaceId": "507f1f77bcf86cd799439013"
    }
    
    headers = {
        "Content-Type": "application/json",
        "X-API-Key": NODEJS_API_KEY
    }
    
    try:
        response = requests.post(
            f"{API_BASE_URL}/import-pjn-file",
            json=test_data,
            headers=headers,
            timeout=10
        )
        
        print(f"📡 Status Code: {response.status_code}")
        print(f"📄 Response: {response.text}")
        
        if response.status_code == 200:
            data = response.json()
            print("✅ Endpoint responde correctamente:")
            print(f"   Success: {data.get('success')}")
            print(f"   Message: {data.get('message')}")
            print(f"   PJN File ID: {data.get('pjnFileId')}")
            return True
        else:
            print(f"⚠️ Response no exitoso: {response.status_code}")
            return False
            
    except Exception as e:
        print(f"❌ Error probando endpoint: {e}")
        return False

def test_jurisdicciones():
    """Probar el endpoint de jurisdicciones"""
    print("\n🏛️ Probando endpoint de jurisdicciones...")
    
    try:
        response = requests.get(f"{API_BASE_URL}/jurisdicciones", timeout=10)
        response.raise_for_status()
        
        data = response.json()
        print("✅ Jurisdicciones obtenidas:")
        print(f"   Total: {data['total']}")
        print(f"   Algunas: {list(data['jurisdicciones'].items())[:3]}")
        return True
        
    except Exception as e:
        print(f"❌ Error obteniendo jurisdicciones: {e}")
        return False

def test_public_search():
    """Probar el endpoint de búsqueda pública"""
    print("\n🔍 Probando búsqueda pública...")
    
    test_data = {
        "jurisdiccion": "1",  # CIV
        "numero": "12345",
        "anio": "2023"
    }
    
    try:
        response = requests.post(
            f"{API_BASE_URL}/search/public",
            json=test_data,
            timeout=15
        )
        
        print(f"📡 Status Code: {response.status_code}")
        
        if response.status_code == 200:
            data = response.json()
            print("✅ Búsqueda pública funcionando:")
            print(f"   Success: {data.get('success')}")
            print(f"   Expediente: {data.get('data', {}).get('expediente')}")
            return True
        else:
            print(f"⚠️ Búsqueda no exitosa: {response.status_code}")
            return False
            
    except Exception as e:
        print(f"❌ Error en búsqueda pública: {e}")
        return False

def check_environment():
    """Verificar configuración del entorno"""
    print("🔧 Verificando configuración del entorno...")
    
    required_vars = [
        'MONGODB_URI',
        'NODEJS_BACKEND_URL', 
        'NODEJS_API_KEY'
    ]
    
    missing_vars = []
    for var in required_vars:
        value = os.getenv(var)
        if not value:
            missing_vars.append(var)
        else:
            print(f"   ✅ {var}: {'*' * (len(value) - 4) + value[-4:]}")  # Ocultar parte del valor
    
    if missing_vars:
        print(f"   ❌ Variables faltantes: {missing_vars}")
        return False
    
    return True

def main():
    """Función principal de pruebas"""
    print("🧪 PRUEBAS DE INTEGRACIÓN NODE.JS")
    print("=" * 50)
    print(f"🕐 Inicio: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
    print(f"🌐 API Base URL: {API_BASE_URL}")
    print()
    
    # Verificar entorno
    if not check_environment():
        print("\n❌ Configuración del entorno incompleta")
        return 1
    
    # Ejecutar pruebas
    tests = [
        ("Health Check", test_health_check),
        ("Jurisdicciones", test_jurisdicciones),  
        ("Búsqueda Pública", test_public_search),
        ("Endpoint de Importación", test_import_endpoint),
    ]
    
    results = []
    for name, test_func in tests:
        print(f"\n{'=' * 20} {name} {'=' * 20}")
        result = test_func()
        results.append((name, result))
        time.sleep(1)  # Pausa entre pruebas
    
    # Resumen
    print(f"\n{'=' * 50}")
    print("📊 RESUMEN DE PRUEBAS:")
    print(f"🕐 Fin: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
    
    passed = 0
    for name, result in results:
        status = "✅ PASS" if result else "❌ FAIL"
        print(f"   {status}: {name}")
        if result:
            passed += 1
    
    print(f"\n🎯 Resultado: {passed}/{len(tests)} pruebas exitosas")
    
    if passed == len(tests):
        print("🎉 ¡Todas las pruebas pasaron!")
        return 0
    else:
        print("⚠️ Algunas pruebas fallaron. Revisar configuración.")
        return 1

if __name__ == "__main__":
    exit(main()) 