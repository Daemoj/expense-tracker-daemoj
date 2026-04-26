# AI Usage: UI/UX Design

**Tool used:** Claude (Anthropic)

## Prompt

> Design a dashboard layout for an expense tracker app. The user should see their financial state for a selected month at a glance, with deeper detail accessible without leaving the page. Use a dark theme with gold accents for a sleek, professional feel.

## Output: Dashboard Layout

The AI proposed a four-zone vertical layout:

### Zone 1 — Header (full width)
- Personalized greeting on the left ("Welcome back, [Name]")
- Month selector dropdown on the right
- Subtitle: "Here's how your money is moving."

### Zone 2 — Hero metrics row (4 cards)
1. **Net balance** — primary card with subtle gold gradient, shows income minus expenses for the month, plus transaction count
2. **Income** — green up-arrow icon, total income for month
3. **Expenses** — red down-arrow icon, total expenses for month
4. **Monthly budget goal** — shows current spend vs. user's overall budget goal with a progress bar; if no goal set, shows a CTA link to the profile page

### Zone 3 — Alert banner (conditional, full width)
- Appears only if any budgets are warning or exceeded
- Amber color scheme with warning icon
- Lists affected categories and their percentages
- "View budgets" button on the right

### Zone 4 — Charts row (two columns)
- **Left (40% width):** Category spending pie chart (donut style) with legend on the right side. Empty state message if no expenses.
- **Right (60% width):** 6-month income vs. expense bar chart. Grouped bars per month, green for income, red for expense.

### Zone 5 — Bottom row (two columns)
- **Left:** Budget vs. actual list — each budget as a row with category icon/name, spent/limit numbers, and a colored progress bar. Link to manage budgets.
- **Right:** Recent transactions — 5 most recent, with category icon, name, date, and amount (color-coded by type). Link to full list.

## Color & Visual System
- Background: near-black (#0D0D0F) with elevated surfaces (#1A1A1E)
- Primary accent: gold (#FFD700) for branding, key metrics, and the active sidebar item
- Income: green (#52B788)
- Expenses: red (#E63946)
- Warnings: amber (#F4A261)
- Border/divider: subtle dark gray (#2E2E36)
- All interactive elements have hover states with gold border highlights

