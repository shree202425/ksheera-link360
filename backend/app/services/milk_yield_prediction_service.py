from app.schemas.animal import NotConfiguredResponse
class MilkYieldPredictionService:
    def predict(self, *_args, **_kwargs) -> NotConfiguredResponse: return NotConfiguredResponse()
milk_yield_prediction_service=MilkYieldPredictionService()
