from fastapi import APIRouter, HTTPException, status

from app.schemas.translation import TranslationRequest, TranslationResponse
from app.services.translation_service import TranslationUnavailable, translate

router = APIRouter(prefix='/translation', tags=['translation'])


@router.post('', response_model=TranslationResponse)
async def translate_text(payload: TranslationRequest) -> TranslationResponse:
    if payload.source_language == payload.target_language:
        return TranslationResponse(text=payload.text, source_language=payload.source_language, target_language=payload.target_language, cached=True)
    try:
        translated, cached = await translate(payload.text, payload.source_language, payload.target_language)
    except TranslationUnavailable as error:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(error)) from error
    except Exception as error:
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail='IndicTrans2 translation failed.') from error
    return TranslationResponse(text=translated, source_language=payload.source_language, target_language=payload.target_language, cached=cached)
