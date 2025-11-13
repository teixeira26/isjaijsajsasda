#!/usr/bin/env python3

import requests
import time

def test_credentials_usage():
    """Test para verificar específicamente qué credenciales se usan"""
    print("🔍 TESTING CREDENTIAL USAGE")
    print("-" * 50)
    
    url = "http://localhost:8081/import-pjn-file"
    headers = {
        "Content-Type": "application/json",
        "X-API-Key": "pepe"
    }
    
    # Usar el caso que tiene username directo en legal case
    data = {
        "pjnFileId": "654bfc29dcde4b67bc7953c1",  # Este tiene username="20204100854"
        "userId": "679adb26dd766ee058228b70", 
        "workspaceId": "6838c820133dcde4c118d47a"
    }
    
    try:
        print(f"📤 Sending request...")
        print(f"📋 Legal Case: {data['pjnFileId']}")
        print(f"📋 Expected username from legal case: 20204100854")
        print(f"📋 Expected fullName from legal case: FACUNDO ARRAMBIDE")
        
        response = requests.post(url, json=data, headers=headers)
        print(f"✅ Status Code: {response.status_code}")
        
        if response.status_code == 200:
            result = response.json()
            print(f"📥 Response: {result}")
            
            print(f"\n👀 OBSERVA EL NAVEGADOR:")
            print(f"🔑 ¿Se está logueando con username: 20204100854?")
            print(f"🏢 ¿Aparece el nombre 'FACUNDO ARRAMBIDE' en la interfaz?")
            print(f"📁 ¿Los expedientes mostrados pertenecen a este usuario?")
            
            print(f"\n⏳ Esperando 45 segundos para observar el proceso...")
            
            for i in range(45, 0, -5):
                print(f"⏳ {i} segundos restantes...")
                time.sleep(5)
            
        else:
            print(f"❌ Error: {response.status_code}")
            print(f"📄 Response: {response.text}")
            
    except Exception as e:
        print(f"❌ Error: {e}")

if __name__ == "__main__":
    test_credentials_usage() 