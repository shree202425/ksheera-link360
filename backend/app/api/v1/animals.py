from datetime import date
from fastapi import APIRouter, Depends, HTTPException, Query
from app.dependencies.auth import get_current_active_user, require_roles
from app.schemas.animal import *
from app.services.animal_service import animal_service

router=APIRouter(tags=['Animals','Animal Health','Vaccinations','Treatments','Diseases','Breeding','Artificial Insemination','Pregnancy','Calving','Lactation','Follow-ups','Animal Timeline','Animal Analytics','Veterinary Doctor'])
def allowed(user): return user['role'] in {'farmer','doctor','society_admin','state_admin','super_admin'}
def require_animal(user=Depends(get_current_active_user)):
    if not allowed(user): raise HTTPException(403,'Animal access required')
    return user
def record(collection,user,animal_id,payload,kind):
    value=animal_service.add_record(collection,user,animal_id,payload,kind)
    if value is None: raise HTTPException(404,'Animal not found')
    return value
def get_record(collection,user,record_id):
    value=animal_service.one_record(collection,user,record_id)
    if value is None: raise HTTPException(404,'Record not found')
    return value

@router.get('/animals',response_model=list[AnimalResponse])
async def animals(search:str|None=None,species:str|None=None,breed:str|None=None,gender:str|None=None,status:AnimalStatus|None=None,page:int=Query(1,ge=1),page_size:int=Query(20,ge=1,le=100),user=Depends(require_animal)):
    rows=animal_service.visible(user); rows=[a for a in rows if not search or search.lower() in (a['name'] or '').lower() or search.lower() in a['tag_number'].lower()]; rows=[a for a in rows if not species or a['species']==species]; rows=[a for a in rows if not breed or a['breed']==breed]; rows=[a for a in rows if not gender or a['gender']==gender]; rows=[a for a in rows if not status or a['status']==status.value]; return rows[(page-1)*page_size:page*page_size]
@router.get('/animals/{animal_id}',response_model=AnimalResponse)
async def animal(animal_id:str,user=Depends(require_animal)):
    value=animal_service.get(user,animal_id)
    if not value: raise HTTPException(404,'Animal not found')
    return value
@router.post('/animals',response_model=AnimalResponse,status_code=201)
async def create_animal(payload:AnimalCreate,user=Depends(require_animal)): return animal_service.create(user,payload)
@router.put('/animals/{animal_id}',response_model=AnimalResponse)
async def update_animal(animal_id:str,payload:AnimalUpdate,user=Depends(require_animal)):
    value=animal_service.update(user,animal_id,payload)
    if not value: raise HTTPException(404,'Animal not found')
    return value
@router.patch('/animals/{animal_id}/status',response_model=AnimalResponse)
async def animal_status(animal_id:str,payload:AnimalUpdate,user=Depends(require_roles('doctor','society_admin','state_admin','super_admin'))): return update_animal(animal_id,payload,user)
@router.get('/farmers/me/animals',response_model=list[AnimalResponse])
async def farmer_animals(user=Depends(require_roles('farmer'))): return animal_service.visible(user)
@router.post('/farmers/me/animals',response_model=AnimalResponse,status_code=201)
async def farmer_create_animal(payload:AnimalCreate,user=Depends(require_roles('farmer'))): return animal_service.create(user,payload)
@router.get('/animals/{animal_id}/qr')
async def animal_qr(animal_id:str,user=Depends(require_animal)):
    value=animal_service.get(user,animal_id)
    if not value: raise HTTPException(404,'Animal not found')
    return {'animal_reference':value['animal_reference'],'qr_payload':f'KSL-ANIMAL:{value["animal_reference"]}'}
@router.get('/animals/qr/{qr_reference}',response_model=AnimalResponse)
async def qr_lookup(qr_reference:str,user=Depends(require_animal)):
    value=next((a for a in animal_service.visible(user) if a['animal_reference']==qr_reference),None)
    if not value: raise HTTPException(404,'Animal not found')
    return value

@router.get('/animals/{animal_id}/health-records',response_model=list[HealthRecord])
async def health_records(animal_id:str,user=Depends(require_animal)): return [HealthRecord(**x) for x in (animal_service.records(animal_service.health,user,animal_id) or [])]
@router.post('/animals/{animal_id}/health-records',response_model=HealthRecord,status_code=201)
async def add_health(animal_id:str,payload:HealthRecordCreate,user=Depends(require_roles('doctor','super_admin','society_admin'))): return record(animal_service.health,user,animal_id,payload,'health.created')
@router.get('/health-records/{record_id}',response_model=HealthRecord)
async def health_record(record_id:str,user=Depends(require_animal)): return get_record(animal_service.health,user,record_id)
@router.put('/health-records/{record_id}',response_model=HealthRecord)
async def update_health(record_id:str,payload:HealthRecordCreate,user=Depends(require_roles('doctor','super_admin','society_admin'))):
    item=get_record(animal_service.health,user,record_id); item.update(payload.model_dump()); return item

