from datetime import date, time
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from app.database.session import get_db
from app.dependencies.auth import get_current_active_user, require_roles
from app.schemas.appointment import *
from app.schemas.farmer_portal import FarmerAppointmentCreate, FarmerAppointmentReschedule
from app.services.appointment_service import appointment_service, appointment_type_service, doctor_service, availability_service, analytics
from app.services.farmer_portal_service import farmer_portal_service
from app.services.veterinary_service import veterinary_service

router=APIRouter(tags=['Appointments','Doctors','Doctor Availability','Veterinary Services','Vaccinations','Artificial Insemination','Appointment Analytics'])
def fail(fn):
    try:return fn()
    except ValueError as e: raise HTTPException(400,str(e))
def admin(user):
    if user['role'] not in {'super_admin','society_admin','state_admin'}: raise HTTPException(403,'Administrator permission required')
    return user


def farmer_appointment_dict(item):
    return {
        "id": item.id,
        "livestock_id": item.livestock_id,
        "livestock_tag": item.livestock_tag,
        "livestock_name": item.livestock_name,
        "appointment_type": item.appointment_type,
        "appointment_date": item.appointment_date.isoformat(),
        "start_time": item.start_time.isoformat(timespec="minutes"),
        "issue_description": item.issue_description,
        "doctor_name": item.doctor_name,
        "status": item.status,
        "created_at": item.created_at.isoformat() if item.created_at else None,
        "updated_at": item.updated_at.isoformat() if item.updated_at else None,
    }

@router.get('/appointment-types',response_model=list[AppointmentTypeResponse])
async def types(user=Depends(get_current_active_user)): return appointment_type_service.list()
@router.get('/appointment-types/{type_id}',response_model=AppointmentTypeResponse)
async def type_detail(type_id:str,user=Depends(get_current_active_user)):
    item=appointment_type_service.get(type_id)
    if not item: raise HTTPException(404,'Appointment type not found')
    return item
@router.post('/appointment-types',response_model=AppointmentTypeResponse)
async def type_create(payload:AppointmentTypeCreate,user=Depends(require_roles('super_admin','society_admin','state_admin'))): return appointment_type_service.create(payload)
@router.put('/appointment-types/{type_id}',response_model=AppointmentTypeResponse)
async def type_update(type_id:str,payload:AppointmentTypeCreate,user=Depends(require_roles('super_admin','society_admin','state_admin'))):
    item=appointment_type_service.update(type_id,payload)
    if not item: raise HTTPException(404,'Appointment type not found')
    return item

@router.get('/doctors',response_model=list[DoctorResponse])
async def doctors(user=Depends(get_current_active_user)): return doctor_service.list(active_only=user['role']=='farmer')
@router.get('/doctors/{doctor_id}',response_model=DoctorResponse)
async def doctor(doctor_id:str,user=Depends(get_current_active_user)):
    item=doctor_service.get(doctor_id)
    if not item or (user['role']=='farmer' and item.status!='active'): raise HTTPException(404,'Doctor not found')
    return item
@router.post('/doctors',response_model=DoctorResponse)
async def doctor_create(payload:DoctorCreate,user=Depends(require_roles('super_admin','society_admin','state_admin'))): return doctor_service.create(payload)
@router.put('/doctors/{doctor_id}',response_model=DoctorResponse)
async def doctor_update(doctor_id:str,payload:DoctorCreate,user=Depends(require_roles('super_admin','society_admin','state_admin'))):
    item=doctor_service.update(doctor_id,payload)
    if not item: raise HTTPException(404,'Doctor not found')
    return item
@router.patch('/doctors/{doctor_id}/status',response_model=DoctorResponse)
async def doctor_status(doctor_id:str,payload:DoctorStatusUpdate,user=Depends(require_roles('super_admin','society_admin','state_admin'))):
    item=doctor_service.update(doctor_id,payload)
    if not item: raise HTTPException(404,'Doctor not found')
    return item

@router.get('/doctors/{doctor_id}/availability',response_model=list[AvailabilityResponse])
async def availability(doctor_id:str,user=Depends(get_current_active_user)): return availability_service.list(doctor_id)
@router.post('/doctors/{doctor_id}/availability',response_model=AvailabilityResponse)
async def availability_add(doctor_id:str,payload:AvailabilityCreate,user=Depends(require_roles('super_admin','society_admin','state_admin','doctor'))): return fail(lambda: availability_service.add(doctor_id,payload))
@router.put('/doctors/{doctor_id}/availability/{availability_id}',response_model=AvailabilityResponse)
async def availability_update(doctor_id:str,availability_id:str,payload:AvailabilityCreate,user=Depends(require_roles('super_admin','society_admin','state_admin','doctor'))):
    item=availability_service.items.get(availability_id)
    if not item or item.doctor_id!=doctor_id: raise HTTPException(404,'Availability not found')
    del availability_service.items[availability_id]; return fail(lambda: availability_service.add(doctor_id,payload))
