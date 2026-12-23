from fastapi import APIRouter, Depends
from app.dependencies.auth import require_roles
from app.schemas.notification import BroadcastCreate, NotificationCreate
from app.services.notification_service import notification_service
router=APIRouter(prefix='/admin/notifications',tags=['Admin Notifications'])
admins=Depends(require_roles('society_admin','state_admin','super_admin'))
@router.get('',dependencies=[admins])
async def admin_notifications(): return list(notification_service.items.values())
@router.post('',dependencies=[admins])
async def create_admin_notification(payload:NotificationCreate): return notification_service.create(payload)
@router.post('/broadcast',dependencies=[admins])
async def broadcast(payload:BroadcastCreate,user=Depends(require_roles('society_admin','state_admin','super_admin'))):
    users=payload.target_user_ids or [user['id']]
    return {'campaign_id':payload.title.replace(' ','-').lower(), 'created_by':user['id'], 'notifications':[notification_service.create(NotificationCreate(user_id=u,title=payload.title,message=payload.message,notification_type='admin',channel=payload.channel,priority=payload.priority,scheduled_at=payload.scheduled_at,idempotency_key=f'broadcast:{payload.title}:{u}')) for u in users]}
