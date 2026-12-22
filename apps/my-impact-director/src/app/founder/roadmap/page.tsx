import { requireFounderPage } from "@/lib/founder-page";
import { query } from "@/lib/db";
import { roadmapStatuses } from "@/lib/impact-definitions";
import {
  FounderNav,
  FounderForm,
  Field,
  Choice,
} from "@/components/founder-impact-ui";
import { timestamp } from "@/components/impact-measurements";
import "../../impact/impact.css";
export default async function Roadmap() {
  await requireFounderPage("/founder/roadmap");
  const items = await query<{
    id: string;
    name: string;
    description: string;
    status: string;
    next_action: string;
    target: string | null;
    project_link: string | null;
    stamp: string;
  }>(
    "SELECT *,target_date::text AS target,updated_at::text AS stamp FROM director.impact_roadmap ORDER BY name",
  );
  return (
    <div className="impact-workspace">
      <FounderNav />
      <h1>Founder roadmap.</h1>
      {roadmapStatuses.map((status) => (
        <section key={status}>
          <h2>{status}</h2>
          {items
            .filter((i) => i.status === status)
            .map((i) => (
              <details key={i.id}>
                <summary>{i.name}</summary>
                <p>{i.description}</p>
                <p>Next action · {i.next_action}</p>
                <p>
                  Updated {timestamp(new Date(i.stamp))}
                  {i.target && " · Target " + i.target}
                </p>
                {i.project_link && (
                  <a href={i.project_link}>Project or issue ↗</a>
                )}
                <FounderForm action="roadmap" submit="Save roadmap item">
                  <input type="hidden" name="id" value={i.id} />
                  <input type="hidden" name="stamp" value={i.stamp} />
                  <Field name="name" label="Name" value={i.name} />
                  <Field
                    name="description"
                    label="Description"
                    value={i.description}
                  />
                  <Choice
                    name="status"
                    label="Status"
                    values={roadmapStatuses}
                    value={i.status}
                  />
                  <Field
                    name="next"
                    label="Next action"
                    value={i.next_action}
                  />
                  <Field
                    name="date"
                    label="Optional target date"
                    type="date"
                    optional
                    value={i.target || ""}
                  />
                  <Field
                    name="link"
                    label="Optional project or issue link"
                    type="url"
                    optional
                    value={i.project_link || ""}
                  />
                </FounderForm>
              </details>
            ))}
        </section>
      ))}
    </div>
  );
}
