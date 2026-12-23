from datetime import date, datetime, timedelta
from decimal import Decimal, ROUND_HALF_UP
from uuid import uuid4
from app.schemas.insurance import *
from app.services.animal_service import animal_service

class InsuranceService:
    def __init__(self):
        now=datetime.utcnow(); self.providers={}; self.products={}; self.applications={}; self.policies={}; self.inspections={}; self.claims={}; self.settlements={}; self.documents={}; self.audit=[]
        provider=self._new(self.providers,InsuranceProviderCreate(name='Ksheera Mutual Insurance',code='KMI',contact_email='claims@ksheera.local'),status=InsuranceStatus.ACTIVE)
        self._new(self.products,InsuranceProductCreate(provider_id=provider['id'],name='Livestock Protection Plus',policy_type=PolicyType.LIVESTOCK,base_premium=Decimal('1200'),coverage_limit=Decimal('50000'),deductible=Decimal('500'),requires_inspection=True),status=InsuranceStatus.ACTIVE)
    def _new(self,collection,payload,**extra):
        item=payload.model_dump(); item.update(extra); item['id']=str(uuid4()); item.setdefault('created_at',datetime.utcnow()); collection[item['id']]=item; return item
    def product(self,product_id): return self.products.get(product_id)
    def eligibility(self,user,product_id,animal_id):
        product=self.product(product_id); animal=animal_service.get(user,animal_id); reasons=[]
        if not product: reasons.append('Insurance product not found')
        if not animal: reasons.append('Animal is not accessible to this farmer')
        if animal and animal.get('status')!='active': reasons.append('Animal is not active')
        premium=(product['base_premium'] if product else Decimal('0')).quantize(Decimal('0.01'),rounding=ROUND_HALF_UP)
        return {'eligible':not reasons,'reasons':reasons,'premium':premium,'coverage_limit':product['coverage_limit'] if product else Decimal('0')}
    def application(self,user,payload):
        check=self.eligibility(user,payload.product_id,payload.animal_id)
        if not check['eligible']: raise ValueError('; '.join(check['reasons']))
        existing=next((x for x in self.applications.values() if x['farmer_id']==user['id'] and x['animal_id']==payload.animal_id and x['status'] not in (InsuranceStatus.REJECTED,InsuranceStatus.CANCELLED,InsuranceStatus.EXPIRED)),None)
        if existing: raise ValueError('An active application already exists for this animal')
        item=self._new(self.applications,payload,farmer_id=user['id'],status=InsuranceStatus.SUBMITTED,premium=check['premium'],updated_at=datetime.utcnow(),verification_notes=None,rejection_reason=None,status_history=[{'status': InsuranceStatus.SUBMITTED.value, 'at': datetime.utcnow().isoformat(), 'by': user['id']}]); self.audit.append(('insurance.application.created',item['id'],user['id'])); return item
    def review_application(self, user, application_id, payload):
        item=self.applications.get(application_id)
        if not item: raise ValueError('Application not found')
        allowed={InsuranceStatus.SUBMITTED:{InsuranceStatus.UNDER_REVIEW, InsuranceStatus.DOCUMENTS_REQUIRED, InsuranceStatus.REJECTED}, InsuranceStatus.UNDER_REVIEW:{InsuranceStatus.VERIFIED, InsuranceStatus.DOCUMENTS_REQUIRED, InsuranceStatus.REJECTED}, InsuranceStatus.VERIFIED:{InsuranceStatus.APPROVED, InsuranceStatus.REJECTED}}
        if payload.status not in allowed.get(item['status'], set()): raise ValueError('Invalid application state transition')
        if payload.status == InsuranceStatus.REJECTED and not (payload.rejection_reason or payload.notes): raise ValueError('Rejection reason is required')
        item['status']=payload.status; item['verification_notes']=payload.notes; item['rejection_reason']=payload.rejection_reason; item['updated_at']=datetime.utcnow(); item.setdefault('status_history', []).append({'status': payload.status.value, 'at': item['updated_at'].isoformat(), 'by': user['id'], 'notes': payload.notes}); self.audit.append(('insurance.application.reviewed', application_id, user['id'])); return item
    def documents_for(self, application_id=None, claim_id=None):
        return [x for x in getattr(self, 'documents', {}).values() if (application_id is None or x.get('application_id')==application_id) and (claim_id is None or x.get('claim_id')==claim_id)]
    def review_document(self, user, document_id, status, notes=None):
        item=getattr(self, 'documents', {}).get(document_id)
        if not item: raise ValueError('Document not found')
        if status not in {'pending','verified','rejected','replacement_requested'}: raise ValueError('Invalid document status')
        item['status']=status; item['review_notes']=notes; item['reviewed_at']=datetime.utcnow(); self.audit.append(('insurance.document.reviewed', document_id, user['id'])); return item
    def create_claim(self,user,payload):
        policy=self.policies.get(payload.policy_id)
        if not policy or (user['role']=='farmer' and policy['farmer_id']!=user['id']): raise ValueError('Policy not found')
        if not (policy['start_date']<=payload.incident_date<=policy['end_date']) or policy['status']!=InsuranceStatus.ACTIVE: raise ValueError('Incident is outside active policy coverage')
        duplicate=next((x for x in self.claims.values() if x['policy_id']==payload.policy_id and x['incident_date']==payload.incident_date and x['claim_type']==payload.claim_type),None)
        if duplicate: raise ValueError('Duplicate claim already exists')
        item=self._new(self.claims,payload,farmer_id=policy['farmer_id'],claim_number=f'CLM-{datetime.utcnow():%Y%m%d}-{uuid4().hex[:8].upper()}',status=ClaimStatus.SUBMITTED,approved_amount=Decimal('0'),updated_at=datetime.utcnow()); self.audit.append(('insurance.claim.created',item['id'],user['id'])); return item
    def settle(self,user,claim_id):
        claim=self.claims.get(claim_id)
        if not claim or claim['status']!=ClaimStatus.APPROVED: raise ValueError('Claim is not approved for settlement')
        if claim.get('settlement_id'): return self.settlements[claim['settlement_id']]
        settlement=self._new(self.settlements,SettlementResponse(claim_id=claim_id,amount=claim['approved_amount'],reference=f'INS-{uuid4().hex[:10].upper()}',status='pending',created_at=datetime.utcnow())); claim['settlement_id']=settlement['id']; claim['status']=ClaimStatus.SETTLED; claim['updated_at']=datetime.utcnow(); self.audit.append(('insurance.claim.settled',claim_id,user['id'])); return settlement
    def dashboard(self,farmer_id=None):
        policies=[x for x in self.policies.values() if not farmer_id or x['farmer_id']==farmer_id]; apps=[x for x in self.applications.values() if not farmer_id or x['farmer_id']==farmer_id]; claims=[x for x in self.claims.values() if not farmer_id or x['farmer_id']==farmer_id]; settled=sum((x['amount'] for x in self.settlements.values()),Decimal('0')); return {'active_policies':sum(x['status']==InsuranceStatus.ACTIVE for x in policies),'pending_applications':sum(x['status'] in (InsuranceStatus.SUBMITTED,InsuranceStatus.UNDER_REVIEW) for x in apps),'open_claims':sum(x['status'] not in (ClaimStatus.REJECTED,ClaimStatus.SETTLED) for x in claims),'settled_amount':settled,'expiring_soon':sum(x['status']==InsuranceStatus.ACTIVE and x['end_date']<=date.today()+timedelta(days=30) for x in policies)}
insurance_service=InsuranceService()
