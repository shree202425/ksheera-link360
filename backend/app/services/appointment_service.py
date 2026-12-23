from datetime import date, datetime, timedelta
from uuid import uuid4
from app.schemas.appointment import *
from app.core.exceptions import forbidden

class AppointmentTypeService:
    def __init__(self):
        now=datetime.utcnow(); self.items={x.id:x for x in [AppointmentTypeResponse(id=str(uuid4()),name=n,requires_animal=a,created_at=now) for n,a in [('Veterinary Doctor Appointment',True),('Vaccination',True),('Health Check-up',True),('Artificial Insemination',True),('Follow-up Visit',True),('Other Dairy Health Services',False)]]}
    def list(self): return list(self.items.values())
    def get(self,id): return self.items.get(id)
    def create(self,x):
        r=AppointmentTypeResponse(id=str(uuid4()),created_at=datetime.utcnow(),**x.model_dump()); self.items[r.id]=r; return r
    def update(self,id,x):
        old=self.get(id)
        if not old: return None
        r=old.model_copy(update=x.model_dump(exclude_unset=True)); self.items[id]=r; return r
appointment_type_service=AppointmentTypeService()

class DoctorService:
    def __init__(self): self.items={}
    def list(self,active_only=False): return [x for x in self.items.values() if not active_only or x.status=='active']
    def get(self,id): return self.items.get(id)
    def create(self,x):
        r=DoctorResponse(id=str(uuid4()),created_at=datetime.utcnow(),**x.model_dump()); self.items[r.id]=r; return r
    def update(self,id,x):
        old=self.get(id)
        if not old:return None
        r=old.model_copy(update=x.model_dump(exclude_unset=True)); self.items[id]=r; return r
doctor_service=DoctorService()

class AvailabilityService:
    def __init__(self): self.items={}
    def list(self,doctor_id): return [x for x in self.items.values() if x.doctor_id==doctor_id]
    def add(self,doctor_id,x):
        ensure_time_order(x.start_time,x.end_time)
        for a in self.list(doctor_id):
            if a.available_date==x.available_date and max(a.start_time,x.start_time)<min(a.end_time,x.end_time): raise ValueError('Availability overlaps an existing schedule')
        r=AvailabilityResponse(id=str(uuid4()),doctor_id=doctor_id,**x.model_dump()); self.items[r.id]=r; return r
availability_service=AvailabilityService()

class AppointmentService:
    transitions={AppointmentStatus.REQUESTED:{AppointmentStatus.CONFIRMED,AppointmentStatus.REJECTED,AppointmentStatus.CANCELLED},AppointmentStatus.CONFIRMED:{AppointmentStatus.RESCHEDULED,AppointmentStatus.IN_PROGRESS,AppointmentStatus.CANCELLED,AppointmentStatus.NO_SHOW},AppointmentStatus.RESCHEDULED:{AppointmentStatus.CONFIRMED,AppointmentStatus.CANCELLED},AppointmentStatus.IN_PROGRESS:{AppointmentStatus.COMPLETED},AppointmentStatus.COMPLETED:set(),AppointmentStatus.CANCELLED:set(),AppointmentStatus.REJECTED:set(),AppointmentStatus.NO_SHOW:set()}
    def __init__(self): self.items={}; self.history=[]; self.records={}; self.vaccinations={}; self.ais={}
    def list(self,farmer_id=None,doctor_id=None,history=False):
        values=list(self.items.values())
        if farmer_id: values=[x for x in values if x.farmer_id==farmer_id]
        if doctor_id: values=[x for x in values if x.doctor_id==doctor_id]
        if history: values=[x for x in values if x.status in {AppointmentStatus.COMPLETED,AppointmentStatus.CANCELLED,AppointmentStatus.REJECTED,AppointmentStatus.NO_SHOW}]
        return values
    def book(self,farmer_id,x):
        doctor=doctor_service.get(x.doctor_id); typ=appointment_type_service.get(x.appointment_type_id)
        if not doctor or doctor.status!='active': raise ValueError('Doctor is not active')
        if not typ or not typ.active: raise ValueError('Appointment type is not active')
        if typ.requires_animal and not x.animal_id: raise ValueError('Animal is required for this service')
        matches=[a for a in availability_service.list(x.doctor_id) if a.available_date==x.appointment_date and a.start_time<=x.start_time and a.end_time>=x.end_time and a.status=='available']
        if not matches: raise ValueError('Doctor is unavailable for this time')
        slot=matches[0]
        existing=[a for a in self.items.values() if a.doctor_id==x.doctor_id and a.appointment_date==x.appointment_date and a.start_time==x.start_time and a.status not in {AppointmentStatus.CANCELLED,AppointmentStatus.REJECTED}]
        if len(existing)>=slot.max_appointments: raise ValueError('Appointment slot is full')
        if any(a.farmer_id==farmer_id for a in existing): raise ValueError('Duplicate booking for this slot')
        r=AppointmentResponse(id=str(uuid4()),farmer_id=farmer_id,doctor_name=doctor.name,appointment_type=typ.name,created_at=datetime.utcnow(),updated_at=datetime.utcnow(),**x.model_dump()); self.items[r.id]=r; slot.reserved+=1; self.history.append(HistoryResponse(appointment=r,action='created',actor_id=farmer_id,created_at=datetime.utcnow())); return r
    def transition(self,id,status,actor_id,reason=None):
        r=self.items.get(id)
        if not r: return None
        if status not in self.transitions[r.status]: raise ValueError(f'Invalid transition from {r.status} to {status}')
        r.status=status; r.updated_at=datetime.utcnow(); self.history.append(HistoryResponse(appointment=r,action=status.value,actor_id=actor_id,reason=reason,created_at=datetime.utcnow())); return r
appointment_service=AppointmentService()

def analytics():
    vals=list(appointment_service.items.values()); return AppointmentAnalytics(total_appointments=len(vals),today_appointments=sum(x.appointment_date==date.today() for x in vals),completed=sum(x.status==AppointmentStatus.COMPLETED for x in vals),cancelled=sum(x.status==AppointmentStatus.CANCELLED for x in vals),no_shows=sum(x.status==AppointmentStatus.NO_SHOW for x in vals),vaccinations=sum('vaccin' in x.appointment_type.lower() for x in vals),health_checkups=sum('health' in x.appointment_type.lower() for x in vals),artificial_inseminations=sum('insemin' in x.appointment_type.lower() for x in vals),doctor_wise=[],monthly_trends=[])
