#!/usr/bin/env python3
"""
Script de prueba para verificar la funcionalidad del procesamiento por lotes

Este script:
1. Verifica la conexión a la base de datos
2. Cuenta los casos legales disponibles
3. Prueba la conexión al API
4. Simula el procesamiento de un caso

Uso:
    python test_batch_processing.py
"""

import os
import requests
from pymongo import MongoClient
from bson import ObjectId
from dotenv import load_dotenv

# Cargar variables de entorno
load_dotenv()

# Configuración
USERNAME = os.getenv("PJN_USERNAME")
WORKSPACE_ID = os.getenv("WORKSPACE_ID", "67ee9970d60aadc676963e59")
USER_ID = os.getenv("USER_ID", "674382f2a3f6df8d9d379711")
API_BASE_URL = os.getenv("API_BASE_URL", "http://localhost:8081")
API_KEY = os.getenv("API_KEY")

class BatchProcessingTester:
    def __init__(self):
        self.mongo_uri = os.getenv('MONGO_CONNECTION_STRING')
        self.db_name = os.getenv('MONGO_DATABASE_NAME', 'ubuntu-dev')
        
    def test_database_connection(self):
        """Probar conexión a la base de datos"""
        print("🔍 PROBANDO CONEXIÓN A BASE DE DATOS")
        print("-" * 40)
        
        if not self.mongo_uri:
            print("❌ MONGO_CONNECTION_STRING no configurada")
            return False
        
        try:
            client = MongoClient(self.mongo_uri)
            db = client[self.db_name]
            
            # Probar conexión
            db.command('ping')
            print("✅ Conexión a MongoDB exitosa")
            
            # Contar casos legales
            legal_cases_count = db.legalcases.count_documents({
                "credentials.username": USERNAME
            })
            print(f"📋 Casos legales para {USERNAME}: {legal_cases_count}")
            
            # Mostrar algunos casos de ejemplo
            if legal_cases_count > 0:
                sample_cases = list(db.legalcases.find({
                    "credentials.username": USERNAME
                }).limit(3))
                
                print("\n📝 Ejemplos de casos:")
                for i, case in enumerate(sample_cases, 1):
                    case_id = str(case['_id'])
                    number = case.get('caseType', {}).get('typeFields', {}).get('number', 'Unknown')
                    cover = case.get('caseType', {}).get('typeFields', {}).get('cover', 'Unknown')
                    print(f"   {i}. {case_id} - {number}")
                    print(f"      📋 {cover[:50]}...")
            
            client.close()
            return True
            
        except Exception as e:
            print(f"❌ Error de conexión a MongoDB: {e}")
            return False
    
    def test_api_connection(self):
        """Probar conexión al API"""
        print("\n🔍 PROBANDO CONEXIÓN AL API")
        print("-" * 40)
        
        try:
            # Probar endpoint de health check o similar
            response = requests.get(f"{API_BASE_URL}/", timeout=10)
            print(f"✅ API respondiendo (status: {response.status_code})")
            return True
            
        except requests.exceptions.ConnectionError:
            print(f"❌ No se puede conectar al API en {API_BASE_URL}")
            print("   Asegúrate de que el servidor esté ejecutándose")
            return False
        except requests.exceptions.Timeout:
            print(f"❌ Timeout al conectar al API en {API_BASE_URL}")
            return False
        except Exception as e:
            print(f"❌ Error probando API: {e}")
            return False
    
    def test_api_endpoint(self):
        """Probar el endpoint específico de import"""
        print("\n🔍 PROBANDO ENDPOINT DE IMPORT")
        print("-" * 40)
        
        try:
            # Obtener un caso de ejemplo para probar
            client = MongoClient(self.mongo_uri)
            db = client[self.db_name]
            
            sample_case = db.legalcases.find_one({
                "credentials.username": USERNAME
            })
            
            if not sample_case:
                print("❌ No se encontraron casos para probar")
                client.close()
                return False
            
            case_id = str(sample_case['_id'])
            print(f"📋 Probando con caso: {case_id}")
            
            # Probar el endpoint
            url = f"{API_BASE_URL}/import-pjn-file"
            headers = {
                "Content-Type": "application/json",
                "X-API-Key": API_KEY
            }
            data = {
                "pjnFileId": case_id,
                "userId": USER_ID,
                "workspaceId": WORKSPACE_ID
            }
            
            print(f"🔄 Llamando: POST {url}")
            response = requests.post(url, headers=headers, json=data, timeout=30)
            
            print(f"📊 Response Status: {response.status_code}")
            print(f"📊 Response Headers: {dict(response.headers)}")
            
            if response.status_code == 200:
                result = response.json()
                print(f"✅ API Response: {result}")
                client.close()
                return True
            else:
                print(f"❌ API Error: {response.text}")
                client.close()
                return False
                
        except Exception as e:
            print(f"❌ Error probando endpoint: {e}")
            return False
    
    def test_workspace_access(self):
        """Verificar acceso al workspace"""
        print("\n🔍 VERIFICANDO ACCESO AL WORKSPACE")
        print("-" * 40)
        
        try:
            client = MongoClient(self.mongo_uri)
            db = client[self.db_name]
            
            workspace = db.workspaces.find_one({"_id": ObjectId(WORKSPACE_ID)})
            
            if workspace:
                print(f"✅ Workspace encontrado: {workspace.get('name', 'Unknown')}")
                print(f"   Owner: {workspace.get('owner', 'Unknown')}")
                print(f"   Members: {len(workspace.get('members', []))}")
                print(f"   Credentials: {len(workspace.get('credentials', []))}")
                print(f"   Imported Cases: {len(workspace.get('importedCases', []))}")
                print(f"   Pending Cases: {len(workspace.get('pendingCases', []))}")
                
                # Verificar si el usuario es miembro
                user_is_member = any(
                    str(member) == USER_ID for member in workspace.get('members', [])
                )
                print(f"   Usuario es miembro: {user_is_member}")
                
                client.close()
                return True
            else:
                print(f"❌ Workspace no encontrado: {WORKSPACE_ID}")
                client.close()
                return False
                
        except Exception as e:
            print(f"❌ Error verificando workspace: {e}")
            return False
    
    def run_all_tests(self):
        """Ejecutar todas las pruebas"""
        print("🧪 EJECUTANDO PRUEBAS DE PROCESAMIENTO POR LOTES")
        print("=" * 60)
        
        tests = [
            ("Conexión a Base de Datos", self.test_database_connection),
            ("Conexión al API", self.test_api_connection),
            ("Endpoint de Import", self.test_api_endpoint),
            ("Acceso al Workspace", self.test_workspace_access)
        ]
        
        results = []
        for test_name, test_func in tests:
            print(f"\n🔍 {test_name}")
            print("-" * 40)
            try:
                result = test_func()
                results.append((test_name, result))
            except Exception as e:
                print(f"❌ Error en prueba: {e}")
                results.append((test_name, False))
        
        # Resumen
        print(f"\n📊 RESUMEN DE PRUEBAS")
        print("=" * 60)
        
        passed = 0
        for test_name, result in results:
            status = "✅ PASÓ" if result else "❌ FALLÓ"
            print(f"{status} - {test_name}")
            if result:
                passed += 1
        
        print(f"\n🎯 Resultado: {passed}/{len(results)} pruebas pasaron")
        
        if passed == len(results):
            print("🎉 Todas las pruebas pasaron. El sistema está listo para procesamiento por lotes.")
        else:
            print("⚠️ Algunas pruebas fallaron. Revisa los errores antes de continuar.")
        
        print("=" * 60)

def main():
    """Función principal"""
    try:
        tester = BatchProcessingTester()
        tester.run_all_tests()
    except Exception as e:
        print(f"\n❌ Error inesperado: {e}")

if __name__ == "__main__":
    main() 