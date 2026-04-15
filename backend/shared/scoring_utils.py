import math
import os
import vertexai
from vertexai.language_models import TextEmbeddingModel

PROJECT_ID = os.environ["GCP_PROJECT"]
VERTEX_REGION = os.environ.get("VERTEX_REGION", "us-central1")

vertexai.init(project=PROJECT_ID, location=VERTEX_REGION)
embedding_model = TextEmbeddingModel.from_pretrained("gemini-embedding-001")

def cosine_similarity(v1, v2):
    dot = sum(a * b for a, b in zip(v1, v2))
    n1 = math.sqrt(sum(a * a for a in v1))
    n2 = math.sqrt(sum(b * b for b in v2))
    if n1 == 0 or n2 == 0:
        return 0.0
    return dot / (n1 * n2)

def get_embedding(text: str):
    text = text[:12000]
    response = embedding_model.get_embeddings([text])
    return response[0].values

def keyword_score(resume_text: str, jd_text: str):
    base_keywords = [
        "java", "python", "spring", "spring boot", "fastapi",
        "rest", "microservices", "docker", "kubernetes",
        "sql", "aws", "gcp"
    ]
    jd_lower = jd_text.lower()
    resume_lower = resume_text.lower()

    required = [k for k in base_keywords if k in jd_lower]
    if not required:
        return 0.5, []

    matched = [k for k in required if k in resume_lower]
    return len(matched) / len(required), matched

def score_resume_against_jd(resume_text: str, jd_text: str):
    resume_embedding = get_embedding(resume_text)
    jd_embedding = get_embedding(jd_text)

    semantic = cosine_similarity(resume_embedding, jd_embedding)
    kw_score, matched = keyword_score(resume_text, jd_text)

    final_score = round((semantic * 0.7 + kw_score * 0.3) * 100, 2)

    return {
        "semanticScore": round(semantic * 100, 2),
        "keywordScore": round(kw_score * 100, 2),
        "finalScore": final_score,
        "matchedKeywords": matched,
    }