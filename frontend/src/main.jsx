import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./styles/variables.css";
import "./styles/typography.css";
import "./styles/global.css";
import "./styles/components/public.css";
import "./styles/components/workspace.css";
import "./styles/components/auth.css";
import "./styles/responsive.css";
import App from "./App";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <App />
  </StrictMode>
);

