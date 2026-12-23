from datetime import date, datetime
from decimal import Decimal
from enum import Enum
from pydantic import BaseModel, Field, ConfigDict

class InsuranceStatus(str, Enum):
    DRAFT='draft'; SUBMITTED='submitted'; UNDER_REVIEW='under_review'; DOCUMENTS_REQUIRED='documents_required'; VERIFIED='verified'; APPROVED='approved'; ACTIVE='active'; REJECTED='rejected'; EXPIRED='expired'; CANCELLED='cancelled'
class ClaimStatus(str, Enum):
    SUBMITTED='submitted'; UNDER_REVIEW='under_review'; INSPECTION_REQUIRED='inspection_required'; APPROVED='approved'; REJECTED='rejected'; SETTLED='settled'
class PolicyType(str, Enum):
    LIVESTOCK='livestock'; ANIMAL='animal'; HEALTH='health'
class InsuranceProviderCreate(BaseModel):
    name:str=Field(min_length=2,max_length=160); code:str=Field(min_length=2,max_length=40); contact_email:str|None=None; contact_phone:str|None=None
class InsuranceProvider(InsuranceProviderCreate):
    model_config=ConfigDict(from_attributes=True); id:str; status:InsuranceStatus=InsuranceStatus.ACTIVE; created_at:datetime
class InsuranceProductCreate(BaseModel):
    provider_id:str; name:str=Field(min_length=2,max_length=160); policy_type:PolicyType; base_premium:Decimal=Field(gt=0); coverage_limit:Decimal=Field(gt=0); deductible:Decimal=Field(ge=0); requires_inspection:bool=False
class InsuranceProduct(InsuranceProductCreate):
    model_config=ConfigDict(from_attributes=True); id:str; status:InsuranceStatus=InsuranceStatus.ACTIVE; created_at:datetime
class EligibilityResponse(BaseModel):
    eligible:bool; reasons:list[str]=[]; premium:Decimal=Decimal('0'); coverage_limit:Decimal=Decimal('0')
class PolicyApplicationCreate(BaseModel):
    product_id:str; animal_id:str; requested_start:date; requested_end:date; declared_value:Decimal=Field(gt=0); document_ids:list[str]=[]
class PolicyApplication(PolicyApplicationCreate):
    model_config=ConfigDict(from_attributes=True); id:str; farmer_id:str; status:InsuranceStatus=InsuranceStatus.SUBMITTED; premium:Decimal; created_at:datetime; updated_at:datetime; verification_notes:str|None=None; rejection_reason:str|None=None; status_history:list[dict]=[]
class ApplicationReview(BaseModel):
    status:InsuranceStatus
    notes:str|None=None
    rejection_reason:str|None=None
class InsuranceDocument(BaseModel):
    id:str; application_id:str|None=None; claim_id:str|None=None; document_type:str; status:str='pending'; review_notes:str|None=None; submitted_at:datetime; reviewed_at:datetime|None=None
class DocumentReview(BaseModel):
    status:str
    notes:str|None=None
class PolicyResponse(BaseModel):
    model_config=ConfigDict(from_attributes=True); id:str; application_id:str; farmer_id:str; animal_id:str; policy_number:str; status:InsuranceStatus; premium:Decimal; coverage_limit:Decimal; start_date:date; end_date:date; certificate_url:str|None=None; created_at:datetime
class InspectionCreate(BaseModel):
    application_id:str; scheduled_at:datetime; notes:str|None=None
class InspectionResponse(InspectionCreate):
    model_config=ConfigDict(from_attributes=True); id:str; inspector_id:str; outcome:str|None=None; completed_at:datetime|None=None
class ClaimCreate(BaseModel):
    policy_id:str; incident_date:date; claim_type:str=Field(min_length=2,max_length=80); claimed_amount:Decimal=Field(gt=0); description:str=Field(min_length=10,max_length=2000); document_ids:list[str]=[]
class ClaimResponse(ClaimCreate):
    model_config=ConfigDict(from_attributes=True); id:str; claim_number:str; farmer_id:str; status:ClaimStatus=ClaimStatus.SUBMITTED; approved_amount:Decimal=Decimal('0'); settlement_id:str|None=None; created_at:datetime; updated_at:datetime
class ClaimReview(BaseModel):
    decision:str; approved_amount:Decimal|None=Field(default=None,ge=0); notes:str|None=None
class SettlementResponse(BaseModel):
    model_config=ConfigDict(from_attributes=True); id:str; claim_id:str; amount:Decimal; reference:str; status:str; created_at:datetime
class InsuranceDashboard(BaseModel):
    active_policies:int; pending_applications:int; open_claims:int; settled_amount:Decimal; expiring_soon:int
class InsuranceAnalytics(BaseModel):
    policy_count:int; claim_count:int; approval_rate:Decimal; settlement_total:Decimal; claims_by_type:dict[str,int]
