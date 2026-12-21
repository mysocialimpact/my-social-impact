import type { OrganisationType } from "./models";

export function organisationAccountLabel(type: OrganisationType | null | undefined) {
  if (type === "adviser") return "ADVISER ACCOUNT";
  if (type === "individual") return "INDIVIDUAL ACCOUNT";
  return "ORGANISATION ACCOUNT";
}

export function accountIdentityLine(user: { organisation_type: OrganisationType | null; organisation_name: string | null; name: string; member_role: string | null }) {
  const role = user.member_role === "owner" ? "Owner" : user.member_role === "viewer" ? "Viewer" : "Contributor";
  return `${organisationAccountLabel(user.organisation_type)} · ${user.organisation_name || "Personal"} · ${user.name} — ${role}`;
}
