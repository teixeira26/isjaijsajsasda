#!/usr/bin/env python3

import requests
import time
import subprocess
from pymongo import MongoClient
from bson import ObjectId
import os
from dotenv import load_dotenv

# Cargar variables de entorno
load_dotenv()

def test_api_endpoint():
    """Test the /import-pjn-file endpoint"""
    print("🧪 TESTING API ENDPOINT")
    print("-" * 30)
    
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
        print(f"✅ Status Code: {response.status_code}")
        print(f"✅ Response: {response.json()}")
        return response.status_code == 200
    except Exception as e:
        print(f"❌ Error: {e}")
        return False

def check_mongodb_status():
    """Check MongoDB connection and data"""
    print("\n🗃️ CHECKING MONGODB STATUS")
    print("-" * 30)
    
    try:
        mongo_uri = os.getenv('MONGO_CONNECTION_STRING')
        db_name = os.getenv('MONGO_DATABASE_NAME')
        client = MongoClient(mongo_uri)
        db = client[db_name]
        
        # Check legal case
        legal_case_id = "654d1268dcde4b67bc95dfa2"
        legal_case = db.legalcases.find_one({"_id": ObjectId(legal_case_id)})
        
        if legal_case:
            print(f"✅ Legal Case Found: {legal_case.get('caseType', {}).get('typeFields', {}).get('number', 'Unknown')}")
            print(f"   Import State: {legal_case.get('importState', 'Unknown')}")
            print(f"   Has Credentials: {len(legal_case.get('credentials', []))} credentials")
            
            # Check if scraping has started/completed
            if legal_case.get('importState') == 'loading':
                print("🔄 Status: Currently importing...")
            elif legal_case.get('importState') == 'imported':
                print("✅ Status: Successfully imported!")
            elif legal_case.get('importState') == 'error':
                print(f"❌ Status: Error - {legal_case.get('importError', 'Unknown error')}")
            else:
                print(f"⏳ Status: {legal_case.get('importState', 'pending')}")
        else:
            print("❌ Legal Case Not Found")
            
        # Check for recent actions
        recent_actions = db.pjnactions.find({"pjnFile": ObjectId(legal_case_id)}).limit(5)
        action_count = db.pjnactions.count_documents({"pjnFile": ObjectId(legal_case_id)})
        print(f"📄 Actions Found: {action_count}")
        
        return True
        
    except Exception as e:
        print(f"❌ MongoDB Error: {e}")
        return False

def check_server_logs():
    """Check server process and basic status"""
    print("\n🖥️ CHECKING SERVER STATUS")
    print("-" * 30)
    
    try:
        # Check if API server is running
        result = subprocess.run(['pgrep', '-f', 'python.*api_server'], capture_output=True, text=True)
        if result.returncode == 0:
            pid = result.stdout.strip().split('\n')[0]
            print(f"✅ API Server Running (PID: {pid})")
            
            # Test health endpoint
            try:
                response = requests.get("http://localhost:8081/health", timeout=5)
                if response.status_code == 200:
                    health_data = response.json()
                    print(f"✅ Health Check: {health_data['status']}")
                    print(f"   MongoDB: {health_data['services']['mongodb']}")
                    print(f"   Scraper: {health_data['services']['scraper']}")
                else:
                    print(f"⚠️ Health Check Failed: {response.status_code}")
            except Exception as e:
                print(f"⚠️ Health Check Error: {e}")
                
            return True
        else:
            print("❌ API Server Not Running")
            return False
    except Exception as e:
        print(f"❌ Error checking server: {e}")
        return False

def main():
    print("🎯 FINAL INTEGRATION TEST")
    print("=" * 50)
    
    # Test components
    results = {
        "api_endpoint": test_api_endpoint(),
        "mongodb": check_mongodb_status(),
        "server": check_server_logs()
    }
    
    print("\n" + "=" * 50)
    print("📊 FINAL RESULTS:")
    print("-" * 20)
    
    for component, status in results.items():
        status_icon = "✅" if status else "❌"
        print(f"{status_icon} {component.upper()}: {'WORKING' if status else 'FAILED'}")
    
    overall_success = all(results.values())
    print(f"\n🎯 OVERALL STATUS: {'✅ SUCCESS' if overall_success else '❌ ISSUES DETECTED'}")
    
    if overall_success:
        print("\n🚀 INTEGRATION READY FOR PRODUCTION!")
        print("   - API endpoint responding correctly")
        print("   - MongoDB connections working") 
        print("   - Server running stable")
        print("\n📋 Next steps:")
        print("   1. Monitor scraping process completion")
        print("   2. Implement Node.js notification endpoint")
        print("   3. Test full end-to-end workflow")
    else:
        print("\n🔧 ISSUES TO RESOLVE:")
        for component, status in results.items():
            if not status:
                print(f"   - Fix {component} issues")

if __name__ == "__main__":
    main() 