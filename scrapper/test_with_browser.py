#!/usr/bin/env python3

import requests
import time

def test_with_visible_browser():
    """Test con navegador visible para debugging"""
    print("🔍 TESTING WITH VISIBLE BROWSER")
    print("-" * 40)
    
    url = "http://localhost:8081/import-pjn-file"
    headers = {
        "Content-Type": "application/json",
        "X-API-Key": "pepe"
    }
    
    # Usar un expediente diferente para evitar problemas de duplicados
    data = {
        "pjnFileId": "654bfc29dcde4b67bc7953c1",  # Este es diferente del anterior
        "userId": "679adb26dd766ee058228b70", 
        "workspaceId": "6838c820133dcde4c118d47a"
    }
    
    try:
        print(f"📤 Sending request...")
        print(f"📋 Expediente ID: {data['pjnFileId']}")
        
        response = requests.post(url, json=data, headers=headers)
        print(f"✅ Status Code: {response.status_code}")
        
        if response.status_code == 200:
            result = response.json()
            print(f"📥 Response: {result}")
            
            print(f"\n👀 AHORA PUEDES VER EL NAVEGADOR EN ACCIÓN!")
            print(f"🔍 Observa cómo navega por las páginas...")
            print(f"⏳ Esperando 60 segundos para que puedas observar...")
            
            # Esperar más tiempo para debugging visual
            for i in range(60, 0, -5):
                print(f"⏳ {i} segundos restantes...")
                time.sleep(5)
            
            print(f"\n📊 Verificando estado final...")
            # Aquí podrías agregar verificaciones adicionales
            
        else:
            print(f"❌ Error: {response.status_code}")
            print(f"📄 Response: {response.text}")
            
    except requests.exceptions.ConnectionError:
        print("❌ Error: No se pudo conectar al servidor")
        print("💡 Asegúrate de que el servidor esté ejecutándose")
    except Exception as e:
        print(f"❌ Error: {e}")

if __name__ == "__main__":
    test_with_visible_browser() 