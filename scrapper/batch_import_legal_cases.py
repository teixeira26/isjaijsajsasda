#!/usr/bin/env python3
"""
Script para procesar casos legales en lotes de 5 usando el endpoint /import-pjn-file

Este script:
1. Busca todos los casos legales relacionados con el usuario 20173968524
2. Procesa 5 casos por vez
3. Mantiene un registro de los casos procesados
4. En la siguiente iteración, procesa los siguientes 5 casos no procesados

Uso:
    python batch_import_legal_cases.py
"""

import os
import json
import requests
import time
from datetime import datetime
from pymongo import MongoClient
from bson import ObjectId
from dotenv import load_dotenv

# Cargar variables de entorno
load_dotenv()

# Configuración
USERNAME = os.getenv("PJN_USERNAME")
WORKSPACE_ID = os.getenv("WORKSPACE_ID", "67ee9970d60aadc676963e59")  # Benja 2025
USER_ID = os.getenv("USER_ID", "674382f2a3f6df8d9d379711")  # Owner del workspace
BATCH_SIZE = int(os.getenv("BATCH_SIZE", "5"))
API_BASE_URL = os.getenv("API_BASE_URL", "http://localhost:8081")
API_KEY = os.getenv("API_KEY")

# Archivo para registrar casos procesados
PROCESSED_LOG_FILE = "processed_legal_cases.json"

