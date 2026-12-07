from typing import Literal

from pydantic import BaseModel, Field


FileType = Literal["PDF", "DOCX"]
UserRoleContext = Literal["VENDOR", "CLIENT", "PARTNER"]
ClauseCategory = Literal[
    "PAYMENT",
    "IP_RIGHTS",
    "TERMINATION",
    "LIABILITY",
    "CONFIDENTIALITY",
    "OTHER",
]
RiskLevel = Literal["HIGH", "MEDIUM", "LOW"]


class AnalyzeRequest(BaseModel):
    download_url: str
    file_type: FileType
    user_role_context: UserRoleContext


class ClauseFindingOut(BaseModel):
    clause_title: str = Field(min_length=1)
    category: ClauseCategory
    risk_level: RiskLevel
    original_text: str = Field(min_length=1)
    risk_explanation: str = Field(min_length=1)
    suggested_revision_moderate: str = Field(min_length=1)
    suggested_revision_strict: str = Field(min_length=1)
    page_number: int = Field(ge=1)


class LLMAnalysisPayload(BaseModel):
    overall_risk_score: int = Field(ge=0, le=100)
    executive_summary: str = Field(min_length=1)
    missing_clauses: list[str]
    negotiation_draft: str
    findings: list[ClauseFindingOut]


class AnalyzeResponse(LLMAnalysisPayload):
    extracted_raw_text: str
    llm_model_used: str
    processing_time_ms: int = Field(ge=0)

