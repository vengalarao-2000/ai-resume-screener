import React from "react";

export default function CurrentJobCard({ job }) {
    if (!job) return null;

    return (
        <div style={styles.card}>
            <h2>Current Job</h2>
            <div style={styles.row}>
                <strong>Job ID:</strong> <span>{job.jobId}</span>
            </div>
            <div style={styles.row}>
                <strong>Title:</strong> <span>{job.title}</span>
            </div>
            <div style={styles.row}>
                <strong>Department:</strong> <span>{job.department || "-"}</span>
            </div>
            <div style={styles.row}>
                <strong>Location:</strong> <span>{job.location || "-"}</span>
            </div>
            <div style={styles.row}>
                <strong>Status:</strong> <span>{job.status}</span>
            </div>
        </div>
    );
}

const styles = {
    card: {
        backgroundColor: "#fff",
        border: "1px solid #ddd",
        borderRadius: "12px",
        padding: "20px"
    },
    row: {
        marginBottom: "8px"
    }
};