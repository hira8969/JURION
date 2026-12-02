import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { SearchPanel } from "../../components/common/SearchPanel";
import { ArrowIcon } from "../../components/common/ArrowIcon";
import { defaultPackages, formatRupees } from "../../config/pricingConfig";
import { publicService } from "../../services/publicService";
import { Icon } from "../../components/common/Icon";

const features = [
  { number: "01", title: "Indian case law", description: "Search judgments and court records from one legal research workspace.", icon: "scales" },
  { number: "02", title: "AI legal research", description: "Explore a source-grounded research assistant built for legal work.", icon: "spark" },
  { number: "03", title: "Judgment analysis", description: "Get to the issues, reasoning and relevant passages more efficiently.", icon: "book" },
  { number: "04", title: "Document intelligence", description: "Bring your own documents into a private, structured research workflow.", icon: "document" },
  { number: "05", title: "Citation research", description: "Trace cited authorities and discover connected legal material.", icon: "link" },
  { number: "06", title: "Research workspace", description: "Keep your questions, reading and case notes together in one place.", icon: "building" },
];

export function HomePage() {
  const [packages, setPackages] = useState(defaultPackages);
  const [legalSearchLive, setLegalSearchLive] = useState(false);

  useEffect(() => {
    publicService.getPricing().then((data) => {
      if (data?.packages?.length) setPackages(data.packages);
    }).catch(() => {});
    publicService.getHealth().then((data) => {
      setLegalSearchLive(Boolean(data?.integrations?.legalSearchAvailable));
    }).catch(() => {});
  }, []);

  return (
    <>
      <section className="hero-section">
        <div className="hero-grid">
          <div className="hero-copy">
            <span className="eyebrow">
              <span className="eyebrow-dot" /> A clearer way to work with Indian law
            </span>
            <h1>
              Legal Research.<br />Reimagined<span className="accent-dot">.</span>
            </h1>
            <p className="hero-description">
              Discover a smarter way to research Indian law. Search judgments,
              analyse legal documents and unlock AI-powered legal intelligence
              through one unified platform.
            </p>
            <div className="hero-actions">
              <Link className="button button-primary" to="/app/search">
                Start researching <ArrowIcon />
              </Link>
              <Link className="button button-outline" to="/book-demo">
                Book an institutional demo
              </Link>
            </div>
            <div className="hero-note">
              <span className="note-check">✓</span>
              Pay-as-you-go credits · Legal research tools · Institutional portals
            </div>
          </div>
          <figure className="hero-visual">
            <div className="hero-image-frame">
              <img
                className="court-photo"
                src="/supreme-court-india.png"
                alt="The Supreme Court of India building in New Delhi"
              />
              <span className="image-location-tag">NEW DELHI · INDIA</span>
            </div>
            <figcaption className="photo-attribution">
              Supreme Court of India · New Delhi
            </figcaption>
          </figure>
        </div>

        <section className="hero-search-section" id="research" aria-labelledby="case-search-heading">
          <div className="hero-search-heading">
            <span className="eyebrow">JURION CASE LAW SEARCH</span>
            <h2 id="case-search-heading">Find the law behind your next move.</h2>
            <p>Search judgments by citation, case name, legal issue or phrase.</p>
          </div>
          <div className="hero-search-box">
            <SearchPanel suggestions={["Article 21", "Constitutional validity", "Bail"]} />
            <div className="search-box-foot">
              <span>
                <span className={`status-dot${legalSearchLive ? "" : " status-dot-offline"}`} />
                {legalSearchLive
                  ? "A live case-law search source is configured."
                  : "Live case-law search is temporarily unavailable."}
              </span>
              <span>Results link to their original source when available.</span>
            </div>
          </div>
        </section>

        <div className="hero-bottom-line">
          <span>BUILT FOR THE PEOPLE WHO MOVE THE LAW FORWARD</span>
          <div>
            <span>Advocates</span><i />
            <span>Students</span><i />
            <span>Law firms</span><i />
            <span>Institutions</span>
          </div>
        </div>
      </section>

      <section className="feature-strip">
        <div className="section-heading">
          <span className="eyebrow">A complete research toolkit</span>
          <h2>Everything legal research needs.<br /><span>Nothing in the way.</span></h2>
          <p>Thoughtful tools for the questions that matter in your practice, studies and organisation.</p>
        </div>
        <div className="feature-grid">
          {features.map((feature) => (
            <article className="feature-card" key={feature.number}>
              <div className="feature-card-top">
                <span className="feature-icon"><Icon name={feature.icon} /></span>
                <span className="feature-number">{feature.number}</span>
              </div>
              <h3>{feature.title}</h3>
              <p>{feature.description}</p>
              <span className="feature-rule" />
            </article>
          ))}
        </div>
      </section>

      <section className="ai-section" id="ai">
        <div className="ai-copy">
          <span className="eyebrow eyebrow-light">JURION AI · SOURCE-LED BY DESIGN</span>
          <h2>Research with clarity.<br /><span>Verify with confidence.</span></h2>
          <p>
            Ask legal questions in natural language and work toward structured research
            grounded in verifiable legal sources. Answers show where they come from—and
            when they cannot be verified.
          </p>
          <Link className="button button-light" to="/app/ai">
            Explore the workspace <ArrowIcon />
          </Link>
          <div className="ai-assurance">
            <span>01</span> Source references where available
            <span>02</span> Uncertainty made visible
            <span>03</span> No invented authorities
          </div>
        </div>
        <div className="ai-preview">
          <div className="preview-topline">
            <div className="preview-brand"><span className="preview-mark">§</span> JURION <i>AI</i></div>
            <span className="preview-lock">PRIVATE WORKSPACE</span>
          </div>
          <div className="preview-message preview-user">
            What are the proportionality tests laid down under Article 21?
          </div>
          <div className="preview-answer">
            <div className="answer-icon">§</div>
            <div>
              <strong>Source-grounded legal research</strong>
              <p>
                Every JURION AI answer retrieves relevant passages first and cites
                only verified authorities present in the retrieved context.
              </p>
            </div>
          </div>
          <div className="preview-source">
            <span className="source-file">↗</span>
            <span><strong>Verified sources</strong><small>Sources are shown with each answer</small></span>
            <span className="source-chevron">→</span>
          </div>
          <div className="preview-input">
            <span>Ask a legal research question...</span>
            <span className="send-button">↑</span>
          </div>
          <div className="preview-disclaimer">AI research support. Verify authorities before relying on them.</div>
        </div>
      </section>

      <section className="pricing-section" id="pricing">
        <div className="pricing-intro">
          <span className="eyebrow">Transparent by design</span>
          <h2>Research on your terms.</h2>
          <p>
            Buy credits when you need them. No mandatory subscription for individuals.
            All packages and operation tariffs are configurable.
          </p>
          <div className="pricing-promise">
            <span className="promise-icon">₹</span>
            <span>
              <strong>Clear costs before you begin</strong>
              <small>See the estimated credit charge before a paid operation.</small>
            </span>
          </div>
        </div>
        <div className="package-grid">
          {packages.map((item) => (
            <article className={`package-card${item.popular ? " package-popular" : ""}`} key={item.code || item.name}>
              {item.popular && <span className="popular-tag">POPULAR</span>}
              <span className="package-name">{item.name}</span>
              <strong className="package-price">{formatRupees(item.pricePaise)}</strong>
              <span className="package-credits">{Number(item.credits).toLocaleString("en-IN")} credits</span>
              <span className="package-divider" />
              <span className="package-caption">One-time credit pack</span>
            </article>
          ))}
        </div>
        <p className="pricing-footnote">
          Credits are reserved before AI/research execution and automatically released on failure.
        </p>
      </section>

      <section className="institution-section" id="solutions">
        <div className="institution-icon" aria-hidden="true">⌂</div>
        <div className="institution-copy">
          <span className="eyebrow eyebrow-light">BUILT TO WORK AT EVERY SCALE</span>
          <h2>Bring your whole team<br />into the conversation.</h2>
          <p>Shared research tools for law firms, campuses and in-house legal teams—with custom plans shaped around your organisation.</p>
        </div>
        <div className="institution-products">
          <div><span>01</span><strong>JURION TEAMS</strong><small>Law firms</small></div>
          <div><span>02</span><strong>JURION CAMPUS</strong><small>Universities &amp; law colleges</small></div>
          <div><span>03</span><strong>JURION ENTERPRISE</strong><small>Corporate legal departments</small></div>
          <Link className="button button-light" to="/book-demo">
            Book a demo <ArrowIcon />
          </Link>
        </div>
      </section>

      <section className="faq-section" id="faq">
        <div className="faq-heading">
          <span className="eyebrow">A few things worth knowing</span>
          <h2>Questions, answered.</h2>
        </div>
        <div className="faq-list">
          <details>
            <summary>Do I need a subscription to use JURION?<span>+</span></summary>
            <p>No. Individual access is designed around prepaid credits. Institutional plans are customised after a product demonstration.</p>
          </details>
          <details>
            <summary>Where do legal search results come from?<span>+</span></summary>
            <p>JURION connects legal search to its configured case-law service, with citations and source links when available.</p>
          </details>
          <details>
            <summary>Can I rely on AI-generated legal answers?<span>+</span></summary>
            <p>AI is a research aid, not legal advice. Verify every authority and provision against its source before relying on it.</p>
          </details>
        </div>
      </section>

      <section className="closing-cta" id="about">
        <div>
          <span className="eyebrow eyebrow-light">JURION · INTELLIGENCE BEHIND EVERY LEGAL DECISION</span>
          <h2>Make room for better research.</h2>
        </div>
        <Link className="button button-light" to="/register">
          Create Free Account <ArrowIcon />
        </Link>
      </section>
    </>
  );
}

