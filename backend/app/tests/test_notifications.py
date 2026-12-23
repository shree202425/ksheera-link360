from app.schemas.notification import NotificationCreate,NotificationChannel,NotificationType
from app.services.notification_service import NotificationService

def test_idempotency_and_read_state():
    service=NotificationService(); payload=NotificationCreate(user_id='farmer-1',title='Payment',message='Completed',notification_type=NotificationType.PAYMENT,idempotency_key='payment:1:farmer-1')
    first=service.create(payload); second=service.create(payload)
    assert first.id==second.id and first.status.value=='delivered'

def test_event_dispatches_to_multiple_users():
    service=NotificationService(); from app.schemas.notification import NotificationEvent
    result=service.publish(NotificationEvent(event_type='PaymentCompletedEvent',entity_type='payment',entity_id='p1',user_ids=['u1','u2'],title='Paid',message='Done',notification_type=NotificationType.PAYMENT))
    assert len(result)==2
