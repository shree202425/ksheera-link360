from fastapi import APIRouter, Depends, HTTPException
from app.dependencies.auth import get_current_active_user, require_roles
from app.schemas.animal import *
from app.services.animal_service import animal_service
router=APIRouter(tags=['Breeding','Artificial Insemination','Pregnancy','Calving','Lactation','Follow-ups','Animal Timeline','Animal Analytics','Veterinary Doctor'])
def visible(user,animal_id):
    if not animal_service.get(user,animal_id): raise HTTPException(404,'Animal not found')
def add(collection,user,animal_id,payload,kind):
    visible(user,animal_id); return animal_service.add_record(collection,user,animal_id,payload,kind)
def item(collection,user,record_id):
    value=animal_service.one_record(collection,user,record_id)
    if not value: raise HTTPException(404,'Record not found')
    return value
@router.get('/animals/{animal_id}/breeding-records',response_model=list[BreedingRecord])
async def breeding_records(animal_id:str,user=Depends(get_current_active_user)): return animal_service.records(animal_service.breeding,user,animal_id) or []
@router.post('/animals/{animal_id}/breeding-records',response_model=BreedingRecord,status_code=201)
async def add_breeding(animal_id:str,payload:BreedingCreate,user=Depends(require_roles('doctor','super_admin'))): return add(animal_service.breeding,user,animal_id,payload,'breeding.created')
@router.get('/breeding-records/{record_id}',response_model=BreedingRecord)
async def breeding(record_id:str,user=Depends(get_current_active_user)): return item(animal_service.breeding,user,record_id)
@router.put('/breeding-records/{record_id}',response_model=BreedingRecord)
async def update_breeding(record_id:str,payload:BreedingCreate,user=Depends(require_roles('doctor','super_admin'))): x=item(animal_service.breeding,user,record_id); x.update(payload.model_dump()); return x
@router.get('/animals/{animal_id}/inseminations',response_model=list[InseminationRecord])
async def inseminations(animal_id:str,user=Depends(get_current_active_user)): return animal_service.records(animal_service.inseminations,user,animal_id) or []
@router.post('/animals/{animal_id}/inseminations',response_model=InseminationRecord,status_code=201)
async def add_insemination(animal_id:str,payload:InseminationCreate,user=Depends(require_roles('doctor','super_admin'))):
    if payload.appointment_id and any(x.get('appointment_id')==payload.appointment_id for x in animal_service.inseminations.values()): raise HTTPException(409,'Duplicate insemination for appointment')
    return add(animal_service.inseminations,user,animal_id,payload,'insemination.created')
@router.get('/inseminations/{record_id}',response_model=InseminationRecord)
async def insemination(record_id:str,user=Depends(get_current_active_user)): return item(animal_service.inseminations,user,record_id)
@router.put('/inseminations/{record_id}',response_model=InseminationRecord)
async def update_insemination(record_id:str,payload:InseminationCreate,user=Depends(require_roles('doctor','super_admin'))): x=item(animal_service.inseminations,user,record_id); x.update(payload.model_dump()); return x
@router.get('/animals/{animal_id}/pregnancy',response_model=list[PregnancyRecord])
async def pregnancy(animal_id:str,user=Depends(get_current_active_user)): return animal_service.records(animal_service.pregnancies,user,animal_id) or []
@router.post('/animals/{animal_id}/pregnancy',response_model=PregnancyRecord,status_code=201)
async def add_pregnancy(animal_id:str,payload:PregnancyCreate,user=Depends(require_roles('doctor','super_admin'))):
    result=add(animal_service.pregnancies,user,animal_id,payload,'pregnancy.created'); animal_service.animals[animal_id]['pregnancy_status']=payload.result.value; return result
@router.put('/pregnancy/{pregnancy_id}',response_model=PregnancyRecord)
async def update_pregnancy(pregnancy_id:str,payload:PregnancyCreate,user=Depends(require_roles('doctor','super_admin'))): x=item(animal_service.pregnancies,user,pregnancy_id); x.update(payload.model_dump()); return x
@router.get('/animals/{animal_id}/calving-records',response_model=list[CalvingRecord])
async def calving_records(animal_id:str,user=Depends(get_current_active_user)): return animal_service.records(animal_service.calvings,user,animal_id) or []
@router.post('/animals/{animal_id}/calving-records',response_model=CalvingRecord,status_code=201)
async def add_calving(animal_id:str,payload:CalvingCreate,user=Depends(require_roles('doctor','super_admin'))):
    result=add(animal_service.calvings,user,animal_id,payload,'calving.created'); animal_service.animals[animal_id]['pregnancy_status']=PregnancyStatus.DELIVERED.value; return result
