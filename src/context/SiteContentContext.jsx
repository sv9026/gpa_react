import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { apiRequest } from "../api/client.js";
import { siteConfig } from "../data/siteConfig.js";

const SiteContentContext = createContext(null);

const fallbackContent = {
  principalName: "Principal",
  principalTitle: "Government Polytechnic, Ayodhya",
  principalMessage: "",
  principalPhotoUrl: null,
  logoImageUrl: null,
  socialLinks: siteConfig.socialLinks,
  heroImageUrl: "/home.jpg",
  heroImageAlt: "Large boat-shaped statue beneath a blue sky",
  gallery: [],
};

export function SiteContentProvider({ children }) {
  const [content, setContent] = useState(fallbackContent);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async (signal) => {
    setLoading(true);
    try {
      const current = await apiRequest("/site-content", { signal });
      setContent({
        ...fallbackContent,
        ...current,
        gallery: Array.isArray(current.gallery) ? current.gallery : [],
        socialLinks: Array.isArray(current.socialLinks) && current.socialLinks.length
          ? current.socialLinks
          : siteConfig.socialLinks,
      });
      setError("");
    } catch (requestError) {
      if (requestError.name !== "AbortError") {
        setError(requestError.message || "Site content could not be loaded.");
        console.warn("Site content API unavailable; displaying built-in site content.", requestError);
      }
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    refresh(controller.signal);
    return () => controller.abort();
  }, [refresh]);

  const value = useMemo(() => ({ content, error, loading, refresh }), [content, error, loading, refresh]);
  return <SiteContentContext.Provider value={value}>{children}</SiteContentContext.Provider>;
}

export function useSiteContent() {
  const context = useContext(SiteContentContext);
  if (!context) throw new Error("useSiteContent must be used within SiteContentProvider.");
  return context;
}
