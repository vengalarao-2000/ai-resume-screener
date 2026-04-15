import re


EMAIL_REGEX = r"\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b"
PHONE_REGEX = r"(\+?\d[\d\-\(\) ]{7,}\d)"


def extract_email(text: str) -> str | None:
    match = re.search(EMAIL_REGEX, text)
    return match.group(0).strip() if match else None


def extract_phone(text: str) -> str | None:
    match = re.search(PHONE_REGEX, text)
    return match.group(0).strip() if match else None


def extract_candidate_name(text: str) -> str | None:
    """
    Basic heuristic:
    - look at first few non-empty lines
    - skip lines that look like email/phone/section headings
    - return the first likely human name
    """
    if not text:
        return None

    lines = [line.strip() for line in text.splitlines() if line.strip()]
    candidate_lines = lines[:8]

    skip_keywords = {
        "resume", "summary", "experience", "education", "skills",
        "projects", "certifications", "contact", "objective", "profile"
    }

    for line in candidate_lines:
        lower = line.lower()

        if re.search(EMAIL_REGEX, line):
            continue
        if re.search(PHONE_REGEX, line):
            continue
        if any(word in lower for word in skip_keywords):
            continue
        if len(line) > 50:
            continue
        if len(line.split()) < 2 or len(line.split()) > 4:
            continue

        # Keep alphabetic-ish names like "John Doe"
        if re.match(r"^[A-Za-z][A-Za-z\.\-\' ]+$", line):
            return line.strip()

    return None


def extract_candidate_info(text: str) -> dict:
    return {
        "candidateName": extract_candidate_name(text),
        "candidateEmail": extract_email(text),
        "candidatePhone": extract_phone(text),
    }