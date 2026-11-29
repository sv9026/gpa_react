import React from "react";

export default function SiteLink({ to, setPage, onClick, children, ...props }) {
  function handleClick(event) {
    if (onClick) onClick(event);
    if (event.defaultPrevented) return;
    event.preventDefault();
    window.location.hash = to;
    setPage(to);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return <a href={`#${to}`} onClick={handleClick} {...props}>{children}</a>;
}
