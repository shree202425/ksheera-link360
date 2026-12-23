from datetime import date, datetime
from decimal import Decimal
from enum import StrEnum
from pydantic import BaseModel, Field, ConfigDict

class AnimalStatus(StrEnum): ACTIVE='active'; INACTIVE='inactive'; DECEASED='deceased'; SOLD='sold'
class HealthStatus(StrEnum): HEALTHY='healthy'; UNDER_TREATMENT='under_treatment'; CRITICAL='critical'; RECOVERED='recovered'
class PregnancyStatus(StrEnum): NOT_CHECKED='not_checked'; PREGNANT='pregnant'; NOT_PREGNANT='not_pregnant'; DELIVERED='delivered'; ABORTED='aborted'
class RecordStatus(StrEnum): ACTIVE='active'; COMPLETED='completed'; CANCELLED='cancelled'; ARCHIVED='archived'
class VaccineStatus(StrEnum): SCHEDULED='scheduled'; COMPLETED='completed'; MISSED='missed'; CANCELLED='cancelled'
class CaseStatus(StrEnum): OPEN='open'; IN_PROGRESS='in_progress'; FOLLOW_UP='follow_up'; RESOLVED='resolved'; CLOSED='closed'
class Priority(StrEnum): LOW='low'; MEDIUM='medium'; HIGH='high'; CRITICAL='critical'
class PregnancyResult(StrEnum): NOT_CHECKED='not_checked'; PREGNANT='pregnant'; NOT_PREGNANT='not_pregnant'; DELIVERED='delivered'; ABORTED='aborted'

