import React, { useEffect, useState } from "react";
import { apiRequest } from "../api/client.js";
import { useLanguage } from "../context/LanguageContext.jsx";

function ContactDetails({ person }) {
  return (
    <div className="hostel-contact">
      {person.phone && <p><a href={`tel:${person.phone.replace(/[^\d+]/g, "")}`}>{person.phone}</a></p>}
      {person.email && <p><a href={`mailto:${person.email}`}>{person.email}</a></p>}
    </div>
  );
}

export default function HostelPublicSection({ showHeading = true }) {
  const { t } = useLanguage();
  const [hostels, setHostels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    apiRequest("/hostels", { signal: controller.signal })
      .then(setHostels)
      .catch((requestError) => {
        if (requestError.name !== "AbortError") {
          setError(requestError.message || "Hostel information could not be loaded.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, []);

  return (
    <section className="hostel-public-section">
      {showHeading && (
        <div className="hostel-section-heading">
          <p className="eyebrow">{t("STUDENT RESIDENCE")}</p>
          <h2>{t("Hostel")}</h2>
        </div>
      )}
      {loading && <p role="status">{t("Loading hostel information…")}</p>}
      {error && <p className="api-error" role="alert">{t(error)}</p>}
      {!loading && !error && hostels.length === 0 && <p className="empty-state">{t("Hostel information is not currently available.")}</p>}
      {hostels.map((hostel) => (
        <article className="hostel-profile" key={hostel.id}>
          <h3>{hostel.name}</h3>
          <p className="hostel-capacity"><strong>{t("Capacity")}</strong><span>{hostel.capacity} {t("students")}</span></p>
          <div className="hostel-wardens">
            {hostel.wardens.map((warden, index) => (
              <article className="hostel-warden-card" key={`${warden.title}-${warden.name}-${index}`}>
                <p className="eyebrow">{t(warden.title)}</p>
                <h4>{warden.name}</h4>
                {warden.designation && <p>{t(warden.designation)}</p>}
                <ContactDetails person={warden} />
              </article>
            ))}
          </div>
          {hostel.images.length > 0 && (
            <div className="hostel-image-grid">
              {hostel.images.map((image, index) => (
                <figure key={`${image.imageUrl}-${index}`}>
                  <img src={image.imageUrl} alt={image.altText} loading="lazy" />
                  {image.caption && <figcaption>{image.caption}</figcaption>}
                </figure>
              ))}
            </div>
          )}
        </article>
      ))}
    </section>
  );
}