@router.get('/diseases',response_model=list[DiseaseResponse])
async def diseases(user=Depends(require_animal)): return list(animal_service.diseases.values())
@router.post('/diseases',response_model=DiseaseResponse,status_code=201)
async def create_disease(payload:DiseaseCreate,user=Depends(require_roles('doctor','super_admin'))): return animal_service._new(animal_service.diseases,payload)
@router.get('/diseases/{disease_id}',response_model=DiseaseResponse)
async def disease(disease_id:str,user=Depends(require_animal)):
    if disease_id not in animal_service.diseases: raise HTTPException(404,'Disease not found')
    return animal_service.diseases[disease_id]
@router.put('/diseases/{disease_id}',response_model=DiseaseResponse)
async def update_disease(disease_id:str,payload:DiseaseCreate,user=Depends(require_roles('doctor','super_admin'))):
    if disease_id not in animal_service.diseases: raise HTTPException(404,'Disease not found')
    animal_service.diseases[disease_id].update(payload.model_dump()); return animal_service.diseases[disease_id]

@router.get('/vaccinations',response_model=list[Vaccination])
async def all_vaccinations(user=Depends(require_animal)):
    visible_ids={animal['id'] for animal in animal_service.visible(user)}
    return [item for item in animal_service.vaccinations.values() if item.get('animal_id') in visible_ids]

@router.get('/animals/{animal_id}/vaccinations',response_model=list[Vaccination])
async def vaccinations(animal_id:str,user=Depends(require_animal)): return animal_service.records(animal_service.vaccinations,user,animal_id) or []
@router.post('/animals/{animal_id}/vaccinations',response_model=Vaccination,status_code=201)
async def add_vaccination(animal_id:str,payload:VaccinationCreate,user=Depends(require_roles('doctor','super_admin','society_admin'))): return record(animal_service.vaccinations,user,animal_id,payload,'vaccination.created')
@router.get('/animals/{animal_id}/vaccinations/upcoming',response_model=list[Vaccination])
async def upcoming_vaccinations(animal_id:str,user=Depends(require_animal)): return animal_service.upcoming_vaccinations(user,animal_id) or []
@router.get('/animals/{animal_id}/vaccinations/overdue',response_model=list[Vaccination])
async def overdue_vaccinations(animal_id:str,user=Depends(require_animal)): return animal_service.upcoming_vaccinations(user,animal_id,True) or []
@router.get('/vaccinations/{vaccination_id}',response_model=Vaccination)
async def vaccination(vaccination_id:str,user=Depends(require_animal)): return get_record(animal_service.vaccinations,user,vaccination_id)
@router.put('/vaccinations/{vaccination_id}',response_model=Vaccination)
async def update_vaccination(vaccination_id:str,payload:VaccinationCreate,user=Depends(require_roles('doctor','super_admin'))): item=get_record(animal_service.vaccinations,user,vaccination_id); item.update(payload.model_dump()); return item

@router.get('/treatments',response_model=list[Treatment])
async def all_treatments(user=Depends(require_animal)):
    visible_ids={animal['id'] for animal in animal_service.visible(user)}
    return [item for item in animal_service.treatments.values() if item.get('animal_id') in visible_ids]

@router.get('/animals/{animal_id}/treatments',response_model=list[Treatment])
async def treatments(animal_id:str,user=Depends(require_animal)): return animal_service.records(animal_service.treatments,user,animal_id) or []
@router.post('/animals/{animal_id}/treatments',response_model=Treatment,status_code=201)
async def add_treatment(animal_id:str,payload:TreatmentCreate,user=Depends(require_roles('doctor','super_admin'))): return record(animal_service.treatments,user,animal_id,payload,'treatment.created')
@router.get('/treatments/{treatment_id}',response_model=Treatment)
async def treatment(treatment_id:str,user=Depends(require_animal)): return get_record(animal_service.treatments,user,treatment_id)
@router.put('/treatments/{treatment_id}',response_model=Treatment)
async def update_treatment(treatment_id:str,payload:TreatmentCreate,user=Depends(require_roles('doctor','super_admin'))): item=get_record(animal_service.treatments,user,treatment_id); item.update(payload.model_dump()); return item
