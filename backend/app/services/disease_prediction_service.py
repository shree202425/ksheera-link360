from app.schemas.animal import NotConfiguredResponse
class DiseasePredictionService:
    def predict(self, *_args, **_kwargs) -> NotConfiguredResponse: return NotConfiguredResponse()
disease_prediction_service=DiseasePredictionService()
