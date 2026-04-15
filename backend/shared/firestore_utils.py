import uuid
from datetime import datetime, timezone

from google.cloud import firestore

db = firestore.Client()


def create_job(title, department=None, location=None, recruiter_email=None):
    job_id = str(uuid.uuid4())
    data = {
        "jobId": job_id,
        "title": title,
        "department": department,
        "location": location,
        "recruiterEmail": recruiter_email,
        "status": "OPEN",
        "createdAt": datetime.now(timezone.utc).isoformat()
    }
    db.collection("jobs").document(job_id).set(data)
    return data


def save_job_description(job_id, bucket, object_name):
    db.collection("jobs").document(job_id).set({
        "jobDescriptionBucket": bucket,
        "jobDescriptionObject": object_name
    }, merge=True)


def create_resume(job_id, bucket, object_name, candidate_name=None, candidate_email=None):
    resume_id = str(uuid.uuid4())
    data = {
        "resumeId": resume_id,
        "jobId": job_id,
        "bucket": bucket,
        "objectName": object_name,
        "candidateName": candidate_name,
        "candidateEmail": candidate_email,
        "status": "UPLOADING",
        "uploadedAt": datetime.now(timezone.utc).isoformat()
    }
    db.collection("resumes").document(resume_id).set(data)
    return data


def find_resume_by_object(bucket, object_name):
    docs = (
        db.collection("resumes")
        .where("bucket", "==", bucket)
        .where("objectName", "==", object_name)
        .limit(1)
        .stream()
    )
    for doc in docs:
        return doc.id, doc.to_dict()
    return None, None


def get_job(job_id):
    doc = db.collection("jobs").document(job_id).get()
    return doc.to_dict() if doc.exists else None


def save_score(
    resume_id,
    job_id,
    candidate_name,
    candidate_email,
    semantic_score,
    keyword_score,
    final_score,
    matched_keywords
):
    data = {
        "resumeId": resume_id,
        "jobId": job_id,
        "candidateName": candidate_name,
        "candidateEmail": candidate_email,
        "semanticScore": semantic_score,
        "keywordScore": keyword_score,
        "finalScore": final_score,
        "matchedKeywords": matched_keywords,
        "processedAt": datetime.now(timezone.utc).isoformat()
    }
    db.collection("scores").document(resume_id).set(data)
    db.collection("resumes").document(resume_id).set({"status": "PROCESSED"}, merge=True)

def get_scores_for_job(job_id):
    docs = db.collection("scores").where("jobId", "==", job_id).stream()
    results = [doc.to_dict() for doc in docs]
    results.sort(key=lambda x: x.get("finalScore", 0), reverse=True)
    return results

def update_resume_metadata(resume_id, candidate_name=None, candidate_email=None, candidate_phone=None):
    data = {}

    if candidate_name is not None:
        data["candidateName"] = candidate_name
    if candidate_email is not None:
        data["candidateEmail"] = candidate_email
    if candidate_phone is not None:
        data["candidatePhone"] = candidate_phone

    if data:
        db.collection("resumes").document(resume_id).set(data, merge=True)