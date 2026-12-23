from datetime import datetime
from uuid import uuid4
from app.schemas.appointment import VeterinaryServiceRecord, VeterinaryServiceRecordCreate, VaccinationResponse, VaccinationCreate, ArtificialInseminationResponse, ArtificialInseminationCreate
from app.services.appointment_service import appointment_service
class VeterinaryService:
    def create_record(self, payload: VeterinaryServiceRecordCreate, doctor_id: str):
        if payload.appointment_id not in appointment_service.items: raise ValueError('Appointment not found')
        item=VeterinaryServiceRecord(id=str(uuid4()),created_at=datetime.utcnow(),**payload.model_dump()); appointment_service.records[item.id]=item; return item
    def vaccination(self,payload:VaccinationCreate,doctor_id:str):
        item=VaccinationResponse(id=str(uuid4()),doctor_id=doctor_id,created_at=datetime.utcnow(),**payload.model_dump()); appointment_service.vaccinations[item.id]=item; return item
    def insemination(self,payload:ArtificialInseminationCreate,doctor_id:str,farmer_id:str):
        item=ArtificialInseminationResponse(id=str(uuid4()),doctor_id=doctor_id,farmer_id=farmer_id,created_at=datetime.utcnow(),**payload.model_dump()); appointment_service.ais[item.id]=item; return item
veterinary_service=VeterinaryService()
