# AI Usage: Requirement Generation

**Tool used:** Claude (Anthropic)

## Prompt

> Generate 5 user stories for an expense tracker web application that targets individuals managing personal finances. The app should support transaction tracking (income and expenses), category management, monthly budgets, and visual analytics.

## Output: User Stories

### Story 1 — Quick transaction entry
**As a** working professional tracking my daily spending,
**I want to** add an expense in under 10 seconds with just amount, category, and date,
**So that** I can log purchases without breaking my flow during a busy day.

**Acceptance criteria:**
- "New transaction" button is visible from any page in the app
- Dialog opens with sensible defaults (today's date, expense type)
- Form has 4 required fields: type, amount, category, date
- Notes field is optional
- After saving, the transaction appears immediately in the list without a page refresh

### Story 2 — Spending visibility
**As a** budget-conscious user,
**I want to** see at a glance how much I've spent this month broken down by category,
**So that** I can identify which spending areas are pulling me over budget.

**Acceptance criteria:**
- Dashboard displays a pie chart of category-wise expenses for the selected month
- Chart updates immediately when new expenses are added
- Hovering each slice shows the dollar amount and percentage
- A legend lists all categories with their assigned color

### Story 3 — Budget alerts
**As a** user trying to limit discretionary spending,
**I want to** be alerted when I'm approaching or have exceeded a category budget,
**So that** I can adjust my behavior before going over.

**Acceptance criteria:**
- User can set a monthly spending limit per category
- Each budget shows a progress bar reflecting current spending
- Status pill shows "On track" (<80%), "Near limit" (80–99%), or "Over budget" (≥100%)
- Dashboard surfaces all warning/exceeded budgets in a banner

### Story 4 — Historical comparison
**As a** user planning my future budget,
**I want to** see income vs. expenses for the last 6 months side-by-side,
**So that** I can spot seasonal trends and set realistic goals.

**Acceptance criteria:**
- Dashboard shows a grouped bar chart with income (green) and expenses (red) for each of the last 6 months
- Tooltips on hover show exact dollar amounts
- Months are labeled with abbreviated month name and 2-digit year
- Chart works correctly even when some months have no transactions

### Story 5 — Filtered transaction search
**As a** user reconciling my bank statement,
**I want to** filter my transactions by date range, category, amount range, and type simultaneously,
**So that** I can find a specific transaction or audit a category in a given period.

**Acceptance criteria:**
- All four filter types can be applied at once
- Filter results update instantly without a "search" button
- A "Clear" button resets all filters
- Summary cards (income/expense/net) at the top reflect the filtered subset

