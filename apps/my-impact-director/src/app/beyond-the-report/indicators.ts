export const kpis = [
  {
    name: "Lasting outcomes",
    definition:
      "People reporting a sustained change six months on, among those reached for follow-up.",
    data: [44, 52, 50, 58, 62, 60, 55, 64, 66, 73, 70, 68],
    target: 70,
    owner: "Impact director",
    prompt: "Is the change lasting for everyone?",
    voices:
      "Feedback suggests progress is harder to sustain when support ends.",
    before: "Last review asked for a longer follow-up.",
    actions: ["Extend the follow-up period", "Review support after exit"],
    gap: "Agree how to check if change lasts",
  },
  {
    name: "Equitable reach",
    definition:
      "Share of everyone reached who belongs to a group prioritised in our strategy.",
    data: [58, 61, 57, 63, 55, 54, 50, 46, 49, 43, 41, 39],
    target: 60,
    owner: "Head of delivery",
    prompt: "Who are we still failing to reach?",
    voices:
      "Partners say current routes in exclude people without digital access.",
    before: "The team had agreed to revisit eligibility.",
    actions: ["Test a different route in", "Review access with partners"],
    gap: "Agree a measure of equitable reach",
  },
  {
    name: "Evidence coverage",
    definition:
      "Share of our work with both a starting measure and follow-up evidence.",
    data: [29, 32, 39, 43, 44, 53, 47, 55, 67, 68, 72, 81],
    target: 75,
    owner: "Head of learning",
    prompt: "Where are we making decisions in the dark?",
    voices: "Teams describe gaps where outcomes take longer to emerge.",
    before: "Previous checks flagged inconsistent definitions.",
    actions: ["Audit gaps in follow-up", "Agree shared definitions"],
    gap: "Map the evidence we need",
  },
];
