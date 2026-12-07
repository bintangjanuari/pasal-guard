import hmac
import time

import httpx
from fastapi import Depends, FastAPI, Header, HTTPException, status

from app.analyzer import analyze_contract
from app.config import Settings, get_settings
from app.extractor import extract_document
from app.schemas import AnalyzeRequest, AnalyzeResponse

app = FastAPI(title="Pasal Guard AI Worker", version="0.1.0")


def verify_worker_secret(
    x_worker_secret: str | None = Header(default=None),
    settings: Settings = Depends(get_settings),
) -> None:
    if not x_worker_secret or not hmac.compare_digest(
        x_worker_secret, settings.ai_worker_secret
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid worker secret",
        )


async def download_contract_bytes(url: str, max_bytes: int) -> bytes:
    async with httpx.AsyncClient(timeout=30.0, follow_redirects=True) as client:
        response = await client.get(url)
        response.raise_for_status()
        content = response.content

    if len(content) == 0 or len(content) > max_bytes:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Contract file is empty or exceeds 15 MB limit",
        )
    return content


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok", "service": "pasal-guard-ai-worker"}


@app.post("/analyze", response_model=AnalyzeResponse, dependencies=[Depends(verify_worker_secret)])
async def analyze(
    req: AnalyzeRequest,
    settings: Settings = Depends(get_settings),
) -> AnalyzeResponse:
    started = time.perf_counter()

    try:
        content = await download_contract_bytes(req.download_url, settings.max_file_bytes)
        extracted = extract_document(content, req.file_type)
        payload, raw_text, model_used = await analyze_contract(
            extracted, req.user_role_context, settings
        )
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=str(exc)[:500],
        ) from exc

    elapsed_ms = int((time.perf_counter() - started) * 1000)
    return AnalyzeResponse(
        **payload.model_dump(exclude={"transcribed_text"}),
        extracted_raw_text=raw_text,
        llm_model_used=model_used,
        processing_time_ms=elapsed_ms,
    )

