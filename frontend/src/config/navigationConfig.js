import { ROLES } from "../constants/roles";

export const publicNavLinks = [
  { label: "Legal Research", to: "/legal-research" },
  { label: "JURION AI", to: "/jurion-ai" },
  { label: "Solutions", to: "/institutional-solutions" },
  { label: "Pricing", to: "/pricing" },
  { label: "About", to: "/about" },
];

export const userNavLinks = [
  { label: "Overview", to: "/app", icon: "document" },
  { label: "Clients & Matters", to: "/app/clients", icon: "building", roles: [ROLES.ADVOCATE] },
  { label: "Assignments", to: "/app/assignments", icon: "document", roles: [ROLES.ADVOCATE, ROLES.LAW_STUDENT] },
  { label: "AI Workspace", to: "/app/workspace", icon: "spark" },
  { label: "Document Analysis", to: "/app/document-analysis", icon: "document" },
  { label: "Case Comparison", to: "/app/case-comparison", icon: "scales" },
  { label: "Citation Research", to: "/app/citation-research", icon: "link" },
  { label: "Saved Judgments", to: "/app/saved", icon: "book" },
  { label: "History", to: "/app/history", icon: "document" },
  { label: "Credit Wallet", to: "/app/wallet", icon: "document" },
  { label: "Transactions", to: "/app/transactions", icon: "document" },
  { label: "Support", to: "/app/support", icon: "document" },
  { label: "Profile & Settings", to: "/app/profile", icon: "document" },
];

export const institutionNavLinks = [
  { label: "Organization Overview", to: "/institution", icon: "building" },
  { label: "Members & Invitations", to: "/institution/members", icon: "document" },
  { label: "Departments & Roles", to: "/institution/departments", icon: "document" },
  { label: "Shared Wallet & Top-ups", to: "/institution/wallet", icon: "document" },
  { label: "Usage Analytics", to: "/institution/analytics", icon: "document" },
  { label: "Invoices", to: "/institution/invoices", icon: "document" },
];

export const adminNavLinks = [
  { label: "Dashboard", to: "/admin", icon: "document" },
  { label: "Users", to: "/admin/users", icon: "document" },
  { label: "Institutions", to: "/admin/institutions", icon: "building" },
  { label: "Credit Packages", to: "/admin/packages", icon: "document" },
  { label: "Credit Tariffs", to: "/admin/tariffs", icon: "document" },
  { label: "Transactions", to: "/admin/transactions", icon: "document" },
  { label: "Payments & Refunds", to: "/admin/payments", icon: "document" },
  { label: "API & AI Monitoring", to: "/admin/monitoring", icon: "spark" },
  { label: "Coupons & Enquiries", to: "/admin/coupons", icon: "document" },
  { label: "Support Tickets", to: "/admin/tickets", icon: "document" },
  { label: "Audit Logs", to: "/admin/audit-logs", icon: "document" },
  { label: "System Settings", to: "/admin/settings", icon: "document" },
];

