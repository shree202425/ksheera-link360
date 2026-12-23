from app.schemas.animal import NotConfiguredResponse
class PregnancyPredictionService:
    def predict(self, *_args, **_kwargs) -> NotConfiguredResponse: return NotConfiguredResponse()
pregnancy_prediction_service=PregnancyPredictionService()
