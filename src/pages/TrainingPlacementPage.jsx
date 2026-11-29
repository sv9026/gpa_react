import React from "react";
import InfoPage from "../components/InfoPage.jsx";
import TpoContactCard from "../components/TpoContactCard.jsx";
import TrainingPlacementMembers from "../components/TrainingPlacementMembers.jsx";

export default function TrainingPlacementPage(props) {
  return (
    <InfoPage {...props} path="/training-placement">
      <TpoContactCard />
      <TrainingPlacementMembers />
    </InfoPage>
  );
}
