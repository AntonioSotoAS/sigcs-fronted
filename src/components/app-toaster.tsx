import { Toaster } from "react-hot-toast"

/** Único <Toaster> global con el estilo IMPULSA 360. */
export function AppToaster() {
  return (
    <Toaster
      position="top-right"
      gutter={10}
      containerStyle={{ top: 20, right: 20 }}
      toastOptions={{
        duration: 3500,
        style: {
          background: "#ffffff",
          color: "#111827",
          borderTop: "1px solid #e5e7eb",
          borderRight: "1px solid #e5e7eb",
          borderBottom: "1px solid #e5e7eb",
          borderLeft: "4px solid #9ca3af",
          borderRadius: "10px",
          boxShadow: "0 10px 25px -5px rgb(0 0 0 / 0.10), 0 4px 6px -4px rgb(0 0 0 / 0.08)",
          padding: "12px 16px",
          fontSize: "0.875rem",
          fontWeight: 500,
          fontFamily: "'Geist Variable', sans-serif",
          maxWidth: 420,
        },
        success: {
          duration: 3000,
          iconTheme: { primary: "#10b981", secondary: "#ffffff" },
          style: { borderLeft: "4px solid #10b981" },
        },
        error: {
          duration: 5000,
          iconTheme: { primary: "#A71100", secondary: "#ffffff" },
          style: { borderLeft: "4px solid #A71100" },
        },
        loading: {
          iconTheme: { primary: "#A71100", secondary: "#f3f4f6" },
          style: { borderLeft: "4px solid #9ca3af" },
        },
      }}
    />
  )
}
