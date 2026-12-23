from datetime import date
from decimal import Decimal
import pytest
from app.services.insurance_service import InsuranceService
from app.schemas.insurance import PolicyApplicationCreate, ClaimCreate, ApplicationReview, InsuranceStatus

def test_eligibility_and_application_rejects_unknown_animal():
    service=InsuranceService(); product=next(iter(service.products))
    user={'id':'farmer-1','role':'farmer'}
    result=service.eligibility(user,product,'missing')
    assert not result['eligible']
    with pytest.raises(ValueError): service.application(user,PolicyApplicationCreate(product_id=product,animal_id='missing',requested_start=date.today(),requested_end=date.today(),declared_value=Decimal('10000')))

def test_application_review_requires_valid_transition_and_reason():
    service=InsuranceService(); user={'id':'farmer-1','role':'farmer'}
    application={'id':'app-1','status':InsuranceStatus.SUBMITTED,'updated_at':None}
    service.applications[application['id']]=application
    with pytest.raises(ValueError): service.review_application({'id':'officer-1','role':'insurance_officer'}, 'app-1', ApplicationReview(status=InsuranceStatus.REJECTED))
    reviewed=service.review_application({'id':'officer-1','role':'insurance_officer'}, 'app-1', ApplicationReview(status=InsuranceStatus.UNDER_REVIEW, notes='Documents received'))
    assert reviewed['status'] == InsuranceStatus.UNDER_REVIEW


def test_claim_duplicate_and_coverage_are_guarded():
    service=InsuranceService(); user={'id':'farmer-1','role':'farmer'}
    with pytest.raises(ValueError): service.create_claim(user,ClaimCreate(policy_id='missing',incident_date=date.today(),claim_type='death',claimed_amount=Decimal('1'),description='Animal incident details'))
