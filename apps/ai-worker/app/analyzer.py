import json
from typing import Tuple

from google import genai
from google.genai import errors as genai_errors, types
from openai import AsyncOpenAI
from pydantic import BaseModel

from app.config import Settings
from app.extractor import ExtractedDocument
from app.schemas import LLMAnalysisPayload, UserRoleContext

ROLE_DESCRIPTIONS: dict[UserRoleContext, str] = {
    "VENDOR": "Penyedia Jasa / Vendor / Freelancer / Agensi (rentan terhadap termin pembayaran panjang, pay-when-paid, pengalihan HKI sebelum lunas, denda tanpa batas, dan pembatalan sepihak tanpa kompensasi).",
    "CLIENT": "Pemberi Kerja / Klien (rentan terhadap ketidakjelasan SLA/deliverables, kebocoran kerahasiaan, ketiadaan hak kepemilikan hasil kerja setelah lunas, dan keterlambatan tanpa penalti).",
    "PARTNER": "Mitra Bisnis / Partner Setara (perlu keseimbangan kewajiban, pembagian risiko/tanggung jawab, dan mekanisme penyelesaian sengketa yang adil).",
}


class ScannedLLMAnalysisPayload(LLMAnalysisPayload):
    transcribed_text: str


def build_system_prompt(role: UserRoleContext, is_scanned: bool) -> str:
    scan_note = (
        "\nKarena dokumen berupa hasil scan gambar, isi juga field `transcribed_text` dengan transkrip lengkap teks kontrak per halaman."
        if is_scanned
        else ""
    )
    return f"""Anda adalah konsultan hukum bisnis senior di Indonesia yang ahli dalam KUHPerdata (Buku III tentang Perikatan), UU Hak Cipta, dan praktik kontrak B2B/SPK/NDA/Vendor Agreement di Indonesia.

Posisi Pengguna yang Anda lindungi: {role} — {ROLE_DESCRIPTIONS[role]}

Tugas Anda:
1. Evaluasi keseluruhan draf kontrak dan berikan `overall_risk_score` (0 = sangat berbahaya, 100 = sangat aman dan seimbang bagi posisi {role}).
2. Tulis `executive_summary` singkat dalam Bahasa Indonesia yang lugas dan mudah dipahami pelaku bisnis/UMKM.
3. Identifikasi `missing_clauses` (daftar pasal perlindungan penting yang belum ada dalam kontrak, misal Force Majeure, Batas Tanggung Jawab/Liability Cap, Penyelesaian Sengketa, atau Syarat Pelunasan sebelum Alih HKI).
4. Untuk setiap klausul bermasalah atau penting dalam `findings`:
   - `original_text`: kutip teks pasal secara verbatim agar dapat di-highlight di viewer.
   - `category`: pilih salah satu dari PAYMENT, IP_RIGHTS, TERMINATION, LIABILITY, CONFIDENTIALITY, OTHER.
   - `risk_level`: HIGH, MEDIUM, atau LOW dari sudut pandang {role}.
   - `risk_explanation`: jelaskan dalam bahasa awam mengapa pasal ini berbahaya atau aman bagi {role}.
   - `suggested_revision_moderate`: draf kalimat pengganti bernada kompromi/profesional.
   - `suggested_revision_strict`: draf kalimat pengganti bernada tegas/protektif.
   - `page_number`: nomor halaman (minimal 1).
5. Buat `negotiation_draft`: contoh pesan WhatsApp/Email yang sopan dan profesional untuk mengirim usulan revisi ke pihak lawan transaksi.{scan_note}"""


async def analyze_contract(
    extracted: ExtractedDocument,
    role: UserRoleContext,
    settings: Settings,
) -> Tuple[LLMAnalysisPayload, str, str]:
    """Returns (analysis_payload, final_raw_text, model_used)."""
    if settings.llm_provider == "openai":
        if extracted.is_scanned:
            raise ValueError("Scanned PDF OCR requires LLM_PROVIDER=gemini")
        payload = await _analyze_with_openai(extracted.raw_text, role, settings)
        return payload, extracted.raw_text, settings.openai_model

    return await _analyze_with_gemini(extracted, role, settings)


async def _analyze_with_gemini(
    extracted: ExtractedDocument,
    role: UserRoleContext,
    settings: Settings,
) -> Tuple[LLMAnalysisPayload, str, str]:
    if not settings.gemini_api_key:
        raise ValueError("GEMINI_API_KEY is not configured")

    client = genai.Client(api_key=settings.gemini_api_key)
    system_prompt = build_system_prompt(role, extracted.is_scanned)

    if extracted.is_scanned:
        contents: list[object] = [
            "Transkripsikan dan analisis dokumen kontrak terlampir berikut ini:"
        ]
        for img_bytes in extracted.scanned_page_images:
            contents.append(types.Part.from_bytes(data=img_bytes, mime_type="image/png"))
        schema_cls: type[BaseModel] = ScannedLLMAnalysisPayload
    else:
        contents = [f"Berikut teks kontrak untuk dianalisis:\n\n{extracted.raw_text}"]
        schema_cls = LLMAnalysisPayload

    candidates = list(
        dict.fromkeys(
            [
                settings.gemini_model,
                "gemini-3.5-flash-lite",
                "gemini-3.1-flash-lite",
                "gemini-3.8-flash",
            ]
        )
    )
    response = None
    used_model = settings.gemini_model
    last_err: Exception | None = None

    for candidate in candidates:
        try:
            response = await client.aio.models.generate_content(
                model=candidate,
                contents=contents,
                config=types.GenerateContentConfig(
                    system_instruction=system_prompt,
                    response_mime_type="application/json",
                    response_schema=schema_cls,
                    temperature=0.1,
                    http_options=types.HttpOptions(
                        timeout=25000,
                        retry_options=types.HttpRetryOptions(attempts=1),
                    ),
                ),
            )
            used_model = candidate
            break
        except genai_errors.APIError as exc:
            last_err = exc
            if exc.code not in (404, 429, 503, 504):
                raise

    if response is None:
        assert last_err is not None
        raise last_err

    data = json.loads(response.text)
    if extracted.is_scanned:
        scanned = ScannedLLMAnalysisPayload.model_validate(data)
        return scanned, scanned.transcribed_text, used_model

    payload = LLMAnalysisPayload.model_validate(data)
    return payload, extracted.raw_text, used_model


async def _analyze_with_openai(
    raw_text: str,
    role: UserRoleContext,
    settings: Settings,
) -> LLMAnalysisPayload:
    if not settings.openai_api_key:
        raise ValueError("OPENAI_API_KEY is not configured")

    client = AsyncOpenAI(api_key=settings.openai_api_key)
    completion = await client.beta.chat.completions.parse(
        model=settings.openai_model,
        temperature=0.1,
        messages=[
            {"role": "system", "content": build_system_prompt(role, is_scanned=False)},
            {"role": "user", "content": f"Berikut teks kontrak untuk dianalisis:\n\n{raw_text}"},
        ],
        response_format=LLMAnalysisPayload,
    )
    parsed = completion.choices[0].message.parsed
    if parsed is None:
        raise ValueError("OpenAI returned an empty structured response")
    return parsed

