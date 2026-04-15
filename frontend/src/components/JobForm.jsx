import React, { useState } from "react";

export default function JobForm({ onCreateJob, disabled }) {
    const [title, setTitle] = useState("");
    const [department, setDepartment] = useState("");
    const [location, setLocation] = useState("");

    async function handleSubmit(e) {
        e.preventDefault();

        if (!title.trim()) {
            alert("Please enter a job title.");
            return;
        }

        await onCreateJob({
            title: title.trim(),
            department: department.trim() || null,
            location: location.trim() || null
        });

        setTitle("");
        setDepartment("");
        setLocation("");
    }

    return (
        <div style={styles.card}>
            <h2>Create Job</h2>
            <form onSubmit={handleSubmit} style={styles.form}>
                <input
                    style={styles.input}
                    type="text"
                    placeholder="Job title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    disabled={disabled}
                />
                <input
                    style={styles.input}
                    type="text"
                    placeholder="Department"
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    disabled={disabled}
                />
                <input
                    style={styles.input}
                    type="text"
                    placeholder="Location"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    disabled={disabled}
                />
                <button style={styles.button} type="submit" disabled={disabled}>
                    Create Job
                </button>
            </form>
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
    form: {
        display: "grid",
        gap: "12px"
    },
    input: {
        padding: "10px 12px",
        border: "1px solid #ccc",
        borderRadius: "8px"
    },
    button: {
        padding: "10px 14px",
        border: "none",
        borderRadius: "8px",
        backgroundColor: "#1f6feb",
        color: "#fff",
        cursor: "pointer"
    }
};