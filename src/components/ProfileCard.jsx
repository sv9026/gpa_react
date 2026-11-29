import React, { useEffect, useState } from "react";
import { useLanguage } from "../context/LanguageContext.jsx";

export default function ProfileCard({ initials, name, role, photoUrl, fallbackPhotoUrl, compact = false, showNote = true }) {
  const { t } = useLanguage();
  const [imageSource, setImageSource] = useState(photoUrl);

  useEffect(() => setImageSource(photoUrl), [photoUrl]);

  return (
    <div className={`profile-card ${compact ? "profile-card-compact" : ""}`}>
      {imageSource
        ? <img
            className="profile-avatar profile-photo"
            src={imageSource}
            alt={name}
            onError={() => setImageSource((currentSource) => (
              fallbackPhotoUrl && currentSource !== fallbackPhotoUrl ? fallbackPhotoUrl : ""
            ))}
          />
        : <div className="profile-avatar" aria-hidden="true">{initials}</div>}
      <div className="profile-details">
        <strong>{t(name)}</strong>
        <span>{t(role)}</span>
        {showNote && <small>{t("Official profile details are not currently available.")}</small>}
      </div>
    </div>
  );
}
