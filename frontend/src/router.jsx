/* eslint-disable react-refresh/only-export-components */
import { lazy } from "react";
import { createBrowserRouter, Navigate } from "react-router-dom";
import { GuestRoute, ProtectedRoute, Root } from "@/components/layout/RouteGuards";

const LandingPage = lazy(() => import("@/pages/LandingPage"));
const DocsPage = lazy(() => import("@/pages/DocsPage"));
const LoginPage = lazy(() => import("@/pages/LoginPage"));
const RegisterPage = lazy(() => import("@/pages/RegisterPage"));
const SettingsPage = lazy(() => import("@/pages/SettingsPage"));
const EditorPage = lazy(() => import("@/pages/EditorPage"));
const NotFoundPage = lazy(() => import("@/pages/NotFoundPage"));
const DemoEntryPage = lazy(() => import("@/pages/DemoEntryPage"));

export const router = createBrowserRouter([
  {
    element: <Root />,
    children: [
      { path: "/", element: <LandingPage /> },
      { path: "/docs", element: <Navigate to="/docs/introduccion" replace /> },
      { path: "/docs/:slug", element: <DocsPage /> },
      {
        element: <GuestRoute />,
        children: [
          { path: "/login", element: <LoginPage /> },
          { path: "/registro", element: <RegisterPage /> },
          { path: "/demo", element: <DemoEntryPage /> },
        ],
      },
      {
        element: <ProtectedRoute />,
        children: [
          { path: "/settings", element: <SettingsPage /> },
          { path: "/editor", element: <EditorPage /> },
          { path: "/editor/:documentId", element: <EditorPage /> },
        ],
      },
      { path: "*", element: <NotFoundPage /> },
    ],
  },
]);
