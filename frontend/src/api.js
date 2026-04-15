const API_BASE = import.meta.env.VITE_API_BASE;
const WORKER_BASE = import.meta.env.VITE_WORKER_BASE;

async function handleResponse(response) {
    const contentType = response.headers.get("content-type") || "";
    const data = contentType.includes("application/json")
        ? await response.json()
        : await response.text();

    if (!response.ok) {
        const message =
            typeof data === "string"
                ? data
                : data?.detail || data?.message || "Request failed";
        throw new Error(message);
    }

    return data;
}

export async function createJob(payload) {
    const response = await fetch(`${API_BASE}/jobs`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
    });

    return handleResponse(response);
}

export async function createUploadUrl(payload) {
    const response = await fetch(`${API_BASE}/upload-url`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
    });

    return handleResponse(response);
}

export async function uploadPdf(uploadUrl, file) {
    const response = await fetch(uploadUrl, {
        method: "PUT",
        headers: {
            "Content-Type": "application/pdf"
        },
        body: file
    });

    if (!response.ok) {
        throw new Error("Failed to upload PDF to Cloud Storage");
    }

    return true;
}

export async function triggerWorker(bucket, objectName) {
    const response = await fetch(`${WORKER_BASE}/`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            data: {
                bucket,
                name: objectName
            }
        })
    });

    return handleResponse(response);
}

export async function getResults(jobId) {
    const response = await fetch(`${API_BASE}/jobs/${jobId}/results`, {
        method: "GET"
    });

    return handleResponse(response);
}

export async function wait(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}