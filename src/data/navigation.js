export const navigation = [
  { label: "Home", path: "/" },
  { label: "About Us", path: "/about", children: [{ label: "Staff", path: "/staff-directory" }] },
  { label: "Academics", path: "/academics", children: [{ label: "Admissions", path: "/admissions" }] },
  { label: "Departments", path: "/departments" },
  { label: "Training & Placement", path: "/training-placement" },
  { label: "Facilities", path: "/facilities", children: [{ label: "Hostel", path: "/hostel" }] },
  { label: "Student Corner", path: "/student-corner" },
  { label: "Notices", path: "/notices" },
  { label: "Contact", path: "/contact" },
];
