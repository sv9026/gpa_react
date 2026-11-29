import React, { useState } from "react";
import Seal from "./Seal.jsx";

export default function SiteLogo({ src, className = "site-logo" }) {
  const imageUrl = src || "/college-logo.webp";
  const [failedUrl, setFailedUrl] = useState("");

  if (failedUrl === imageUrl) {
    return <Seal />;
  }

  return (
    <img
      className={className}
      src={imageUrl}
      alt="Government Polytechnic logo"
      onError={() => setFailedUrl(imageUrl)}
    />
  );
}