@router.delete('/doctors/{doctor_id}/availability/{availability_id}')
async def availability_delete(doctor_id:str,availability_id:str,user=Depends(require_roles('super_admin','society_admin','state_admin','doctor'))):
    item=availability_service.items.pop(availability_id,None)
    if not item or item.doctor_id!=doctor_id: raise HTTPException(404,'Availability not found')
    return {'success':True}

@router.get('/appointments',response_model=PageResponse)
async def appointments(page:int=Query(1,ge=1),page_size:int=Query(20,ge=1,le=100),status:AppointmentStatus|None=None,user=Depends(get_current_active_user)):
    vals=appointment_service.list(farmer_id=user['id'] if user['role']=='farmer' else None); vals=[x for x in vals if not status or x.status==status]; start=(page-1)*page_size; return PageResponse(items=vals[start:start+page_size],page=page,page_size=page_size,total=len(vals))
@router.get('/appointments/{appointment_id}',response_model=AppointmentResponse)
async def appointment(appointment_id:str,user=Depends(get_current_active_user)):
    item=appointment_service.items.get(appointment_id)
    if not item or (user['role']=='farmer' and item.farmer_id!=user['id']): raise HTTPException(404,'Appointment not found')
    return item
@router.post('/appointments',response_model=AppointmentResponse)
async def book(payload:AppointmentCreate,user=Depends(require_roles('farmer'))):
    raise HTTPException(status_code=410, detail='My Appointments is coming soon in the Farmer Portal demo')
@router.get('/farmers/me/appointments')
async def farmer_appointments(user=Depends(require_roles('farmer')), db: AsyncSession = Depends(get_db)):
    return [farmer_appointment_dict(item) for item in await farmer_portal_service.appointments(db, user['id'])]


@router.post('/farmers/me/appointments', status_code=201)
async def farmer_book(payload: FarmerAppointmentCreate, user=Depends(require_roles('farmer')), db: AsyncSession = Depends(get_db)):
    raise HTTPException(status_code=410, detail='My Appointments is coming soon in the Farmer Portal demo')


@router.get('/farmers/me/appointments/history')
async def farmer_history(user=Depends(require_roles('farmer')), db: AsyncSession = Depends(get_db)):
    values = await farmer_portal_service.appointments(db, user['id'])
    return [farmer_appointment_dict(item) for item in values if item.status in {'completed', 'cancelled', 'rejected', 'no_show'}]


@router.get('/farmers/me/appointments/calendar', response_model=list[CalendarItem])
async def farmer_calendar(user=Depends(require_roles('farmer')), db: AsyncSession = Depends(get_db)):
    values = await farmer_portal_service.appointments(db, user['id'])
    return [CalendarItem(id=item.id, date=item.appointment_date, start_time=item.start_time, end_time=time(item.start_time.hour + 1 if item.start_time.hour < 16 else 17, item.start_time.minute), service=item.appointment_type, doctor=item.doctor_name or 'Awaiting assignment', status=item.status) for item in values]


@router.patch('/farmers/me/appointments/{appointment_id}/cancel')
async def farmer_cancel_appointment(appointment_id: str, user=Depends(require_roles('farmer')), db: AsyncSession = Depends(get_db)):
    raise HTTPException(status_code=410, detail='My Appointments is coming soon in the Farmer Portal demo')


@router.patch('/farmers/me/appointments/{appointment_id}/reschedule')
async def farmer_reschedule_appointment(appointment_id: str, payload: FarmerAppointmentReschedule, user=Depends(require_roles('farmer')), db: AsyncSession = Depends(get_db)):
    raise HTTPException(status_code=410, detail='My Appointments is coming soon in the Farmer Portal demo')

@router.patch('/appointments/{appointment_id}/cancel',response_model=AppointmentResponse)
async def cancel(appointment_id:str,payload:AppointmentCancellation,user=Depends(get_current_active_user)):
    item=appointment_service.items.get(appointment_id)
    if not item or (user['role']=='farmer' and item.farmer_id!=user['id']): raise HTTPException(404,'Appointment not found')
    return fail(lambda: appointment_service.transition(appointment_id,AppointmentStatus.CANCELLED,user['id'],payload.reason))
