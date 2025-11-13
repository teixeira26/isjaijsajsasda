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

# ID del caso que acabamos de procesar
legal_case_id = "654bfc29dcde4b67bc7953c1"  # Este es el último que procesamos
legal_case_oid = ObjectId(legal_case_id)

print(f"🔍 VERIFICANDO DATOS GUARDADOS PARA: {legal_case_id}")
print("=" * 60)

# 1. Estado del caso legal
legal_case = db.legalcases.find_one({"_id": legal_case_oid})
if legal_case:
    print(f"📋 LEGAL CASE STATUS:")
    print(f"   Import State: {legal_case.get('importState', 'Unknown')}")
    print(f"   Is Imported: {legal_case.get('isImported', False)}")
    print(f"   Import Error: {legal_case.get('importError', 'None')}")
    print(f"   Actions Imported: {legal_case.get('caseType', {}).get('typeFields', {}).get('actionsImported', False)}")
    print(f"   Notes Imported: {legal_case.get('caseType', {}).get('typeFields', {}).get('notesImported', False)}")
else:
    print("❌ Legal case not found")

print()

# 2. Verificar acciones (pjnactions)
actions_count = db.pjnactions.count_documents({"pjnFile": legal_case_oid})
print(f"🎬 ACCIONES GUARDADAS: {actions_count}")
if actions_count > 0:
    # Mostrar las primeras 3 acciones
    actions = list(db.pjnactions.find({"pjnFile": legal_case_oid}).limit(3))
    for i, action in enumerate(actions, 1):
        print(f"   Acción {i}: {action.get('actionType', 'Unknown')} - {action.get('loadDate', 'No date')}")

print()

# 3. Verificar notas (pjnnotes)
notes_count = db.pjnnotes.count_documents({"pjnFile": legal_case_oid})
print(f"📝 NOTAS GUARDADAS: {notes_count}")
if notes_count > 0:
    # Mostrar las primeras 3 notas
    notes = list(db.pjnnotes.find({"pjnFile": legal_case_oid}).limit(3))
    for i, note in enumerate(notes, 1):
        print(f"   Nota {i}: {note.get('noteType', 'Unknown')} - {note.get('createdAt', 'No date')}")

print()

# 4. Verificar participantes (pjnparticipants)
participants_count = db.pjnparticipants.count_documents({"pjnFile": legal_case_oid})
print(f"👥 PARTICIPANTES GUARDADOS: {participants_count}")
if participants_count > 0:
    # Mostrar los primeros 3 participantes
    participants = list(db.pjnparticipants.find({"pjnFile": legal_case_oid}).limit(3))
    for i, participant in enumerate(participants, 1):
        print(f"   Participante {i}: {participant.get('fullName', 'Unknown')} - {participant.get('role', 'Unknown role')}")

print()

# 5. Verificar notificaciones (pjnnotifications)
notifications_count = db.pjnnotifications.count_documents({"pjnFile": legal_case_oid})
print(f"🔔 NOTIFICACIONES GUARDADAS: {notifications_count}")
if notifications_count > 0:
    # Mostrar las primeras 3 notificaciones
    notifications = list(db.pjnnotifications.find({"pjnFile": legal_case_oid}).limit(3))
    for i, notification in enumerate(notifications, 1):
        print(f"   Notificación {i}: {notification.get('actionType', 'Unknown')} - {notification.get('loadDate', 'No date')}")

print()

# 6. Verificar assignments
assignment = db.assignments.find_one({"legalCase": legal_case_oid})
print(f"👤 ASSIGNMENT:")
if assignment:
    assignees = assignment.get('assignees', [])
    print(f"   Assignees: {len(assignees)} personas asignadas")
else:
    print("   No assignment found")

print()
print("=" * 60)
print(f"📊 RESUMEN:")
print(f"   ✅ Acciones: {actions_count}")
print(f"   ✅ Notificaciones: {notifications_count}")
print(f"   ❓ Notas: {notes_count}")
print(f"   ❓ Participantes: {participants_count}")
print("=" * 60) 