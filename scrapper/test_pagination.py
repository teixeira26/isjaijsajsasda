#!/usr/bin/env python3

import requests
import time

def test_single_import():
    """Test a single import to see pagination in action"""
    print("🔍 TESTING PAGINATION FUNCTIONALITY")
    print("-" * 40)
    
    url = "http://localhost:8081/import-pjn-file"
    headers = {
        "Content-Type": "application/json",
        "X-API-Key": "pepe"
    }
    
    # Test with the expediente that was failing
    data = {
        "pjnFileId": "654d1269dcde4b67bc95e031",  # Este es el que tenía problema
        "userId": "679adb26dd766ee058228b70", 
        "workspaceId": "6838c820133dcde4c118d47a"
    }
    
    try:
        print(f"📤 Sending request...")
        response = requests.post(url, json=data, headers=headers)
        print(f"✅ Status Code: {response.status_code}")
        print(f"📥 Response: {response.json()}")
        
        if response.status_code == 200:
            print("\n⏳ Waiting 30 seconds to monitor progress...")
            time.sleep(30)
            
            # Check status in MongoDB
            from pymongo import MongoClient
            from bson import ObjectId
            import os
            from dotenv import load_dotenv
            
            load_dotenv()
            
            mongo_uri = os.getenv('MONGO_CONNECTION_STRING')
            db_name = os.getenv('MONGO_DATABASE_NAME')
            client = MongoClient(mongo_uri)
            db = client[db_name]
            
            legal_case = db.legalcases.find_one({"_id": ObjectId("654d1269dcde4b67bc95e031")})
            if legal_case:
                print(f"📊 Current Status: {legal_case.get('importState', 'unknown')}")
                if legal_case.get('importError'):
                    print(f"❌ Error: {legal_case.get('importError')}")
            
        return response.status_code == 200
        
    except Exception as e:
        print(f"❌ Error: {e}")
        return False

if __name__ == "__main__":
    test_single_import() 