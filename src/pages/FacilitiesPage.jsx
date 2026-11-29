import React from "react";
import InfoPage from "../components/InfoPage.jsx";
import HostelPublicSection from "./HostelPublicSection.jsx";

export default function FacilitiesPage(props) {
  return (
    <InfoPage {...props} path="/facilities">
      <HostelPublicSection />
    </InfoPage>
  );
}
