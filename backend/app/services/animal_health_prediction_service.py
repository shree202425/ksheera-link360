from app.schemas.animal import NotConfiguredResponse
class AnimalHealthPredictionService:
    def predict(self, *_args, **_kwargs) -> NotConfiguredResponse: return NotConfiguredResponse()
animal_health_prediction_service=AnimalHealthPredictionService()
