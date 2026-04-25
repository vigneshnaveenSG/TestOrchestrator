export type Severity = "S1" | "S2" | "S3" | "S4";
export type Priority = "P0" | "P1" | "P2" | "P3" | "High" | "Medium" | "Low";
export type BugStatus = "Open" | "InProgress" | "Resolved" | "Closed";
export type TestStatus = "Pass" | "Fail" | "NoRun";

export interface TestPlan {
  id: string;
  sprint: string;
  title: string;
  source: string;
  createdAt: string;
  objective: string;
}

export interface TestCaseRow {
  id: string;
  storyId: string;
  summary: string;
  preCondition: string;
  testData: string;
  testSteps: string;
  expectedSteps: string;
  userName: string;
  severity: Severity;
  priority: Priority;
  testCaseType: "Functional" | "Regression" | "Positive" | "Negative" | "Edge";
  aiTool: string;
  status: TestStatus;
  sprint: string;
  createdAt: string;
}

export interface Bug {
  id: string;
  title: string;
  severity: Severity;
  priority: Priority;
  status: BugStatus;
  environment: "Production" | "Staging" | "Local";
  description: string;
  storyId: string;
  sprint: string;
  createdAt: string;
}

export interface DashboardSummary {
  openBugs: number;
  testPlans: number;
  testCases: number;
  passRate: number;
}

export interface TrendPoint {
  date: string;
  pass: number;
  fail: number;
  norun: number;
}
