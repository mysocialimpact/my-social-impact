const identifier =
  /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;

export function onboardingTestAddress(id: string) {
  return identifier.test(id)
    ? `marcus+mid-qa-onboard-${id}@mysocialimpact.org`
    : "";
}

export function isOnboardingTest(email: string) {
  const id = email.match(
    /^marcus\+mid-qa-onboard-([^@]+)@mysocialimpact\.org$/i,
  )?.[1];
  return !!id && !!onboardingTestAddress(id.toLowerCase());
}
