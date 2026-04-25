"use client";

import { Dispatch, FormEvent, SetStateAction, useCallback, useEffect, useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

type ScreenKey = "dashboard" | "plans" | "cases" | "bugs" | "scripts" | "settings";

type DashboardPayload = {
  summary: { openBugs: number; testPlans: number; testCases: number; passRate: number };
  bugsBySeverity: Array<{ severity: string; count: number }>;
  bugsByStatus: Array<{ status: string; count: number }>;
  testCasesByStatus: Array<{ status: string; count: number }>;
  trend: Array<{ date: string; pass: number; fail: number; norun: number }>;
  sprints: string[];
};

type TestPlan = {
  id: string;
  sprint: string;
  title: string;
  source: string;
  objective: string;
  createdAt: string;
};

type TestCase = {
  id: string;
  storyId: string;
  summary: string;
  preCondition: string;
  testData: string;
  testSteps: string;
  expectedSteps: string;
  userName: string;
  severity: "S1" | "S2" | "S3" | "S4";
  priority: "P0" | "P1" | "P2" | "P3" | "High" | "Medium" | "Low";
  testCaseType: "Functional" | "Regression" | "Positive" | "Negative" | "Edge";
  aiTool: string;
  status: string;
  sprint: string;
  createdAt: string;
};

type StatusLevel = "info" | "error";

type JiraConfig = {
  baseUrl: string;
  email: string;
  apiToken: string;
  projectKey: string;
};

type LlmConfig = {
  provider: string;
};

const navItems: Array<{ key: ScreenKey; label: string }> = [
  { key: "dashboard", label: "Dashboard" },
  { key: "plans", label: "Test Plan Generator" },
  { key: "cases", label: "Test Case Designer" },
  { key: "bugs", label: "Bug Creator" },
  { key: "scripts", label: "Playwright Generator" },
  { key: "settings", label: "Settings" },
];

async function http<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });

  const contentType = response.headers.get("content-type") ?? "";
  let payload: unknown;

  if (contentType.includes("application/json")) {
    payload = await response.json();
  } else {
    const rawText = await response.text();

    try {
      payload = JSON.parse(rawText);
    } catch {
      if (!response.ok) {
        const snippet = rawText.replace(/\s+/g, " ").trim().slice(0, 180);
        throw new Error(snippet || `Request failed (${response.status})`);
      }

      throw new Error("Server returned non-JSON response.");
    }
  }

  if (!response.ok) {
    throw new Error((payload as { message?: string })?.message ?? `Request failed (${response.status})`);
  }

  return payload as T;
}

