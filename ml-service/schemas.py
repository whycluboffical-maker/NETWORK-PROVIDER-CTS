from pydantic import BaseModel, Field


class NetworkAnalysisRequest(BaseModel):
    total_members: int = Field(gt=0)
    covered_members: int = Field(ge=0)


class NetworkAnalysisResponse(BaseModel):
    total_members: int
    covered_members: int
    uncovered_members: int
    coverage_percentage: float
    compliance_target: float
    compliant: bool