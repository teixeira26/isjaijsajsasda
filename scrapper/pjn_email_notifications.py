#!/usr/bin/env python3
"""
Script para enviar emails de notificaciones de cédulas electrónicas
Replica la funcionalidad del backend Node.js con modo de testing
"""

import os
import json
import logging
from datetime import datetime, timezone
from typing import List, Dict, Any
from dataclasses import dataclass
from mailchimp_transactional import Client
from pymongo import MongoClient
from dotenv import load_dotenv

# Cargar variables de entorno
load_dotenv()

# Configurar logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Constantes
MAILCHIMP_TEMPLATES = {
    'CARDS_NOTIFICATIONS': 'ubuntulaw-cards-emails-notifications',
    'ACTIONS_NOTIFICATIONS': 'ubuntulaw-actions-emails-notifications',
    'NOTES_EMAIL': 'ubuntulaw-notes-email',
    'NOTES_ERROR_EMAIL': 'ubuntulaw-notes-error-email',
    'WORKSPACE_INVITATION': 'ubuntu-workspace-invitation',
    'LEGAL_CASE_ASSIGNMENT': 'ubuntulaw-legal-case-assignment',
    'TASK_ASSIGNMENT': 'ubuntulaw-task-assignment',
    'ROLE_ASSIGNMENT': 'ubuntulaw-role-assignment',
    'TASK_REMINDER': 'ubuntulaw-tasks-reminder',
    'ACTION_MENTION': 'ubuntulaw-action-comment-mention',
    'PRESENTATION': 'ubuntulaw-presentation',
    'FREE_TRIAL_END_7_DAYS': 'ubuntulaw-recordatorio-de-suscrip-1-semana',
    'FREE_TRIAL_END_3_DAYS': 'ubuntulaw-recordatorio-de-suscrip-3-d-as',
    'FREE_TRIAL_END_1_DAYS': 'ubuntulaw-recordatorio-de-suscrip-1-dia',
    'FREE_TRIAL_END_TODAY': 'ubuntulaw-suscripci-n-vencida'
}

# Configuración de testing
TESTING_MODE = os.getenv('TESTING_MODE', 'true').lower() == 'true'
TESTING_EMAIL = os.getenv('TESTING_EMAIL', 'nelson.imfeld@teracloud.io')
# Flag para omitir notificaciones sin PDF
SKIP_IF_NO_PDF = os.getenv('SKIP_IF_NO_PDF', 'true').lower() == 'true'

@dataclass
class Notification:
    """Clase para representar una notificación"""
    pjn_id: str
    date: datetime
    pjn_file: Dict[str, str]  # number, jurisdiction, cover
    pdf_url: str
    pdf_was_opened: bool = False
    was_notified: bool = False
    _id: str = None

@dataclass
class User:
    """Clase para representar un usuario"""
    _id: str
    name: str
    email: str
    workspace: str
    role: Dict[str, Any]
    credentials: List[str]

class EmailSender:
    """Clase para manejar el envío de emails con Mailchimp"""
    
    def __init__(self):
        self.mailchimp = Client(os.getenv('MAILCHIMP_API_KEY'))
        self.from_email = os.getenv('MAILCHIMP_EMAIL_FROM')
        self.from_name = os.getenv('MAILCHIMP_NAME_FROM')
    
    def send_template_email(self, emails: List[str], template: str, subject: str, content: List[Dict] = None):
        """
        Envía un email usando un template de Mailchimp
        
        Args:
            emails: Lista de emails destinatarios
            template: Nombre del template
            subject: Asunto del email
            content: Variables del template
        """
        if content is None:
            content = [{}]
        
        # En modo testing, redirigir todos los emails al email de testing
        if TESTING_MODE:
            logger.info(f"🧪 MODO TESTING: Redirigiendo emails de {emails} a {TESTING_EMAIL}")
            emails = [TESTING_EMAIL]
        
        message = {
            'template_name': template,
            'template_content': [{}],
            'message': {
                'from_email': self.from_email,
                'from_name': self.from_name,
                'subject': f"{'[TEST] ' if TESTING_MODE else ''}{subject}",
                'to': [{'email': email, 'type': 'to'} for email in emails],
                'merge_language': 'handlebars',
                'global_merge_vars': content
            }
        }
        
        try:
            response = self.mailchimp.messages.send_template(message)
            logger.info(f"✅ Email enviado exitosamente a {emails}")
            return response
        except Exception as e:
            logger.error(f"❌ Error enviando email: {e}")
            raise

