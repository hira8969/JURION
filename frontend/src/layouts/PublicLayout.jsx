import { useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { Header } from "../components/common/Header";
import { Footer } from "../components/common/Footer";

const ROUTE_SEO = {
  "/": {
    title: "JURION — Indian Legal Research, Case Law Search & Legal AI Platform",
    description:
      "Search Supreme Court & High Court judgments, analyse legal documents, compare cases, and run source-grounded Indian legal AI research in one workspace.",
  },
  "/legal-research": {
    title: "Indian Case Law Search & Judgment Research | JURION",
    description:
      "Search Indian Supreme Court and High Court judgments by citation, statute, or legal issue with source-grounded research tools.",
  },
  "/jurion-ai": {
    title: "JURION AI — Source-Grounded Indian Legal AI Assistant",
    description:
      "Ask complex Indian legal questions, analyse judgments, and generate source-backed legal research with zero fabricated citations.",
  },
  "/features": {
    title: "Features — Legal Search, Document Analysis & Case Comparison | JURION",
    description:
      "Explore JURION features: Indian case law search, AI judgment analysis, document intelligence, citation research, and case comparison.",
  },
  "/pricing": {
    title: "Pricing & Credit Packs | JURION LegalTech India",
    description:
      "Transparent pay-as-you-go credit packs and institutional plans for advocates, law students, law firms, and universities in India.",
  },
  "/advocates": {
    title: "JURION for Advocates & Litigation Lawyers in India",
    description:
      "Accelerate brief preparation, precedent search, judgment analysis, and case comparison for Indian court practice.",
  },
  "/law-students": {
    title: "JURION for Law Students & Moot Court Research",
    description:
      "Research landmark Indian cases, constitutional provisions, and statutory authorities faster for moot courts and legal studies.",
  },
  "/law-firms": {
    title: "JURION for Law Firms — Shared Legal Intelligence Workspace",
    description:
      "Equip your legal team with shared credit wallets, department permissions, and confidential Indian legal research.",
  },
  "/universities": {
    title: "JURION for Law Universities & Academic Institutions",
    description:
      "Campus-wide Indian legal research and AI workspace for law faculties, libraries, and students.",
  },
  "/institutional-solutions": {
    title: "Institutional LegalTech Solutions | JURION",
    description:
      "Enterprise legal research, team management, and usage analytics for Indian law firms and universities.",
  },
  "/about": {
    title: "About JURION — Indian Legal Intelligence Platform",
    description:
      "Learn how JURION is modernizing Indian legal research with source-grounded AI and verifiable case law tools.",
  },
  "/book-demo": {
    title: "Book a Demo | JURION Institutional & Enterprise",
    description:
      "Schedule a personalized walkthrough of JURION for your law firm, chambers, or university.",
  },
  "/faq": {
    title: "Frequently Asked Questions | JURION",
    description:
      "Answers to common questions about JURION legal search, AI accuracy, credits, and institutional plans.",
  },
  "/blog": {
    title: "LegalTech Insights & Research Guides | JURION Blog",
    description:
      "Articles and guides on Indian legal research, AI in law, constitutional precedents, and litigation workflows.",
  },
};

function updateMeta(selector, attr, value) {
  const el = document.querySelector(selector);
  if (el && value) el.setAttribute(attr, value);
}

export function PublicLayout() {
  const { pathname } = useLocation();

  useEffect(() => {
    const seo = ROUTE_SEO[pathname] || {
      title: `${pathname.replace("/", "").replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()) || "JURION"} | JURION`,
      description: ROUTE_SEO["/"].description,
    };
    const canonicalUrl = `https://www.jurion.in${pathname === "/" ? "/" : pathname}`;
    document.title = seo.title;
    updateMeta('meta[name="description"]', "content", seo.description);
    updateMeta('link[rel="canonical"]', "href", canonicalUrl);
    updateMeta('meta[property="og:title"]', "content", seo.title);
    updateMeta('meta[property="og:description"]', "content", seo.description);
    updateMeta('meta[property="og:url"]', "content", canonicalUrl);
    updateMeta('meta[name="twitter:title"]', "content", seo.title);
    updateMeta('meta[name="twitter:description"]', "content", seo.description);
  }, [pathname]);

  return (
    <>
      <Header />
      <main>
        <Outlet />
      </main>
      <Footer />
    </>
  );
}

