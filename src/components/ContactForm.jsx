import React, { useEffect, useState } from "react";
import { apiRequest } from "../api/client.js";
import { useLanguage } from "../context/LanguageContext.jsx";
import { siteConfig } from "../data/siteConfig.js";

export default function ContactForm() {
  const { t } = useLanguage();
  const [email, setEmail] = useState(siteConfig.principalEmail);

  useEffect(() => {
    const controller = new AbortController();
    apiRequest("/public-contact/principal", { signal: controller.signal })
      .then((contact) => {
        if (contact.email) setEmail(contact.email);
      })
      .catch((requestError) => {
        if (requestError.name !== "AbortError") {
          console.warn("Principal email unavailable; using the built-in public contact.", requestError);
        }
      });
    return () => controller.abort();
  }, []);

  return (
    <section className="contact-form">
      <h2>{t("Write to the institute")}</h2>
      <p>{t("This website does not accept messages through an online form. Use the public email address shown below, or check official notices for current contact details.")}</p>
      {email && <a href={`mailto:${email}`}>{email}</a>}
    </section>
  );
}