export default function Home() {
  const [active, setActive] = useState<ScreenKey>("dashboard");
  const [sprint, setSprint] = useState("SPRINT-26");
  const [fromDate, setFromDate] = useState("2026-04-12");
  const [toDate, setToDate] = useState("2026-04-25");

  const [dashboard, setDashboard] = useState<DashboardPayload | null>(null);
  const [plans, setPlans] = useState<TestPlan[]>([]);
  const [cases, setCases] = useState<TestCase[]>([]);

  const [status, setStatus] = useState<{ message: string; level: StatusLevel }>({
    message: "Ready.",
    level: "info",
  });
  const [jiraConfig, setJiraConfig] = useState<JiraConfig>({
    baseUrl: "",
    email: "",
    apiToken: "",
    projectKey: "",
  });
  const [llmConfig, setLlmConfig] = useState<LlmConfig>({
    provider: "openai",
  });
  const [isBusy, setIsBusy] = useState(false);

  const onStatus = useCallback((message: string, level: StatusLevel = "info") => {
    setStatus({ message, level });
  }, []);

  const reloadDashboard = useCallback(async () => {
    const payload = await http<{ ok: boolean; data: DashboardPayload }>(
      `/api/dashboard?sprint=${encodeURIComponent(sprint)}&from=${fromDate}&to=${toDate}`,
    );
    setDashboard(payload.data);
  }, [fromDate, sprint, toDate]);

  const reloadData = useCallback(async () => {
    setIsBusy(true);
    try {
      const [plansRes, casesRes] = await Promise.all([
        http<{ data: TestPlan[] }>(`/api/test-plans?sprint=${encodeURIComponent(sprint)}`),
        http<{ data: TestCase[] }>(`/api/test-cases?sprint=${encodeURIComponent(sprint)}`),
      ]);
      setPlans(plansRes.data);
      setCases(casesRes.data);
      await reloadDashboard();
      onStatus("Data refreshed.");
    } catch (error) {
      onStatus(error instanceof Error ? error.message : "Failed to refresh data.", "error");
    } finally {
      setIsBusy(false);
    }
  }, [onStatus, reloadDashboard, sprint]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void reloadData();
    }, 0);

    return () => {
      window.clearTimeout(timer);
    };
  }, [reloadData]);

  useEffect(() => {
    const saved = window.localStorage.getItem("to:jiraConfig");
    if (!saved) {
      return;
    }

    try {
      const parsed = JSON.parse(saved) as JiraConfig;
      const timer = window.setTimeout(() => {
        setJiraConfig({
          baseUrl: parsed.baseUrl ?? "",
          email: parsed.email ?? "",
          apiToken: parsed.apiToken ?? "",
          projectKey: parsed.projectKey ?? "",
        });
      }, 0);

      return () => {
        window.clearTimeout(timer);
      };
    } catch {
      console.warn("Saved Jira settings are invalid. Please update them in Settings.");
    }
  }, []);

  useEffect(() => {
    window.localStorage.setItem("to:jiraConfig", JSON.stringify(jiraConfig));
  }, [jiraConfig]);

  useEffect(() => {
    const saved = window.localStorage.getItem("to:llmConfig");
    if (!saved) {
      return;
    }

    try {
      const parsed = JSON.parse(saved) as LlmConfig;
      const timer = window.setTimeout(() => {
        setLlmConfig({ provider: parsed.provider || "openai" });
      }, 0);

      return () => {
        window.clearTimeout(timer);
      };
    } catch {
      console.warn("Saved LLM settings are invalid.");
    }
  }, []);

  useEffect(() => {
    window.localStorage.setItem("to:llmConfig", JSON.stringify(llmConfig));
  }, [llmConfig]);

  const openBugsBySeverity = useMemo(
    () => dashboard?.bugsBySeverity?.map((item) => ({ ...item, label: item.severity })) ?? [],
    [dashboard],
  );

  return (
    <div className="flex min-h-screen bg-transparent text-[var(--text)]">
      <aside className="hidden w-72 shrink-0 border-r border-[var(--outline)] bg-[#0a1022ee] p-4 md:flex md:flex-col">
        <div className="mb-6 rounded-xl border border-[#2754d033] bg-[#1f3375]/20 p-4">
          <div className="text-[11px] uppercase tracking-[0.12em] text-[var(--muted)]">Project</div>
          <div className="mt-1 text-lg font-extrabold tracking-tight">Test Orchestrator</div>
          <div className="mt-1 text-xs text-[var(--primary-soft)]">Node + React + Vercel Ready</div>
        </div>

        <nav className="space-y-1">
          {navItems.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setActive(item.key)}
              className={`w-full rounded-lg border px-3 py-2 text-left text-sm font-semibold transition ${
                active === item.key
                  ? "border-[#3b82f6] bg-[#1e3a8a33] text-[#b4c5ff]"
                  : "border-transparent text-[#c3c6d7] hover:border-[var(--outline)] hover:bg-[#222a3d66]"
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div className="mt-auto rounded-xl border border-[var(--outline)] bg-[#131b2ecc] p-3 text-xs text-[var(--muted)]">
          <div className="font-semibold uppercase tracking-[0.08em] text-[#9eb9ff]">System Status</div>
          <div className="mt-2">{isBusy ? "Refreshing datasets..." : status.message}</div>
        </div>
      </aside>

      <main className="flex-1 p-4 md:p-6">
        {status.level === "error" && (
          <div className="mb-4 rounded-lg border border-[#ef4444] bg-[#7f1d1d]/40 px-4 py-3 text-sm font-semibold text-[#fecaca]">
            Error: {status.message}
          </div>
        )}

        <header className="panel mb-5 flex flex-col gap-3 p-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Quality Engineering Command Center</h1>
            <p className="mt-1 text-sm text-[var(--muted)]">Analytics, generation and connector orchestration for sprint execution.</p>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-4">
            <select
              value={sprint}
              onChange={(event) => setSprint(event.target.value)}
              className="rounded-lg border border-[var(--outline)] bg-[var(--bg-soft)] px-3 py-2 text-xs"
            >
              <option value="SPRINT-24">SPRINT-24</option>
              <option value="SPRINT-25">SPRINT-25</option>
              <option value="SPRINT-26">SPRINT-26</option>
            </select>
            <input
              type="date"
              value={fromDate}
              onChange={(event) => setFromDate(event.target.value)}
              className="rounded-lg border border-[var(--outline)] bg-[var(--bg-soft)] px-3 py-2 text-xs"
            />
            <input
              type="date"
              value={toDate}
              onChange={(event) => setToDate(event.target.value)}
              className="rounded-lg border border-[var(--outline)] bg-[var(--bg-soft)] px-3 py-2 text-xs"
            />
            <button
              type="button"
              onClick={() => void reloadData()}
              className="rounded-lg bg-[var(--primary)] px-3 py-2 text-xs font-bold text-white hover:brightness-110"
            >
              Refresh
            </button>
          </div>
        </header>

        {active === "dashboard" && dashboard && (
          <section className="space-y-5">
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <KpiCard label="Open Bugs" value={dashboard.summary.openBugs.toString()} tone="danger" />
              <KpiCard label="Test Plans" value={dashboard.summary.testPlans.toString()} tone="primary" />
              <KpiCard label="Test Cases" value={dashboard.summary.testCases.toString()} tone="neutral" />
              <KpiCard label="Pass Rate" value={`${dashboard.summary.passRate}%`} tone="ok" />
            </div>

            <div className="grid gap-5 lg:grid-cols-3">
              <div className="panel p-4 lg:col-span-2">
                <h2 className="mb-3 text-sm font-bold uppercase tracking-[0.08em] text-[var(--muted)]">Execution Trend</h2>
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={dashboard.trend}>
                      <CartesianGrid stroke="#2d3449" strokeDasharray="4 4" />
                      <XAxis dataKey="date" stroke="#8d90a0" fontSize={11} />
                      <YAxis stroke="#8d90a0" fontSize={11} />
                      <Tooltip />
                      <Legend />
                      <Line type="monotone" dataKey="pass" stroke="#34d399" strokeWidth={2} dot={false} />
                      <Line type="monotone" dataKey="fail" stroke="#ff6b6b" strokeWidth={2} dot={false} />
                      <Line type="monotone" dataKey="norun" stroke="#f59e0b" strokeWidth={2} dot={false} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="panel p-4">
                <h2 className="mb-3 text-sm font-bold uppercase tracking-[0.08em] text-[var(--muted)]">Bugs By Severity</h2>
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={openBugsBySeverity} dataKey="count" nameKey="label" cx="50%" cy="50%" outerRadius={90} innerRadius={45}>
                        {openBugsBySeverity.map((entry) => (
                          <Cell
                            key={entry.label}
                            fill={
                              entry.label === "S1"
                                ? "#ef4444"
                                : entry.label === "S2"
                                  ? "#fb923c"
                                  : entry.label === "S3"
                                    ? "#3b82f6"
                                    : "#22c55e"
                            }
                          />
                        ))}
                      </Pie>
                      <Tooltip />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            <div className="grid gap-5 lg:grid-cols-2">
              <ChartPanel
                title="Bugs By Status"
                data={dashboard.bugsByStatus}
                xDataKey="status"
                barDataKey="count"
                barColor="#f87171"
              />
              <ChartPanel
                title="Test Cases By Status"
                data={dashboard.testCasesByStatus}
                xDataKey="status"
                barDataKey="count"
                barColor="#60a5fa"
              />
            </div>
          </section>
        )}

        {active === "plans" && <TestPlanGenerator sprint={sprint} plans={plans} onStatus={onStatus} onRefresh={reloadData} />}
        {active === "cases" && (
          <TestCaseDesigner
            sprint={sprint}
            rows={cases}
            jiraConfig={jiraConfig}
            llmConfig={llmConfig}
            onStatus={onStatus}
            onRefresh={reloadData}
          />
        )}
        {active === "bugs" && <BugCreator sprint={sprint} jiraConfig={jiraConfig} onStatus={onStatus} onRefresh={reloadData} />}
        {active === "scripts" && <ScriptGenerator cases={cases} onStatus={onStatus} />}
        {active === "settings" && (
          <SettingsConnections
            jiraConfig={jiraConfig}
            setJiraConfig={setJiraConfig}
            llmConfig={llmConfig}
            setLlmConfig={setLlmConfig}
            onStatus={onStatus}
          />
        )}
      </main>
    </div>
  );
}

function KpiCard({ label, value, tone }: { label: string; value: string; tone: "danger" | "primary" | "neutral" | "ok" }) {
  const toneClass =
    tone === "danger"
      ? "text-[#ff8d8d]"
      : tone === "ok"
        ? "text-[#6ee7b7]"
        : tone === "primary"
          ? "text-[#9eb9ff]"
          : "text-[#d9ddf1]";

  return (
    <div className="kpi p-4">
      <div className="text-xs font-bold uppercase tracking-[0.1em] text-[var(--muted)]">{label}</div>
      <div className={`mt-2 text-3xl font-black tracking-tight ${toneClass}`}>{value}</div>
    </div>
  );
}

function ChartPanel({
  title,
  data,
  xDataKey,
  barDataKey,
  barColor,
}: {
  title: string;
  data: Array<Record<string, string | number>>;
  xDataKey: string;
  barDataKey: string;
  barColor: string;
}) {
  return (
    <div className="panel p-4">
      <h2 className="mb-3 text-sm font-bold uppercase tracking-[0.08em] text-[var(--muted)]">{title}</h2>
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data}>
            <CartesianGrid stroke="#2d3449" strokeDasharray="4 4" />
            <XAxis dataKey={xDataKey} stroke="#8d90a0" fontSize={11} />
            <YAxis stroke="#8d90a0" fontSize={11} />
            <Tooltip />
            <Bar dataKey={barDataKey} fill={barColor} radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

function TestPlanGenerator({
  sprint,
  plans,
  onStatus,
  onRefresh,
}: {
  sprint: string;
  plans: TestPlan[];
  onStatus: (value: string, level?: StatusLevel) => void;
  onRefresh: () => Promise<void>;
}) {
  const [jiraIssueId, setJiraIssueId] = useState("");
  const [manualDescription, setManualDescription] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault();
    try {
      const response = await http<{ message: string }>("/api/test-plans", {
        method: "POST",
        body: JSON.stringify({ jiraIssueId, manualDescription, sprint, precision: "high" }),
      });
      onStatus(response.message);
      setManualDescription("");
      await onRefresh();
    } catch (error) {
      onStatus(error instanceof Error ? error.message : "Generation failed.", "error");
    }
  }

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <form onSubmit={submit} className="panel lg:col-span-2 space-y-3 p-4">
        <h2 className="text-lg font-semibold">Test Plan Generator</h2>
        <input
          placeholder="Jira issue ID (e.g., CORE-12345)"
          value={jiraIssueId}
          onChange={(event) => setJiraIssueId(event.target.value)}
          className="w-full rounded-lg border border-[var(--outline)] bg-[var(--bg-soft)] px-3 py-2 text-sm"
        />
        <textarea
          placeholder="Manual story, acceptance criteria, notes"
          value={manualDescription}
          onChange={(event) => setManualDescription(event.target.value)}
          className="min-h-40 w-full rounded-lg border border-[var(--outline)] bg-[var(--bg-soft)] px-3 py-2 text-sm"
        />
        <button type="submit" className="rounded-lg bg-[var(--primary)] px-3 py-2 text-sm font-bold text-white">
          Generate Test Plan
        </button>
      </form>
      <div className="panel p-3">
        <p className="text-sm text-[var(--muted)]">Generate high-fidelity test plans from Jira and manual context.</p>
        <div className="mt-4 space-y-2">
          {plans.slice(0, 6).map((plan) => (
            <div key={plan.id} className="rounded-lg border border-[var(--outline)] bg-[#151f37] p-2">
              <div className="font-mono text-xs text-[#9eb9ff]">{plan.id}</div>
              <div className="mt-1 text-sm font-semibold">{plan.title}</div>
              <div className="mt-1 text-xs text-[var(--muted)]">{plan.source}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function TestCaseDesigner({
  sprint,
  rows,
  jiraConfig,
  llmConfig,
  onStatus,
  onRefresh,
}: {
  sprint: string;
  rows: TestCase[];
  jiraConfig: JiraConfig;
  llmConfig: LlmConfig;
  onStatus: (value: string, level?: StatusLevel) => void;
  onRefresh: () => Promise<void>;
}) {
  const [context, setContext] = useState("");
  const [storyId, setStoryId] = useState("CORE-12345");
  const [jiraIssueKey, setJiraIssueKey] = useState("CORE-12345");
  const [jiraData, setJiraData] = useState<{
    key: string;
    summary: string;
    description: string;
    acceptanceCriteria: string;
    status: string;
    priority: string;
    issueType: string;
  } | null>(null);
  const [recentGeneratedRows, setRecentGeneratedRows] = useState<TestCase[]>([]);

  const llmProviderLabel =
    llmConfig.provider === "anthropic"
      ? "Claude-3.5"
      : llmConfig.provider === "groq"
        ? "Groq LLM"
        : llmConfig.provider === "deepseek"
          ? "DeepSeek"
          : llmConfig.provider === "ollama"
            ? "Local/Ollama"
            : "GPT-4o";

  const hasJiraSettings = Boolean(
    jiraConfig.baseUrl.trim() && jiraConfig.email.trim() && jiraConfig.apiToken.trim(),
  );

  async function fetchJiraIssue() {
    if (!hasJiraSettings) {
      onStatus(
        "Jira settings are incomplete. Please configure Jira URL, email, and API token in Settings.",
        "error",
      );
      return;
    }

    try {
      const payload = await http<{
        ok: boolean;
        message: string;
        data: {
          key: string;
          summary: string;
          description: string;
          acceptanceCriteria: string;
          status: string;
          priority: string;
          issueType: string;
        };
      }>("/api/jira/issue", {
        method: "POST",
        body: JSON.stringify({
          issueKey: jiraIssueKey,
          baseUrl: jiraConfig.baseUrl,
          email: jiraConfig.email,
          apiToken: jiraConfig.apiToken,
        }),
      });

      setJiraData(payload.data);
      setStoryId(payload.data.key);

      const mergedContext = [
        `Summary: ${payload.data.summary}`,
        `Description: ${payload.data.description}`,
        `Acceptance Criteria: ${payload.data.acceptanceCriteria}`,
      ]
        .join("\n\n")
        .trim();

      setContext(mergedContext);
      onStatus(payload.message);
    } catch (error) {
      onStatus(error instanceof Error ? error.message : "Failed to fetch Jira issue.", "error");
    }
  }

  async function generate() {
    const effectiveContext = context || (jiraData ? `${jiraData.summary}\n\n${jiraData.description}\n\n${jiraData.acceptanceCriteria}` : "");

    try {
      const payload = await http<{ data: TestCase[]; message: string }>("/api/test-cases/generate", {
        method: "POST",
        body: JSON.stringify({
          context: effectiveContext,
          storyId,
          llmProvider: llmConfig.provider,
          jiraStory: jiraData
            ? {
                summary: jiraData.summary,
                description: jiraData.description,
                acceptanceCriteria:
                  jiraData.acceptanceCriteria.startsWith("No explicit acceptance criteria")
                    ? ""
                    : jiraData.acceptanceCriteria,
              }
            : undefined,
        }),
      });

      const createdRows: TestCase[] = [];
      for (const row of payload.data) {
        const created = await http<{ data: TestCase }>("/api/test-cases", {
          method: "POST",
          body: JSON.stringify({ ...row, sprint }),
        });
        createdRows.push(created.data);
      }

      setRecentGeneratedRows((previous) => [...createdRows, ...previous]);
      onStatus(`Generated and saved ${createdRows.length} test cases using ${llmConfig.provider}.`);
      setContext("");
      await onRefresh();
    } catch (error) {
      onStatus(error instanceof Error ? error.message : "Case generation failed.", "error");
    }
  }

  const visibleRows = useMemo(() => {
    const map = new Map<string, TestCase>();
    [...recentGeneratedRows, ...rows].forEach((row) => {
      map.set(`${row.id}-${row.createdAt}`, row);
    });
    return Array.from(map.values());
  }, [recentGeneratedRows, rows]);

  function exportCsv() {
    if (visibleRows.length === 0) {
      onStatus("No test cases available to export.", "error");
      return;
    }

    const headers = [
      "S.No",
      "TestCase_Id",
      "Pre_Condition",
      "Test Data",
      "Test Steps",
      "Expected Steps",
      "UserName",
      "Severity",
      "Priority",
      "Test case Type",
    ];
    const lines = visibleRows.map((row, index) =>
      [
        String(index + 1),
        row.id,
        row.preCondition,
        row.testData,
        row.testSteps,
        row.expectedSteps,
        row.userName,
        row.severity,
        row.priority,
        row.testCaseType,
      ]
        .map((value) => `"${String(value).replace(/"/g, '""')}"`)
        .join(","),
    );

    const csv = [headers.join(","), ...lines].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.href = url;
    link.download = `test-cases-${storyId || "export"}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    onStatus("Test cases exported as CSV.");
  }

  async function clearPreviousTry() {
    if (!storyId.trim()) {
      onStatus("Story ID is required to clear previous test cases.", "error");
      return;
    }

    try {
      const response = await http<{ message: string }>(
        `/api/test-cases?storyId=${encodeURIComponent(storyId.trim())}`,
        { method: "DELETE" },
      );
      setRecentGeneratedRows([]);
      onStatus(response.message);
      await onRefresh();
    } catch (error) {
      onStatus(error instanceof Error ? error.message : "Failed to clear previous test cases.", "error");
    }
  }

  return (
    <div className="space-y-4">
      <div className="panel grid gap-3 p-4 lg:grid-cols-6">
        <input
          value={jiraIssueKey}
          onChange={(event) => setJiraIssueKey(event.target.value)}
          className="rounded-lg border border-[var(--outline)] bg-[var(--bg-soft)] px-3 py-2 text-sm"
          placeholder="Jira Key (e.g., CORE-12345)"
        />
        <div className="rounded-lg border border-[var(--outline)] bg-[#151f37] px-3 py-2 text-xs text-[var(--muted)] lg:col-span-3">
          Using Jira credentials from Settings page
        </div>

        {!hasJiraSettings && (
          <div className="rounded-lg border border-[#ef4444] bg-[#7f1d1d]/30 px-3 py-2 text-xs font-semibold text-[#fecaca] lg:col-span-3">
            Settings incomplete: Please set Jira URL, email, and API token in Settings before fetching.
          </div>
        )}

        <button
          type="button"
          onClick={() => void fetchJiraIssue()}
          disabled={!hasJiraSettings}
          className="rounded-lg border border-[#3b82f6] bg-[#1e3a8a33] px-3 py-2 text-sm font-bold text-[#b4c5ff] hover:bg-[#1e3a8a55] disabled:cursor-not-allowed disabled:border-[#6b7280] disabled:bg-[#1f2937] disabled:text-[#9ca3af]"
        >
          Fetch Jira
        </button>
        <input
          value={storyId}
          onChange={(event) => setStoryId(event.target.value)}
          className="rounded-lg border border-[var(--outline)] bg-[var(--bg-soft)] px-3 py-2 text-sm"
          placeholder="Story ID"
        />

        {jiraData && (
          <div className="lg:col-span-6 rounded-lg border border-[var(--outline)] bg-[#151f37] p-3">
            <div className="text-xs font-bold uppercase tracking-[0.08em] text-[#9eb9ff]">Fetched Jira Content</div>
            <div className="mt-2 text-base font-semibold">{jiraData.key}: {jiraData.summary}</div>
            <div className="mt-1 flex flex-wrap gap-2 text-[11px] text-[var(--muted)]">
              <span className="chip">{jiraData.status}</span>
              <span className="chip">{jiraData.priority}</span>
              <span className="chip">{jiraData.issueType}</span>
            </div>
            <p className="mt-3 text-sm text-[#d9ddf1]">{jiraData.description}</p>
            <p className="mt-2 text-sm text-[#c3c6d7]"><span className="font-semibold text-[#9eb9ff]">Acceptance Criteria:</span> {jiraData.acceptanceCriteria}</p>
          </div>
        )}

        <textarea
          value={context}
          onChange={(event) => setContext(event.target.value)}
          className="min-h-24 rounded-lg border border-[var(--outline)] bg-[var(--bg-soft)] px-3 py-2 text-sm lg:col-span-4"
          placeholder="Paste manual context / acceptance criteria"
        />
        <div className="flex items-center justify-between gap-2 lg:col-span-2">
          <div className="rounded border border-[var(--outline)] bg-[#1c2640] px-2 py-1 text-[11px] font-bold uppercase tracking-[0.08em] text-[#9eb9ff]">
            LLM Used: {llmProviderLabel}
          </div>
          <button type="button" onClick={() => void generate()} className="rounded-lg bg-[var(--primary)] px-3 py-2 text-sm font-bold text-white">
            Generate AI Steps
          </button>
        </div>
      </div>

      <div className="panel overflow-x-auto">
        <div className="flex items-center justify-between border-b border-[var(--outline)] bg-[#111a32] px-3 py-2">
          <div className="text-xs font-bold uppercase tracking-[0.08em] text-[var(--muted)]">
            Generated Cases ({visibleRows.length})
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void clearPreviousTry()}
              className="rounded border border-[#ef4444] bg-[#7f1d1d]/30 px-3 py-1 text-xs font-bold text-[#fecaca] hover:bg-[#7f1d1d]/45"
            >
              Clear Previous Try
            </button>
            <button
              type="button"
              onClick={exportCsv}
              className="rounded border border-[var(--outline)] bg-[#1c2640] px-3 py-1 text-xs font-bold text-[#b4c5ff] hover:bg-[#243152]"
            >
              Export CSV
            </button>
          </div>
        </div>
        <table className="min-w-full text-left text-xs">
          <thead className="bg-[#111a32] text-[var(--muted)]">
            <tr>
              <th className="px-3 py-2">S.No</th>
              <th className="px-3 py-2">TestCase_Id</th>
              <th className="px-3 py-2">Pre_Condition</th>
              <th className="px-3 py-2">Test Data</th>
              <th className="px-3 py-2">Test Steps</th>
              <th className="px-3 py-2">Expected Steps</th>
              <th className="px-3 py-2">UserName</th>
              <th className="px-3 py-2">Severity</th>
              <th className="px-3 py-2">Priority</th>
              <th className="px-3 py-2">Test case Type</th>
            </tr>
          </thead>
          <tbody>
            {visibleRows.map((row, index) => (
              <tr key={`${row.id}-${row.createdAt}`} className="border-t border-[var(--outline)]">
                <td className="px-3 py-2">{index + 1}</td>
                <td className="px-3 py-2 font-mono text-[var(--primary-soft)]">{row.id}</td>
                <td className="px-3 py-2">{row.preCondition}</td>
                <td className="px-3 py-2">{row.testData}</td>
                <td className="px-3 py-2">{row.testSteps}</td>
                <td className="px-3 py-2">{row.expectedSteps}</td>
                <td className="px-3 py-2">{row.userName}</td>
                <td className="px-3 py-2">{row.severity}</td>
                <td className="px-3 py-2">{row.priority}</td>
                <td className="px-3 py-2">{row.testCaseType}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function BugCreator({
  sprint,
  jiraConfig,
  onStatus,
  onRefresh,
}: {
  sprint: string;
  jiraConfig: JiraConfig;
  onStatus: (value: string, level?: StatusLevel) => void;
  onRefresh: () => Promise<void>;
}) {
  const [title, setTitle] = useState("");
  const [severity, setSeverity] = useState("S3");
  const [priority, setPriority] = useState("P2");
  const [description, setDescription] = useState("");
  const [submittedTickets, setSubmittedTickets] = useState<
    Array<{ submittedJiraKey: string; browseUrl: string; createdAt: string }>
  >([]);

  const hasJiraSettings = Boolean(
    jiraConfig.baseUrl.trim() && jiraConfig.email.trim() && jiraConfig.apiToken.trim() && jiraConfig.projectKey.trim(),
  );

  async function createBug(event: FormEvent) {
    event.preventDefault();

    if (!hasJiraSettings) {
      onStatus("Jira settings are incomplete. Configure Jira URL, email, API token, and Project Key in Settings.", "error");
      return;
    }

    try {
      const payload = await http<{
        message: string;
        data: { submittedJiraKey: string; browseUrl: string };
      }>("/api/bugs", {
        method: "POST",
        body: JSON.stringify({
          title,
          severity,
          priority,
          description,
          sprint,
          status: "Open",
          environment: "Staging",
          jiraBaseUrl: jiraConfig.baseUrl,
          jiraEmail: jiraConfig.email,
          jiraApiToken: jiraConfig.apiToken,
          projectKey: jiraConfig.projectKey,
        }),
      });
      onStatus(payload.message);
      setSubmittedTickets((previous) => [
        {
          submittedJiraKey: payload.data.submittedJiraKey,
          browseUrl: payload.data.browseUrl,
          createdAt: new Date().toISOString(),
        },
        ...previous,
      ]);
      setTitle("");
      setDescription("");
      await onRefresh();
    } catch (error) {
      onStatus(error instanceof Error ? error.message : "Bug creation failed.", "error");
    }
  }

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <form onSubmit={createBug} className="panel space-y-3 p-4 lg:col-span-2">
        <h2 className="text-lg font-semibold">Report New Bug To Jira</h2>
        {!hasJiraSettings && (
          <div className="rounded-lg border border-[#ef4444] bg-[#7f1d1d]/30 px-3 py-2 text-xs font-semibold text-[#fecaca]">
            Jira settings are incomplete. Please configure Jira URL, email, API token, and Project Key in Settings.
          </div>
        )}
        <input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Issue title" className="w-full rounded-lg border border-[var(--outline)] bg-[var(--bg-soft)] px-3 py-2 text-sm" />
        <div className="grid grid-cols-2 gap-3">
          <select value={severity} onChange={(event) => setSeverity(event.target.value)} className="rounded-lg border border-[var(--outline)] bg-[var(--bg-soft)] px-3 py-2 text-sm">
            <option>S1</option>
            <option>S2</option>
            <option>S3</option>
            <option>S4</option>
          </select>
          <select value={priority} onChange={(event) => setPriority(event.target.value)} className="rounded-lg border border-[var(--outline)] bg-[var(--bg-soft)] px-3 py-2 text-sm">
            <option>P0</option>
            <option>P1</option>
            <option>P2</option>
            <option>P3</option>
          </select>
        </div>
        <textarea value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Description and steps to reproduce" className="min-h-36 w-full rounded-lg border border-[var(--outline)] bg-[var(--bg-soft)] px-3 py-2 text-sm" />
        <button
          type="submit"
          disabled={!hasJiraSettings}
          className="rounded-lg bg-[var(--primary)] px-4 py-2 text-sm font-bold text-white disabled:cursor-not-allowed disabled:bg-[#4b5563]"
        >
          Submit To Jira
        </button>
      </form>

      <div className="panel p-4">
        <h3 className="text-sm font-bold uppercase tracking-[0.08em] text-[var(--muted)]">Submitted Jira Tickets</h3>
        <div className="mt-3 space-y-2">
          {submittedTickets.length === 0 && (
            <div className="rounded-lg border border-[var(--outline)] bg-[#151f37] p-2 text-xs text-[var(--muted)]">
              No Jira submission yet. Once submitted, only Jira-created ticket keys will be shown here.
            </div>
          )}

          {submittedTickets.map((pair) => (
            <div key={`${pair.submittedJiraKey}-${pair.createdAt}`} className="rounded-lg border border-[var(--outline)] bg-[#151f37] p-2">
              <div className="text-xs text-[var(--muted)]">Jira Created Ticket</div>
              <a
                href={pair.browseUrl}
                target="_blank"
                rel="noreferrer"
                className="font-mono text-sm font-bold text-[#6ee7b7] underline"
              >
                {pair.submittedJiraKey}
              </a>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function ScriptGenerator({ cases, onStatus }: { cases: TestCase[]; onStatus: (value: string, level?: StatusLevel) => void }) {
  const [language, setLanguage] = useState<"typescript" | "javascript">("typescript");
  const [selected, setSelected] = useState<string[]>([]);
  const [generated, setGenerated] = useState("");

  async function generate() {
    const selectedTestCases = cases
      .filter((row) => selected.includes(row.id))
      .map((row) => ({ id: row.id, summary: row.summary }));

    try {
      const payload = await http<{ message: string; data: { script: string } }>("/api/scripts/generate", {
        method: "POST",
        body: JSON.stringify({ language, selectedTestCases, baseUrl: "https://example.test" }),
      });
      setGenerated(payload.data.script);
      onStatus(payload.message);
    } catch (error) {
      onStatus(error instanceof Error ? error.message : "Script generation failed.", "error");
    }
  }

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <div className="panel p-4 lg:col-span-2">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Playwright Script Generator</h2>
          <select value={language} onChange={(event) => setLanguage(event.target.value as "typescript" | "javascript")} className="rounded-lg border border-[var(--outline)] bg-[var(--bg-soft)] px-3 py-2 text-xs">
            <option value="typescript">TypeScript</option>
            <option value="javascript">JavaScript</option>
          </select>
        </div>
        <div className="max-h-64 overflow-auto rounded-lg border border-[var(--outline)]">
          {cases.map((row) => (
            <label key={row.id} className="flex items-center gap-2 border-b border-[var(--outline)] px-3 py-2 text-sm">
              <input
                type="checkbox"
                checked={selected.includes(row.id)}
                onChange={(event) => {
                  setSelected((previous) =>
                    event.target.checked ? [...previous, row.id] : previous.filter((id) => id !== row.id),
                  );
                }}
              />
              <span className="font-mono text-[#b4c5ff]">{row.id}</span>
              <span className="text-[var(--muted)]">{row.summary}</span>
            </label>
          ))}
        </div>
        <button type="button" onClick={() => void generate()} className="mt-3 rounded-lg bg-[var(--primary)] px-4 py-2 text-sm font-bold text-white">
          Generate Playwright Scripts
        </button>
      </div>

      <div className="panel p-4">
        <h3 className="text-sm font-bold uppercase tracking-[0.08em] text-[var(--muted)]">Script Preview</h3>
        <pre className="mt-3 max-h-80 overflow-auto rounded-lg border border-[var(--outline)] bg-[#0a1022] p-3 font-mono text-xs text-[#cde2ff]">
          {generated || "Generated script will appear here."}
        </pre>
      </div>
    </div>
  );
}

function SettingsConnections({
  jiraConfig,
  setJiraConfig,
  llmConfig,
  setLlmConfig,
  onStatus,
}: {
  jiraConfig: JiraConfig;
  setJiraConfig: Dispatch<SetStateAction<JiraConfig>>;
  llmConfig: LlmConfig;
  setLlmConfig: Dispatch<SetStateAction<LlmConfig>>;
  onStatus: (value: string, level?: StatusLevel) => void;
}) {
  const [apiKey, setApiKey] = useState("");
  const [workspace, setWorkspace] = useState("");
  const [bbUser, setBbUser] = useState("");
  const [bbToken, setBbToken] = useState("");

  async function testConnection(body: Record<string, unknown>) {
    try {
      const payload = await http<{ message: string; data: { latencyMs: number } }>("/api/integrations/test", {
        method: "POST",
        body: JSON.stringify(body),
      });
      onStatus(`${payload.message} (${payload.data.latencyMs} ms)`);
    } catch (error) {
      onStatus(error instanceof Error ? error.message : "Connection test failed.", "error");
    }
  }

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <div className="panel space-y-3 p-4">
        <h2 className="text-sm font-bold uppercase tracking-[0.08em] text-[var(--muted)]">LLM Connections</h2>
        <select
          value={llmConfig.provider}
          onChange={(event) => setLlmConfig((previous) => ({ ...previous, provider: event.target.value }))}
          className="rounded-lg border border-[var(--outline)] bg-[var(--bg-soft)] px-3 py-2 text-sm"
        >
          <option value="openai">OpenAI</option>
          <option value="anthropic">Anthropic</option>
          <option value="groq">Groq</option>
          <option value="deepseek">DeepSeek</option>
          <option value="ollama">Local/Ollama</option>
        </select>
        <input value={apiKey} onChange={(event) => setApiKey(event.target.value)} placeholder="API key or local endpoint" className="rounded-lg border border-[var(--outline)] bg-[var(--bg-soft)] px-3 py-2 text-sm" />
        <button
          type="button"
          onClick={() =>
            void testConnection({
              type: "llm",
              provider: llmConfig.provider,
              credentials: llmConfig.provider === "ollama" ? { endpoint: apiKey } : { apiKey },
              dryRun: false,
            })
          }
          className="rounded-lg bg-[var(--primary)] px-3 py-2 text-sm font-bold text-white"
        >
          Test LLM Connection
        </button>
        <div className="text-[11px] text-[var(--muted)]">
          Selected LLM provider is saved and used for Test Case generation.
        </div>
      </div>

      <div className="panel space-y-3 p-4">
        <h2 className="text-sm font-bold uppercase tracking-[0.08em] text-[var(--muted)]">Jira Integration</h2>
        <input
          value={jiraConfig.baseUrl}
          onChange={(event) => setJiraConfig((prev) => ({ ...prev, baseUrl: event.target.value }))}
          placeholder="https://your-org.atlassian.net"
          className="rounded-lg border border-[var(--outline)] bg-[var(--bg-soft)] px-3 py-2 text-sm"
        />
        <input
          value={jiraConfig.email}
          onChange={(event) => setJiraConfig((prev) => ({ ...prev, email: event.target.value }))}
          placeholder="email"
          className="rounded-lg border border-[var(--outline)] bg-[var(--bg-soft)] px-3 py-2 text-sm"
        />
        <input
          value={jiraConfig.apiToken}
          onChange={(event) => setJiraConfig((prev) => ({ ...prev, apiToken: event.target.value }))}
          placeholder="API token"
          className="rounded-lg border border-[var(--outline)] bg-[var(--bg-soft)] px-3 py-2 text-sm"
        />
        <input
          value={jiraConfig.projectKey}
          onChange={(event) => setJiraConfig((prev) => ({ ...prev, projectKey: event.target.value }))}
          placeholder="Project key (e.g., CORE)"
          className="rounded-lg border border-[var(--outline)] bg-[var(--bg-soft)] px-3 py-2 text-sm"
        />
        <button
          type="button"
          onClick={() =>
            void testConnection({
              type: "jira",
              credentials: {
                baseUrl: jiraConfig.baseUrl,
                email: jiraConfig.email,
                apiToken: jiraConfig.apiToken,
              },
              dryRun: false,
            })
          }
          className="rounded-lg bg-[var(--primary)] px-3 py-2 text-sm font-bold text-white"
        >
          Test Jira Connection
        </button>
        <div className="text-[11px] text-[var(--muted)]">These Jira settings are saved locally and reused in Test Case Designer and Bug Creator.</div>
      </div>

      <div className="panel space-y-3 p-4">
        <h2 className="text-sm font-bold uppercase tracking-[0.08em] text-[var(--muted)]">Bitbucket Integration</h2>
        <input value={workspace} onChange={(event) => setWorkspace(event.target.value)} placeholder="workspace" className="rounded-lg border border-[var(--outline)] bg-[var(--bg-soft)] px-3 py-2 text-sm" />
        <input value={bbUser} onChange={(event) => setBbUser(event.target.value)} placeholder="username" className="rounded-lg border border-[var(--outline)] bg-[var(--bg-soft)] px-3 py-2 text-sm" />
        <input value={bbToken} onChange={(event) => setBbToken(event.target.value)} placeholder="app password" className="rounded-lg border border-[var(--outline)] bg-[var(--bg-soft)] px-3 py-2 text-sm" />
        <button
          type="button"
          onClick={() => void testConnection({ type: "bitbucket", credentials: { workspace, username: bbUser, appPassword: bbToken }, dryRun: false })}
          className="rounded-lg bg-[var(--primary)] px-3 py-2 text-sm font-bold text-white"
        >
          Test Bitbucket Connection
        </button>
      </div>
    </div>
  );
}
