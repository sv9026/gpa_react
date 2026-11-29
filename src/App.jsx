import React, { useEffect, useState } from "react";
import Header from "./components/Header.jsx";
import Footer from "./components/Footer.jsx";
import HomePage from "./pages/HomePage.jsx";
import AboutPage from "./pages/AboutPage.jsx";
import AcademicsPage from "./pages/AcademicsPage.jsx";
import DepartmentsPage from "./pages/DepartmentsPage.jsx";
import MechanicalDepartmentPage from "./pages/departments/MechanicalDepartmentPage.jsx";
import ElectricalDepartmentPage from "./pages/departments/ElectricalDepartmentPage.jsx";
import CivilDepartmentPage from "./pages/departments/CivilDepartmentPage.jsx";
import DroneTechnologyDepartmentPage from "./pages/departments/DroneTechnologyDepartmentPage.jsx";
import BiotechnologyDepartmentPage from "./pages/departments/BiotechnologyDepartmentPage.jsx";
import AdmissionsPage from "./pages/AdmissionsPage.jsx";
import TrainingPlacementPage from "./pages/TrainingPlacementPage.jsx";
import FacilitiesPage from "./pages/FacilitiesPage.jsx";
import HostelPage from "./pages/HostelPage.jsx";
import StudentCornerPage from "./pages/StudentCornerPage.jsx";
import NoticesPage from "./pages/NoticesPage.jsx";
import GalleryPage from "./pages/GalleryPage.jsx";
import ContactPage from "./pages/ContactPage.jsx";
import NotFoundPage from "./pages/NotFoundPage.jsx";
import StaffPortal from "./pages/StaffPortal.jsx";
import GrievancePage from "./pages/GrievancePage.jsx";
import StudentScholarshipPage from "./pages/StudentScholarshipPage.jsx";
import NoticeDetailPage from "./pages/NoticeDetailPage.jsx";
import StaffDirectoryPage from "./pages/StaffDirectoryPage.jsx";
import SiteMenuPage from "./pages/SiteMenuPage.jsx";
import SitemapPage from "./pages/SitemapPage.jsx";
import { useLanguage } from "./context/LanguageContext.jsx";
import { apiRequest } from "./api/client.js";

const STAFF_SESSION_KEY = "gp-staff-session";

function clearStoredStaffSession() {
  window.localStorage.removeItem(STAFF_SESSION_KEY);
  window.sessionStorage.removeItem(STAFF_SESSION_KEY);
}

function readStoredStaffSession() {
  const remembered = window.localStorage.getItem(STAFF_SESSION_KEY);
  const currentTab = window.sessionStorage.getItem(STAFF_SESSION_KEY);
  const stored = remembered || currentTab;
  if (!stored) return null;

  try {
    const session = JSON.parse(stored);
    const expiration = Date.parse(session.expiresAt);
    if (typeof session.accessToken !== "string" || !Number.isFinite(expiration) || expiration <= Date.now()) {
      clearStoredStaffSession();
      return null;
    }
    return { accessToken: session.accessToken, expiresAt: session.expiresAt, rememberMe: Boolean(remembered) };
  } catch {
    clearStoredStaffSession();
    return null;
  }
}

const pageComponents = {
  "/about": AboutPage,
  "/staff-directory": StaffDirectoryPage,
  "/academics": AcademicsPage,
  "/departments": DepartmentsPage,
  "/departments/mechanical": MechanicalDepartmentPage,
  "/departments/electrical": ElectricalDepartmentPage,
  "/departments/civil": CivilDepartmentPage,
  "/departments/drone-technology": DroneTechnologyDepartmentPage,
  "/departments/biotechnology": BiotechnologyDepartmentPage,
  "/admissions": AdmissionsPage,
  "/training-placement": TrainingPlacementPage,
  "/facilities": FacilitiesPage,
  "/hostel": HostelPage,
  "/student-corner": StudentCornerPage,
  "/notices": NoticesPage,
  "/gallery": GalleryPage,
  "/contact": ContactPage,
  "/grievance": GrievancePage,
  "/scholarship": StudentScholarshipPage,
  "/sitemap": SitemapPage,
};

