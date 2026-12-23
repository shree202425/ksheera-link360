from app.schemas.notification import NotificationEvent
from app.services.notification_service import notification_service
class NotificationEventService:
    def publish(self,event:NotificationEvent): return notification_service.publish(event)
notification_event_service=NotificationEventService()
