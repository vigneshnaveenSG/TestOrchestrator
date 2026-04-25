# Findings

- Attached HTML files use a consistent dark 'developer console' design language with high data density.
- Core modules required by user:
  - Dashboard
  - Test Plan Generator
  - Test Case Designer
  - Bug Creator
  - Playwright Script Generator
  - Settings/Integrations
- Settings screen explicitly requires testable integration forms for LLM providers, Jira, and Bitbucket.
- Dashboard requires date range/sprint filtering and bug/test metrics visualization by status and severity.
- Project must be Node.js-hostable and Vercel compatible.
- Approach selected: Next.js (React frontend + Node runtime API routes) for unified deployment.
- Test case generation quality improves when full Jira summary + description are always parsed and acceptance criteria remain optional.
- Jira placeholders like "No explicit acceptance criteria" should be treated as missing AC, not as testable requirements.
- Priority values for generated test cases now follow business-risk labels (`High`/`Medium`/`Low`) while legacy `P0`-`P3` compatibility remains in shared types.
