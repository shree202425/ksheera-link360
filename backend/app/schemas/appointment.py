from datetime import date, datetime, time
from datetime import date as Date
from enum import StrEnum
from pydantic import BaseModel, Field, ConfigDict

class AppointmentStatus(StrEnum):
    REQUESTED='requested'; CONFIRMED='confirmed'; RESCHEDULED='rescheduled'; IN_PROGRESS='in_progress'; COMPLETED='completed'; CANCELLED='cancelled'; REJECTED='rejected'; NO_SHOW='no_show'
class RecordKind(StrEnum): VACCINATION='vaccination'; ARTIFICIAL_INSEMINATION='artificial_insemination'; HEALTH='health'
class AppointmentTypeBase(BaseModel): name:str=Field(min_length=2,max_length=120); description:str|None=None; requires_animal:bool=True; active:bool=True
class AppointmentTypeCreate(AppointmentTypeBase): pass
class AppointmentTypeResponse(AppointmentTypeBase): model_config=ConfigDict(from_attributes=True); id:str; created_at:datetime
class DoctorCreate(BaseModel): doctor_code:str=Field(min_length=2,max_length=40); name:str=Field(min_length=2,max_length=160); mobile:str=Field(min_length=8,max_length=20); email:str|None=None; qualification:str; specialization:str; society_id:str|None=None; district:str|None=None; service_area:str|None=None; languages:list[str]=[]
class DoctorResponse(DoctorCreate): id:str; status:str='active'; created_at:datetime
class DoctorStatusUpdate(BaseModel): status:str=Field(pattern='^(active|inactive|suspended)$')
class AvailabilityCreate(BaseModel): available_date:date; start_time:time; end_time:time; max_appointments:int=Field(gt=0,le=100); status:str='available'
class AvailabilityResponse(AvailabilityCreate): id:str; doctor_id:str; reserved:int=0
class AppointmentCreate(BaseModel): doctor_id:str; appointment_type_id:str; appointment_date:date; start_time:time; end_time:time; animal_id:str|None=None; location:str=Field(min_length=2,max_length=200); reason:str=Field(min_length=2,max_length=1000); notes:str|None=None; coupon_id:str|None=None
class AppointmentUpdate(BaseModel): notes:str|None=None; reason:str|None=None; location:str|None=None
class AppointmentReschedule(BaseModel): new_date:date; new_start_time:time; new_end_time:time; reason:str=Field(min_length=2,max_length=500)
class AppointmentCancellation(BaseModel): reason:str=Field(min_length=2,max_length=500)
class AppointmentResponse(AppointmentCreate): id:str; farmer_id:str; farmer_name:str='Farmer'; doctor_name:str=''; appointment_type:str=''; status:AppointmentStatus=AppointmentStatus.REQUESTED; created_at:datetime; updated_at:datetime
class HistoryResponse(BaseModel): appointment:AppointmentResponse; action:str; actor_id:str; reason:str|None=None; created_at:datetime
class VeterinaryServiceRecordCreate(BaseModel): appointment_id:str; symptoms:str|None=None; diagnosis:str|None=None; treatment:str|None=None; medicines:list[dict]=[]; dosage:str|None=None; instructions:str|None=None; follow_up_date:date|None=None; doctor_notes:str|None=None; attachments:list[str]=[]
class VeterinaryServiceRecord(VeterinaryServiceRecordCreate): id:str; created_at:datetime
class VaccinationCreate(BaseModel): appointment_id:str; animal_id:str; vaccine:str=Field(min_length=2); vaccination_date:date; next_due_date:date|None=None; batch_number:str|None=None; notes:str|None=None
class VaccinationResponse(VaccinationCreate): id:str; doctor_id:str; created_at:datetime
class ArtificialInseminationCreate(BaseModel): appointment_id:str; animal_id:str; heat_cycle_date:date; semen_batch:str; bull_breed:str; insemination_date:date; location:str; remarks:str|None=None
class ArtificialInseminationResponse(ArtificialInseminationCreate): id:str; doctor_id:str; farmer_id:str; created_at:datetime
class CalendarItem(BaseModel): id:str; date:Date; start_time:time; end_time:time; service:str; doctor:str; status:AppointmentStatus
class AppointmentAnalytics(BaseModel): total_appointments:int; today_appointments:int; completed:int; cancelled:int; no_shows:int; vaccinations:int; health_checkups:int; artificial_inseminations:int; doctor_wise:list[dict]; monthly_trends:list[dict]
class DoctorDashboard(BaseModel): today_appointments:list[AppointmentResponse]; upcoming_appointments:list[AppointmentResponse]; completed_appointments:int; pending_requests:int; follow_ups_due:int; animals_treated:int; vaccinations:int; inseminations:int; recent_activities:list[dict]
class PageResponse(BaseModel): items:list[AppointmentResponse]; page:int; page_size:int; total:int

def ensure_time_order(start:time,end:time):
    if end <= start: raise ValueError('End time must be after start time')
    return True
