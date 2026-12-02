import { Navigate, Route, Routes } from "react-router-dom";
import { PublicLayout } from "../layouts/PublicLayout";
import { UserLayout } from "../layouts/UserLayout";
import { InstitutionLayout } from "../layouts/InstitutionLayout";
import { AdminLayout } from "../layouts/AdminLayout";
import { ProtectedRoute } from "../components/common/ProtectedRoute";
import { ADMIN_ROLES, ROLES } from "../constants/roles";

import { HomePage } from "../pages/public/HomePage";
import { PricingPage } from "../pages/public/PricingPage";
import { BookDemoPage } from "../pages/public/BookDemoPage";
import { PublicInfoPage } from "../pages/public/PublicInfoPage";

import { LoginPage } from "../pages/authentication/LoginPage";
import { RegisterPage } from "../pages/authentication/RegisterPage";
import { ForgotPasswordPage, ResetPasswordPage, VerifyEmailPage } from "../pages/authentication/RecoveryPages";

import { DashboardOverviewPage } from "../pages/user/DashboardOverviewPage";
import { LegalSearchPage, JudgmentViewerPage, CaseRecordPage } from "../pages/user/LegalSearchPage";
import { JurionAiPage } from "../pages/user/JurionAiPage";
import { AIWorkspacePage } from "../pages/user/AIWorkspacePage";
import { DocumentAnalysisPage } from "../pages/user/DocumentAnalysisPage";
import { CaseComparisonPage } from "../pages/user/CaseComparisonPage";
import { SavedJudgmentsPage, ResearchHistoryPage } from "../pages/user/SavedAndHistoryPages";
import { CreditWalletPage } from "../pages/user/CreditWalletPage";
import { TransactionsPage } from "../pages/user/TransactionsPage";
import { ProfileSettingsPage, SupportPage } from "../pages/user/ProfileAndSupportPages";
import { ClientManagementPage } from "../pages/user/ClientManagementPage";
import { AssignmentsPage } from "../pages/user/AssignmentsPage";

import {
  InstitutionDashboardPage,
  InstitutionMembersPage,
  InstitutionDepartmentsPage,
  InstitutionAnalyticsPage,
} from "../pages/institution/InstitutionPages";

import {
  AdminDashboardPage,
  AdminUsersPage,
  AdminPackagesAndTariffsPage,
  AdminSimpleTablePage,
} from "../pages/admin/AdminPages";

export function AppRoutes() {
  return (
    <Routes>
      {/* Public Website */}
      <Route element={<PublicLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/pricing" element={<PricingPage />} />
        <Route path="/book-demo" element={<BookDemoPage />} />
        <Route path="/about" element={<PublicInfoPage pageKey="about" />} />
        <Route path="/legal-research" element={<PublicInfoPage pageKey="legal-research" />} />
        <Route path="/jurion-ai" element={<PublicInfoPage pageKey="jurion-ai" />} />
        <Route path="/features" element={<PublicInfoPage pageKey="features" />} />
        <Route path="/advocates" element={<PublicInfoPage pageKey="advocates" />} />
        <Route path="/law-students" element={<PublicInfoPage pageKey="law-students" />} />
        <Route path="/law-firms" element={<PublicInfoPage pageKey="law-firms" />} />
        <Route path="/universities" element={<PublicInfoPage pageKey="universities" />} />
        <Route path="/institutional-solutions" element={<PublicInfoPage pageKey="institutional-solutions" />} />
        <Route path="/contact" element={<PublicInfoPage pageKey="contact" />} />
        <Route path="/blog" element={<PublicInfoPage pageKey="blog" />} />
        <Route path="/help-centre" element={<PublicInfoPage pageKey="help-centre" />} />
        <Route path="/faq" element={<PublicInfoPage pageKey="faq" />} />
        <Route path="/privacy-policy" element={<PublicInfoPage pageKey="privacy-policy" />} />
        <Route path="/terms" element={<PublicInfoPage pageKey="terms" />} />
        <Route path="/refund-policy" element={<PublicInfoPage pageKey="refund-policy" />} />
        <Route path="/legal-disclaimer" element={<PublicInfoPage pageKey="legal-disclaimer" />} />
      </Route>

      {/* Authentication */}
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />
      <Route path="/verify-email" element={<VerifyEmailPage />} />

      {/* User Application */}
      <Route
        path="/app"
        element={
          <ProtectedRoute>
            <UserLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<DashboardOverviewPage />} />
        <Route path="clients" element={<ProtectedRoute allowedRoles={[ROLES.ADVOCATE]}><ClientManagementPage /></ProtectedRoute>} />
        <Route path="assignments" element={<ProtectedRoute allowedRoles={[ROLES.ADVOCATE, ROLES.LAW_STUDENT]}><AssignmentsPage /></ProtectedRoute>} />
        <Route path="search" element={<LegalSearchPage />} />
        <Route path="judgment/:id" element={<JudgmentViewerPage />} />
        <Route path="case/:id" element={<CaseRecordPage />} />
        <Route path="ai" element={<JurionAiPage mode="ask" />} />
        <Route path="judgment-analysis" element={<JurionAiPage mode="judgment_analysis" />} />
        <Route path="document-analysis" element={<DocumentAnalysisPage />} />
        <Route path="case-comparison" element={<CaseComparisonPage />} />
        <Route path="citation-research" element={<JurionAiPage mode="citation_research" />} />
        <Route path="saved" element={<SavedJudgmentsPage />} />
        <Route path="workspace" element={<AIWorkspacePage />} />
        <Route path="history" element={<ResearchHistoryPage />} />
        <Route path="wallet" element={<CreditWalletPage />} />
        <Route path="transactions" element={<TransactionsPage />} />
        <Route path="profile" element={<ProfileSettingsPage />} />
        <Route path="support" element={<SupportPage />} />
      </Route>

      {/* Institutional Portal */}
      <Route
        path="/institution"
        element={
          <ProtectedRoute>
            <InstitutionLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<InstitutionDashboardPage />} />
        <Route path="members" element={<InstitutionMembersPage />} />
        <Route path="departments" element={<InstitutionDepartmentsPage />} />
        <Route path="wallet" element={<CreditWalletPage />} />
        <Route path="analytics" element={<InstitutionAnalyticsPage />} />
        <Route path="invoices" element={<TransactionsPage />} />
      </Route>

      {/* Super Admin Panel */}
      <Route
        path="/admin"
        element={
          <ProtectedRoute allowedRoles={ADMIN_ROLES}>
            <AdminLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<AdminDashboardPage />} />
        <Route path="users" element={<AdminUsersPage />} />
        <Route path="institutions" element={<AdminSimpleTablePage section="institutions" />} />
        <Route path="packages" element={<AdminPackagesAndTariffsPage view="packages" />} />
        <Route path="tariffs" element={<AdminPackagesAndTariffsPage view="tariffs" />} />
        <Route path="transactions" element={<AdminSimpleTablePage section="transactions" />} />
        <Route path="payments" element={<AdminSimpleTablePage section="payments" />} />
        <Route path="monitoring" element={<AdminSimpleTablePage section="monitoring" />} />
        <Route path="coupons" element={<AdminSimpleTablePage section="coupons" />} />
        <Route path="tickets" element={<SupportPage />} />
        <Route path="audit-logs" element={<AdminSimpleTablePage section="audit-logs" />} />
        <Route path="settings" element={<AdminSimpleTablePage section="settings" />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

