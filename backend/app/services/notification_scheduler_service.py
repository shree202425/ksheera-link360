from datetime import datetime, timezone
from app.services.notification_service import notification_service
class NotificationSchedulerService:
    def process_due(self,now:datetime|None=None):
        now=now or datetime.now(timezone.utc); return [notification_service.dispatch(x.id) for x in notification_service.items.values() if x.scheduled_at and x.scheduled_at<=now and x.status== 'queued']
notification_scheduler_service=NotificationSchedulerService()
