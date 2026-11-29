import React from "react";
import ProfileCard from "./ProfileCard.jsx";
import { useLanguage } from "../context/LanguageContext.jsx";
import { useSiteContent } from "../context/SiteContentContext.jsx";

export default function PrincipalMessage() {
  const { t } = useLanguage();
  const { content } = useSiteContent();
  const message = content?.principalMessage?.trim() || [
    t("Welcome to Government Polytechnic, Ayodhya."),
    t("We aim to provide a supportive learning environment where students build strong technical foundations, professional confidence and a sense of responsibility to their communities."),
    t("Students are encouraged to learn with curiosity, work with dedication, and use their skills to make a positive difference."),
  ].join(" ");

  const configuredName = content?.principalName?.trim();
  const principalName = configuredName && configuredName !== "Principal"
    ? configuredName
    : "Dr. Preetam Verma";
  const configuredTitle = content?.principalTitle?.trim();
  const principalTitle = configuredTitle && configuredTitle !== "Government Polytechnic, Ayodhya"
    ? configuredTitle
    : "Principal";
  return (
    <section className="principal-section">
      <div className="shell principal-card">
        <div className="principal-profile">
          <ProfileCard initials={principalName.split(/\s+/).map((part) => part[0]).join("").slice(0, 2)} name={principalName} role={principalTitle} photoUrl={content?.principalPhotoUrl || "/principal.jpg"} fallbackPhotoUrl="/principal.jpg" compact showNote={false} />
        </div>
        <div className="principal-copy">
          <p className="eyebrow">{t("From the leadership")}</p>
          <h2>{t("A message from")}<br />{t("our Principal")}</h2>
          <div className="principal-rule" />
          <span className="quote-mark" aria-hidden="true">“</span>
          <blockquote>{message}</blockquote>
          <p className="principal-signature">
            <strong>{t(principalName)}</strong>
            <span>{t(principalTitle)}</span>
            <span>{t("Government Polytechnic, Ayodhya")}</span>
          </p>
        </div>
      </div>
    </section>
  );
}
