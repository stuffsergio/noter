/* eslint-disable react-refresh/only-export-components */
import { lazy } from "react";
import { createBrowserRouter, Navigate } from "react-router-dom";
import { GuestRoute, ProtectedRoute, Root } from "@/components/layout/RouteGuards";

const LandingPage = lazy(() => import("@/pages/LandingPage"));
const DocsPage = lazy(() => import("@/pages/DocsPage"));
const PrivacyPage = lazy(() => import("@/pages/PrivacyPage"));
const TermsPage = lazy(() => import("@/pages/TermsPage"));
const LoginPage = lazy(() => import("@/pages/LoginPage"));
const RegisterPage = lazy(() => import("@/pages/RegisterPage"));
const SettingsPage = lazy(() => import("@/pages/SettingsPage"));
const EditorPage = lazy(() => import("@/pages/EditorPage"));
const InvitePage = lazy(() => import("@/pages/InvitePage"));
const NotFoundPage = lazy(() => import("@/pages/NotFoundPage"));

export const router = createBrowserRouter([
  {
    element: <Root />,
    children: [
      { path: "/", element: <LandingPage /> },
      { path: "/docs", element: <Navigate to="/docs/introduccion" replace /> },
      { path: "/docs/:slug", element: <DocsPage /> },
      { path: "/privacidad", element: <PrivacyPage /> },
      { path: "/terminos", element: <TermsPage /> },
      { path: "/demo", element: <Navigate to="/entrar" replace /> },
      {
        element: <GuestRoute />,
        children: [
          { path: "/login", element: <LoginPage /> },
          { path: "/registro", element: <RegisterPage /> },
        ],
      },
      {
        element: <ProtectedRoute />,
        children: [
          { path: "/entrar", element: <Navigate to="/editor" replace /> },
          { path: "/settings", element: <SettingsPage /> },
          { path: "/editor", element: <EditorPage /> },
          { path: "/editor/:documentId", element: <EditorPage /> },
          { path: "/i/:token", element: <InvitePage /> },
        ],
      },
      { path: "*", element: <NotFoundPage /> },
    ],
  },
]);
