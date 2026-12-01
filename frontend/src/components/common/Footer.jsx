import { Link } from "react-router-dom";
import { Brand } from "./Brand";

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="footer-main">
        <div className="footer-brand">
          <Brand inverse />
          <p>Intelligence behind every legal decision.</p>
        </div>
        <div className="footer-column">
          <h3>Platform</h3>
          <Link to="/legal-research">Legal research</Link>
          <Link to="/jurion-ai">JURION AI</Link>
          <Link to="/features">Features</Link>
          <Link to="/pricing">Pricing</Link>
        </div>
        <div className="footer-column">
          <h3>Solutions</h3>
          <Link to="/advocates">For advocates</Link>
          <Link to="/law-students">For law students</Link>
          <Link to="/law-firms">For law firms</Link>
          <Link to="/universities">For universities</Link>
          <Link to="/institutional-solutions">Institutional solutions</Link>
        </div>
        <div className="footer-column">
          <h3>Resources</h3>
          <Link to="/about">About JURION</Link>
          <Link to="/book-demo">Book a demo</Link>
          <Link to="/contact">Contact</Link>
          <Link to="/blog">Blog</Link>
          <Link to="/help-centre">Help Centre</Link>
          <Link to="/faq">FAQ</Link>
        </div>
        <div className="footer-column">
          <h3>Legal &amp; Compliance</h3>
          <Link to="/privacy-policy">Privacy Policy</Link>
          <Link to="/terms">Terms &amp; Conditions</Link>
          <Link to="/refund-policy">Refund Policy</Link>
          <Link to="/legal-disclaimer">Legal Disclaimer</Link>
        </div>
      </div>
      <div className="footer-bottom">
        <span>© {new Date().getFullYear()} JURION. All rights reserved.</span>
        <span>Legal research support — not a substitute for professional legal advice.</span>
      </div>
    </footer>
  );
}

