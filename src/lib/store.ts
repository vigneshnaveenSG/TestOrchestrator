import dayjs from "dayjs";
import type { Bug, BugStatus, DashboardSummary, TestCaseRow, TestPlan, TestStatus, TrendPoint } from "@/lib/types";

const sprints = ["SPRINT-24", "SPRINT-25", "SPRINT-26"];

let testPlans: TestPlan[] = [
  {
    id: "TP-1001",
    sprint: "SPRINT-25",
    title: "MFA Enterprise Login Validation",
    source: "Jira CORE-12345",
    createdAt: dayjs().subtract(6, "day").toISOString(),
    objective: "Validate MFA entry, fallback and timeout behavior for enterprise accounts.",
  },
  {
    id: "TP-1002",
    sprint: "SPRINT-26",
    title: "Checkout Reliability",
    source: "Manual Story",
    createdAt: dayjs().subtract(2, "day").toISOString(),
    objective: "Ensure guest and authenticated checkout stability during peak load.",
  },
];

let testCases: TestCaseRow[] = [
  {
    id: "TC-MFA-001",
    storyId: "CORE-12345",
    summary: "Enterprise users are redirected to MFA",
    preCondition: "Enterprise flag enabled",
    testData: "test_ent_01",
    testSteps: "Login with enterprise account and valid password",
    expectedSteps: "MFA screen displayed",
    userName: "QA_ADMIN_01",
    severity: "S2",
    priority: "P1",
    testCaseType: "Functional",
    aiTool: "GPT-4o",
    status: "Pass",
    sprint: "SPRINT-25",
    createdAt: dayjs().subtract(5, "day").toISOString(),
  },
  {
    id: "TC-MFA-002",
    storyId: "CORE-12345",
    summary: "Three invalid codes lock session",
    preCondition: "MFA screen active",
    testData: "otp=111111",
    testSteps: "Submit invalid OTP 3 times",
    expectedSteps: "Authentication failed + lock message",
    userName: "QA_ADMIN_01",
    severity: "S1",
    priority: "P0",
    testCaseType: "Negative",
    aiTool: "Claude-3.5",
    status: "Fail",
    sprint: "SPRINT-25",
    createdAt: dayjs().subtract(3, "day").toISOString(),
  },
  {
    id: "TC-CHK-101",
    storyId: "CHECKOUT-890",
    summary: "Guest checkout happy path",
    preCondition: "Payment service online",
    testData: "guest_user_1",
    testSteps: "Add item, fill address, submit order",
    expectedSteps: "Order created successfully",
    userName: "QA_ADMIN_02",
    severity: "S3",
    priority: "P2",
    testCaseType: "Regression",
    aiTool: "DeepSeek",
    status: "NoRun",
    sprint: "SPRINT-26",
    createdAt: dayjs().subtract(1, "day").toISOString(),
  },
];

let bugs: Bug[] = [
  {
    id: "BUG-3301",
    title: "MFA page session timeout not enforced",
    severity: "S2",
    priority: "P1",
    status: "Open",
    environment: "Staging",
    description: "Users remain active after 5 minutes on MFA page.",
    storyId: "CORE-12345",
    sprint: "SPRINT-25",
    createdAt: dayjs().subtract(4, "day").toISOString(),
  },
  {
    id: "BUG-3302",
    title: "Checkout spinner loops indefinitely",
    severity: "S1",
    priority: "P0",
    status: "InProgress",
    environment: "Production",
    description: "Order API timeout does not show failure fallback.",
    storyId: "CHECKOUT-890",
    sprint: "SPRINT-26",
    createdAt: dayjs().subtract(1, "day").toISOString(),
  },
  {
    id: "BUG-3303",
    title: "MFA fallback email sent twice",
    severity: "S3",
    priority: "P2",
    status: "Resolved",
    environment: "Staging",
    description: "Fallback endpoint duplicate event processing.",
    storyId: "CORE-12345",
    sprint: "SPRINT-25",
    createdAt: dayjs().subtract(2, "day").toISOString(),
  },
];

function withinRange(createdAt: string, from?: string, to?: string): boolean {
  const value = dayjs(createdAt);
  if (from && value.isBefore(dayjs(from), "day")) {
    return false;
  }
  if (to && value.isAfter(dayjs(to), "day")) {
    return false;
  }
  return true;
}

