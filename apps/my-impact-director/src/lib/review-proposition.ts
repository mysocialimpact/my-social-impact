export const bundleProposition =
  "Three perspectives. Better intelligence. One upgrade.";
export const mission =
  "Better reporting. Better understanding. Greater impact.";
export const freeProposition =
  "Bring a draft or a finished report. Get a free Social Impact Excellence Snapshot and read your first feedback before signing in. A free account opens and saves your digital review.";
export const paidLevels = [
  {
    key: "advanced",
    name: "Advanced AI",
    outcome:
      "Trace claims to their evidence and decide what to change in the text, reporting practice and design.",
  },
  {
    key: "ultimate",
    name: "Ultimate AI",
    outcome:
      "Explore conflicting evidence, context and alternative explanations before deciding what to prioritise.",
  },
  {
    key: "human",
    name: "Human Intelligence",
    outcome:
      "Discuss the complete AI review with a professional who can consider your organisation’s context and help agree next steps.",
  },
] as const;

export const perspectives = [
  {
    id: "excellence",
    logo: "excellence.png",
    name: "Social Impact Excellence",
    question: "What does your report reveal about how you manage impact?",
    pillars: "Purpose · Leadership · Data · Delivery · Communications",
    explanation:
      "AI looks for strengths, patterns and missing evidence across five pillars. Good practice can go undocumented. The separate Impact Maturity Assessment explores how your organisation works beyond the report.",
    href: "/social-impact-excellence",
    link: "Explore the detailed methodology",
  },
  {
    id: "claims",
    logo: "claims-code.png",
    name: "Social Impact Claims Code",
    question: "Can people trust what you claim?",
    pillars: "Evidence · Proportion · Transparency · Balance · Learning",
    explanation:
      "AI checks claims against 20 criteria covering evidence, proportion, transparency, balance and learning. Include relevant appendices, research, data, measurement methods and references in your PDF. We assess the evidence supplied. Independent verification would require further work.",
    href: "/social-impact-claims-code",
    link: "Read the published Claims Code",
  },
  {
    id: "report",
    logo: "impact-design-review-transparent.png",
    name: "The Impact Design Review",
    question: "How effectively do you communicate your impact?",
    pillars:
      "Readability & Copy · Information Hierarchy · Visual Design · Storytelling · Data Presentation",
    explanation:
      "An AI-assisted assessment of readability and copy, information hierarchy, visual design and art direction, storytelling and data presentation. Twenty-five anchored criteria examine the actual publication. Creative judgement is subjective. A designer can bring insight into your audience and intent.",
    href: "/methodology/impact-report-excellence",
    link: "Read The Impact Design Review Methodology v2.0 — beta",
  },
] as const;
