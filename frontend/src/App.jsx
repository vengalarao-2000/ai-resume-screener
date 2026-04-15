import React, { useEffect, useState } from "react";
import Header from "./components/Header";
import Dashboard from "./pages/Dashboard";
import { loginWithGoogle, logoutUser, subscribeToAuthChanges } from "./firebase";

export default function App() {
    const [user, setUser] = useState(null);

    useEffect(() => {
        const unsubscribe = subscribeToAuthChanges((firebaseUser) => {
            setUser(firebaseUser || null);
        });

        return () => unsubscribe();
    }, []);

    async function handleLogin() {
        try {
            await loginWithGoogle();
        } catch (error) {
            alert(`Login failed: ${error.message}`);
        }
    }

    async function handleLogout() {
        try {
            await logoutUser();
        } catch (error) {
            alert(`Logout failed: ${error.message}`);
        }
    }

    return (
        <div style={styles.app}>
            <Header user={user} onLogin={handleLogin} onLogout={handleLogout} />

            {!user ? (
                <div style={styles.loggedOutContainer}>
                    <div style={styles.loggedOutCard}>
                        <h2>Welcome</h2>
                        <p>Please log in to create jobs, upload PDFs, and review results.</p>
                        <button style={styles.loginButton} onClick={handleLogin}>
                            Login with Google
                        </button>
                    </div>
                </div>
            ) : (
                <Dashboard user={user} />
            )}
        </div>
    );
}

const styles = {
    app: {
        minHeight: "100vh",
        backgroundColor: "#f5f7fb",
        fontFamily: "Arial, sans-serif"
    },
    loggedOutContainer: {
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        padding: "60px 20px"
    },
    loggedOutCard: {
        backgroundColor: "#fff",
        border: "1px solid #ddd",
        borderRadius: "12px",
        padding: "32px",
        textAlign: "center",
        maxWidth: "460px",
        width: "100%"
    },
    loginButton: {
        padding: "12px 16px",
        border: "none",
        borderRadius: "8px",
        backgroundColor: "#1f6feb",
        color: "#fff",
        cursor: "pointer"
    }
};