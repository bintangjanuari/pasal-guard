from io import BytesIO

import fitz
from docx import Document
from fastapi.testclient import TestClient

from app.config import Settings, get_settings
from app.extractor import extract_document
from app.main import app
from app.schemas import ClauseFindingOut, LLMAnalysisPayload


def _make_pdf_bytes(text: str) -> bytes:
    doc = fitz.open()
    page = doc.new_page()
    page.insert_textbox(fitz.Rect(72, 72, 520, 720), text)
    return doc.tobytes()


def _make_docx_bytes(paragraphs: list[str]) -> bytes:
    doc = Document()
    for p in paragraphs:
        doc.add_paragraph(p)
    buf = BytesIO()
    doc.save(buf)
    return buf.getvalue()


def test_extract_digital_pdf() -> None:
    sample = (
        "PERJANJIAN KERJA SAMA (SPK) PENGEMBANGAN PERANGKAT LUNAK. "
        "Pasal 1 Pembayaran dilakukan NET 90 setelah klien akhir membayar vendor."
    )
    extracted = extract_document(_make_pdf_bytes(sample), "PDF")
    assert not extracted.is_scanned
    assert extracted.page_count == 1
    assert "[Halaman 1]" in extracted.raw_text
    assert "NET 90" in extracted.raw_text


def test_extract_docx() -> None:
    extracted = extract_document(
        _make_docx_bytes([
            "Pasal 2 Hak Kekayaan Intelektual",
            "Seluruh hak cipta beralih kepada Klien sejak tanggal penandatanganan.",
        ]),
        "DOCX",
    )
    assert not extracted.is_scanned
    assert "Hak Kekayaan Intelektual" in extracted.raw_text


def test_analyze_rejects_bad_secret() -> None:
    app.dependency_overrides[get_settings] = lambda: Settings(ai_worker_secret="top-secret")
    client = TestClient(app)
    res = client.post(
        "/analyze",
        headers={"X-Worker-Secret": "wrong"},
        json={
            "download_url": "https://example.com/test.pdf",
            "file_type": "PDF",
            "user_role_context": "VENDOR",
        },
    )
    app.dependency_overrides.clear()
    assert res.status_code == 401


def test_analyze_endpoint_end_to_end_with_mocked_llm(monkeypatch) -> None:
    sample_pdf = _make_pdf_bytes(
        "Pasal 3 Pembayaran dilakukan paling lambat 90 hari setelah klien akhir melunasi tagihan kepada Pemberi Kerja."
    )

    async def fake_download(_url: str, _max: int) -> bytes:
        return sample_pdf

    async def fake_analyze(extracted, role, _settings):
        payload = LLMAnalysisPayload(
            overall_risk_score=42,
            executive_summary="Terdapat klausul pay-when-paid yang berisiko tinggi bagi Vendor.",
            missing_clauses=["Force Majeure", "Batas maksimal tanggung jawab"],
            negotiation_draft="Halo Pak/Bu, berikut usulan penyesuaian termin pembayaran...",
            findings=[
                ClauseFindingOut(
                    clause_title="Pasal 3 - Termin Pembayaran",
                    category="PAYMENT",
                    risk_level="HIGH",
                    original_text="Pembayaran dilakukan paling lambat 90 hari setelah klien akhir melunasi tagihan",
                    risk_explanation="Klausul pay-when-paid mengalihkan risiko gagal bayar klien akhir ke Vendor.",
                    suggested_revision_moderate="Pembayaran dilakukan maksimal 30 hari kalender sejak invoice diterima.",
                    suggested_revision_strict="Pembayaran dilakukan maksimal 14 hari kerja sejak invoice diterima tanpa bergantung pada pihak ketiga.",
                    page_number=1,
                )
            ],
        )
        return payload, extracted.raw_text, "gemini-2.5-pro"

    monkeypatch.setattr("app.main.download_contract_bytes", fake_download)
    monkeypatch.setattr("app.main.analyze_contract", fake_analyze)

    app.dependency_overrides[get_settings] = lambda: Settings(ai_worker_secret="top-secret")
    client = TestClient(app)
    res = client.post(
        "/analyze",
        headers={"X-Worker-Secret": "top-secret"},
        json={
            "download_url": "https://example.com/spk.pdf",
            "file_type": "PDF",
            "user_role_context": "VENDOR",
        },
    )
    app.dependency_overrides.clear()

    assert res.status_code == 200
    body = res.json()
    assert body["overall_risk_score"] == 42
    assert len(body["findings"]) == 1
    assert body["findings"][0]["category"] == "PAYMENT"
    assert "90 hari" in body["extracted_raw_text"]

