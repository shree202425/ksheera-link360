import asyncio
import os
import re
import sys
from functools import lru_cache
from typing import Literal

Language = Literal['en', 'kn']
MODEL_LANGUAGE_CODES: dict[Language, str] = {'en': 'eng_Latn', 'kn': 'kan_Knda'}
MAX_CHUNK_CHARACTERS = 2_000
_PLACEHOLDER_PATTERN = re.compile(r'(__[A-Z0-9_]+__|\{[^{}]+\}|https?://\S+)')


class TranslationUnavailable(RuntimeError):
    pass


def _chunks(text: str) -> list[str]:
    if len(text) <= MAX_CHUNK_CHARACTERS:
        return [text]
    chunks: list[str] = []
    remaining = text
    while remaining:
        boundary = remaining.rfind(' ', 0, MAX_CHUNK_CHARACTERS)
        boundary = boundary if boundary > 0 else MAX_CHUNK_CHARACTERS
        chunks.append(remaining[:boundary])
        remaining = remaining[boundary:].lstrip()
    return chunks


def _protect_placeholders(text: str) -> tuple[str, dict[str, str]]:
    replacements: dict[str, str] = {}

    def replace(match: re.Match[str]) -> str:
        token = f'__KL_TOKEN_{len(replacements)}__'
        replacements[token] = match.group(0)
        return token

    return _PLACEHOLDER_PATTERN.sub(replace, text), replacements


def _restore_placeholders(text: str, replacements: dict[str, str]) -> str:
    for token, original in replacements.items():
        text = text.replace(token, original)
    return text


@lru_cache(maxsize=1)
def _load_model():
    checkpoint_dir = os.getenv('INDICTRANS2_CHECKPOINT_DIR')
    model_type = os.getenv('INDICTRANS2_MODEL_TYPE', 'ctranslate2')
    if not checkpoint_dir:
        raise TranslationUnavailable('IndicTrans2 is not configured. Set INDICTRANS2_CHECKPOINT_DIR.')
    repository_path = os.getenv('INDICTRANS2_REPOSITORY_PATH')
    if repository_path and repository_path not in sys.path:
        sys.path.insert(0, repository_path)
    try:
        from inference.engine import Model  # Official IndicTrans2 inference engine.
    except ImportError as error:
        raise TranslationUnavailable('Install the official IndicTrans2 translation repository and its install.sh dependencies.') from error
    try:
        return Model(checkpoint_dir, model_type=model_type)
    except Exception as error:
        raise TranslationUnavailable('IndicTrans2 could not load its checkpoint.') from error


def _translate_sync(text: str, source: Language, target: Language) -> str:
    if source == target:
        return text
    protected_text, replacements = _protect_placeholders(text)
    model = _load_model()
    source_code = MODEL_LANGUAGE_CODES[source]
    target_code = MODEL_LANGUAGE_CODES[target]
    translated = [model.translate_paragraph(chunk, source_code, target_code) for chunk in _chunks(protected_text)]
    return _restore_placeholders(' '.join(translated), replacements)


@lru_cache(maxsize=512)
def _cached_translate(text: str, source: Language, target: Language) -> str:
    return _translate_sync(text, source, target)


async def translate(text: str, source: Language, target: Language) -> tuple[str, bool]:
    if source == target:
        return text, True
    before = _cached_translate.cache_info().hits
    result = await asyncio.to_thread(_cached_translate, text, source, target)
    return result, _cached_translate.cache_info().hits > before