function bySprint<T extends { sprint: string }>(rows: T[], sprint?: string): T[] {
  return sprint ? rows.filter((r) => r.sprint === sprint) : rows;
}

export function getDashboard(sprint?: string, from?: string, to?: string) {
  const rangePlans = bySprint(testPlans, sprint).filter((p) => withinRange(p.createdAt, from, to));
  const rangeCases = bySprint(testCases, sprint).filter((c) => withinRange(c.createdAt, from, to));
  const rangeBugs = bySprint(bugs, sprint).filter((b) => withinRange(b.createdAt, from, to));

  const passCount = rangeCases.filter((c) => c.status === "Pass").length;
  const summary: DashboardSummary = {
    openBugs: rangeBugs.filter((b) => b.status === "Open" || b.status === "InProgress").length,
    testPlans: rangePlans.length,
    testCases: rangeCases.length,
    passRate: rangeCases.length > 0 ? Number(((passCount / rangeCases.length) * 100).toFixed(1)) : 0,
  };

  const bugsBySeverity = ["S1", "S2", "S3", "S4"].map((severity) => ({
    severity,
    count: rangeBugs.filter((b) => b.severity === severity).length,
  }));

  const bugStatuses: BugStatus[] = ["Open", "InProgress", "Resolved", "Closed"];
  const bugsByStatus = bugStatuses.map((status) => ({
    status,
    count: rangeBugs.filter((b) => b.status === status).length,
  }));

  const caseStatuses: TestStatus[] = ["Pass", "Fail", "NoRun"];
  const testCasesByStatus = caseStatuses.map((status) => ({
    status,
    count: rangeCases.filter((c) => c.status === status).length,
  }));

  const trend: TrendPoint[] = [];
  for (let i = 13; i >= 0; i -= 1) {
    const date = dayjs().subtract(i, "day").format("YYYY-MM-DD");
    const daily = rangeCases.filter((c) => dayjs(c.createdAt).format("YYYY-MM-DD") === date);
    trend.push({
      date,
      pass: daily.filter((d) => d.status === "Pass").length,
      fail: daily.filter((d) => d.status === "Fail").length,
      norun: daily.filter((d) => d.status === "NoRun").length,
    });
  }

  return {
    summary,
    bugsBySeverity,
    bugsByStatus,
    testCasesByStatus,
    trend,
    sprints,
  };
}

export function listTestPlans(sprint?: string) {
  return bySprint(testPlans, sprint);
}

export function addTestPlan(plan: Omit<TestPlan, "id" | "createdAt">): TestPlan {
  const created: TestPlan = {
    ...plan,
    id: `TP-${1000 + testPlans.length + 1}`,
    createdAt: new Date().toISOString(),
  };
  testPlans = [created, ...testPlans];
  return created;
}

export function listTestCases(sprint?: string) {
  return bySprint(testCases, sprint);
}

export function addTestCase(row: Omit<TestCaseRow, "createdAt">): TestCaseRow {
  let nextId = row.id;
  let suffix = 1;

  // Avoid duplicate IDs when users generate cases multiple times for the same story.
  while (testCases.some((item) => item.id === nextId)) {
    suffix += 1;
    nextId = `${row.id}-${suffix}`;
  }

  const created: TestCaseRow = {
    ...row,
    id: nextId,
    preCondition: row.preCondition || "N/A",
    testData: row.testData || "N/A",
    testSteps: row.testSteps || "N/A",
    expectedSteps: row.expectedSteps || "N/A",
    userName: row.userName || "QA_USER",
    severity: row.severity || "S3",
    priority: row.priority || "P2",
    testCaseType: row.testCaseType || "Functional",
    createdAt: new Date().toISOString(),
  };
  testCases = [created, ...testCases];
  return created;
}

export function removeTestCasesByStory(storyId: string): number {
  const before = testCases.length;
  testCases = testCases.filter((row) => row.storyId !== storyId);
  return before - testCases.length;
}

export function listBugs(sprint?: string) {
  return bySprint(bugs, sprint);
}

export function addBug(input: Omit<Bug, "id" | "createdAt">): Bug {
  const created: Bug = {
    ...input,
    id: `BUG-${3300 + bugs.length + 1}`,
    createdAt: new Date().toISOString(),
  };
  bugs = [created, ...bugs];
  return created;
}
