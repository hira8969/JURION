import { Link } from "react-router-dom";

const PUBLIC_PAGES = {
  about: {
    eyebrow: "ABOUT JURION",
    title: "Intelligence Behind Every Legal Decision.",
    subtitle: "JURION is an Indian Legal Research and AI-powered Legal Intelligence Platform built for advocates, law students, law firms, and universities.",
    cards: [
      { title: "Our Mission", body: "Make Indian legal research faster, transparent, and strictly grounded in verifiable primary sources." },
      { title: "No Fabricated Authorities", body: "Our RAG architecture ensures AI responses cite only retrieved judgments and uploaded documents." },
      { title: "Unified Platform", body: "One central account, credit wallet, and research workspace across web, institutional portals, and mobile." },
    ],
  },
  "legal-research": {
    eyebrow: "LEGAL RESEARCH",
    title: "Indian Case Law Search",
    subtitle: "Search judgments by citation, case name, court, or legal issue through JURION's secure legal research service.",
    cards: [
      { title: "Direct Source Attribution", body: "Results include case citations and links to source materials when available." },
      { title: "Fragments & Metadata", body: "Inspect matching query fragments and document metadata without losing context." },
      { title: "Saved Research", body: "Bookmark judgments into folders with personal notes and tags." },
    ],
  },
  "jurion-ai": {
    eyebrow: "JURION AI ENGINE",
    title: "Source-Led Legal Intelligence",
    subtitle: "Natural-language legal research, judgment summaries, document analysis, and case comparison.",
    cards: [
      { title: "Retrieval-Augmented Generation", body: "Answers are synthesized from retrieved case law and your private uploaded documents." },
      { title: "Visible Uncertainty", body: "When an authority cannot be verified in context, JURION AI explicitly discloses the gap." },
      { title: "Zero-Risk Credits", body: "Credits are reserved before execution and released automatically if an operation fails." },
    ],
  },
  features: {
    eyebrow: "PLATFORM CAPABILITIES",
    title: "Everything Legal Research Needs",
    subtitle: "Six core modules engineered for daily legal practice, academic research, and enterprise compliance.",
    cards: [
      { title: "Case Law Search", body: "Fast pagination, fragments, and original document retrieval." },
      { title: "Judgment & Document Analysis", body: "Extract ratio decidendi, legal issues, clauses, and risks." },
      { title: "Case Comparison & Citations", body: "Compare precedents side by side and trace cited authorities." },
    ],
  },
  advocates: {
    eyebrow: "FOR ADVOCATES",
    title: "Built for Chambers & Litigators",
    subtitle: "Prepare briefs, verify precedents, and analyse case records with transparent pay-as-you-go credits.",
    cards: [
      { title: "Rapid Precedent Checks", body: "Find supporting and distinguishing authorities before court appearances." },
      { title: "Private Document Intelligence", body: "Upload petitions, contracts, or orders into a confidential research workflow." },
    ],
  },
  "law-students": {
    eyebrow: "FOR LAW STUDENTS",
    title: "Moot Courts & Academic Research",
    subtitle: "Affordable Mini and Starter credit packs designed for students preparing memorials and research papers.",
    cards: [
      { title: "Start from ₹99", body: "No mandatory monthly subscription—top up credits only during moot or exam seasons." },
      { title: "Citation Discovery", body: "Trace constitutional benches and statutory interpretations cleanly." },
    ],
  },
  "law-firms": {
    eyebrow: "JURION TEAMS",
    title: "Law Firm Collaboration",
    subtitle: "Shared institutional credit wallet, partner-level allocation controls, and GST-compliant invoicing.",
    cards: [
      { title: "Shared Wallet", body: "Centralized top-ups with per-associate credit limits." },
      { title: "Practice Group Departments", body: "Organise Litigation, Corporate, and Tax teams with usage analytics." },
    ],
  },
  universities: {
    eyebrow: "JURION CAMPUS",
    title: "Universities & Law Colleges",
    subtitle: "Equip faculty and students with institutional access, department budgets, and usage reporting.",
    cards: [
      { title: "Faculty & Student Roles", body: "Separate permissions and credit allocations across cohorts." },
      { title: "Campus Onboarding", body: "Invite students via institutional email domains." },
    ],
  },
  "institutional-solutions": {
    eyebrow: "INSTITUTIONAL PORTAL",
    title: "JURION TEAMS, CAMPUS & ENTERPRISE",
    subtitle: "Strict tenant isolation, department management, shared wallets, and custom quotations.",
    cards: [
      { title: "JURION TEAMS", body: "Tailored for law firms and chambers." },
      { title: "JURION CAMPUS", body: "Tailored for law schools and universities." },
      { title: "JURION ENTERPRISE", body: "Tailored for corporate in-house legal departments." },
    ],
  },
  contact: {
    eyebrow: "CONTACT US",
    title: "Get in Touch with JURION",
    subtitle: "Reach our team for support, institutional onboarding, or commercial API enquiries at support@jurion.in.",
    cards: [
      { title: "Institutional Sales", body: "Use our Demo Enquiry form for custom team or campus quotations." },
      { title: "User Support", body: "Signed-in users can raise tracked support tickets directly from the workspace." },
    ],
  },
  blog: {
    eyebrow: "JURION INSIGHTS",
    title: "LegalTech & Research Blog",
    subtitle: "Updates on Indian legal research workflows, source-grounded AI, and platform releases.",
    cards: [
      { title: "Why Source-Grounded AI Matters in Law", body: "How retrieval-augmented generation prevents fabricated citations in legal research." },
      { title: "Understanding Credit Reservations", body: "Why JURION reserves credits before AI execution and refunds on failure." },
    ],
  },
  "help-centre": {
    eyebrow: "HELP CENTRE",
    title: "Guides & Documentation",
    subtitle: "Learn how to search judgments, manage your credit wallet, and configure institutional teams.",
    cards: [
      { title: "Getting Started", body: "Register an account, verify your email, and explore the Research Workspace." },
      { title: "Billing & Invoices", body: "Download GST invoices directly from the Transactions & Wallet section." },
    ],
  },
  faq: {
    eyebrow: "FREQUENTLY ASKED QUESTIONS",
    title: "Common Questions",
    subtitle: "Clear answers on credits, legal research, AI verification, and institutional billing.",
    cards: [
      { title: "Do unused credits expire?", body: "Standard credit packs remain valid for 365 days from purchase." },
      { title: "Are failed operations charged?", body: "Never. Reserved credits are automatically released if an operation fails." },
    ],
  },
  "privacy-policy": {
    eyebrow: "PRIVACY POLICY",
    title: "Data Protection & Confidentiality",
    subtitle: "Uploaded legal documents and research histories are treated as strictly confidential and tenant-isolated.",
    cards: [
      { title: "Data Minimisation", body: "We do not store payment card details and never sell user research data." },
      { title: "Account Deletion", body: "Users may request full account deletion from Profile & Settings at any time." },
    ],
  },
  terms: {
    eyebrow: "TERMS & CONDITIONS",
    title: "Platform Terms of Service",
    subtitle: "Governs the use of JURION web, institutional, and mobile services.",
    cards: [
      { title: "Permitted Use", body: "Users must comply with applicable source licensing terms and avoid unauthorized automated collection." },
      { title: "Credit Billing", body: "Credits are non-transferable between unrelated personal accounts." },
    ],
  },
  "refund-policy": {
    eyebrow: "REFUND POLICY",
    title: "Credits & Payment Refunds",
    subtitle: "Transparent refund handling for duplicate charges, failed settlements, and eligible unused packs.",
    cards: [
      { title: "Failed Operations", body: "Reserved credits are released immediately on error without requiring a refund ticket." },
      { title: "Payment Refunds", body: "Verified payment refund requests can be submitted from your Transactions page." },
    ],
  },
  "legal-disclaimer": {
    eyebrow: "LEGAL DISCLAIMER",
    title: "Not Professional Legal Advice",
    subtitle: "JURION provides legal research and AI-assisted document analysis tools for informational support only.",
    cards: [
      { title: "Independent Verification Required", body: "Always verify citations, statutory amendments, and holdings against official gazettes and court records." },
    ],
  },
};

export function PublicInfoPage({ pageKey }) {
  const page = PUBLIC_PAGES[pageKey] || PUBLIC_PAGES.about;

  return (
    <div className="public-page-container">
      <div className="public-page-hero">
        <span className="eyebrow">{page.eyebrow}</span>
        <h1>{page.title}</h1>
        <p>{page.subtitle}</p>
        <div style={{ display: "flex", gap: "12px", marginTop: "20px" }}>
          <Link to="/register" className="button button-primary">Get Started</Link>
          <Link to="/book-demo" className="button button-outline">Book a Demo</Link>
        </div>
      </div>
      <div className="public-content-grid">
        {page.cards.map((card) => (
          <article className="public-card" key={card.title}>
            <h3>{card.title}</h3>
            <p className="text-muted" style={{ fontSize: "13px", lineHeight: 1.7 }}>{card.body}</p>
          </article>
        ))}
      </div>
    </div>
  );
}

