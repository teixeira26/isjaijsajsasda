#!/usr/bin/env python3

from pymongo import MongoClient
from bson import ObjectId
import os
from dotenv import load_dotenv

load_dotenv()

mongo_uri = os.getenv('MONGO_CONNECTION_STRING')
db_name = os.getenv('MONGO_DATABASE_NAME')
client = MongoClient(mongo_uri)
db = client[db_name]

# Buscar la credencial específica que usa el usuario
cred_id = '6712a9064b52313cd3a4f34e'
credential = db.credentials.find_one({'_id': ObjectId(cred_id)})

print('CREDENTIAL DETAILS:')
print('===================')
if credential:
    for key, value in credential.items():
        print(f'{key}: {value}')
else:
    print('Credential not found')

print('\n')

# También revisar las credenciales del legal case que tienen formato diferente
legal_case_id = "654d1268dcde4b67bc95dfa2"
legal_case = db.legalcases.find_one({"_id": ObjectId(legal_case_id)})
if legal_case and legal_case.get('credentials'):
    print('LEGAL CASE CREDENTIALS:')
    print('======================')
    for i, cred in enumerate(legal_case['credentials']):
        print(f'Credential {i+1}:')
        for key, value in cred.items():
            print(f'  {key}: {value}')
        print() 