import React, { useEffect, useState } from "react";
import { apiRequest } from "../api/client.js";
import { useLanguage } from "../context/LanguageContext.jsx";

const FALLBACK_EMAIL = "tpogpfaizabad@gmail.com";
const OFFICE_PHONE = "05278-296080";

export default function TpoContactCard() {
  const { t } = useLanguage();
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    apiRequest("/public-contact/tpo", { signal: controller.signal })
      .then(setContacts)
      .catch((requestError) => {
        if (requestError.name !== "AbortError") {
          setLoadError(true);
          console.warn("Public TPO contact details could not be loaded.", requestError);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, []);

  const hasBackendContacts = contacts.length > 0;
  const phoneLink = OFFICE_PHONE.replace(/[^\d+]/g, "");

  return (
    <section className="tpo-contact-panel" aria-label={t("Training and Placement Officer contact details")}>
      <div className="tpo-contact-heading">
        <div>
          <p className="eyebrow">{t("TPO DESK")}</p>
          <h2>{t("Contact the Training & Placement Officer")}</h2>
        </div>
        <span className="tpo-contact-mark" aria-hidden="true">TPO</span>
      </div>
      <p className="tpo-contact-intro">
        {t("Reach the Training and Placement Cell for career guidance, internship and recruitment enquiries.")}
      </p>
      <div className="tpo-contact-details">
        {hasBackendContacts ? contacts.map((contact) => (
          <article className="tpo-contact-person" key={contact.email}>
            <span>{t("Training and Placement Officer")}</span>
            <strong>{contact.name}</strong>
            <a href={`mailto:${contact.email}`}>{contact.email}</a>
          </article>
        )) : (
          <article className="tpo-contact-person">
            <span>{t("Training and Placement Officer")}</span>
            <a href={`mailto:${FALLBACK_EMAIL}`}>{FALLBACK_EMAIL}</a>
          </article>
        )}
        <article className="tpo-contact-person tpo-contact-phone">
          <span>{t("Office phone")}</span>
          <a href={`tel:${phoneLink}`}>{OFFICE_PHONE}</a>
        </article>
      </div>
      {!loading && loadError && (
        <p className="tpo-contact-note is-error" role="alert">
          {t("The TPO contact directory could not be reached. The fallback email and office phone are shown.")}
        </p>
      )}
      {!loading && !loadError && !hasBackendContacts && (
        <p className="tpo-contact-note" role="status">
          {t("No active TPO account is listed yet. Use the fallback email above.")}
        </p>
      )}
    </section>
  );
}
