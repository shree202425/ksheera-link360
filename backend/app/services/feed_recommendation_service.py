from app.schemas.animal import NotConfiguredResponse
class FeedRecommendationService:
    def recommend(self, *_args, **_kwargs) -> NotConfiguredResponse: return NotConfiguredResponse()
feed_recommendation_service=FeedRecommendationService()
