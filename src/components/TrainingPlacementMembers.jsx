import React, { useEffect, useState } from "react";
import { apiRequest } from "../api/client.js";
import { useLanguage } from "../context/LanguageContext.jsx";

function MemberCards({ members, memberType, t }) {
  return (
    <div className="placement-member-grid">
      {members.map((member) => (
        <article className="placement-member-card" key={member.id}>
          <img className="placement-member-image" src={member.imageUrl} alt={member.name} loading="lazy" />
          <div className="placement-member-details">
            <h4>{member.name}</h4>
            {memberType === "FACULTY" ? (
              <>
                <p>{member.designation}</p>
                <a href={`tel:${member.contactNumber.replace(/[^\d+]/g, "")}`}>{member.contactNumber}</a>
              </>
            ) : (
              <p>{t("Year")}: {member.year}<br />{t("Branch")}: {member.branch}</p>
            )}
          </div>
        </article>
      ))}
    </div>
  );
}

export default function TrainingPlacementMembers() {
  const { t } = useLanguage();
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    apiRequest("/training-placement/members", { signal: controller.signal })
      .then(setMembers)
      .catch((requestError) => {
        if (requestError.name !== "AbortError") {
          setError(requestError.message || "Training and Placement Cell profiles could not be loaded.");
          console.warn("Training and Placement Cell profiles could not be loaded.", requestError);
        }
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, []);

  const faculty = members.filter((member) => member.memberType === "FACULTY");
  const coordinators = members.filter((member) => member.memberType === "STUDENT_COORDINATOR");

  return (
    <section className="placement-members-section">
      <div className="placement-members-heading">
        <p className="eyebrow">{t("TRAINING AND PLACEMENT CELL")}</p>
        <h2>{t("Meet the Cell")}</h2>
        <p>{t("Meet the faculty members and student coordinators supporting career preparation and placement activities.")}</p>
      </div>
      {loading && <p role="status">{t("Loading profiles…")}</p>}
      {error && <p className="api-error" role="alert">{t(error)}</p>}
      {!loading && !error && members.length === 0 && (
        <p className="empty-state" role="status">{t("No Training and Placement Cell profiles have been published yet.")}</p>
      )}
      {faculty.length > 0 && (
        <section className="placement-member-group">
          <h3>{t("Faculty members")}</h3>
          <MemberCards members={faculty} memberType="FACULTY" t={t} />
        </section>
      )}
      {coordinators.length > 0 && (
        <section className="placement-member-group">
          <h3>{t("Student coordinators")}</h3>
          <MemberCards members={coordinators} memberType="STUDENT_COORDINATOR" t={t} />
        </section>
      )}
    </section>
  );
}
