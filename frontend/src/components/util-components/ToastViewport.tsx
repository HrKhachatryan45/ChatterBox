import * as React from "react";
import { useToast } from "../../hooks/use-toast";

export function ToastViewport() {
  const { toasts } = useToast();

  return (
    <div
      style={{
        position: "fixed",
        top: 20,
        right: 20,
        display: "flex",
        flexDirection: "column",
        gap: 10,
        zIndex: 9999,
      }}
    >
      {toasts.map((toast) => (
        <ToastItem key={toast.id} toast={toast} />
      ))}
    </div>
  );
}

function ToastItem({ toast }: { toast: any }) {
  const [visible, setVisible] = React.useState(true);

  React.useEffect(() => {
    const timer = setTimeout(() => setVisible(false), 3000); // hide after 3s
    return () => clearTimeout(timer); // cleanup if unmounted early
  }, []);

  if (!visible) return null;

  return (
    <div
      style={{
        color: "#fff",
        padding: "10px 15px",
        borderRadius: 6,
        boxShadow: "0 4px 12px rgba(0,0,0,0.2)",
        transition: "all 0.3s",
      }}
      className="bg-background text-foreground"
    >
      {toast.title && <div style={{ fontWeight: "bold" }}>{toast.title}</div>}
      {toast.description && <div>{toast.description}</div>}
      {toast.action && toast.action}
    </div>
  );
}