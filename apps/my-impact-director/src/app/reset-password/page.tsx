import { PasswordRecovery } from "@/components/password-recovery";
export const metadata = { title: "Choose a new password" };
export default function ResetPassword() {
  return <PasswordRecovery reset />;
}
