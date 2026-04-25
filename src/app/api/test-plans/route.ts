import { NextRequest, NextResponse } from "next/server";
import { addTestPlan, listTestPlans } from "@/lib/store";

export async function GET(request: NextRequest) {
  const sprint = request.nextUrl.searchParams.get("sprint") ?? undefined;
  return NextResponse.json({ ok: true, data: listTestPlans(sprint) });
}

export async function POST(request: NextRequest) {
  const body = (await request.json()) as {
    sprint?: string;
    title?: string;
    source?: string;
    objective?: string;
    jiraIssueId?: string;
    manualDescription?: string;
    precision?: string;
  };

  const title = body.title ?? `Generated Plan ${new Date().toISOString().slice(0, 10)}`;
  const objective =
    body.objective ??
    `Precision=${body.precision ?? "high"}. Context=${body.jiraIssueId ?? "manual"}. ${
      (body.manualDescription ?? "")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 140)
    }`;

  const created = addTestPlan({
    sprint: body.sprint ?? "SPRINT-26",
    title,
    source: body.source ?? (body.jiraIssueId ? `Jira ${body.jiraIssueId}` : "Manual Story"),
    objective,
  });

  return NextResponse.json({
    ok: true,
    message: "Test plan generated successfully.",
    data: created,
  });
}
