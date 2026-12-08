import json
import logging
from typing import TypeVar

import httpx
from pydantic import BaseModel

from app.llm.base import LLMClient

logger = logging.getLogger(__name__)
T = TypeVar("T", bound=BaseModel)


class NoOpLLMClient(LLMClient):
    """Fallback client used when no LLM API key or provider is configured."""

    @property
    def is_configured(self) -> bool:
        return False

    async def generate_structured(
        self,
        system_prompt: str,
        user_prompt: str,
        response_model: type[T],
    ) -> T | None:
        return None


class OpenAILLMClient(LLMClient):
    """OpenAI Chat Completions structured-output client using httpx."""

    def __init__(self, api_key: str, model: str = "gpt-4.1-mini") -> None:
        self._api_key = api_key.strip()
        self._model = model

    @property
    def is_configured(self) -> bool:
        return bool(self._api_key)

    async def generate_structured(
        self,
        system_prompt: str,
        user_prompt: str,
        response_model: type[T],
    ) -> T | None:
        if not self.is_configured:
            return None

        schema = response_model.model_json_schema()
        payload = {
            "model": self._model,
            "temperature": 0.1,
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
            "response_format": {
                "type": "json_schema",
                "json_schema": {
                    "name": response_model.__name__,
                    "schema": schema,
                },
            },
        }
        headers = {
            "Authorization": f"Bearer {self._api_key}",
            "Content-Type": "application/json",
        }
        try:
            async with httpx.AsyncClient(timeout=30.0) as client:
                resp = await client.post(
                    "https://api.openai.com/v1/chat/completions",
                    headers=headers,
                    json=payload,
                )
                resp.raise_for_status()
                data = resp.json()
            content = data["choices"][0]["message"]["content"]
            parsed = json.loads(content) if isinstance(content, str) else content
            return response_model.model_validate(parsed)
        except Exception as exc:  # noqa: BLE001
            logger.warning("OpenAI structured generation failed: %s", exc)
            return None
