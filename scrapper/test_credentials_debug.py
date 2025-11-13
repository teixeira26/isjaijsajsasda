#!/usr/bin/env python3

from pymongo import MongoClient
from bson import ObjectId
import os
from dotenv import load_dotenv

# Cargar variables de entorno
load_dotenv()

# Conectar a MongoDB
mongo_uri = os.getenv('MONGO_CONNECTION_STRING')
db_name = os.getenv('MONGO_DATABASE_NAME')

client = MongoClient(mongo_uri)
db = client[db_name]

print("🔍 DEBUGGING CREDENTIALS STRUCTURE")
print("=" * 50)

# 1. Buscar el legal case
legal_case_id = "654d1268dcde4b67bc95dfa2"
user_id = "679adb26dd766ee058228b70"
workspace_id = "6838c820133dcde4c118d47a"

print(f"📋 Legal Case ID: {legal_case_id}")
legal_case = db.legalcases.find_one({"_id": ObjectId(legal_case_id)})
if legal_case:
    print(f"✅ Legal case found: {legal_case.get('caseType', {}).get('typeFields', {}).get('number', 'No number')}")
    print(f"   Credentials in legal case: {legal_case.get('credentials', 'None')}")
else:
    print("❌ Legal case not found")

print()

# 2. Buscar el user
print(f"👤 User ID: {user_id}")
user = db.users.find_one({"_id": ObjectId(user_id)})
if user:
    print(f"✅ User found: {user.get('email', 'No email')}")
    print(f"   Credentials in user: {user.get('credentials', 'None')}")
    print(f"   Credentials type: {type(user.get('credentials', []))}")
    if user.get('credentials'):
        for i, cred in enumerate(user.get('credentials', [])):
            print(f"     Credential {i}: {type(cred)} = {cred}")
else:
    print("❌ User not found")

print()

# 3. Buscar el workspace
print(f"🏢 Workspace ID: {workspace_id}")
workspace = db.workspaces.find_one({"_id": ObjectId(workspace_id)})
if workspace:
    print(f"✅ Workspace found: {workspace.get('name', 'No name')}")
    print(f"   Credentials in workspace: {workspace.get('credentials', 'None')}")
    print(f"   Credentials type: {type(workspace.get('credentials', []))}")
    if workspace.get('credentials'):
        for i, cred in enumerate(workspace.get('credentials', [])):
            print(f"     Credential {i}: {type(cred)} = {cred}")
else:
    print("❌ Workspace not found")

print()

# 4. Buscar en la colección de credentials
print("🔐 CREDENTIALS COLLECTION")
print("-" * 30)
credentials_collection = db.credentials
all_credentials = list(credentials_collection.find())
print(f"Total credentials in DB: {len(all_credentials)}")

for i, cred in enumerate(all_credentials[:5]):  # Solo mostrar las primeras 5
    print(f"  Credential {i+1}:")
    print(f"    ID: {cred.get('_id')}")
    print(f"    Username: {cred.get('username', 'None')}")
    print(f"    Email: {cred.get('email', 'None')}")
    print(f"    Has password: {'Yes' if cred.get('password') else 'No'}")
    print(f"    Keys: {list(cred.keys())}")
    print()

print("🔍 DEBUGGING COMPLETE") 