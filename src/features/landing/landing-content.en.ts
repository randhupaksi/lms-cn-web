export const englishLearningSteps = [
  {
    id: "materials",
    number: "01",
    title: "Materials",
    description: "Open materials from the courses assigned to you.",
  },
  {
    id: "assignments",
    number: "02",
    title: "Assignments",
    description: "Review instructions, due dates, and submission status.",
  },
  {
    id: "assessments",
    number: "03",
    title: "Assessments",
    description: "Take exams or manage assessments based on your role.",
  },
] as const;

export const englishRoleGroups = [
  {
    id: "learning",
    number: "01",
    title: "Learning",
    description: "Access materials, assignments, and exams in your courses.",
    roles: ["Student"],
  },
  {
    id: "teaching",
    number: "02",
    title: "Teaching",
    description: "Prepare course materials and assessments, then review student work.",
    roles: ["Teacher"],
  },
  {
    id: "school-management",
    number: "03",
    title: "School management",
    description: "Manage school activities with the permissions assigned to each account.",
    roles: ["Administrator", "Curriculum", "Principal", "Superadmin"],
  },
] as const;

export const englishNavigationLabels = {
  beranda: "Home",
  tentang: "About",
  alur: "Learning path",
  peran: "School roles",
  bantuan: "Help",
} as const;
