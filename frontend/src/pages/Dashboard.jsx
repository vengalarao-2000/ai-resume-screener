import React, { useEffect, useState } from "react";
import {
    createJob,
    createUploadUrl,
    uploadPdf,
    triggerWorker,
    getResults,
    wait
} from "../api";
import JobForm from "../components/JobForm";
import CurrentJobCard from "../components/CurrentJobCard";
import FileUploadCard from "../components/FileUploadCard";
import ResultsTable from "../components/ResultsTable";
import StatusMessage from "../components/StatusMessage";

export default function Dashboard({ user }) {
    const [currentJob, setCurrentJob] = useState(null);
    const [results, setResults] = useState([]);
    const [status, setStatus] = useState({ type: "info", message: "" });
    const [loading, setLoading] = useState(false);
    const [progress, setProgress] = useState("");

    useEffect(() => {
        const savedJob = localStorage.getItem("currentJob");
        if (savedJob) {
            try {
                const parsedJob = JSON.parse(savedJob);
                setCurrentJob(parsedJob);
            } catch (error) {
                console.error("Failed to parse saved job:", error);
                localStorage.removeItem("currentJob");
            }
        }
    }, []);

    useEffect(() => {
        async function loadSavedResults() {
            if (!currentJob?.jobId) return;

            try {
                const response = await getResults(currentJob.jobId);
                setResults(response.results || []);
            } catch (error) {
                console.error("Failed to load saved results:", error);
            }
        }

        loadSavedResults();
    }, [currentJob]);

    async function refreshResultsWithRetry(jobId, retries = 5, delayMs = 1500) {
        let latestResults = [];

        for (let i = 0; i < retries; i += 1) {
            const response = await getResults(jobId);
            latestResults = response.results || [];

            if (latestResults.length > 0) {
                setResults(latestResults);
                return latestResults;
            }

            await wait(delayMs);
        }

        setResults(latestResults);
        return latestResults;
    }

    async function handleCreateJob(payload) {
        try {
            setLoading(true);
            setProgress("");
            setStatus({ type: "info", message: "Creating job..." });

            const job = await createJob({
                ...payload,
                recruiter_email: user?.email || null
            });

            setCurrentJob(job);
            localStorage.setItem("currentJob", JSON.stringify(job));
            setResults([]);

            setStatus({
                type: "success",
                message: `Job created successfully. Job ID: ${job.jobId}`
            });
        } catch (error) {
            setStatus({ type: "error", message: error.message });
        } finally {
            setLoading(false);
        }
    }

    async function handleUploadJobDescription(files) {
        if (!currentJob) {
            setStatus({ type: "error", message: "Create a job before uploading a job description." });
            return;
        }

        try {
            setLoading(true);
            setProgress("Preparing JD upload...");
            setStatus({ type: "info", message: "Uploading job description..." });

            const file = files[0];

            const data = await createUploadUrl({
                job_id: currentJob.jobId,
                file_name: file.name,
                file_type: "job_description"
            });

            setProgress("Uploading JD PDF to Cloud Storage...");
            await uploadPdf(data.uploadUrl, file);

            setProgress("Refreshing ranked results...");
            await refreshResultsWithRetry(currentJob.jobId, 2, 800);

            setStatus({
                type: "success",
                message: "Job description uploaded successfully."
            });
        } catch (error) {
            setStatus({ type: "error", message: error.message });
        } finally {
            setLoading(false);
            setProgress("");
        }
    }

    async function handleUploadResumes(files) {
        if (!currentJob) {
            setStatus({ type: "error", message: "Create a job before uploading resumes." });
            return;
        }

        try {
            setLoading(true);
            setStatus({ type: "info", message: "Uploading and processing resumes..." });

            const uploadedResumeObjects = [];

            // Phase 1: create upload URLs
            setProgress(`Generating upload URLs for ${files.length} resume(s)...`);
            const uploadInstructions = await Promise.all(
                files.map(async (file) => {
                    const fileNameWithoutPdf = file.name.replace(/\.pdf$/i, "");

                    const data = await createUploadUrl({
                        job_id: currentJob.jobId,
                        file_name: file.name,
                        file_type: "resume",
                        candidate_name: fileNameWithoutPdf,
                        candidate_email: null
                    });

                    return { file, data };
                })
            );

            // Phase 2: upload all files in parallel
            setProgress(`Uploading ${files.length} resume(s) to Cloud Storage...`);
            await Promise.all(
                uploadInstructions.map(async ({ file, data }) => {
                    await uploadPdf(data.uploadUrl, file);
                    uploadedResumeObjects.push({
                        bucket: data.bucket,
                        objectName: data.objectName,
                        fileName: file.name
                    });
                })
            );

            // Phase 3: trigger worker in parallel
            setProgress(`Processing ${files.length} resume(s) and generating scores...`);
            await Promise.all(
                uploadedResumeObjects.map(async ({ bucket, objectName }) => {
                    await triggerWorker(bucket, objectName);
                })
            );

            // Phase 4: refresh results
            setProgress("Refreshing ranked results...");
            await refreshResultsWithRetry(currentJob.jobId, 6, 1200);

            setStatus({
                type: "success",
                message: `${files.length} resume(s) uploaded, processed, and scored successfully.`
            });
        } catch (error) {
            setStatus({ type: "error", message: error.message });
        } finally {
            setLoading(false);
            setProgress("");
        }
    }

    async function handleRefreshResults() {
        if (!currentJob) {
            setStatus({ type: "error", message: "No job selected." });
            return;
        }

        try {
            setLoading(true);
            setProgress("Fetching ranked results...");
            setStatus({ type: "info", message: "Refreshing results..." });

            const data = await getResults(currentJob.jobId);
            setResults(data.results || []);

            setStatus({
                type: "success",
                message: "Results refreshed successfully."
            });
        } catch (error) {
            setStatus({ type: "error", message: error.message });
        } finally {
            setLoading(false);
            setProgress("");
        }
    }

    return (
        <div style={styles.page}>
            <StatusMessage type={status.type} message={status.message} />
            {progress ? <div style={styles.progressBox}>{progress}</div> : null}

            <div style={styles.grid}>
                <JobForm onCreateJob={handleCreateJob} disabled={loading} />
                <CurrentJobCard job={currentJob} />
            </div>

            <div style={styles.grid}>
                <FileUploadCard
                    title="Upload Job Description"
                    buttonLabel={loading ? "Please wait..." : "Upload JD PDF"}
                    onUpload={handleUploadJobDescription}
                    disabled={loading || !currentJob}
                    helperText="Upload a single job description PDF."
                />

                <FileUploadCard
                    title="Upload Resumes"
                    buttonLabel={loading ? "Please wait..." : "Upload Resume PDFs"}
                    onUpload={handleUploadResumes}
                    disabled={loading || !currentJob}
                    acceptMultiple={true}
                    helperText="Upload one or more resume PDFs. Scores will be generated automatically."
                />
            </div>

            <ResultsTable
                results={results}
                onRefresh={handleRefreshResults}
                disabled={loading || !currentJob}
            />
        </div>
    );
}

const styles = {
    page: {
        padding: "24px",
        maxWidth: "1200px",
        margin: "0 auto"
    },
    grid: {
        display: "grid",
        gridTemplateColumns: "1fr 1fr",
        gap: "20px",
        marginBottom: "20px"
    },
    progressBox: {
        backgroundColor: "#fff8db",
        color: "#6b5b00",
        padding: "12px 14px",
        borderRadius: "8px",
        marginBottom: "16px",
        border: "1px solid #f0df99"
    }
};