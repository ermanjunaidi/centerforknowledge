import { BrowserRouter, Routes, Route } from "react-router"
import { AuthProvider } from "@/context/AuthContext"
import { I18nProvider } from "@/i18n/I18nProvider"
import { ThemeProvider } from "@/theme/ThemeProvider"
import ProtectedRoute from "@/components/ProtectedRoute"
import AdminLayout from "@/components/AdminLayout"
import LandingPage from "@/pages/LandingPage"
import PlaceholderPage from "@/pages/PlaceholderPage"
import ResearchPage from "@/pages/ResearchPage"
import ResearchArticlePage from "@/pages/ResearchArticlePage"
import LoginPage from "@/pages/LoginPage"
import RegisterPage from "@/pages/RegisterPage"
import AdminDashboard from "@/pages/AdminDashboard"
import AdminUsers from "@/pages/AdminUsers"
import AdminContent from "@/pages/AdminContent"
import AdminSettings from "@/pages/AdminSettings"
import InitiativesPage from "@/pages/InitiativesPage"
import NotFoundPage from "@/pages/NotFoundPage"

export default function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <I18nProvider>
          <AuthProvider>
            <Routes>
              {/* Public routes */}
              <Route path="/" element={<LandingPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />

              {/* Halaman navbar (placeholder kosong sementara) */}
              <Route path="/research" element={<ResearchPage />} />
              <Route path="/research/:slug" element={<ResearchArticlePage />} />
              <Route path="/initiatives" element={<InitiativesPage />} />
              <Route path="/initiatives/:slug" element={<InitiativesPage />} />
              <Route path="/data" element={<PlaceholderPage title="Data" />} />
              <Route path="/insights" element={<PlaceholderPage title="Insights" />} />
              <Route path="/our-approach" element={<PlaceholderPage title="Our Approach" />} />
              <Route path="/our-work" element={<PlaceholderPage title="Our Work" />} />

              {/* Admin routes (protected) */}
              <Route
                path="/admin"
                element={
                  <ProtectedRoute>
                    <AdminLayout />
                  </ProtectedRoute>
                }
              >
                <Route index element={<AdminDashboard />} />
                <Route path="users" element={<AdminUsers />} />
                <Route path="content" element={<AdminContent />} />
                <Route path="analytics" element={<AdminDashboard />} />
                <Route path="security" element={<AdminDashboard />} />
                <Route path="settings" element={<AdminSettings />} />
              </Route>

              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </AuthProvider>
        </I18nProvider>
      </ThemeProvider>
    </BrowserRouter>
  )
}
