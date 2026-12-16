export const bundleProposition =
  "Three perspectives. Better intelligence. One upgrade.";
export const mission =
  "Better reporting. Better understanding. Greater impact.";
export const freeProposition =
  "Bring a draft or a finished report. Choose one free review and read your first feedback before signing in. A free account opens and saves your digital review.";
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
    id: "claims",
    logo: "claims-code.png",
    name: "Social Impact Claims Code",
    question: "Can people trust what you claim?",
    pillars: "Evidence · Proportion · Transparency · Balance · Learning",
    explanation:
      "We examine how responsibly your report makes and supports its impact claims. Stronger claims need stronger evidence. Twenty tests consider evidence, proportionality, transparency, balance and learning.",
    href: "https://mysocialimpact.org/social-impact-claims-code",
    link: "Read the published Claims Code",
  },
  {
    id: "excellence",
    logo: "excellence.png",
    name: "Social Impact Excellence",
    question: "What does your report reveal about how you manage impact?",
    pillars: "Purpose · Leadership · Data · Delivery · Communications",
    explanation:
      "We look at what your report demonstrates about understanding and managing impact. Twenty tests explore five management pillars. This is a report-based review, separate from a full organisational maturity assessment.",
    href: "/methodology#excellence",
    link: "Explore the detailed methodology",
  },
  {
    id: "report",
    logo: "impact-design-review-transparent.png",
    name: "The Impact Design Review",
    question: "How effectively does your report communicate your impact?",
    pillars:
      "Readability & Copy · Information Hierarchy · Visual Design · Storytelling · Data Presentation",
    explanation:
      "An AI-assisted assessment of readability and copy, information hierarchy, visual design and art direction, storytelling and data presentation. Twenty-five anchored criteria examine the actual publication. AI-assisted creative judgements are partly subjective.",
    href: "/methodology/impact-report-excellence",
    link: "Read The Impact Design Review Methodology v2.0 — beta",
  },
] as const;
