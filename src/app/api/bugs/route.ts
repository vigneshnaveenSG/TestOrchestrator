import { NextRequest, NextResponse } from "next/server";
import { addBug, listBugs } from "@/lib/store";
import type { BugStatus, Priority, Severity } from "@/lib/types";

export const runtime = "nodejs";

function normalizeJiraBaseUrl(input: string): string {
  const candidate = input.trim();
  const withScheme = /^https?:\/\//i.test(candidate) ? candidate : `https://${candidate}`;
  const parsed = new URL(withScheme);
  const path = parsed.pathname.startsWith("/jira") ? "/jira" : "";
  return `${parsed.origin}${path}`.replace(/\/$/, "");
}

export async function GET(request: NextRequest) {
  const sprint = request.nextUrl.searchParams.get("sprint") ?? undefined;
  return NextResponse.json({ ok: true, data: listBugs(sprint) });
}

export async function POST(request: NextRequest) {
  const body = (await request.json()) as Record<string, string>;

  const jiraBaseUrl = (body.jiraBaseUrl || process.env.JIRA_BASE_URL || "").trim();
  const jiraEmail = (body.jiraEmail || process.env.JIRA_EMAIL || "").trim();
  const jiraApiToken = (body.jiraApiToken || process.env.JIRA_API_TOKEN || "").trim();
  const projectKey = (body.projectKey || process.env.JIRA_PROJECT_KEY || "").trim();

  if (!jiraBaseUrl || !jiraEmail || !jiraApiToken) {
    return NextResponse.json(
      {
        ok: false,
        message: "Jira settings are incomplete. Configure Jira URL, email, and API token in Settings.",
      },
      { status: 400 },
    );
  }

  if (!projectKey) {
    return NextResponse.json(
      {
        ok: false,
        message: "Jira project key is missing. Configure Project Key in Settings.",
      },
      { status: 400 },
    );
  }

  const normalizedBaseUrl = normalizeJiraBaseUrl(jiraBaseUrl);
  const auth = Buffer.from(`${jiraEmail}:${jiraApiToken}`).toString("base64");

  const adfDescription = {
    type: "doc",
    version: 1,
    content: [
      {
        type: "paragraph",
        content: [{ type: "text", text: body.description ?? "No description provided." }],
      },
      {
        type: "paragraph",
        content: [{ type: "text", text: `Severity: ${body.severity ?? "S3"}, Priority: ${body.priority ?? "P2"}` }],
      },
    ],
  };

  const jiraResponse = await fetch(`${normalizedBaseUrl}/rest/api/3/issue`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${auth}`,
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      fields: {
        project: { key: projectKey },
        summary: body.title ?? "New bug",
        description: adfDescription,
        issuetype: { name: "Bug" },
      },
    }),
    redirect: "manual",
    signal: AbortSignal.timeout(12000),
  });

  if (jiraResponse.status === 301 || jiraResponse.status === 302 || jiraResponse.status === 307 || jiraResponse.status === 308) {
    return NextResponse.json(
      {
        ok: false,
        message: "Jira redirected request to login page. Verify Jira URL and API credentials.",
      },
      { status: 401 },
    );
  }

  if (!jiraResponse.ok) {
    let jiraMessage = `Failed to submit Jira bug (${jiraResponse.status}).`;
    const contentType = jiraResponse.headers.get("content-type") ?? "";

    if (contentType.includes("application/json")) {
      const payload = (await jiraResponse.json()) as { errorMessages?: string[] };
      jiraMessage = payload.errorMessages?.join(" ") || jiraMessage;
    }

    return NextResponse.json({ ok: false, message: jiraMessage }, { status: jiraResponse.status });
  }

  const jiraType = jiraResponse.headers.get("content-type") ?? "";
  if (!jiraType.includes("application/json")) {
    return NextResponse.json(
      {
        ok: false,
        message: "Jira returned non-JSON response while creating bug. Verify Jira base URL format.",
      },
      { status: 502 },
    );
  }

  const jiraPayload = (await jiraResponse.json()) as { key?: string };
  const submittedJiraKey = jiraPayload.key;

  if (!submittedJiraKey) {
    return NextResponse.json({ ok: false, message: "Jira did not return created issue key." }, { status: 502 });
  }

  const created = addBug({
    title: body.title ?? "New bug",
    severity: (body.severity as Severity) ?? "S3",
    priority: (body.priority as Priority) ?? "P2",
    status: (body.status as BugStatus) ?? "Open",
    environment: (body.environment as "Production" | "Staging" | "Local") ?? "Staging",
    description: body.description ?? "No description provided.",
    storyId: submittedJiraKey,
    sprint: body.sprint ?? "SPRINT-26",
  });

  return NextResponse.json({
    ok: true,
    message: `Bug submitted to Jira as ${submittedJiraKey}`,
    data: {
      localBugId: created.id,
      submittedJiraKey,
      browseUrl: `${normalizedBaseUrl}/browse/${submittedJiraKey}`,
    },
  });
}
