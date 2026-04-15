import React from "react";

export default function ResultsTable({ results, onRefresh, disabled }) {
    return (
        <div style={styles.card}>
            <div style={styles.headerRow}>
                <h2 style={{ margin: 0 }}>Ranked Results</h2>
                <button style={styles.refreshButton} onClick={onRefresh} disabled={disabled}>
                    Refresh Results
                </button>
            </div>

            {!results.length ? (
                <p style={styles.empty}>No results yet. Upload resumes and process them first.</p>
            ) : (
                <div style={styles.tableWrapper}>
                    <table style={styles.table}>
                        <thead>
                            <tr>
                                <th style={styles.th}>Candidate</th>
                                <th style={styles.th}>Email</th>
                                <th style={styles.th}>Final Score</th>
                                <th style={styles.th}>Semantic</th>
                                <th style={styles.th}>Keyword</th>
                                <th style={styles.th}>Matched Keywords</th>
                            </tr>
                        </thead>
                        <tbody>
                            {results.map((item) => (
                                <tr key={item.resumeId}>
                                    <td style={styles.td}>{item.candidateName || "-"}</td>
                                    <td style={styles.td}>{item.candidateEmail || "-"}</td>
                                    <td style={styles.td}>{item.finalScore ?? "-"}</td>
                                    <td style={styles.td}>{item.semanticScore ?? "-"}</td>
                                    <td style={styles.td}>{item.keywordScore ?? "-"}</td>
                                    <td style={styles.td}>
                                        {Array.isArray(item.matchedKeywords) && item.matchedKeywords.length
                                            ? item.matchedKeywords.join(", ")
                                            : "-"}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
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
    headerRow: {
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        gap: "12px",
        marginBottom: "16px"
    },
    refreshButton: {
        padding: "10px 14px",
        border: "1px solid #ccc",
        borderRadius: "8px",
        backgroundColor: "#fff",
        cursor: "pointer"
    },
    empty: {
        color: "#666"
    },
    tableWrapper: {
        overflowX: "auto"
    },
    table: {
        width: "100%",
        borderCollapse: "collapse"
    },
    th: {
        textAlign: "left",
        borderBottom: "1px solid #ddd",
        padding: "10px"
    },
    td: {
        borderBottom: "1px solid #eee",
        padding: "10px",
        verticalAlign: "top"
    }
};