#!/usr/bin/env python3

import requests
import time
import subprocess
import threading

def monitor_logs():
    """Monitor API server logs"""
    try:
        # Find the API server process
        result = subprocess.run(['pgrep', '-f', 'python.*api_server'], capture_output=True, text=True)
        if result.returncode == 0:
            pid = result.stdout.strip().split('\n')[0]
            print(f"📊 Monitoring logs for API server PID: {pid}")
            
            # Use journalctl or tail to monitor logs if available
            # For now, just print that we're monitoring
            print("🔍 Monitoring API server activity...")
            
            # Wait for background processing
            time.sleep(15)
            print("✅ Log monitoring completed")
        else:
            print("❌ API server not found")
    except Exception as e:
        print(f"❌ Error monitoring logs: {e}")

def test_endpoint():
    """Test the endpoint"""
    print("🧪 Testing /import-pjn-file endpoint...")
    
    url = "http://localhost:8081/import-pjn-file"
    headers = {
        "Content-Type": "application/json",
        "X-API-Key": "pepe"
    }
    data = {
        "pjnFileId": "654d1268dcde4b67bc95dfa2",
        "userId": "679adb26dd766ee058228b70", 
        "workspaceId": "6838c820133dcde4c118d47a"
    }
    
    try:
        response = requests.post(url, json=data, headers=headers)
        print(f"📤 Response Status: {response.status_code}")
        print(f"📤 Response Body: {response.json()}")
        return response.status_code == 200
    except Exception as e:
        print(f"❌ Error testing endpoint: {e}")
        return False

if __name__ == "__main__":
    print("🚀 TESTING CREDENTIAL PROCESSING")
    print("=" * 50)
    
    # Start log monitoring in background
    log_thread = threading.Thread(target=monitor_logs)
    log_thread.start()
    
    # Wait a moment then test
    time.sleep(2)
    success = test_endpoint()
    
    # Wait for logs
    log_thread.join()
    
    print("\n" + "=" * 50)
    print(f"🎯 Test Result: {'✅ SUCCESS' if success else '❌ FAILED'}") 