class BatchLegalCaseProcessor:
    def __init__(self):
        self.mongo_uri = os.getenv('MONGO_CONNECTION_STRING')
        self.db_name = os.getenv('MONGO_DATABASE_NAME', 'ubuntu-dev')
        self.client = MongoClient(self.mongo_uri)
        self.db = self.client[self.db_name]
        self.processed_cases = self.load_processed_cases()
        
    def load_processed_cases(self):
        """Cargar casos ya procesados desde el archivo de log"""
        if os.path.exists(PROCESSED_LOG_FILE):
            try:
                with open(PROCESSED_LOG_FILE, 'r') as f:
                    data = json.load(f)
                    return set(data.get('processed_cases', []))
            except Exception as e:
                print(f"⚠️ Error cargando archivo de casos procesados: {e}")
                return set()
        return set()
    
    def save_processed_cases(self):
        """Guardar casos procesados en el archivo de log"""
        data = {
            'last_updated': datetime.now().isoformat(),
            'total_processed': len(self.processed_cases),
            'processed_cases': list(self.processed_cases)
        }
        try:
            with open(PROCESSED_LOG_FILE, 'w') as f:
                json.dump(data, f, indent=2)
            print(f"✅ Casos procesados guardados en {PROCESSED_LOG_FILE}")
        except Exception as e:
            print(f"❌ Error guardando casos procesados: {e}")
    
    def get_legal_cases_for_username(self):
        """Obtener todos los casos legales relacionados con el username"""
        try:
            # Buscar casos que tengan el username en las credenciales
            cases = list(self.db.legalcases.find({
                "credentials.username": USERNAME
            }))
            
            print(f"🔍 Encontrados {len(cases)} casos legales para el usuario {USERNAME}")
            
            # Mostrar algunos ejemplos de casos encontrados
            if cases:
                print("\n📝 Ejemplos de casos encontrados:")
                for i, case in enumerate(cases[:3], 1):
                    case_id = str(case['_id'])
                    number = case.get('caseType', {}).get('typeFields', {}).get('number', 'Unknown')
                    cover = case.get('caseType', {}).get('typeFields', {}).get('cover', 'Unknown')
                    import_state = case.get('importState', 'Unknown')
                    print(f"   {i}. {case_id} - {number}")
                    print(f"      📋 {cover[:50]}...")
                    print(f"      🔄 Estado: {import_state}")
            
            return cases
        except Exception as e:
            print(f"❌ Error obteniendo casos legales: {e}")
            return []
    
    def get_unprocessed_cases(self, all_cases):
        """Obtener casos que no han sido procesados aún"""
        unprocessed = []
        for case in all_cases:
            case_id = str(case['_id'])
            if case_id not in self.processed_cases:
                unprocessed.append(case)
        
        print(f"📋 Casos no procesados: {len(unprocessed)} de {len(all_cases)}")
        return unprocessed
    
    def call_import_api(self, pjn_file_id):
        """Llamar al endpoint /import-pjn-file"""
        url = f"{API_BASE_URL}/import-pjn-file"
        headers = {
            "Content-Type": "application/json",
            "X-API-Key": API_KEY
        }
        data = {
            "pjnFileId": pjn_file_id,
            "userId": USER_ID,
            "workspaceId": WORKSPACE_ID
        }
        
        try:
            print(f"🔄 Llamando API para caso: {pjn_file_id}")
            response = requests.post(url, headers=headers, json=data, timeout=30)
            
            if response.status_code == 200:
                result = response.json()
                print(f"✅ API response: {result}")
                return True, result
            else:
                print(f"❌ API error {response.status_code}: {response.text}")
                return False, response.text
                
        except requests.exceptions.RequestException as e:
            print(f"❌ Error de conexión: {e}")
            return False, str(e)
    
    def process_batch(self, cases_batch):
        """Procesar un lote de casos"""
        print(f"\n🚀 Procesando lote de {len(cases_batch)} casos...")
        print("=" * 60)
        
        successful = 0
        failed = 0
        
        for i, case in enumerate(cases_batch, 1):
            case_id = str(case['_id'])
            case_number = case.get('caseType', {}).get('typeFields', {}).get('number', 'Unknown')
            
            print(f"\n📋 Caso {i}/{len(cases_batch)}: {case_id}")
            print(f"   Número: {case_number}")
            
            # Llamar API
            success, result = self.call_import_api(case_id)
            
            if success:
                successful += 1
                self.processed_cases.add(case_id)
                print(f"   ✅ Procesado exitosamente")
            else:
                failed += 1
                print(f"   ❌ Falló: {result}")
            
            # Pausa entre casos para no sobrecargar el servidor
            if i < len(cases_batch):
                print(f"   ⏳ Esperando 2 segundos...")
                time.sleep(2)
        
        # Guardar progreso después de cada lote
        self.save_processed_cases()
        
        print(f"\n📊 Resumen del lote:")
        print(f"   ✅ Exitosos: {successful}")
        print(f"   ❌ Fallidos: {failed}")
        print(f"   📝 Total procesados hasta ahora: {len(self.processed_cases)}")
        
        return successful, failed
    
    def run(self):
        """Ejecutar el procesamiento por lotes"""
        print("🎯 INICIANDO PROCESAMIENTO POR LOTES DE CASOS LEGALES")
        print("=" * 60)
        print(f"👤 Usuario: {USERNAME}")
        print(f"🏢 Workspace: {WORKSPACE_ID}")
        print(f"📦 Tamaño de lote: {BATCH_SIZE}")
        print(f"🔗 API URL: {API_BASE_URL}")
        print("=" * 60)
        
        # Obtener todos los casos
        all_cases = self.get_legal_cases_for_username()
        if not all_cases:
            print("❌ No se encontraron casos legales para procesar")
            return
        
        # Obtener casos no procesados
        unprocessed_cases = self.get_unprocessed_cases(all_cases)
        if not unprocessed_cases:
            print("✅ Todos los casos ya han sido procesados")
            return
        
        # Procesar en lotes
        total_successful = 0
        total_failed = 0
        batch_number = 1
        
        for i in range(0, len(unprocessed_cases), BATCH_SIZE):
            batch = unprocessed_cases[i:i + BATCH_SIZE]
            
            print(f"\n🔄 LOTE {batch_number}")
            print(f"   Casos en este lote: {len(batch)}")
            print(f"   Casos restantes: {len(unprocessed_cases) - i}")
            
            successful, failed = self.process_batch(batch)
            total_successful += successful
            total_failed += failed
            batch_number += 1
            
            # Pausa entre lotes
            if i + BATCH_SIZE < len(unprocessed_cases):
                print(f"\n⏳ Pausa de 10 segundos entre lotes...")
                time.sleep(10)
        
        # Resumen final
        print(f"\n🎉 PROCESAMIENTO COMPLETADO")
        print("=" * 60)
        print(f"📊 Resumen total:")
        print(f"   ✅ Exitosos: {total_successful}")
        print(f"   ❌ Fallidos: {total_failed}")
        print(f"   📝 Total procesados: {len(self.processed_cases)}")
        print(f"   📁 Log guardado en: {PROCESSED_LOG_FILE}")
        print("=" * 60)

def main():
    """Función principal"""
    try:
        processor = BatchLegalCaseProcessor()
        processor.run()
    except KeyboardInterrupt:
        print("\n⏹️ Procesamiento interrumpido por el usuario")
    except Exception as e:
        print(f"\n❌ Error inesperado: {e}")
    finally:
        print("\n👋 Script finalizado")

if __name__ == "__main__":
    main() 