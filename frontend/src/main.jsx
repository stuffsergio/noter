import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider } from "react-router-dom";
import { SmoothScroll } from "@/components/layout/SmoothScroll";
import { ToastProvider } from "@/components/ui/Toast";
import { AuthProvider } from "@/hooks/AuthProvider";
import { router } from "@/router";
import "./index.css";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <SmoothScroll>
      <ToastProvider>
        <AuthProvider>
          <RouterProvider router={router} />
        </AuthProvider>
      </ToastProvider>
    </SmoothScroll>
  </StrictMode>,
);
