import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

type JiraIssueResponse = {
  key: string;
  summary: string;
  description: string;
  acceptanceCriteria: string;
  status: string;
  priority: string;
  issueType: string;
};

function normalizeJiraBaseUrl(input: string): string {
  const candidate = input.trim();
  const withScheme = /^https?:\/\//i.test(candidate) ? candidate : `https://${candidate}`;

  const parsed = new URL(withScheme);
  const path = parsed.pathname.startsWith("/jira") ? "/jira" : "";

  return `${parsed.origin}${path}`.replace(/\/$/, "");
}

async function fetchJiraIssueRaw(
  baseUrl: string,
  issueKey: string,
  auth: string,
  version: "3" | "2",
) {
  const url = `${baseUrl}/rest/api/${version}/issue/${encodeURIComponent(
    issueKey,
  )}?fields=summary,description,status,priority,issuetype,customfield_10000`;

  return fetch(url, {
    headers: {
      Authorization: `Basic ${auth}`,
      Accept: "application/json",
    },
    redirect: "manual",
    signal: AbortSignal.timeout(12000),
  });
}

function adfToText(value: unknown): string {
  if (!value) {
    return "";
  }

  if (typeof value === "string") {
    return value;
  }

  if (typeof value !== "object") {
    return "";
  }

  const node = value as { text?: string; content?: unknown[] };

  if (typeof node.text === "string") {
    return node.text;
  }

  if (Array.isArray(node.content)) {
    return node.content
      .map((child) => adfToText(child))
      .filter(Boolean)
      .join(" ")
      .replace(/\s+/g, " ")
      .trim();
  }

  return "";
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      issueKey?: string;
      baseUrl?: string;
      email?: string;
      apiToken?: string;
    };

    const issueKey = body.issueKey?.trim();
    const baseUrl = (body.baseUrl || process.env.JIRA_BASE_URL || "").trim();
    const email = (body.email || process.env.JIRA_EMAIL || "").trim();
    const apiToken = (body.apiToken || process.env.JIRA_API_TOKEN || "").trim();

    if (!issueKey) {
      return NextResponse.json({ ok: false, message: "Jira issue key is required." }, { status: 400 });
    }

    if (!baseUrl || !email || !apiToken) {
      return NextResponse.json(
        {
          ok: false,
          message:
            "Jira credentials are missing. Provide baseUrl/email/apiToken or set JIRA_BASE_URL, JIRA_EMAIL, and JIRA_API_TOKEN in environment.",
        },
        { status: 400 },
      );
    }

    const auth = Buffer.from(`${email}:${apiToken}`).toString("base64");
    const normalizedBaseUrl = normalizeJiraBaseUrl(baseUrl);

    let response = await fetchJiraIssueRaw(normalizedBaseUrl, issueKey, auth, "3");

    if (response.status === 301 || response.status === 302 || response.status === 307 || response.status === 308) {
      return NextResponse.json(
        {
          ok: false,
          message:
            "Jira redirected the request to a login or another page. Verify base URL (example: https://your-domain.atlassian.net) and credentials.",
        },
        { status: 401 },
      );
    }

    if (response.status === 404) {
      response = await fetchJiraIssueRaw(normalizedBaseUrl, issueKey, auth, "2");
    }

    if (!response.ok) {
      const message =
        response.status === 401 || response.status === 403
          ? "Jira authentication failed. Check Jira URL, email, and API token."
          : response.status === 404
            ? "Jira issue not found. Verify the issue key and project."
            : `Failed to fetch Jira issue (${response.status}).`;
      return NextResponse.json({ ok: false, message }, { status: response.status });
    }

    const responseType = response.headers.get("content-type") ?? "";
    if (!responseType.toLowerCase().includes("application/json")) {
      return NextResponse.json(
        {
          ok: false,
          message:
            "Jira returned HTML instead of API JSON. Use Jira Cloud base URL format like https://your-domain.atlassian.net and verify API token permissions.",
        },
        { status: 502 },
      );
    }

    const payload = (await response.json()) as {
      key: string;
      fields?: {
        summary?: string;
        description?: unknown;
        status?: { name?: string };
        priority?: { name?: string };
        issuetype?: { name?: string };
        customfield_10000?: unknown;
      };
    };

    const description = adfToText(payload.fields?.description) || "No description available.";
    const acceptanceCriteria = adfToText(payload.fields?.customfield_10000) || "No explicit acceptance criteria field found.";

    const data: JiraIssueResponse = {
      key: payload.key,
      summary: payload.fields?.summary || "Untitled issue",
      description,
      acceptanceCriteria,
      status: payload.fields?.status?.name || "Unknown",
      priority: payload.fields?.priority?.name || "Unknown",
      issueType: payload.fields?.issuetype?.name || "Unknown",
    };

    return NextResponse.json({ ok: true, message: "Jira issue fetched.", data });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message: error instanceof Error ? error.message : "Failed to fetch Jira issue.",
      },
      { status: 500 },
    );
  }
}