class NotificationProcessor:
    """Clase para procesar notificaciones y enviar emails"""
    
    def __init__(self):
        mongo_uri = os.getenv('MONGO_CONNECTION_STRING')
        self.db_client = MongoClient(mongo_uri)
        
        # Determinar el nombre de la base de datos
        if mongo_uri.endswith('/'):
            self.db = self.db_client['ubuntu-dev']
        else:
            try:
                self.db = self.db_client.get_default_database()
            except:
                self.db = self.db_client['ubuntu-dev']
        
        self.email_sender = EmailSender()
        logger.info(f"🔗 Conectado a base de datos: {self.db.name}")
    
    def get_active_emails_to_notify(self, user: User) -> List[str]:
        """Obtiene los emails activos para notificar de un usuario"""
        emails_to_notify = user.role.get('roleFields', {}).get('emailsToNotify', [])
        active_emails = [
            email_obj['email'] 
            for email_obj in emails_to_notify 
            if email_obj.get('isActive', True)
        ]
        
        # Si no hay emails configurados, usar el email del usuario
        if not active_emails:
            active_emails = [user.email] if user.email else []
        
        return active_emails
    
    def get_notifications_for_user(self, user: User) -> List[Notification]:
        """Obtiene las notificaciones no enviadas para un usuario"""
        # Buscar notificaciones con wasNotified: false
        notifications = self.db.pjnnotifications.find({
            'wasNotified': False,
            'credentials': {'$in': user.credentials}
        })
        
        # Convertir a objetos Notification
        notification_objects = []
        for notif in notifications:
            notification_objects.append(Notification(
                pjn_id=notif['pjnId'],
                date=notif['date'],
                pjn_file=notif['pjnFile'],
                pdf_url=notif.get('pdfUrl', ''),
                pdf_was_opened=notif.get('pdfWasOpened', False),
                was_notified=notif.get('wasNotified', False),
                _id=str(notif['_id'])
            ))
        
        return notification_objects
    
    def map_card_notifications_content(self, notifications: List[Notification], user: User) -> List[Dict]:
        """Mapea el contenido para el template de notificaciones de cédulas (array)"""
        notif_array = []
        for notification in notifications:
            notif_array.append({
                'fileNumber': notification.pjn_file.get('number', ''),
                'fileCover': notification.pjn_file.get('cover', ''),
                'pdfUrl': notification.pdf_url or '',
                'notificationDate': notification.date.strftime('%d/%m/%Y %H:%M')
            })
        return [
            {'name': 'username', 'content': user.name},
            {'name': 'notifications', 'content': notif_array}
        ]
    
    def send_notifications_email(self, user: User, notifications: List[Notification]):
        """Envía email de notificaciones para un usuario"""
        if not notifications:
            logger.info(f"ℹ️ No hay notificaciones para enviar al usuario {user.name}")
            return
        
        # Filtrar notificaciones sin PDF si la flag está activa
        if SKIP_IF_NO_PDF:
            notifications = [n for n in notifications if n.pdf_url]
            if not notifications:
                logger.info(f"ℹ️ Todas las notificaciones de {user.name} no tienen PDF, no se envía email.")
                return
        
        # Obtener emails activos
        emails = self.get_active_emails_to_notify(user)
        if not emails:
            logger.warning(f"⚠️ Usuario {user.name} no tiene emails configurados para notificaciones")
            return
        
        # Mapear contenido
        content = self.map_card_notifications_content(notifications, user)
        
        # Log del contenido para debugging
        logger.info(f"📧 Enviando email a {user.name} con {len(notifications)} notificaciones")
        logger.info(f"📋 Contenido del email: {json.dumps(content, indent=2, default=str)}")
        
        # Enviar email
        self.email_sender.send_template_email(
            emails=emails,
            template=MAILCHIMP_TEMPLATES['CARDS_NOTIFICATIONS'],
            subject='Nuevas cédulas electrónicas',
            content=content
        )
        
        # Marcar como notificadas
        notification_ids = [notif._id for notif in notifications]
        result = self.db.pjnnotifications.update_many(
            {'_id': {'$in': notification_ids}},
            {'$set': {'wasNotified': True}}
        )
        
        logger.info(f"✅ Marcadas {result.modified_count} notificaciones como enviadas para {user.name}")
    
    def process_all_users_notifications(self):
        """Procesa notificaciones para todos los usuarios"""
        # Obtener todos los usuarios
        users = self.db.users.find({})
        total_users = 0
        total_notifications = 0
        
        for user_doc in users:
            try:
                total_users += 1
                user = User(
                    _id=str(user_doc['_id']),
                    name=user_doc.get('name', ''),
                    email=user_doc.get('email', ''),
                    workspace=str(user_doc.get('workspace', '')),
                    role=user_doc.get('role', {}),
                    credentials=user_doc.get('credentials', [])
                )
                
                logger.info(f"👤 Procesando usuario: {user.name} ({user.email})")
                
                # Obtener notificaciones para este usuario
                notifications = self.get_notifications_for_user(user)
                total_notifications += len(notifications)
                
                # Enviar email si hay notificaciones
                if notifications:
                    self.send_notifications_email(user, notifications)
                else:
                    logger.info(f"ℹ️ Usuario {user.name} no tiene notificaciones pendientes")
                
            except Exception as e:
                logger.error(f"❌ Error procesando usuario {user_doc.get('email', 'unknown')}: {e}")
                continue
        
        logger.info(f"📊 Resumen: {total_users} usuarios procesados, {total_notifications} notificaciones enviadas")

def main():
    """Función principal"""
    logger.info("🚀 Iniciando envío de notificaciones por email...")
    
    if TESTING_MODE:
        logger.info("🧪 MODO TESTING ACTIVADO - Todos los emails se enviarán a: " + TESTING_EMAIL)
    
    try:
        processor = NotificationProcessor()
        processor.process_all_users_notifications()
        logger.info("✅ Proceso de envío de notificaciones completado")
    except Exception as e:
        logger.error(f"❌ Error en el proceso principal: {e}")
        raise
    finally:
        if hasattr(processor, 'db_client'):
            processor.db_client.close()

if __name__ == "__main__":
    main() 