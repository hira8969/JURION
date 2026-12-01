import { Link } from "react-router-dom";

export function Brand({ inverse = false, to = "/" }) {
  return (
    <Link className={`brand${inverse ? " brand-inverse" : ""}`} to={to} aria-label="JURION home">
      <span className="brand-logo-frame" aria-hidden="true">
        <img
          className={`brand-logo${inverse ? " brand-logo-inverse" : ""}`}
          src={inverse ? "/logo-inverse.png" : "/logo.PNG"}
          alt="JURION"
        />
      </span>
    </Link>
  );
}

