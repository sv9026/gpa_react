import React, { useEffect, useState } from "react";
import { apiRequest } from "../api/client.js";
import { useLanguage } from "../context/LanguageContext.jsx";

export default function ContactForm() {
  const { t } = useLanguage();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    apiRequest("/public-contact/principal", { signal: controller.signal })
      .then((contact) => setEmail(contact.email || ""))
      .catch((requestError) => {
        if (requestError.name !== "AbortError") setLoadError(true);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, []);

  return (
    <section className="contact-form">
      <h2>{t("Write to the institute")}</h2>
      <p>{t("This website does not accept messages through an online form. Use the public email address shown below, or check official notices for current contact details.")}</p>
      {email && <a href={`mailto:${email}`}>{email}</a>}
      {!loading && loadError && <p role="alert">{t("Contact details could not be loaded. Please try again later.")}</p>}
      {!loading && !loadError && !email && <p role="status">{t("No public email address is currently available. Check official institute notices for contact details.")}</p>}
    </section>
  );
}
