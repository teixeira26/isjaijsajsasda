#!/usr/bin/env python3
"""
Script de Diagnóstico para Ubuntu Law Python

Verifica el estado de la base de datos y el proceso de sincronización.

Uso:
    python debug_sync.py
"""

from db.sync import get_legalcases_by_username, build_db_expediente_key
from config import USERNAME
from pymongo import MongoClient
import os
from dotenv import load_dotenv

load_dotenv()

def check_database_status():
    """Verifica el estado actual de la base de datos"""
    print("🔍 Diagnóstico de Base de Datos Ubuntu Law Python")
    print("=" * 60)
    
    # Conexión a MongoDB
    try:
        MONGO_CONNECTION_STRING = os.getenv("MONGO_CONNECTION_STRING")
        MONGO_DATABASE_NAME = os.getenv("MONGO_DATABASE_NAME", "ubuntu-dev")
        
        if not MONGO_CONNECTION_STRING:
            print("❌ MONGO_CONNECTION_STRING no configurada")
            return
            
        # Mostrar configuración que se está usando
        print(f"🔗 String de conexión: {MONGO_CONNECTION_STRING[:20]}...")
        print(f"🗄️ Base de datos: {MONGO_DATABASE_NAME}")
            
        client = MongoClient(MONGO_CONNECTION_STRING)
        db = client[MONGO_DATABASE_NAME]
        
        print(f"✅ Conectado exitosamente a MongoDB")
        
        # Verificar colecciones
        collections = {
            "legalcases": db["legalcases"],
            "pjnactions": db["pjnactions"], 
            "pjnnotifications": db["pjnnotifications"],
            "pjnnotes": db["pjnnotes"],
            "pjnparticipants": db["pjnparticipants"],
            "credentials": db["credentials"]
        }
        
        print(f"\n📊 Estado de las Colecciones:")
        for name, collection in collections.items():
            count = collection.count_documents({})
            print(f"  {name}: {count} documentos")
        
        # Verificar casos para el usuario actual
        print(f"\n👤 Usuario actual: {USERNAME}")
        legalcases = get_legalcases_by_username(USERNAME)
        print(f"📁 Casos para este usuario: {len(legalcases)}")
        
        if len(legalcases) > 0:
            print(f"\n📋 Primeros 5 expedientes en DB:")
            for i, case in enumerate(legalcases[:5]):
                key = build_db_expediente_key(case)
                print(f"  {i+1}. {key}")
                
            # Verificar datos relacionados
            case_ids = [case["_id"] for case in legalcases]
            
            actions_count = db["pjnactions"].count_documents({"pjnFile": {"$in": case_ids}})
            notes_count = db["pjnnotes"].count_documents({"pjnFile": {"$in": case_ids}})
            participants_count = db["pjnparticipants"].count_documents({"pjnFile": {"$in": case_ids}})
            notifications_count = db["pjnnotifications"].count_documents({"credentials": {"$in": case_ids}})
            
            print(f"\n📊 Datos relacionados para estos expedientes:")
            print(f"  Acciones: {actions_count}")
            print(f"  Notas: {notes_count}")
            print(f"  Participantes: {participants_count}")
            print(f"  Notificaciones: {notifications_count}")
        else:
            print("⚪ No hay expedientes para este usuario en la base de datos")
            print("💡 Esto significa que necesitas ejecutar la sincronización básica primero")
            
        # Verificar credenciales activas
        credentials = list(db["credentials"].find({
            "credentialType.type": "pjn",
            "credentialType.typeFields.active": True
        }))
        
        print(f"\n🔑 Credenciales activas del PJN: {len(credentials)}")
        for cred in credentials:
            username = cred["credentialType"]["typeFields"]["username"]
            full_name = cred.get("fullName", "Sin nombre")
            print(f"  - {username} ({full_name})")
            
        client.close()
        
    except Exception as e:
        print(f"❌ Error conectando a MongoDB: {e}")

def suggest_next_steps():
    """Sugiere los próximos pasos basado en el diagnóstico"""
    print(f"\n💡 Próximos Pasos Sugeridos:")
    print(f"=" * 60)
    
    legalcases = get_legalcases_by_username(USERNAME)
    
    if len(legalcases) == 0:
        print("1. 🔄 Tu base de datos está vacía para este usuario")
        print("2. 📥 Necesitas ejecutar la sincronización básica primero:")
        print("   python main.py  # Modo single user")
        print("3. 🚀 Después puedes ejecutar el scraper de detalles:")
        print("   python run_scraper_safe.py")
    else:
        print("1. ✅ Tu base de datos tiene expedientes")
        print("2. 🚀 Puedes ejecutar el scraper de detalles:")
        print("   python run_scraper_safe.py")
        print("3. 🔄 O ejecutar en modo paralelo:")
        print("   python run_scraper_safe.py parallel 3 10")

def main():
    check_database_status()
    suggest_next_steps()

if __name__ == "__main__":
    main() 