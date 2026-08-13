from fastapi import FastAPI
from schemas import NetworkAnalysisRequest, NetworkAnalysisResponse

app = FastAPI(
    title="Provider Network ML Service",
    description="ML service for provider network optimization",
    version="1.0.0",
)


@app.get("/")
def root():
    return {
        "message": "Provider Network ML Service is running"
    }


@app.get("/health")
def health():
    return {
        "status": "healthy"
    }


@app.post("/analyze", response_model=NetworkAnalysisResponse)
def analyze_network(request: NetworkAnalysisRequest):

    coverage_percentage = (
        request.covered_members / request.total_members
    ) * 100

    compliance_target = 95.0

    return {
        "total_members": request.total_members,
        "covered_members": request.covered_members,
        "uncovered_members": (
            request.total_members - request.covered_members
        ),
        "coverage_percentage": round(coverage_percentage, 2),
        "compliance_target": compliance_target,
        "compliant": coverage_percentage >= compliance_target,
    }