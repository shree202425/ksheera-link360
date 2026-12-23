from datetime import date, datetime, timedelta
from uuid import uuid4
from app.schemas.animal import *

class AnimalService:
    def __init__(self):
        self.animals={}; self.health={}; self.diseases={}; self.vaccinations={}; self.treatments={}; self.breeding={}; self.inseminations={}; self.pregnancies={}; self.calvings={}; self.lactations={}; self.followups={}; self.documents={}; self.audit=[]
    def _new(self, collection, payload, **extra):
        item=payload.model_dump(); item.update(extra); item['id']=str(uuid4()); item.setdefault('created_at',datetime.utcnow()); collection[item['id']]=item; return item
    def visible(self, user, animal_id=None):
        values=list(self.animals.values())
        if animal_id: values=[a for a in values if a['id']==animal_id]
        if user['role']=='farmer': values=[a for a in values if a['owner_id']==user['id']]
        return values
    def get(self, user, animal_id):
        values=self.visible(user,animal_id)
        return values[0] if values else None
    def create(self,user,payload):
        if user['role']!='farmer' and user['role'] not in {'doctor','society_admin','state_admin','super_admin'}: raise ValueError('Animal creation is not permitted')
        item=self._new(self.animals,payload,owner_id=user['id'] if user['role']=='farmer' else 'unassigned',animal_reference=f'KSL-{uuid4().hex[:12].upper()}',registration_date=datetime.utcnow(),health_status=HealthStatus.HEALTHY.value,pregnancy_status=PregnancyStatus.NOT_CHECKED.value,insurance_status='not_insured',current_lactation=0,milk_production_available=False,status=AnimalStatus.ACTIVE.value)
        self.audit.append(('animal.created',item['id'],user['id'])); return item
    def update(self,user,animal_id,payload):
        item=self.get(user,animal_id)
        if not item: return None
        if user['role']=='farmer' and payload.status is not None: raise ValueError('Farmers cannot change animal status')
        item.update(payload.model_dump(exclude_unset=True)); self.audit.append(('animal.updated',animal_id,user['id'])); return item
    def add_record(self, collection, user, animal_id, payload, kind):
        if not self.get(user,animal_id): return None
        item=self._new(collection,payload,animal_id=animal_id); self.audit.append((kind,item['id'],user['id'])); return item
    def records(self, collection, user, animal_id):
        if not self.get(user,animal_id): return None
        return [x for x in collection.values() if x['animal_id']==animal_id]
    def one_record(self, collection,user,record_id):
        item=collection.get(record_id)
        if not item or not self.get(user,item['animal_id']): return None
        return item
    def timeline(self,user,animal_id):
        if not self.get(user,animal_id): return None
        events=[]
        sources=[('health',self.health,'visit_date','Health record'),('vaccination',self.vaccinations,'vaccination_date','Vaccination'),('treatment',self.treatments,'treatment_start','Treatment'),('breeding',self.breeding,'breeding_date','Breeding'),('insemination',self.inseminations,'insemination_date','Insemination'),('pregnancy',self.pregnancies,'pregnancy_check_date','Pregnancy check'),('calving',self.calvings,'calving_date','Calving')]
        for kind,collection,field,title in sources:
            for item in self.records(collection,user,animal_id) or []: events.append(TimelineEvent(id=item['id'],kind=kind,occurred_at=item[field],title=title,status=item.get('status'),source_id=item['id']))
        return sorted(events,key=lambda x:x.occurred_at,reverse=True)
    def upcoming_vaccinations(self,user,animal_id,overdue=False):
        rows=self.records(self.vaccinations,user,animal_id)
        if rows is None:return None
        today=date.today(); return [x for x in rows if x.get('next_due_date') and ((x['next_due_date']<today) if overdue else (today<=x['next_due_date']<=today+timedelta(days=30)))]
    def dashboard(self,user):
        rows=[x for x in self.treatments.values() if x.get('doctor_id')==user['id']]; cases=[x for x in self.health.values() if x.get('doctor_id')==user['id']]
        animals={x['animal_id'] for x in rows+cases}; return DoctorAnimalDashboard(total_animals_treated=len(animals),todays_cases=sum(x.get('visit_date')==date.today() for x in cases),pending_follow_ups=sum(x.get('status')==RecordStatus.ACTIVE.value for x in self.followups.values() if x.get('doctor_id')==user['id']),vaccinations_due=sum(bool(x.get('next_due_date') and x['next_due_date']<=date.today()+timedelta(days=30)) for x in self.vaccinations.values() if x.get('doctor_id')==user['id']),pregnancies=sum(x.get('result')==PregnancyResult.PREGNANT.value for x in self.pregnancies.values()),upcoming_pregnancy_checks=0,insemination_cases=sum(x.get('doctor_id')==user['id'] for x in self.inseminations.values()),recent_treatments=[Treatment(**x) for x in rows[-10:]],high_priority_cases=[])
animal_service=AnimalService()
