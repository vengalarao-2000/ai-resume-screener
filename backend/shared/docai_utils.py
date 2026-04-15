import os
from google.cloud import documentai

DOCAI_PROJECT_ID = os.environ["DOCAI_PROJECT_ID"]
DOCAI_LOCATION = os.environ["DOCAI_LOCATION"]
DOCAI_PROCESSOR_ID = os.environ["DOCAI_PROCESSOR_ID"]

def extract_text_from_pdf_bytes(content: bytes) -> str:
    client = documentai.DocumentProcessorServiceClient()
    processor_name = client.processor_path(
        DOCAI_PROJECT_ID,
        DOCAI_LOCATION,
        DOCAI_PROCESSOR_ID
    )
    request = documentai.ProcessRequest(
        name=processor_name,
        raw_document=documentai.RawDocument(
            content=content,
            mime_type="application/pdf"
        )
    )
    result = client.process_document(request=request)
    return result.document.text or ""