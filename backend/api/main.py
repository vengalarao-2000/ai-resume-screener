import os
import uuid
from pathlib import Path

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

# Local development only.
# In Cloud Run, env vars are injected by the service configuration.
load_dotenv(Path(__file__).resolve().parent / ".env")

from shared.firestore_utils import (
    create_job,
    create_resume,
    save_job_description,
    get_scores_for_job,
)
from shared.storage_utils import generate_upload_url

app = FastAPI(title="Resume Screening API")

def parse_allowed_origins() -> list[str]:
    raw = os.getenv(
        "ALLOWED_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173",
    )
    return [origin.strip() for origin in raw.split(",") if origin.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=parse_allowed_origins(),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

RESUME_BUCKET = os.getenv("RESUME_BUCKET")
JD_BUCKET = os.getenv("JD_BUCKET")

if not RESUME_BUCKET or not JD_BUCKET:
    raise RuntimeError("RESUME_BUCKET and JD_BUCKET must be set")

class JobRequest(BaseModel):
    title: str
    department: str | None = None
    location: str | None = None
    recruiter_email: str | None = None

class UploadRequest(BaseModel):
    job_id: str
    file_name: str
    file_type: str
    candidate_name: str | None = None
    candidate_email: str | None = None

@app.get("/")
def root():
    return {"message": "Resume Screening API is running"}

@app.get("/health")
def health():
    return {"status": "ok"}

@app.post("/jobs")
def create_job_endpoint(req: JobRequest):
    return create_job(
        title=req.title,
        department=req.department,
        location=req.location,
        recruiter_email=req.recruiter_email,
    )

@app.post("/upload-url")
def upload_url(req: UploadRequest):
    if req.file_type not in {"resume", "job_description"}:
        raise HTTPException(status_code=400, detail="Invalid file_type")

    if req.file_type == "resume":
        object_name = f"jobs/{req.job_id}/resumes/{uuid.uuid4()}-{req.file_name}"
        signed_url = generate_upload_url(RESUME_BUCKET, object_name)

        create_resume(
            job_id=req.job_id,
            bucket=RESUME_BUCKET,
            object_name=object_name,
            candidate_name=req.candidate_name,
            candidate_email=req.candidate_email,
        )

        return {
            "uploadUrl": signed_url,
            "bucket": RESUME_BUCKET,
            "objectName": object_name,
        }

    object_name = f"jobs/{req.job_id}/job_description/{uuid.uuid4()}-{req.file_name}"
    signed_url = generate_upload_url(JD_BUCKET, object_name)

    save_job_description(req.job_id, JD_BUCKET, object_name)

    return {
        "uploadUrl": signed_url,
        "bucket": JD_BUCKET,
        "objectName": object_name,
    }

@app.get("/jobs/{job_id}/results")
def get_results(job_id: str):
    return {"jobId": job_id, "results": get_scores_for_job(job_id)}