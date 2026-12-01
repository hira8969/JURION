import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { defaultPackages, formatRupees } from "../../config/pricingConfig";
import { publicService } from "../../services/publicService";

export function PricingPage() {
  const [packages, setPackages] = useState(defaultPackages);
  const [tariffs, setTariffs] = useState([]);

  useEffect(() => {
    publicService.getPricing().then((data) => {
      if (data?.packages?.length) setPackages(data.packages);
      if (data?.tariffs?.length) setTariffs(data.tariffs);
    }).catch(() => {});
  }, []);

  return (
    <div className="public-page-container">
      <div className="public-page-hero">
        <span className="eyebrow">TRANSPARENT PAY-AS-YOU-GO CREDITS</span>
        <h1>Pricing &amp; Credit Tariffs</h1>
        <p>Purchase prepaid credits when needed. Every operation displays its estimated credit charge before execution.</p>
      </div>
      <div className="package-grid" style={{ marginBottom: "48px" }}>
        {packages.map((item) => (
          <article className={`package-card${item.popular ? " package-popular" : ""}`} key={item.code || item.name}>
            {item.popular && <span className="popular-tag">POPULAR</span>}
            <span className="package-name">{item.name}</span>
            <strong className="package-price">{formatRupees(item.pricePaise)}</strong>
            <span className="package-credits">{Number(item.credits).toLocaleString("en-IN")} credits</span>
            <span className="package-divider" />
            <Link to="/app/wallet" className="login-link">Purchase in Wallet →</Link>
          </article>
        ))}
      </div>
      {tariffs.length > 0 && (
        <div className="panel">
          <h2>Operation Credit Tariffs</h2>
          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Operation</th>
                  <th>Credits</th>
                </tr>
              </thead>
              <tbody>
                {tariffs.map((t) => (
                  <tr key={t.operation}>
                    <td>{t.label}</td>
                    <td><strong>{t.credits} credits</strong></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

