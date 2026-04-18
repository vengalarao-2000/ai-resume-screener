import os
from datetime import timedelta

from google.cloud import storage
from google.oauth2 import service_account

SIGNING_KEY_PATH = os.getenv("SIGNING_KEY_PATH")

if SIGNING_KEY_PATH:
    signing_credentials = service_account.Credentials.from_service_account_file(
        SIGNING_KEY_PATH
    )
    storage_client = storage.Client(credentials=signing_credentials)
else:
    signing_credentials = None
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

    if signing_credentials is not None:
        kwargs["credentials"] = signing_credentials

    return blob.generate_signed_url(**kwargs)


def download_bytes(bucket_name, object_name):
    bucket = storage_client.bucket(bucket_name)
    blob = bucket.blob(object_name)
    return blob.download_as_bytes()