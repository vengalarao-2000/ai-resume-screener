import React from "react";

export default function Header({ user, onLogin, onLogout }) {
    return (
        <div style={styles.header}>
            <div>
                <h1 style={styles.title}>AI Resume Screening App</h1>
                <p style={styles.subtitle}>
                    Upload job descriptions and resumes, then review ranked results.
                </p>
            </div>

            <div style={styles.userSection}>
                {user ? (
                    <>
                        <div style={styles.userInfo}>
                            <div style={styles.userName}>{user.displayName || "User"}</div>
                            <div style={styles.userEmail}>{user.email}</div>
                        </div>
                        <button style={styles.secondaryButton} onClick={onLogout}>
                            Logout
                        </button>
                    </>
                ) : (
                    <button style={styles.primaryButton} onClick={onLogin}>
                        Login with Google
                    </button>
                )}
            </div>
        </div>
    );
}

const styles = {
    header: {
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        gap: "20px",
        padding: "20px 24px",
        borderBottom: "1px solid #ddd",
        backgroundColor: "#fff"
    },
    title: {
        margin: 0,
        fontSize: "28px"
    },
    subtitle: {
        margin: "6px 0 0 0",
        color: "#555"
    },
    userSection: {
        display: "flex",
        alignItems: "center",
        gap: "12px"
    },
    userInfo: {
        textAlign: "right"
    },
    userName: {
        fontWeight: 600
    },
    userEmail: {
        fontSize: "13px",
        color: "#666"
    },
    primaryButton: {
        padding: "10px 16px",
        border: "none",
        borderRadius: "8px",
        backgroundColor: "#1f6feb",
        color: "#fff",
        cursor: "pointer"
    },
    secondaryButton: {
        padding: "10px 16px",
        border: "1px solid #ccc",
        borderRadius: "8px",
        backgroundColor: "#fff",
        cursor: "pointer"
    }
};