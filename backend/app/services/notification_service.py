from datetime import datetime, timezone
from uuid import uuid4
from app.schemas.notification import *

class MockProvider:
    def send(self, notification): return {'accepted': True, 'provider': 'mock'}
class NotificationService:
    def __init__(self):
        self.items={}; self.preferences={}; self.idempotency=set(); self.events=[]; self.providers={c:MockProvider() for c in NotificationChannel}; self.max_attempts=3
    def preference(self,user_id):
        return self.preferences.setdefault(user_id, NotificationPreference(user_id=user_id))
    def update_preference(self,user_id,payload):
        current=self.preference(user_id); self.preferences[user_id]=current.model_copy(update={k:v for k,v in payload.model_dump(exclude_none=True).items() if k!='language'}); return self.preferences[user_id]
    def create(self,payload):
        key=payload.idempotency_key or ':'.join([payload.notification_type.value,payload.related_entity_type or '',payload.related_entity_id or '',payload.user_id,payload.channel.value])
        if key in self.idempotency: return next(x for x in self.items.values() if x.idempotency_key==key)
        self.idempotency.add(key); item=NotificationResponse(id=str(uuid4()),status=NotificationStatus.QUEUED,read_status=ReadStatus.UNREAD,created_at=datetime.now(timezone.utc),**payload.model_dump()); self.items[item.id]=item
        if item.channel==NotificationChannel.IN_APP and not item.scheduled_at: self.dispatch(item.id)
        return item
    def dispatch(self,notification_id):
        item=self.items[notification_id]
        if item.status in (NotificationStatus.CANCELLED,NotificationStatus.DELIVERED): return item
        item.status=NotificationStatus.PROCESSING; item.attempts+=1
        try: self.providers[item.channel].send(item); item.status=NotificationStatus.DELIVERED if item.channel==NotificationChannel.IN_APP else NotificationStatus.SENT; item.sent_at=datetime.now(timezone.utc)
        except Exception as exc: item.status=NotificationStatus.FAILED; item.failure_reason=str(exc)[:200]
        return item
    def publish(self,event):
        self.events.append(event)
        return [self.create(NotificationCreate(user_id=u,title=event.title,message=event.message,notification_type=event.notification_type,priority=event.priority,related_entity_type=event.entity_type,related_entity_id=event.entity_id,action_url=event.action_url,idempotency_key=f'{event.event_type}:{event.entity_type}:{event.entity_id}:{u}:{NotificationChannel.IN_APP.value}')) for u in event.user_ids]
notification_service=NotificationService()
