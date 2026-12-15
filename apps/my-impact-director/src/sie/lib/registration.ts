export function validateAssessmentRegistration(input: { name: string; jobTitle?: string; email: string; password: string }) {
  if (!input.name.trim()) throw new Error("Enter your full name.");
  if (!input.jobTitle?.trim()) throw new Error("Enter your job title.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email.trim())) throw new Error("Enter a valid email address.");
  if (input.password.length < 8) throw new Error("Use a password of at least 8 characters.");
}