@router.patch('/appointments/{appointment_id}/reschedule',response_model=AppointmentResponse)
async def reschedule(appointment_id:str,payload:AppointmentReschedule,user=Depends(get_current_active_user)):
    item=appointment_service.items.get(appointment_id)
    if not item or (user['role']=='farmer' and item.farmer_id!=user['id']): raise HTTPException(404,'Appointment not found')
    item.appointment_date=payload.new_date; item.start_time=payload.new_start_time; item.end_time=payload.new_end_time; return fail(lambda: appointment_service.transition(appointment_id,AppointmentStatus.RESCHEDULED,user['id'],payload.reason))
@router.patch('/appointments/{appointment_id}/confirm',response_model=AppointmentResponse)
async def confirm(appointment_id:str,user=Depends(require_roles('doctor','super_admin','society_admin','state_admin'))): return fail(lambda: appointment_service.transition(appointment_id,AppointmentStatus.CONFIRMED,user['id']))
@router.patch('/appointments/{appointment_id}/reject',response_model=AppointmentResponse)
async def reject(appointment_id:str,user=Depends(require_roles('doctor','super_admin','society_admin','state_admin'))): return fail(lambda: appointment_service.transition(appointment_id,AppointmentStatus.REJECTED,user['id']))
@router.patch('/appointments/{appointment_id}/start',response_model=AppointmentResponse)
async def start(appointment_id:str,user=Depends(require_roles('doctor'))): return fail(lambda: appointment_service.transition(appointment_id,AppointmentStatus.IN_PROGRESS,user['id']))
@router.patch('/appointments/{appointment_id}/complete',response_model=AppointmentResponse)
async def complete(appointment_id:str,user=Depends(require_roles('doctor'))): return fail(lambda: appointment_service.transition(appointment_id,AppointmentStatus.COMPLETED,user['id']))

@router.get('/doctors/me/appointments',response_model=list[AppointmentResponse])
async def doctor_appointments(user=Depends(require_roles('doctor'))): return appointment_service.list(doctor_id=user['id'])
@router.get('/doctors/me/dashboard',response_model=DoctorDashboard)
async def doctor_dashboard(user=Depends(require_roles('doctor'))):
    vals=appointment_service.list(doctor_id=user['id']); today=[x for x in vals if x.appointment_date==date.today()]; return DoctorDashboard(today_appointments=today,upcoming_appointments=[x for x in vals if x.appointment_date>=date.today()],completed_appointments=sum(x.status==AppointmentStatus.COMPLETED for x in vals),pending_requests=sum(x.status==AppointmentStatus.REQUESTED for x in vals),follow_ups_due=0,animals_treated=len({x.animal_id for x in vals if x.animal_id}),vaccinations=sum('vaccin' in x.appointment_type.lower() for x in vals),inseminations=sum('insemin' in x.appointment_type.lower() for x in vals),recent_activities=[])
@router.get('/appointment-analytics',response_model=AppointmentAnalytics)
async def appointment_analytics(user=Depends(require_roles('super_admin','society_admin','state_admin'))): return analytics()

@router.post('/veterinary/records',response_model=VeterinaryServiceRecord)
async def veterinary_record(payload:VeterinaryServiceRecordCreate,user=Depends(require_roles('doctor'))): return fail(lambda: veterinary_service.create_record(payload,user['id']))
@router.post('/veterinary/vaccinations',response_model=VaccinationResponse)
async def vaccination(payload:VaccinationCreate,user=Depends(require_roles('doctor'))): return fail(lambda: veterinary_service.vaccination(payload,user['id']))
@router.post('/veterinary/artificial-inseminations',response_model=ArtificialInseminationResponse)
async def artificial_insemination(payload:ArtificialInseminationCreate,user=Depends(require_roles('doctor'))):
    appointment=appointment_service.items.get(payload.appointment_id)
    if not appointment: raise HTTPException(404,'Appointment not found')
    return fail(lambda: veterinary_service.insemination(payload,user['id'],appointment.farmer_id))
@router.get('/appointments/{appointment_id}/history',response_model=list[HistoryResponse])
async def appointment_history(appointment_id:str,user=Depends(get_current_active_user)):
    item=appointment_service.items.get(appointment_id)
    if not item or (user['role']=='farmer' and item.farmer_id!=user['id']): raise HTTPException(404,'Appointment not found')
    return [h for h in appointment_service.history if h.appointment.id==appointment_id]
