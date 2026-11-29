import React, { useEffect, useRef, useState } from "react";
import { useLanguage } from "../context/LanguageContext.jsx";

function QuickLinkLogo({ link, index }) {
  const [imageFailed, setImageFailed] = useState(false);
  const monogram = (link.label
    .replace(/[^a-zA-Z0-9 ]/g, "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 3)
    .map((word) => word[0])
    .join("") || "↗").toUpperCase();

  return (
    <span className={`quick-link-logo quick-link-logo-${index % 6}`} aria-hidden="true">
      {link.logoUrl && !imageFailed
        ? <img src={link.logoUrl} alt="" onError={() => setImageFailed(true)} />
        : <span>{monogram}</span>}
    </span>
  );
}

export default function QuickLinksCarousel({ links }) {
  const { language, t } = useLanguage();
  const groupRef = useRef(null);
  const [duration, setDuration] = useState(45);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(() => (
    typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches
  ));
  const [isPaused, setIsPaused] = useState(() => (
    typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches
  ));

  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updatePreference = (event) => {
      setPrefersReducedMotion(event.matches);
      if (event.matches) setIsPaused(true);
    };
    preference.addEventListener("change", updatePreference);
    return () => preference.removeEventListener("change", updatePreference);
  }, []);

  useEffect(() => {
    const group = groupRef.current;
    if (!group || links.length < 2) return undefined;
    const updateDuration = () => {
      setDuration(Math.max(group.scrollWidth / 45, 1));
    };
    updateDuration();
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(updateDuration);
    observer?.observe(group);
    window.addEventListener("resize", updateDuration);
    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", updateDuration);
    };
  }, [links.length]);

  if (links.length === 0) return null;
  const isStatic = prefersReducedMotion && isPaused;

  return (
    <section
      className="section shell quick-links-section"
      aria-label={t("Quick links")}
      onFocusCapture={() => setIsPaused(true)}
    >
      <div className="quick-links-heading">
        <div>
          <p className="eyebrow">{t("Government & education portals")}</p>
        </div>
        {links.length > 1 && <div className="quick-links-controls">
          <button
            type="button"
            className="quick-links-autoplay-toggle"
            aria-label={isPaused ? t("Play carousel") : t("Pause carousel")}
            aria-pressed={isPaused}
            onClick={() => setIsPaused(!isPaused)}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              {isPaused
                ? <path d="M8 5.8a1 1 0 0 1 1.5-.86l9 5.2a1 1 0 0 1 0 1.72l-9 5.2A1 1 0 0 1 8 16.2z" />
                : <path d="M8 5v14M16 5v14" />}
            </svg>
            <span>{isPaused ? t("Play") : t("Pause")}</span>
          </button>
        </div>}
      </div>
      <div className={`quick-links-viewport${isStatic ? " is-static" : ""}`} role="group" aria-label={t("Quick links carousel")} aria-live="off">
        <div
          className={`quick-links-track${isPaused || links.length < 2 ? " is-paused" : ""}${isStatic ? " is-static" : ""}`}
          style={{ "--quick-links-duration": `${duration}s` }}
        >
          {[0, 1].map((copy) => (
            <div
              className={`quick-links-group${isStatic ? " is-static" : ""}`}
              key={copy}
              ref={copy === 0 ? groupRef : null}
              aria-hidden={copy === 1 ? "true" : undefined}
            >
              {links.map((link, index) => (
                <a
                  className="quick-link-card"
                  key={`${link.label}-${link.url}-${index}`}
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  tabIndex={copy === 1 ? -1 : undefined}
                >
                  <QuickLinkLogo link={link} index={index} />
                  <span className="quick-link-copy">
                    <strong>{language === "hi" && link.hindiLabel ? link.hindiLabel : t(link.label)}</strong>
                    <small>{t("Open official portal")}</small>
                  </span>
                  <span className="quick-link-arrow" aria-hidden="true">↗</span>
                </a>
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
