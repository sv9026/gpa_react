import React from "react";
import Arrow from "../components/Arrow.jsx";
import NoticeList from "../components/NoticeList.jsx";
import PrincipalMessage from "../components/PrincipalMessage.jsx";
import ProgramCards from "../components/ProgramCards.jsx";
import QuickLinksCarousel from "../components/QuickLinksCarousel.jsx";
import SectionHeading from "../components/SectionHeading.jsx";
import SiteLink from "../components/SiteLink.jsx";
import { useLanguage } from "../context/LanguageContext.jsx";
import { useSiteContent } from "../context/SiteContentContext.jsx";
import { siteConfig } from "../data/siteConfig.js";

export default function HomePage({ setPage }) {
  const { t } = useLanguage();
  const { content } = useSiteContent();
  const quickLinks = content?.quickLinks?.length ? content.quickLinks : siteConfig.quickLinks;
  return (
    <main>
      <section className="hero">
        <div className="hero-image" role="img" aria-label={content?.heroImageAlt || "College campus"} style={content?.heroImageUrl ? { backgroundImage: `url("${content.heroImageUrl}")` } : undefined} />
        <div className="hero-shade" />
        <div className="shell hero-content">
          <p className="hero-kicker"><span /> {t("GOVERNMENT POLYTECHNIC · AYODHYA")}</p>
          <h1>{t("Government")}<br /><em>{t("Polytechnic, Ayodhya")}</em></h1>
          <p className="hero-motto">कर्मेशु कौशलम्</p>
          <p className="hero-intro">{t("Practical technical education for a confident future and a stronger community.")}</p>
          <div className="hero-actions">
            <SiteLink className="button button-light" to="/about" setPage={setPage}>{t("Discover our institute")} <Arrow /></SiteLink>
            <SiteLink className="hero-secondary" to="/admissions" setPage={setPage}>{t("Explore admissions")} <Arrow diagonal /></SiteLink>
          </div>
          <div className="hero-caption"><span className="caption-line" /> {t("A place to learn, make and grow")}</div>
        </div>
        <div className="hero-index"><span>01</span><i /> 03</div>
      </section>

      <section className="welcome-strip">
        <div className="shell welcome-inner">
          <div className="welcome-seal"><span>GP</span><small>AYODHYA</small></div>
          <p><b>{t("Welcome to Government Polytechnic, Ayodhya.")}</b></p>
          <SiteLink to="/about" setPage={setPage}>{t("About the institute")} <Arrow /></SiteLink>
        </div>
      </section>

      <section className="section shell notice-section notice-board-home">
        <SectionHeading eyebrow="Official institute notices" title="Notice board" action={{ href: "#/notices", label: "All notices" }} setPage={setPage} />
        <NoticeList compact setPage={setPage} />
      </section>

      <PrincipalMessage />

      <section className="section shell study-section">
        <SectionHeading eyebrow="Learning with purpose" title="Find your field." action={{ href: "#/departments", label: "View all departments" }} setPage={setPage} />
        <p className="section-intro">{t("Technical learning that connects strong foundations with the world beyond the classroom.")}</p>
        <ProgramCards />
      </section>

      <section className="impact-section">
        <div className="impact-photo" />
        <div className="impact-content">
          <p className="eyebrow eyebrow-light">{t("Education that moves us forward")}</p>
          <h2>{t("Learn by doing.")}<br /><em>{t("Lead with purpose.")}</em></h2>
          <p>{t("From first principles to hands-on practice, technical education opens doors to meaningful work and lifelong learning.")}</p>
          <SiteLink className="button button-outline" to="/academics" setPage={setPage}>{t("Explore academics")} <Arrow /></SiteLink>
        </div>
        <div className="impact-note"><span>ज्ञान</span><small>कर्मेशु कौशलम्</small></div>
      </section>

      <QuickLinksCarousel links={quickLinks} />

      <section className="admission-banner">
        <div className="shell admission-inner">
          <div><p className="eyebrow eyebrow-light">{t("Your future starts here")}</p><h2>{t("Ready to take the")}<br /><em>{t("next step?")}</em></h2></div>
          <p>{t("Explore the admission process and find the information you need to begin your technical education journey.")}</p>
          <SiteLink className="button button-light" to="/admissions" setPage={setPage}>{t("Admission information")} <Arrow diagonal /></SiteLink>
        </div>
      </section>
    </main>
  );
}
