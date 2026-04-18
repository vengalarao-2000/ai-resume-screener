import os
from pathlib import Path
from dotenv import load_dotenv

# Explicitly load backend/worker/.env
load_dotenv(Path(__file__).resolve().parent / ".env")

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware

from shared.firestore_utils import (
    find_resume_by_object,
    get_job,
    save_score,
    update_resume_metadata
)
from shared.resume_parser_utils import extract_candidate_info
from shared.storage_utils import download_bytes
from shared.docai_utils import extract_text_from_pdf_bytes
from shared.scoring_utils import score_resume_against_jd

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Read environment variables
GCP_PROJECT = os.getenv("GCP_PROJECT")
VERTEX_REGION = os.getenv("VERTEX_REGION", "us-central1")

DOCAI_PROJECT_ID = os.getenv("DOCAI_PROJECT_ID")
DOCAI_LOCATION = os.getenv("DOCAI_LOCATION")
DOCAI_PROCESSOR_ID = os.getenv("DOCAI_PROCESSOR_ID")

JD_BUCKET = os.getenv("JD_BUCKET")
RESUME_BUCKET = os.getenv("RESUME_BUCKET")

# Validate required environment variables
required_vars = {
    "GCP_PROJECT": GCP_PROJECT,
    "DOCAI_PROJECT_ID": DOCAI_PROJECT_ID,
    "DOCAI_LOCATION": DOCAI_LOCATION,
    "DOCAI_PROCESSOR_ID": DOCAI_PROCESSOR_ID,
}

missing = [k for k, v in required_vars.items() if not v]
if missing:
    raise RuntimeError(f"Missing required environment variables: {', '.join(missing)}")


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/")
async def process_resume_event(request: Request):
    try:
        body = await request.json()

        # Support both:
        # 1) manual local payload: {"data": {"bucket": "...", "name": "..."}}
        # 2) Eventarc Cloud Storage payload: {"bucket": "...", "name": "...", ...}
        data = body.get("data") if isinstance(body, dict) else None

        if isinstance(data, dict):
            bucket = data.get("bucket")
            object_name = data.get("name")
        else:
            bucket = body.get("bucket") if isinstance(body, dict) else None
            object_name = body.get("name") if isinstance(body, dict) else None

        print(f"[Worker] Full incoming body: {body}")
        print(f"[Worker] Incoming event bucket={bucket}, object={object_name}")

        if not bucket or not object_name:
            return {"ok": False, "reason": "Missing bucket/name"}

        if RESUME_BUCKET and bucket != RESUME_BUCKET:
            return {"ok": False, "reason": f"Unexpected bucket: {bucket}"}

        # Find resume metadata in Firestore
        resume_id, resume_doc = find_resume_by_object(bucket, object_name)
        if not resume_doc:
            return {"ok": False, "reason": "Resume metadata not found"}

        print(f"[Worker] Resume found: resumeId={resume_id}, jobId={resume_doc['jobId']}")

        # Get job details
        job = get_job(resume_doc["jobId"])
        if not job:
            return {"ok": False, "reason": "Job not found"}

        jd_bucket = job.get("jobDescriptionBucket")
        jd_object = job.get("jobDescriptionObject")

        if not jd_bucket or not jd_object:
            return {"ok": False, "reason": "Job description missing"}

        print(f"[Worker] JD found: bucket={jd_bucket}, object={jd_object}")

        # Download files
        resume_bytes = download_bytes(bucket, object_name)
        jd_bytes = download_bytes(jd_bucket, jd_object)

        print("[Worker] Downloaded resume and JD from Cloud Storage")

        # Extract text using Document AI
        resume_text = extract_text_from_pdf_bytes(resume_bytes)
        jd_text = extract_text_from_pdf_bytes(jd_bytes)

        print("[Worker] Text extraction completed")

        # Extract actual candidate information from resume text
        candidate_info = extract_candidate_info(resume_text)

        candidate_name = (
            candidate_info.get("candidateName")
            or resume_doc.get("candidateName")
        )

        candidate_email = (
            candidate_info.get("candidateEmail")
            or resume_doc.get("candidateEmail")
        )

        candidate_phone = candidate_info.get("candidatePhone")

        update_resume_metadata(
            resume_id=resume_id,
            candidate_name=candidate_name,
            candidate_email=candidate_email,
            candidate_phone=candidate_phone
        )

        print(
            f"[Worker] Candidate extracted: name={candidate_name}, email={candidate_email}, phone={candidate_phone}"
        )

        # Score resume
        scores = score_resume_against_jd(resume_text, jd_text)

        print(f"[Worker] Scoring completed: finalScore={scores['finalScore']}")

        # Save results to Firestore
        save_score(
            resume_id=resume_id,
            job_id=resume_doc["jobId"],
            candidate_name=candidate_name,
            candidate_email=candidate_email,
            semantic_score=scores["semanticScore"],
            keyword_score=scores["keywordScore"],
            final_score=scores["finalScore"],
            matched_keywords=scores["matchedKeywords"]
        )

        print(f"[Worker] Score saved successfully for resumeId={resume_id}")

        return {
            "ok": True,
            "resumeId": resume_id,
            "jobId": resume_doc["jobId"],
            "candidateName": candidate_name,
            "candidateEmail": candidate_email,
            "score": scores,
        }

    except Exception as e:
        print(f"[Worker] Error during processing: {str(e)}")
        return {
            "ok": False,
            "reason": str(e),
        }