import { permanentRedirect } from "next/navigation";

// Links from the portrait preview now lead to the published feature.
export default function Page() {
  permanentRedirect("/beyond-the-report");
}