@router.get('/animals/{animal_id}/lactation',response_model=list[LactationRecord])
async def lactation(animal_id:str,user=Depends(get_current_active_user)): return animal_service.records(animal_service.lactations,user,animal_id) or []
@router.post('/animals/{animal_id}/lactation',response_model=LactationRecord,status_code=201)
async def add_lactation(animal_id:str,payload:LactationCreate,user=Depends(require_roles('doctor','super_admin'))): return add(animal_service.lactations,user,animal_id,payload,'lactation.created')
@router.put('/lactation/{lactation_id}',response_model=LactationRecord)
async def update_lactation(lactation_id:str,payload:LactationCreate,user=Depends(require_roles('doctor','super_admin'))): x=item(animal_service.lactations,user,lactation_id); x.update(payload.model_dump()); return x
@router.get('/animals/{animal_id}/timeline',response_model=list[TimelineEvent])
async def timeline(animal_id:str,user=Depends(get_current_active_user)): return animal_service.timeline(user,animal_id) or []
@router.get('/doctors/me/animal-dashboard',response_model=DoctorAnimalDashboard)
async def doctor_dashboard(user=Depends(require_roles('doctor'))): return animal_service.dashboard(user)
@router.get('/animals/{animal_id}/documents',response_model=list[AnimalDocument])
async def documents(animal_id:str,user=Depends(get_current_active_user)): return animal_service.records(animal_service.documents,user,animal_id) or []
@router.post('/animals/{animal_id}/documents',response_model=AnimalDocument,status_code=201)
async def add_document(animal_id:str,payload:AnimalDocumentCreate,user=Depends(get_current_active_user)): return add(animal_service.documents,user,animal_id,payload,'document.uploaded')
@router.delete('/animals/{animal_id}/documents/{document_id}')
async def delete_document(animal_id:str,document_id:str,user=Depends(get_current_active_user)):
    x=item(animal_service.documents,user,document_id); del animal_service.documents[document_id]; animal_service.audit.append(('document.deleted',document_id,user['id'])); return {'success':True}
@router.get('/doctors/me/cases',response_model=list[DoctorCase])
async def doctor_cases(user=Depends(require_roles('doctor'))):
    return [DoctorCase(id=x['id'],animal_id=x['animal_id'],doctor_id=user['id'],status=CaseStatus.OPEN,priority=Priority.MEDIUM,opened_at=x['created_at'],updated_at=x['created_at']) for x in animal_service.health.values() if x.get('doctor_id')==user['id']]
@router.get('/doctors/me/cases/{case_id}',response_model=DoctorCase)
async def doctor_case(case_id:str,user=Depends(require_roles('doctor'))):
    value=next((x for x in await doctor_cases(user) if x.id==case_id),None)
    if not value: raise HTTPException(404,'Case not found')
    return value
@router.get('/doctors/me/follow-ups',response_model=list[FollowUp])
async def doctor_followups(user=Depends(require_roles('doctor'))): return [x for x in animal_service.followups.values() if x.get('doctor_id')==user['id']]
@router.post('/animals/{animal_id}/follow-ups',response_model=FollowUp,status_code=201)
async def add_followup(animal_id:str,payload:FollowUpCreate,user=Depends(require_roles('doctor'))): return add(animal_service.followups,user,animal_id,payload,'follow_up.created')
@router.patch('/follow-ups/{follow_up_id}/complete',response_model=FollowUp)
async def complete_followup(follow_up_id:str,user=Depends(require_roles('doctor'))):
    x=item(animal_service.followups,user,follow_up_id); x['status']=RecordStatus.COMPLETED.value; return x
@router.get('/analytics/diseases')
async def disease_analytics(user=Depends(require_roles('doctor','society_admin','state_admin','super_admin'))): return {'disease_frequency':[],'disease_trends':[],'species_distribution':[],'severity':[],'treatment_outcomes':[]}
@router.get('/analytics/animals',response_model=AnimalAnalytics)
async def animal_analytics(user=Depends(require_roles('doctor','society_admin','state_admin','super_admin'))):
    rows=animal_service.visible(user); return AnimalAnalytics(population=len(rows),breed_distribution=[],age_distribution=[],gender_distribution=[],health_status=[],vaccination_coverage=0,pregnancy_statistics=[],insemination_statistics=[],treatment_statistics=[])