class AnimalCreate(BaseModel): tag_number:str=Field(min_length=2,max_length=60); name:str|None=None; species:str=Field(min_length=2,max_length=60); breed:str=Field(min_length=2,max_length=100); gender:str=Field(pattern='^(male|female)$'); date_of_birth:date; color:str|None=None; weight_kg:Decimal|None=Field(default=None,ge=0); photo_url:str|None=None; society_id:str|None=None; collection_center_id:str|None=None
class AnimalUpdate(BaseModel): name:str|None=None; breed:str|None=None; color:str|None=None; weight_kg:Decimal|None=Field(default=None,ge=0); photo_url:str|None=None; health_status:HealthStatus|None=None; pregnancy_status:PregnancyStatus|None=None; insurance_status:str|None=None; current_lactation:int|None=Field(default=None,ge=0); status:AnimalStatus|None=None
class AnimalResponse(AnimalCreate): model_config=ConfigDict(from_attributes=True); id:str; animal_reference:str; owner_id:str; registration_date:datetime; health_status:HealthStatus=HealthStatus.HEALTHY; pregnancy_status:PregnancyStatus=PregnancyStatus.NOT_CHECKED; insurance_status:str='not_insured'; current_lactation:int=0; milk_production_available:bool=False; status:AnimalStatus=AnimalStatus.ACTIVE
class HealthRecordCreate(BaseModel): visit_date:date; doctor_id:str|None=None; symptoms:str|None=None; diagnosis:str|None=None; treatment:str|None=None; medicines:list[dict]=[]; dosage:str|None=None; duration:str|None=None; instructions:str|None=None; follow_up_date:date|None=None; attachments:list[str]=[]; notes:str|None=None; status:RecordStatus=RecordStatus.ACTIVE
class HealthRecord(HealthRecordCreate): id:str; animal_id:str; created_at:datetime
class DiseaseCreate(BaseModel): name:str=Field(min_length=2,max_length=160); description:str|None=None; symptoms:list[str]=[]; severity:Priority=Priority.MEDIUM; recommended_action:str|None=None; prevention:str|None=None; status:str='active'
class DiseaseResponse(DiseaseCreate): id:str; created_at:datetime
class VaccinationCreate(BaseModel): vaccine:str=Field(min_length=2,max_length=160); vaccination_date:date; doctor_id:str|None=None; batch_number:str|None=None; dose:str|None=None; next_due_date:date|None=None; notes:str|None=None; status:VaccineStatus=VaccineStatus.SCHEDULED
class Vaccination(VaccinationCreate): id:str; animal_id:str; created_at:datetime
class TreatmentCreate(BaseModel): diagnosis:str=Field(min_length=2); medicine:str|None=None; dosage:str|None=None; treatment_start:date; treatment_end:date|None=None; doctor_id:str|None=None; result:str|None=None; follow_up:date|None=None; notes:str|None=None; status:RecordStatus=RecordStatus.ACTIVE
class Treatment(TreatmentCreate): id:str; animal_id:str; created_at:datetime
class BreedingCreate(BaseModel): heat_detection_date:date|None=None; breeding_date:date; breeding_method:str=Field(pattern='^(artificial_insemination|natural_service)$'); bull_semen_information:str|None=None; doctor_id:str|None=None; expected_pregnancy_check:date|None=None; remarks:str|None=None; status:RecordStatus=RecordStatus.ACTIVE
class BreedingRecord(BreedingCreate): id:str; animal_id:str; created_at:datetime
class InseminationCreate(BaseModel): appointment_id:str|None=None; insemination_date:date; heat_detection_date:date|None=None; semen_batch:str; bull_id:str|None=None; breed:str; technician:str|None=None; location:str; remarks:str|None=None; follow_up_date:date|None=None; pregnancy_result:PregnancyResult=PregnancyResult.NOT_CHECKED
class InseminationRecord(InseminationCreate): id:str; animal_id:str; doctor_id:str|None=None; farmer_id:str; created_at:datetime
class PregnancyCreate(BaseModel): insemination_id:str|None=None; pregnancy_check_date:date; result:PregnancyResult; expected_delivery_date:date|None=None; actual_delivery_date:date|None=None; doctor_id:str|None=None; notes:str|None=None
class PregnancyRecord(PregnancyCreate): id:str; animal_id:str; created_at:datetime
class CalvingCreate(BaseModel): calving_date:date; calf_count:int=Field(ge=1,le=10); calf_gender:list[str]=[]; delivery_type:str; complications:str|None=None; doctor_id:str|None=None; notes:str|None=None
class CalvingRecord(CalvingCreate): id:str; animal_id:str; created_at:datetime
class LactationCreate(BaseModel): lactation_number:int=Field(ge=1); start_date:date; peak_yield:Decimal|None=Field(default=None,ge=0); current_yield:Decimal|None=Field(default=None,ge=0); dry_date:date|None=None; status:RecordStatus=RecordStatus.ACTIVE
class LactationRecord(LactationCreate): id:str; animal_id:str; created_at:datetime
class FollowUpCreate(BaseModel): follow_up_date:date; reason:str=Field(min_length=2); doctor_id:str|None=None; treatment_id:str|None=None; appointment_id:str|None=None; notes:str|None=None; status:RecordStatus=RecordStatus.ACTIVE
class FollowUp(FollowUpCreate): id:str; animal_id:str; created_at:datetime
class TimelineEvent(BaseModel): id:str; kind:str; occurred_at:date; title:str; status:str|None=None; source_id:str
class AnimalDocumentCreate(BaseModel): document_type:str; file_url:str=Field(min_length=8); file_name:str=Field(min_length=1,max_length=200); notes:str|None=None
class AnimalDocument(AnimalDocumentCreate): id:str; animal_id:str; uploaded_by:str; created_at:datetime
class DoctorCase(BaseModel): id:str; animal_id:str; doctor_id:str; status:CaseStatus; priority:Priority; diagnosis:str|None=None; opened_at:datetime; updated_at:datetime
class AnimalAnalytics(BaseModel): population:int; breed_distribution:list[dict]; age_distribution:list[dict]; gender_distribution:list[dict]; health_status:list[dict]; vaccination_coverage:float; pregnancy_statistics:list[dict]; insemination_statistics:list[dict]; treatment_statistics:list[dict]
class DoctorAnimalDashboard(BaseModel): total_animals_treated:int; todays_cases:int; pending_follow_ups:int; vaccinations_due:int; pregnancies:int; upcoming_pregnancy_checks:int; insemination_cases:int; recent_treatments:list[Treatment]; high_priority_cases:list[DoctorCase]
class NotConfiguredResponse(BaseModel): configured:bool=False; message:str='Animal health decision-support service is not configured'; disclaimer:str='Predictions are not medical diagnoses. Professional veterinary review is required.'
