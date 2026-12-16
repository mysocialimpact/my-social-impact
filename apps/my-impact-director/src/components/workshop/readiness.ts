export const PILLARS = [
  {
    name: "Strategy",
    subtitle: "Why and where could AI help?",
    next: "Choose one real problem where AI could help, and agree what a useful outcome looks like.",
  },
  {
    name: "Leadership",
    subtitle: "Are leaders ready to support adoption?",
    next: "Agree who will lead a small AI experiment, with time, support and clear boundaries.",
  },
  {
    name: "People",
    subtitle: "Are people confident and capable?",
    next: "Give colleagues a safe, practical opportunity to learn together using a real task.",
  },
  {
    name: "Systems",
    subtitle: "Are technology and information ready?",
    next: "Check access to reliable information and approved tools before expanding AI use.",
  },
  {
    name: "Practice",
    subtitle: "Is AI being used effectively?",
    next: "Try one repeatable workflow, keep a human check and share what you learn.",
  },
  {
    name: "Trust",
    subtitle: "Is AI being used responsibly?",
    next: "Set simple rules for private information, checking outputs and explaining AI use.",
  },
  {
    name: "Impact",
    subtitle: "Is AI delivering meaningful results?",
    next: "Measure a starting point and compare the benefits, costs and effects of one experiment.",
  },
] as const;
export const QUESTIONS = [
  {
    pillar: 0,
    text: "How clearly do you know which problems AI could help your organisation solve?",
    levels: [
      "We have not identified any problems AI could help with.",
      "We have a few ideas, but they are vague.",
      "We can name useful problems, but have not prioritised them.",
      "We have prioritised specific problems linked to our goals.",
      "We regularly review our priorities using evidence from real work.",
    ],
  },
  {
    pillar: 0,
    text: "How well do your AI plans connect to what your organisation is here to achieve?",
    levels: [
      "We have no AI plans yet.",
      "Our interest is mostly driven by what others are doing.",
      "Some ideas support our purpose, but the link is not clear to everyone.",
      "Our AI priorities clearly support our purpose and objectives.",
      "Our purpose guides AI decisions, including when we decide not to use it.",
    ],
  },
  {
    pillar: 0,
    text: "How clear is your next practical step with AI?",
    levels: [
      "We do not know where to start.",
      "We have talked about starting, but agreed no action.",
      "We have chosen an experiment but not all the details.",
      "We have a specific next step, an owner and a realistic timescale.",
      "We have a manageable plan that changes as we learn.",
    ],
  },
  {
    pillar: 1,
    text: "How well do your leaders understand what AI can and cannot do?",
    levels: [
      "Our leaders have little understanding of AI.",
      "Our leaders have heard about AI but have little practical experience.",
      "Some leaders have tried AI and recognise its basic limits.",
      "Our leaders can judge realistic benefits, limitations and risks.",
      "Our leaders keep learning and use evidence to challenge both hype and assumptions.",
    ],
  },
  {
    pillar: 1,
    text: "How clear is responsibility for decisions about AI?",
    levels: [
      "Nobody is responsible for AI decisions.",
      "An interested person helps informally, without an agreed role.",
      "We have a named lead, but decision-making is still unclear.",
      "We know who approves tools, owns experiments and handles concerns.",
      "Responsibility is clear and decisions are reviewed as our needs change.",
    ],
  },
  {
    pillar: 1,
    text: "How much practical support is there for trying AI thoughtfully?",
    levels: [
      "There is no time or support for exploring AI.",
      "Leaders are interested, but exploration happens in spare time.",
      "Some time or budget is available for an initial experiment.",
      "People have agreed time, resources and permission to learn safely.",
      "Support is sustained, proportionate and adjusted using what we learn.",
    ],
  },
  {
    pillar: 2,
    text: "How confident are your people using AI for everyday work?",
    levels: [
      "Most people have not tried AI for work.",
      "A few people try AI but often feel unsure.",
      "Some people can use AI for straightforward tasks.",
      "Most relevant colleagues can use AI confidently and recognise when to ask for help.",
      "Confidence is widespread and people adapt their use thoughtfully to different tasks.",
    ],
  },
  {
    pillar: 2,
    text: "How well do you help people develop useful AI skills?",
    levels: [
      "We offer no help or learning opportunities.",
      "People rely on whatever advice they find themselves.",
      "We share some guidance or occasional training.",
      "We provide practical learning suited to different roles and abilities.",
      "Learning is ongoing, accessible and improved using feedback and real needs.",
    ],
  },
  {
    pillar: 2,
    text: "How comfortable are people raising questions or concerns about AI?",
    levels: [
      "We have not discussed how people feel about AI.",
      "Concerns are sometimes raised but rarely explored.",
      "People have a way to raise questions, though not everyone uses it.",
      "We actively invite concerns and explain how they affect decisions.",
      "People help shape AI use and can see how their feedback leads to changes.",
    ],
  },
  {
    pillar: 3,
    text: "How ready is the information you would want AI to work with?",
    levels: [
      "We do not know where the relevant information is.",
      "Information is scattered, outdated or difficult to use.",
      "Some useful information is organised, but gaps remain.",
      "The information we need is accurate, accessible to the right people and organised.",
      "We maintain information quality, ownership and access as part of normal work.",
    ],
  },
  {
    pillar: 3,
    text: "How well do your tools and technology support safe AI use?",
    levels: [
      "We have not checked whether our technology supports AI.",
      "People use tools individually with little guidance or support.",
      "We have checked a few tools and basic access needs.",
      "Approved tools work with our existing systems and access controls.",
      "We review tools, access and reliability regularly as our needs change.",
    ],
  },
  {
    pillar: 3,
    text: "How clear are you about which information can be used with AI tools?",
    levels: [
      "We have not considered what information can be shared.",
      "People make their own assumptions about what is safe to share.",
      "We have some rules, but they are not clear in every situation.",
      "People can identify private information and know which tools may handle it.",
      "Clear rules, tool settings and regular checks protect information in practice.",
    ],
  },
  {
    pillar: 4,
    text: "How far have you tested AI on real tasks?",
    levels: [
      "We have not tried AI on work tasks.",
      "We have tried a few things out of curiosity.",
      "We have run small experiments on useful tasks.",
      "We use AI in selected tasks after testing whether it helps.",
      "We regularly improve proven uses and stop ones that do not help.",
    ],
  },
  {
    pillar: 4,
    text: "How consistently do people check AI-generated work before using it?",
    levels: [
      "We have no checking approach, or have not used AI yet.",
      "People sometimes check outputs, but there is no shared expectation.",
      "We expect people to check, but the approach varies.",
      "Checks match the task, with a named person responsible for the final work.",
      "Checking is built into workflows and lessons from mistakes improve our approach.",
    ],
  },
  {
    pillar: 4,
    text: "How well do you share useful AI approaches across the organisation?",
    levels: [
      "We do not share AI approaches.",
      "Tips are shared occasionally between a few people.",
      "We have a place to collect useful examples.",
      "People reuse documented approaches and share what works and what does not.",
      "Shared approaches are kept current, tested and adapted for different roles.",
    ],
  },
  {
    pillar: 5,
    text: "How clear are your boundaries for responsible AI use?",
    levels: [
      "We have not agreed any boundaries.",
      "People have informal ideas about what is acceptable.",
      "We have basic guidance but some important situations are unclear.",
      "We have clear, practical guidance on acceptable uses and when to ask for approval.",
      "Our guidance is understood, used and reviewed as tools and risks change.",
    ],
  },
  {
    pillar: 5,
    text: "How well do you consider who might be disadvantaged or harmed by AI use?",
    levels: [
      "We have not considered possible harm or unfairness.",
      "We recognise there may be risks but have not examined them.",
      "We discuss obvious risks for some uses.",
      "We check for unfair outcomes and involve people affected by important decisions.",
      "We monitor effects, respond to concerns and change or stop harmful uses.",
    ],
  },
  {
    pillar: 5,
    text: "How clear are you with people about when and how you use AI?",
    levels: [
      "We have not considered when to explain AI use.",
      "Disclosure depends on individual judgement.",
      "We explain AI use in some situations, but expectations are inconsistent.",
      "We explain relevant AI use clearly and people know who is accountable.",
      "Our explanations are accessible, checked with affected people and updated when use changes.",
    ],
  },
  {
    pillar: 6,
    text: "How clearly have you defined what success with AI would look like?",
    levels: [
      "We have not defined success.",
      "We hope AI will help but have no specific outcomes.",
      "We have some desired outcomes, but no starting point for comparison.",
      "We have clear outcomes and a starting point to compare against.",
      "We review success measures to ensure they reflect what matters to our organisation.",
    ],
  },
  {
    pillar: 6,
    text: "How well do you understand the benefits and costs of your AI use?",
    levels: [
      "We have not assessed benefits or costs.",
      "We rely on impressions about time saved or money spent.",
      "We track some benefits or costs in individual experiments.",
      "We compare time, quality and total costs, including checking and training.",
      "Evidence about benefits and costs guides whether we expand, improve or stop each use.",
    ],
  },
  {
    pillar: 6,
    text: "How well do you check that AI is improving things for the people you serve or work with?",
    levels: [
      "We have not looked at AI’s effects on people.",
      "We assume that improvements for us will help others too.",
      "We gather occasional feedback about AI-assisted work.",
      "We regularly check quality and usefulness with the people affected.",
      "Evidence and feedback show meaningful benefits and guide continuing improvements.",
    ],
  },
] as const;
export const OPEN_QUESTIONS = [
  "What excites you most about AI?",
  "What worries you most about AI?",
  "If AI could solve one problem for your organisation, what would it be?",
  "What would you most like to discuss with us?",
] as const;
export type Assessment = {
  name: string;
  organisation: string;
  email: string;
  ratings: number[];
  comments: string[];
  reflections: string[];
};
// Completing the snapshot never requires identifying information. Only sending it does.
export function validateCompletedAnswers(
  input: unknown,
): Pick<Assessment, "ratings" | "comments" | "reflections"> {
  if (!input || typeof input !== "object")
    throw new Error("Please check your answers.");
  const a = input as Assessment;
  if (
    !Array.isArray(a.ratings) ||
    a.ratings.length !== 21 ||
    a.ratings.some((r) => !Number.isInteger(r) || r < 1 || r > 5)
  )
    throw new Error("Please give all 21 questions a rating from 1 to 5.");
  if (
    !Array.isArray(a.comments) ||
    a.comments.length !== 21 ||
    !Array.isArray(a.reflections) ||
    a.reflections.length !== 4
  )
    throw new Error("Some answers are missing. Please try again.");
  return {
    ratings: [...a.ratings],
    comments: a.comments.map((v) => text(v, 2000)),
    reflections: a.reflections.map((v) => text(v, 4000)),
  };
}
function text(v: unknown, max: number, required = false) {
  if (typeof v !== "string" || v.length > max || (required && !v.trim()))
    throw new Error(
      "Please check your details and the length of your comments.",
    );
  return v.trim();
}
export function validateAssessment(input: unknown): Assessment {
  const completed = validateCompletedAnswers(input);
  const a = input as Assessment;
  const name = text(a.name, 120, true),
    organisation = text(a.organisation, 160, true),
    email = text(a.email, 254, true).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    throw new Error("Please enter a valid email address.");
  return { name, organisation, email, ...completed };
}
export function score(ratings: number[]) {
  if (
    ratings.length !== 21 ||
    ratings.some((r) => !Number.isInteger(r) || r < 1 || r > 5)
  )
    throw new Error("21 valid ratings required.");
  const pillars = PILLARS.map((p, i) => ({
    ...p,
    score: Math.round(
      ((ratings.slice(i * 3, i * 3 + 3).reduce((a, b) => a + b, 0) - 3) / 12) *
        100,
    ),
  }));
  const overall = Math.round(
    ((ratings.reduce((a, b) => a + b, 0) - 21) / 84) * 100,
  );
  const ranked = pillars
    .map((p, i) => ({ ...p, i }))
    .sort((a, b) => b.score - a.score || a.i - b.i);
  return {
    overall,
    pillars,
    strengths: ranked.slice(0, 2),
    opportunities: [...ranked]
      .sort((a, b) => a.score - b.score || a.i - b.i)
      .slice(0, 2),
    interpretation:
      overall < 35
        ? "You’re at the beginning — a useful place to start. Pick one small, worthwhile experiment and build confidence together."
        : overall < 70
          ? "You have foundations to build on. A little focus on the gaps could turn scattered experiments into useful everyday practice."
          : "You have strong foundations. Keep checking the benefits, sharing what works and making space for thoughtful improvement.",
  };
}
export const SCORE_EXPLANATION =
  "Each answer contributes equally: (rating − 1) ÷ 4 × 100. Each pillar is the average of its three answers; the overall score averages all 21 answers. Scores are rounded only for display. This is a self-reported snapshot, not an audit, certification or scientific measure.";
