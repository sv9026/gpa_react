import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import "./styles.css";
import { LanguageProvider } from "./context/LanguageContext.jsx";
import { SiteContentProvider } from "./context/SiteContentContext.jsx";

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <LanguageProvider>
      <SiteContentProvider>
        <App />
      </SiteContentProvider>
    </LanguageProvider>
  </React.StrictMode>,
);
