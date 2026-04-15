import React, { useState } from "react";

export default function FileUploadCard({
    title,
    acceptMultiple = false,
    buttonLabel,
    onUpload,
    disabled,
    helperText
}) {
    const [files, setFiles] = useState([]);

    function handleFileChange(e) {
        const selectedFiles = Array.from(e.target.files || []);
        setFiles(selectedFiles);
    }

    async function handleUpload() {
        if (!files.length) {
            alert("Please select at least one PDF file.");
            return;
        }

        await onUpload(files);
        setFiles([]);
        const input = document.getElementById(title.replace(/\s+/g, "-"));
        if (input) input.value = "";
    }

    return (
        <div style={styles.card}>
            <h2>{title}</h2>
            {helperText ? <p style={styles.helper}>{helperText}</p> : null}

            <input
                id={title.replace(/\s+/g, "-")}
                style={styles.input}
                type="file"
                accept="application/pdf"
                multiple={acceptMultiple}
                onChange={handleFileChange}
                disabled={disabled}
            />

            {files.length > 0 && (
                <div style={styles.fileList}>
                    <div style={styles.fileCount}>
                        {files.length} file(s) selected
                    </div>
                    {files.map((file) => (
                        <div key={file.name} style={styles.fileItem}>
                            {file.name}
                        </div>
                    ))}
                </div>
            )}

            <button style={styles.button} onClick={handleUpload} disabled={disabled}>
                {buttonLabel}
            </button>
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
    helper: {
        marginTop: 0,
        color: "#666"
    },
    input: {
        marginBottom: "12px"
    },
    fileList: {
        marginBottom: "12px",
        backgroundColor: "#f8f8f8",
        padding: "10px",
        borderRadius: "8px",
        maxHeight: "140px",
        overflowY: "auto"
    },
    fileCount: {
        fontWeight: 600,
        marginBottom: "8px"
    },
    fileItem: {
        marginBottom: "6px",
        fontSize: "14px"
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