function routeFromHash() {
  return window.location.hash.replace(/^#/, "") || "/";
}

export default function App() {
  const { t } = useLanguage();
  const [page, setPage] = useState(routeFromHash);
  const [searchQuery, setSearchQuery] = useState("");
  const [staffSession, setStaffSession] = useState(null);
  const [staffSessionLoading, setStaffSessionLoading] = useState(true);
  const [serviceErrors, setServiceErrors] = useState([]);
  const PageComponent = pageComponents[page];
  const noticeId = page.startsWith("/notices/") ? page.slice("/notices/".length) : null;
  const siteMenuId = page.startsWith("/site-menu/") ? page.slice("/site-menu/".length) : null;

  useEffect(() => {
    const handleServiceError = (event) => {
      const { service, technicalDetails } = event.detail || {};
      if (!service || !technicalDetails) return;
      setServiceErrors((current) => [
        ...current.filter((error) => error.service !== service),
        { service, technicalDetails },
      ].slice(-5));
    };
    const handleHashChange = () => {
      setServiceErrors([]);
      setPage(routeFromHash());
      window.scrollTo(0, 0);
    };
    window.addEventListener("api-service-error", handleServiceError);
    window.addEventListener("hashchange", handleHashChange);
    return () => {
      window.removeEventListener("api-service-error", handleServiceError);
      window.removeEventListener("hashchange", handleHashChange);
    };
  }, []);

  useEffect(() => {
    let active = true;
    const stored = readStoredStaffSession();
    if (!stored) {
      setStaffSessionLoading(false);
      return () => {
        active = false;
      };
    }

    apiRequest("/auth/me", { token: stored.accessToken })
      .then((account) => {
        if (active) setStaffSession({ ...stored, account });
      })
      .catch((requestError) => {
        if (!active) return;
        if (requestError.status === 401) clearStoredStaffSession();
        setStaffSession(null);
      })
      .finally(() => {
        if (active) setStaffSessionLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  function updateStaffSession(session) {
    if (!session) {
      clearStoredStaffSession();
      setStaffSession(null);
      setStaffSessionLoading(false);
      return;
    }

    clearStoredStaffSession();
    const storage = session.rememberMe ? window.localStorage : window.sessionStorage;
    storage.setItem(
      STAFF_SESSION_KEY,
      JSON.stringify({ accessToken: session.accessToken, expiresAt: session.expiresAt }),
    );
    setStaffSession(session);
    setStaffSessionLoading(false);
  }

  const notices = serviceErrors.length > 0 && (
    <aside className="service-error-notices" aria-label={t("Service messages")}>
      {serviceErrors.map((error) => (
        <div className="service-error-notice" key={error.service} role="alert">
          <div>
            <strong>{t(error.service)} {t("temporarily unavailable")}</strong>
            <p>{t("We couldn't complete this request. Please try again shortly.")}</p>
            <details>
              <summary>{t("Technical details")}</summary>
              <pre>{error.technicalDetails}</pre>
            </details>
          </div>
          <button type="button" aria-label={`${t("Dismiss")} ${t(error.service)} ${t("service message")}`} onClick={() => {
            setServiceErrors((current) => current.filter((entry) => entry.service !== error.service));
          }}>{t("Dismiss")}</button>
        </div>
      ))}
    </aside>
  );

  if (page === "/staff") {
    return (
      <>
        {notices}
        {staffSessionLoading ? (
          <main className="staff-login"><section className="staff-login-card"><p role="status">{t("Restoring staff session…")}</p></section></main>
        ) : (
          <StaffPortal session={staffSession} onSessionChange={updateStaffSession} />
        )}
      </>
    );
  }

  return (
    <>
      <Header page={page} setPage={setPage} onSearch={setSearchQuery} />
      <div id="main-content" tabIndex="-1">
        {page === "/" ? (
          <HomePage setPage={setPage} />
        ) : PageComponent ? (
          <PageComponent setPage={setPage} searchQuery={searchQuery} />
        ) : noticeId ? (
          <NoticeDetailPage noticeId={noticeId} setPage={setPage} />
        ) : siteMenuId ? (
          <SiteMenuPage itemId={siteMenuId} setPage={setPage} />
        ) : (
          <NotFoundPage setPage={setPage} />
        )}
      </div>
      <Footer setPage={setPage} />
    </>
  );
}
