import os
from datetime import timedelta

from google.cloud import storage
from google.oauth2 import service_account

credentials = None
credentials_path = os.getenv("GOOGLE_APPLICATION_CREDENTIALS")

if credentials_path:
    credentials = service_account.Credentials.from_service_account_file(
        credentials_path
    )
    storage_client = storage.Client(credentials=credentials)
else:
    storage_client = storage.Client()


def generate_upload_url(bucket_name, object_name, content_type="application/pdf"):
    bucket = storage_client.bucket(bucket_name)
    blob = bucket.blob(object_name)

    kwargs = {
        "version": "v4",
        "expiration": timedelta(minutes=15),
        "method": "PUT",
        "content_type": content_type,
    }

    if credentials is not None:
        kwargs["credentials"] = credentials

    return blob.generate_signed_url(**kwargs)


def download_bytes(bucket_name, object_name):
    bucket = storage_client.bucket(bucket_name)
    blob = bucket.blob(object_name)
    return blob.download_as_bytes()