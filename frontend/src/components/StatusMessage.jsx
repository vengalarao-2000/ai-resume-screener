import React from "react";

export default function StatusMessage({ type = "info", message }) {
    if (!message) return null;

    const background =
        type === "error"
            ? "#ffe5e5"
            : type === "success"
                ? "#e7f8ec"
                : "#eef4ff";

    const color =
        type === "error"
            ? "#a12626"
            : type === "success"
                ? "#1d6b3a"
                : "#1849a9";

    return (
        <div
            style={{
                background,
                color,
                padding: "12px 14px",
                borderRadius: "8px",
                marginBottom: "16px"
            }}
        >
            {message}
        </div>
    );
}