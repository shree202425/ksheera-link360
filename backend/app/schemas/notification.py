from datetime import datetime
from enum import Enum
from pydantic import BaseModel, Field

class NotificationChannel(str, Enum): IN_APP='in_app'; EMAIL='email'; SMS='sms'; PUSH='push'
class NotificationStatus(str, Enum): QUEUED='queued'; PROCESSING='processing'; SENT='sent'; DELIVERED='delivered'; FAILED='failed'; CANCELLED='cancelled'
class ReadStatus(str, Enum): UNREAD='unread'; READ='read'
class NotificationPriority(str, Enum): LOW='low'; NORMAL='normal'; HIGH='high'; CRITICAL='critical'
class NotificationType(str, Enum):
    PAYMENT='payment'; MILK_COLLECTION='milk_collection'; SETTLEMENT='settlement'; STORE_PURCHASE='store_purchase'; ORDER='order'; COUPON='coupon'; APPOINTMENT='appointment'; VACCINATION='vaccination'; VETERINARY='veterinary'; ANIMAL_HEALTH='animal_health'; BREEDING='breeding'; PREGNANCY='pregnancy'; INSURANCE='insurance'; CLAIM='claim'; POLICY_EXPIRY='policy_expiry'; SYSTEM='system'; SECURITY='security'; ADMIN='admin'

class NotificationCreate(BaseModel):
    user_id: str; title: str = Field(min_length=1, max_length=200); message: str = Field(min_length=1, max_length=5000); notification_type: NotificationType; channel: NotificationChannel = NotificationChannel.IN_APP; priority: NotificationPriority = NotificationPriority.NORMAL; related_entity_type: str | None = None; related_entity_id: str | None = None; action_url: str | None = None; scheduled_at: datetime | None = None; idempotency_key: str | None = None; language: str = 'en'
class NotificationResponse(NotificationCreate):
    id: str; status: NotificationStatus; read_status: ReadStatus; created_at: datetime; sent_at: datetime | None = None; failure_reason: str | None = None; attempts: int = 0
class NotificationPreference(BaseModel):
    user_id: str; in_app: bool=True; email: bool=True; sms: bool=True; push: bool=True; categories: dict[str,bool] = {}
class NotificationPreferenceUpdate(BaseModel):
    in_app: bool | None=None; email: bool | None=None; sms: bool | None=None; push: bool | None=None; categories: dict[str,bool] | None=None; language: str | None=None
class NotificationAnalytics(BaseModel):
    total: int; sent: int; delivered: int; failed: int; unread: int; by_channel: dict[str,int]; by_type: dict[str,int]; by_date: list[dict]
class BroadcastCreate(BaseModel):
    title: str; message: str; target_role: str | None=None; target_user_ids: list[str]=[]; target_society_id: str | None=None; channel: NotificationChannel=NotificationChannel.IN_APP; priority: NotificationPriority=NotificationPriority.NORMAL; scheduled_at: datetime | None=None
class NotificationEvent(BaseModel):
    event_type: str; entity_type: str; entity_id: str; user_ids: list[str]; title: str; message: str; notification_type: NotificationType; priority: NotificationPriority=NotificationPriority.NORMAL; action_url: str | None=None
