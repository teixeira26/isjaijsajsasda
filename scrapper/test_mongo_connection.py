#!/usr/bin/env python3
"""
Test de Conexión MongoDB

Verifica que la conexión a MongoDB esté usando la configuración correcta del .env

Uso:
    python test_mongo_connection.py
"""

import os
from dotenv import load_dotenv
from pymongo import MongoClient

def test_mongo_connection():
    """Prueba la conexión a MongoDB y muestra la configuración"""
    print("🧪 Test de Conexión MongoDB")
    print("=" * 50)
    
    # Cargar variables de entorno
    load_dotenv()
    
    # Obtener configuración
    connection_string = os.getenv("MONGO_CONNECTION_STRING")
    database_name = os.getenv("MONGO_DATABASE_NAME", "ubuntu-dev")
    
    print(f"🔗 String de conexión: {connection_string[:30] if connection_string else 'NO CONFIGURADA'}...")
    print(f"🗄️ Base de datos: {database_name}")
    
    if not connection_string:
        print("❌ MONGO_CONNECTION_STRING no está configurada")
        print("💡 Configura tu archivo .env")
        return False
    
    try:
        # Intentar conexión
        client = MongoClient(connection_string)
        db = client[database_name]
        
        # Probar la conexión
        server_info = client.server_info()
        print(f"✅ Conexión exitosa!")
        print(f"📊 Versión MongoDB: {server_info.get('version', 'Desconocida')}")
        
        # Listar colecciones
        collections = db.list_collection_names()
        print(f"📁 Colecciones encontradas: {len(collections)}")
        
        for collection_name in collections:
            count = db[collection_name].count_documents({})
            print(f"  - {collection_name}: {count} documentos")
        
        client.close()
        return True
        
    except Exception as e:
        print(f"❌ Error de conexión: {e}")
        return False

def main():
    success = test_mongo_connection()
    
    if success:
        print("\n🎉 ¡Conexión MongoDB configurada correctamente!")
        print("💡 Ahora puedes ejecutar: python debug_sync.py")
    else:
        print("\n💥 Problema con la conexión MongoDB")
        print("💡 Verifica tu archivo .env y ejecuta: python check_config.py")

if __name__ == "__main__":
    main() 