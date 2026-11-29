import React, { useEffect, useRef, useState } from "react";
import { navigation } from "../data/navigation.js";
import Arrow from "./Arrow.jsx";
import AnnouncementBar from "./AnnouncementBar.jsx";
import SiteLogo from "./SiteLogo.jsx";
import SiteLink from "./SiteLink.jsx";
import { useLanguage } from "../context/LanguageContext.jsx";
import { useSiteContent } from "../context/SiteContentContext.jsx";
import { apiRequest } from "../api/client.js";
import { siteConfig } from "../data/siteConfig.js";

export default function Header({ page, setPage, onSearch }) {
  const { language, setLanguage, t } = useLanguage();
  const { content } = useSiteContent();
  const institutionName = content?.institutionName || siteConfig.institutionName;
  const departmentName = siteConfig.departmentName;
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [theme, setTheme] = useState(() => localStorage.getItem("gp-theme") || "navy");
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem("gp-dark-mode") === "true");
  const [highContrast, setHighContrast] = useState(() => localStorage.getItem("gp-high-contrast") === "true");
  const fontScaleOptions = [0.9, 1, 1.1];
  const [fontScale, setFontScale] = useState(() => {
    const savedScale = Number(localStorage.getItem("gp-font-scale"));
    return fontScaleOptions.includes(savedScale) ? savedScale : 1;
  });
  const [principalEmail, setPrincipalEmail] = useState("");
  const [siteMenu, setSiteMenu] = useState([]);
  const [leadershipProfiles, setLeadershipProfiles] = useState([]);
  const navRef = useRef(null);
  const contactEmail = principalEmail || siteConfig.principalEmail;

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("gp-theme", theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.dataset.mode = darkMode ? "dark" : "light";
    localStorage.setItem("gp-dark-mode", String(darkMode));
  }, [darkMode]);

  useEffect(() => {
    document.documentElement.dataset.contrast = highContrast ? "high" : "normal";
    localStorage.setItem("gp-high-contrast", String(highContrast));
  }, [highContrast]);

  useEffect(() => {
    document.documentElement.style.zoom = String(fontScale);
    localStorage.setItem("gp-font-scale", String(fontScale));
  }, [fontScale]);

  useEffect(() => {
    const controller = new AbortController();
    apiRequest("/public-contact/principal", { signal: controller.signal })
      .then((contact) => setPrincipalEmail(contact.email || ""))
      .catch((requestError) => {
        if (requestError.name !== "AbortError") {
          console.warn("Principal contact could not be loaded.", requestError);
        }
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    apiRequest("/public/leadership-profiles", { signal: controller.signal })
      .then(setLeadershipProfiles)
      .catch((requestError) => {
        if (requestError.name !== "AbortError") {
          console.warn("Public leadership profiles could not be loaded.", requestError);
        }
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    apiRequest("/site-menu", { signal: controller.signal })
      .then(setSiteMenu)
      .catch((requestError) => {
        if (requestError.name !== "AbortError") {
          console.warn("Custom site menu could not be loaded.", requestError);
        }
      });
    return () => controller.abort();
  }, []);

  function submitSearch(event) {
    event.preventDefault();
    onSearch(searchText);
    window.location.hash = "/notices";
    setPage("/notices");
    setSearchOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function closeOtherNavigationMenus(event) {
    if (!event.currentTarget.open) return;
    navRef.current?.querySelectorAll(".nav-menu-dropdown[open]").forEach((menu) => {
      if (menu !== event.currentTarget) menu.open = false;
    });
  }

  function navigate(path) {
    navRef.current?.querySelectorAll(".nav-menu-dropdown[open]").forEach((menu) => { menu.open = false; });
    setPage(path);
    setMenuOpen(false);
  }

  function skipToMainContent(event) {
    event.preventDefault();
    const mainContent = document.getElementById("main-content");
    mainContent?.focus({ preventScroll: true });
    mainContent?.scrollIntoView({ behavior: "smooth" });
  }

  return (
    <>
      <a className="skip-link" href="#main-content" onClick={skipToMainContent}>{t("Skip to Main Content")}</a>
      <div className="topline">
        <div className="shell topline-inner">
          <div className="topline-identity">
            <img className="up-gov-emblem" src="/up-gov-logo.png" alt="Government of Uttar Pradesh emblem" />
            <span>{t("Government of Uttar Pradesh")} <i>•</i> {t(departmentName)}</span>
          </div>
          <div className="top-links">
            <a className="principal-email" href={`mailto:${contactEmail}`}>
              <span className="principal-email-label">{t("Principal email")}: </span>
              <span>{contactEmail}</span>
            </a>
            <div className="accessibility" role="group" aria-label={t("Font size controls")}>
              {fontScaleOptions.map((scale, index) => (
                <button
                  type="button"
                  key={scale}
                  aria-label={t(["Decrease font size", "Default font size", "Increase font size"][index])}
                  aria-pressed={fontScale === scale}
                  disabled={fontScale === scale}
                  onClick={() => setFontScale(scale)}
                >
                  {["A−", "A", "A+"][index]}
                </button>
              ))}
            </div>
            <details className="settings-menu">
              <summary aria-label={t("Display settings")}><span aria-hidden="true">⚙</span></summary>
              <div className="settings-popover">
                <label className="theme-control">
                  <span>{t("Theme")}</span>
                  <select aria-label={t("Color theme")} value={theme} onChange={(event) => setTheme(event.target.value)}>
                    <option value="green">{t("Green")}</option>
                    <option value="navy">{t("Navy blue")}</option>
                    <option value="red">{t("Red")}</option>
                  </select>
                </label>
                <button className="mode-toggle" type="button" aria-pressed={darkMode} onClick={() => setDarkMode(!darkMode)}>
                  <span aria-hidden="true">{darkMode ? "☼" : "◐"}</span> {darkMode ? t("Light mode") : t("Dark mode")}
                </button>
                <button className="mode-toggle" type="button" aria-pressed={highContrast} onClick={() => setHighContrast(!highContrast)}>
                  {highContrast ? t("Standard contrast") : t("High contrast")}
                </button>
                <button className="language-toggle" type="button" onClick={() => setLanguage(language === "en" ? "hi" : "en")} aria-label={language === "en" ? t("Switch to Hindi") : t("Switch to English")}>
                  {language === "en" ? "हिन्दी" : "English"}
                </button>
              </div>
            </details>
            <details className="login-menu">
              <summary>{t("Login")} <span aria-hidden="true">⌄</span></summary>
              <div className="login-menu-popover">
                <SiteLink to="/scholarship" setPage={setPage} onClick={(event) => event.currentTarget.closest("details")?.removeAttribute("open")}>{t("Student sign in")}</SiteLink>
                <SiteLink to="/staff" setPage={setPage} onClick={(event) => event.currentTarget.closest("details")?.removeAttribute("open")}>{t("Staff login")}</SiteLink>
                <SiteLink to="/grievance" setPage={setPage} onClick={(event) => event.currentTarget.closest("details")?.removeAttribute("open")}>{t("Submit grievance")}</SiteLink>
              </div>
            </details>
          </div>
        </div>
      </div>
      <header className="site-header">
        <div className="shell brand-row">
          <SiteLink className="brand" to="/" setPage={setPage} aria-label={`${institutionName} ${t("Home")}`}>
            <SiteLogo src={content?.logoImageUrl} />
            <span className="brand-copy">
              <span className="brand-kicker">{t("राजकीय पॉलिटेक्निक, अयोध्या")}</span>
              <strong>{t(institutionName)}</strong>
              <span>{t("Ayodhya, Uttar Pradesh")}</span>
              <span className="brand-motto">कर्मेशु कौशलम्</span>
              {(content?.aictePermanentId || content?.bteupInstituteCode || siteConfig.aictePermanentId || siteConfig.bteupInstituteCode) && (
                <span className="brand-identifiers">
                  {(content?.aictePermanentId || siteConfig.aictePermanentId) && <span>{t("AICTE Permanent ID")}: {content?.aictePermanentId || siteConfig.aictePermanentId}</span>}
                  {(content?.bteupInstituteCode || siteConfig.bteupInstituteCode) && <span>{t("BTEUP Institute Code")}: {content?.bteupInstituteCode || siteConfig.bteupInstituteCode}</span>}
                </span>
              )}
            </span>
          </SiteLink>
          <div className="brand-actions">
            {leadershipProfiles.length > 0 && (
              <div className="leadership-profiles" aria-label={t("Government leadership profiles")}>
                {leadershipProfiles.map((profile) => (
                  <article className="leadership-profile" key={profile.role}>
                    <img src={profile.imageUrl} alt="" />
                    <span className="leadership-profile-copy">
                      <strong>{profile.name}</strong>
                      <span>{t(profile.postTitle)}</span>
                    </span>
                  </article>
                ))}
              </div>
            )}
            <div className="indian-mark" aria-label="Government of Uttar Pradesh">
              <span className="mark-lines"><i /><i /><i /></span>
              <span>{t("UTTAR PRADESH")}<br /><b>{t("TECHNICAL EDUCATION")}</b></span>
            </div>
            <button className="search-toggle" onClick={() => setSearchOpen(!searchOpen)} aria-label={t("Toggle search")} aria-expanded={searchOpen}>⌕</button>
            <button className="menu-toggle" onClick={() => setMenuOpen(!menuOpen)} aria-label={t("Toggle navigation")} aria-expanded={menuOpen}>
              <span /><span /><span />
            </button>
          </div>
        </div>
        {searchOpen && (
          <form className="search-panel shell" onSubmit={submitSearch}>
            <label htmlFor="site-search">{t("Search the website")}</label>
            <input id="site-search" type="search" placeholder={t("Search notices and information")} value={searchText} onChange={(event) => setSearchText(event.target.value)} />
            <button type="submit">{t("Search")} <Arrow /></button>
          </form>
        )}
        <nav ref={navRef} className={`main-nav ${menuOpen ? "is-open" : ""}`} aria-label={t("Main navigation")}>
          <div className="shell nav-inner">
            {navigation.map((item) => {
              const isActive = page === item.path
                || (item.path === "/departments" && page.startsWith("/departments/"))
                || item.children?.some((child) => page === child.path);
              return item.children ? (
                <details className={`nav-menu-dropdown ${isActive ? "active" : ""}`} key={item.path} onToggle={closeOtherNavigationMenus}>
                  <summary>{t(item.label)} <span aria-hidden="true">⌄</span></summary>
                  <div className="nav-menu-dropdown-panel">
                    <SiteLink to={item.path} setPage={navigate}>{t(item.label)}</SiteLink>
                    {item.children.map((child) => (
                      <SiteLink key={child.path} to={child.path} setPage={navigate} className="nav-subitem">{t(child.label)}</SiteLink>
                    ))}
                  </div>
                </details>
              ) : (
                <SiteLink key={item.path} to={item.path} setPage={navigate} className={isActive ? "active" : ""}>
                  {t(item.label)}
                </SiteLink>
              );
            })}
            {siteMenu.length > 0 && (
              <details className={`nav-menu-dropdown nav-custom-menu ${page.startsWith("/site-menu/") ? "active" : ""}`} onToggle={closeOtherNavigationMenus}>
                <summary>{t("More")} <span aria-hidden="true">⌄</span></summary>
                <div className="nav-menu-dropdown-panel">
                  {siteMenu.map((section) => (
                    <div className="nav-custom-section" key={section.id}>
                      <SiteLink to={`/site-menu/${section.id}`} setPage={navigate}>
                        {section.title}
                      </SiteLink>
                      {section.children.length > 0 && (
                        <div className="nav-custom-children">
                          {section.children.map((entry) => (
                            <SiteLink key={entry.id} to={`/site-menu/${entry.id}`} setPage={navigate}>
                              {entry.title}
                            </SiteLink>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </details>
            )}
            <SiteLink className="nav-cta" to="/admissions" setPage={navigate}>{t("Apply now")} <Arrow diagonal /></SiteLink>
          </div>
        </nav>
        <AnnouncementBar setPage={setPage} />
      </header>
    </>
  );
}
