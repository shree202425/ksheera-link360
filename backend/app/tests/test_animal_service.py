from datetime import date
from app.services.animal_service import AnimalService
from app.schemas.animal import AnimalCreate

def test_farmer_ownership_isolated():
    service=AnimalService()
    one={'id':'farmer-1','role':'farmer'}; two={'id':'farmer-2','role':'farmer'}
    animal=service.create(one,AnimalCreate(tag_number='TAG-1',species='cattle',breed='Jersey',gender='female',date_of_birth=date(2020,1,1)))
    assert service.get(one,animal['id']) is not None
    assert service.get(two,animal['id']) is None

def test_secure_reference_is_not_sensitive():
    service=AnimalService(); user={'id':'farmer-1','role':'farmer'}
    animal=service.create(user,AnimalCreate(tag_number='TAG-2',species='cattle',breed='Gir',gender='female',date_of_birth=date(2021,1,1)))
    assert animal['animal_reference'].startswith('KSL-')
    assert user['id'] not in animal['animal_reference']
