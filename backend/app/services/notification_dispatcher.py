from app.services.notification_service import notification_service
class NotificationDispatcher:
    def dispatch(self,notification_id:str): return notification_service.dispatch(notification_id)
    def publish(self,event): return notification_service.publish(event)
notification_dispatcher=NotificationDispatcher()
