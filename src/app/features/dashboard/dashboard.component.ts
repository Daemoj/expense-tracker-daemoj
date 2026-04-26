import { Component, inject, computed } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NgxEchartsDirective } from 'ngx-echarts';
import { EChartsOption } from 'echarts';
import { CurrencyPipe, DatePipe, DecimalPipe } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { DashboardService } from '../../core/services/dashboard.service';
import { TransactionsService } from '../../core/services/transactions.service';
import { CategoriesService } from '../../core/services/categories.service';
import { BudgetsService, toYearMonth } from '../../core/services/budgets.service';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    RouterLink,
    NgxEchartsDirective,
    CurrencyPipe, DatePipe, DecimalPipe,
    MatCardModule, MatIconModule, MatButtonModule,
    MatProgressBarModule, MatFormFieldModule, MatSelectModule,
  ],
  template: `
    <div class="page-header">
      <div>
        <h1 class="page-title">
          Welcome back<span class="gold-accent">{{ greetingName() }}</span>
        </h1>
        <p class="muted-text">Here's how your money is moving.</p>
      </div>
      <mat-form-field appearance="outline" class="month-picker">
        <mat-label>Month</mat-label>
        <mat-select [value]="budgetsService.selectedMonth()"
                    (selectionChange)="budgetsService.setSelectedMonth($event.value)">
          @for (m of monthOptions; track m.value) {
            <mat-option [value]="m.value">{{ m.label }}</mat-option>
          }
        </mat-select>
      </mat-form-field>
    </div>

    <!-- Hero summary cards -->
    <div class="hero-row">
      <mat-card class="hero-card net-card">
        <span class="hero-label">Net balance</span>
        <span class="hero-value"
              [class.income]="dashboard.monthNet() >= 0"
              [class.expense]="dashboard.monthNet() < 0">
          {{ dashboard.monthNet() | currency }}
        </span>
        <span class="hero-sublabel">
          {{ dashboard.transactionCount() }} transactions this month
        </span>
      </mat-card>
      <mat-card class="hero-card">
        <span class="hero-label">
          <mat-icon class="hero-icon income-icon">trending_up</mat-icon>
          Income
        </span>
        <span class="hero-value income">{{ dashboard.monthIncome() | currency }}</span>
      </mat-card>
      <mat-card class="hero-card">
        <span class="hero-label">
          <mat-icon class="hero-icon expense-icon">trending_down</mat-icon>
          Expenses
        </span>
        <span class="hero-value expense">{{ dashboard.monthExpense() | currency }}</span>
      </mat-card>
      <mat-card class="hero-card budget-progress-card">
        <span class="hero-label">Monthly budget goal</span>
        @if (auth.userProfile()?.monthlyBudget && auth.userProfile()!.monthlyBudget > 0) {
          <span class="hero-value">
            {{ dashboard.monthExpense() | currency }} / {{ auth.userProfile()!.monthlyBudget | currency }}
          </span>
          <mat-progress-bar
            [mode]="'determinate'"
            [value]="overallBudgetPercent() > 100 ? 100 : overallBudgetPercent()"
            [color]="overallBudgetPercent() > 100 ? 'warn' : 'primary'">
          </mat-progress-bar>
          <span class="hero-sublabel">{{ overallBudgetPercent() | number:'1.0-0' }}% used</span>
        } @else {
          <span class="hero-value muted-text not-set">Not set</span>
          <a routerLink="/profile" class="set-link gold-accent">Set a goal →</a>
        }
      </mat-card>
    </div>

    <!-- Budget alerts -->
    @if (budgetsService.budgetAlerts().length > 0) {
      <mat-card class="alerts-banner">
        <mat-icon class="alert-icon">warning</mat-icon>
        <div class="alerts-content">
          <strong>{{ budgetsService.budgetAlerts().length }} budget alert(s) for this month</strong>
          <p class="muted-text alert-detail">
            @for (a of budgetsService.budgetAlerts(); track a.budget.id; let last = $last) {
              {{ categoryName(a.budget.categoryId) }} ({{ a.percentUsed | number:'1.0-0' }}%){{ last ? '' : ' · ' }}
            }
          </p>
        </div>
        <a mat-stroked-button routerLink="/budgets">View budgets</a>
      </mat-card>
    }

    <!-- Charts row -->
    <div class="charts-row">
      <mat-card class="chart-card">
        <div class="chart-header">
          <h3>Spending by category</h3>
          <span class="muted-text">{{ formatMonth(dashboard.selectedMonth()) }}</span>
        </div>
        @if (dashboard.categoryBreakdown().length === 0) {
          <div class="chart-empty">
            <mat-icon>pie_chart</mat-icon>
            <p>No expenses this month</p>
          </div>
        } @else {
          <div echarts [options]="pieOptions()" class="chart"></div>
        }
      </mat-card>

      <mat-card class="chart-card">
        <div class="chart-header">
          <h3>Income vs expenses</h3>
          <span class="muted-text">Last 6 months</span>
        </div>
        @if (hasAnyTransactions()) {
          <div echarts [options]="barOptions()" class="chart"></div>
        } @else {
          <div class="chart-empty">
            <mat-icon>bar_chart</mat-icon>
            <p>No transaction history yet</p>
          </div>
        }
      </mat-card>
    </div>

    <!-- Budget comparison + recent transactions -->
    <div class="bottom-row">
      <mat-card class="bottom-card">
        <div class="chart-header">
          <h3>Budget vs actual</h3>
          <a routerLink="/budgets" class="muted-text view-all">Manage →</a>
        </div>
        @if (budgetsService.budgetStatuses().length === 0) {
          <div class="chart-empty small">
            <mat-icon>account_balance_wallet</mat-icon>
            <p>No budgets set for this month</p>
          </div>
        } @else {
          <div class="budget-compare-list">
            @for (status of budgetsService.budgetStatuses(); track status.budget.id) {
              <div class="budget-compare-row">
                <div class="bcr-header">
                  <span class="bcr-name">
                    <mat-icon [style.color]="categoryColor(status.budget.categoryId)" class="bcr-icon">
                      {{ categoryIcon(status.budget.categoryId) }}
                    </mat-icon>
                    {{ categoryName(status.budget.categoryId) }}
                  </span>
                  <span class="bcr-amounts">
                    {{ status.spent | currency }} / {{ status.budget.monthlyLimit | currency }}
                  </span>
                </div>
                <mat-progress-bar
                  [mode]="'determinate'"
                  [value]="status.percentUsed > 100 ? 100 : status.percentUsed"
                  [color]="status.status === 'exceeded' ? 'warn' : status.status === 'warning' ? 'accent' : 'primary'">
                </mat-progress-bar>
              </div>
            }
          </div>
        }
      </mat-card>

      <mat-card class="bottom-card">
        <div class="chart-header">
          <h3>Recent transactions</h3>
          <a routerLink="/transactions" class="muted-text view-all">View all →</a>
        </div>
        @if (dashboard.recentTransactions().length === 0) {
          <div class="chart-empty small">
            <mat-icon>receipt_long</mat-icon>
            <p>No transactions yet</p>
          </div>
        } @else {
          <div class="recent-list">
            @for (tx of dashboard.recentTransactions(); track tx.id) {
              <div class="recent-row">
                <div class="recent-icon-wrap" [style.background]="categoryColor(tx.categoryId) + '22'">
                  <mat-icon [style.color]="categoryColor(tx.categoryId)">
                    {{ categoryIcon(tx.categoryId) }}
                  </mat-icon>
                </div>
                <div class="recent-info">
                  <span class="recent-name">{{ categoryName(tx.categoryId) }}</span>
                  <span class="recent-date muted-text">{{ tx.date | date:'mediumDate' }}</span>
                </div>
                <span class="recent-amount" [class.income]="tx.type === 'income'" [class.expense]="tx.type === 'expense'">
                  {{ tx.type === 'income' ? '+' : '-' }}{{ tx.amount | currency }}
                </span>
              </div>
            }
          </div>
        }
      </mat-card>
    </div>
  `,
  styles: [`
    .page-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      margin-bottom: 24px;
      gap: 16px;
      flex-wrap: wrap;
    }
    .page-title {
      color: var(--text-primary);
      margin: 0 0 4px;
      font-size: 28px;
      font-weight: 500;
    }
    .month-picker { width: 200px; }

    /* Hero row */
    .hero-row {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 16px;
      margin-bottom: 24px;
    }
    @media (max-width: 1100px) {
      .hero-row { grid-template-columns: repeat(2, 1fr); }
    }
    .hero-card {
      padding: 20px;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .net-card {
      background: linear-gradient(135deg, rgba(255, 215, 0, 0.08), rgba(255, 215, 0, 0.02)) !important;
      border-color: rgba(255, 215, 0, 0.3) !important;
    }
    .hero-label {
      font-size: 12px;
      color: var(--text-muted);
      text-transform: uppercase;
      letter-spacing: 0.5px;
      display: flex;
      align-items: center;
      gap: 6px;
    }
    .hero-icon { font-size: 16px; width: 16px; height: 16px; }
    .income-icon { color: var(--success); }
    .expense-icon { color: var(--danger); }
    .hero-value { font-size: 28px; font-weight: 600; }
    .hero-value.not-set { font-size: 18px; }
    .hero-sublabel { font-size: 12px; color: var(--text-muted); margin-top: 4px; }
    .income { color: var(--success); }
    .expense { color: var(--danger); }
    .set-link { font-size: 14px; text-decoration: none; }
    .budget-progress-card mat-progress-bar { margin-top: 8px; border-radius: 4px; overflow: hidden; }

    /* Alerts */
    .alerts-banner {
      display: flex;
      gap: 16px;
      align-items: center;
      padding: 16px 20px;
      margin-bottom: 24px;
      background: rgba(244, 162, 97, 0.08) !important;
      border-color: #F4A261 !important;
    }
    .alert-icon { color: #F4A261; font-size: 28px; width: 28px; height: 28px; }
    .alerts-content { flex: 1; }
    .alert-detail { margin: 4px 0 0; font-size: 13px; }

    /* Charts */
    .charts-row {
      display: grid;
      grid-template-columns: 1fr 1.5fr;
      gap: 16px;
      margin-bottom: 24px;
    }
    @media (max-width: 1100px) {
      .charts-row { grid-template-columns: 1fr; }
    }
    .chart-card {
      padding: 20px;
      min-height: 360px;
      display: flex;
      flex-direction: column;
    }
    .chart-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 16px;
    }
    .chart-header h3 { margin: 0; font-size: 16px; font-weight: 500; }
    .chart {
      flex: 1;
      min-height: 300px;
      width: 100%;
    }
    .chart-empty {
      flex: 1;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      color: var(--text-muted);
      gap: 8px;
    }
    .chart-empty mat-icon { font-size: 48px; width: 48px; height: 48px; opacity: 0.4; }
    .chart-empty.small mat-icon { font-size: 36px; width: 36px; height: 36px; }
    .chart-empty p { margin: 0; }
    .view-all { text-decoration: none; font-size: 13px; }

    /* Bottom row */
    .bottom-row {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 16px;
    }
    @media (max-width: 900px) {
      .bottom-row { grid-template-columns: 1fr; }
    }
    .bottom-card {
      padding: 20px;
      min-height: 280px;
    }

    /* Budget comparison */
    .budget-compare-list {
      display: flex;
      flex-direction: column;
      gap: 14px;
    }
    .bcr-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 6px;
    }
    .bcr-name {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      font-size: 14px;
    }
    .bcr-icon { font-size: 18px; width: 18px; height: 18px; }
    .bcr-amounts { font-size: 13px; color: var(--text-muted); }

    /* Recent transactions */
    .recent-list {
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
    .recent-row {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 8px 0;
      border-bottom: 1px solid var(--border);
    }
    .recent-row:last-child { border-bottom: none; }
    .recent-icon-wrap {
      width: 36px;
      height: 36px;
      border-radius: 8px;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }
    .recent-icon-wrap mat-icon { font-size: 18px; width: 18px; height: 18px; }
    .recent-info { flex: 1; display: flex; flex-direction: column; min-width: 0; }
    .recent-name { font-size: 14px; font-weight: 500; }
    .recent-date { font-size: 12px; }
    .recent-amount { font-size: 14px; font-weight: 600; }
  `],
})
export class DashboardComponent {
  dashboard = inject(DashboardService);
  txService = inject(TransactionsService);
  categoriesService = inject(CategoriesService);
  budgetsService = inject(BudgetsService);
  auth = inject(AuthService);

  // Same month options as budgets — keeps the picker consistent
  monthOptions = (() => {
    const opts: { value: string; label: string }[] = [];
    const now = new Date();
    for (let offset = -6; offset <= 6; offset++) {
      const d = new Date(now.getFullYear(), now.getMonth() + offset, 1);
      opts.push({
        value: toYearMonth(d),
        label: d.toLocaleString('default', { month: 'long', year: 'numeric' }),
      });
    }
    return opts;
  })();

  greetingName = computed(() => {
    const name = this.auth.userProfile()?.displayName;
    return name ? `, ${name.split(' ')[0]}` : '';
  });

  hasAnyTransactions = computed(() =>
    this.dashboard.sixMonthComparison().some(m => m.income > 0 || m.expense > 0)
  );

  overallBudgetPercent = computed(() => {
    const goal = this.auth.userProfile()?.monthlyBudget ?? 0;
    if (goal === 0) return 0;
    return (this.dashboard.monthExpense() / goal) * 100;
  });

  // ECharts config for the category pie chart.
  // Recomputed reactively whenever categoryBreakdown changes.
  pieOptions = computed<EChartsOption>(() => {
    const breakdown = this.dashboard.categoryBreakdown();
    return {
      tooltip: {
        trigger: 'item',
        formatter: '{b}<br/>${c} ({d}%)',
        backgroundColor: '#25252B',
        borderColor: '#2E2E36',
        textStyle: { color: '#F5F5F7' },
      },
      legend: {
        orient: 'vertical',
        right: 0,
        top: 'middle',
        textStyle: { color: '#A0A0A8', fontSize: 12 },
        itemWidth: 12,
        itemHeight: 12,
      },
      series: [
        {
          name: 'Spending',
          type: 'pie',
          radius: ['45%', '75%'],
          center: ['38%', '50%'],
          avoidLabelOverlap: true,
          itemStyle: {
            borderRadius: 6,
            borderColor: '#1A1A1E',
            borderWidth: 2,
          },
          label: { show: false },
          emphasis: {
            itemStyle: {
              shadowBlur: 10,
              shadowColor: 'rgba(255, 215, 0, 0.4)',
            },
          },
          data: breakdown.map(b => ({
            name: b.name,
            value: Number(b.amount.toFixed(2)),
            itemStyle: { color: b.color },
          })),
        },
      ],
    };
  });

  // ECharts config for the income vs expense bar chart.
  barOptions = computed<EChartsOption>(() => {
    const data = this.dashboard.sixMonthComparison();
    return {
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        backgroundColor: '#25252B',
        borderColor: '#2E2E36',
        textStyle: { color: '#F5F5F7' },
        valueFormatter: (v: any) => `$${Number(v).toLocaleString()}`,
      },
      legend: {
        data: ['Income', 'Expenses'],
        textStyle: { color: '#A0A0A8' },
        top: 0,
        right: 0,
      },
      grid: { top: 36, left: 50, right: 16, bottom: 24 },
      xAxis: {
        type: 'category',
        data: data.map(d => d.label),
        axisLabel: { color: '#A0A0A8' },
        axisLine: { lineStyle: { color: '#2E2E36' } },
      },
      yAxis: {
        type: 'value',
        axisLabel: {
          color: '#A0A0A8',
          formatter: (v: number) => `$${v}`,
        },
        splitLine: { lineStyle: { color: '#2E2E36' } },
      },
      series: [
        {
          name: 'Income',
          type: 'bar',
          data: data.map(d => Number(d.income.toFixed(2))),
          itemStyle: { color: '#52B788', borderRadius: [4, 4, 0, 0] },
        },
        {
          name: 'Expenses',
          type: 'bar',
          data: data.map(d => Number(d.expense.toFixed(2))),
          itemStyle: { color: '#E63946', borderRadius: [4, 4, 0, 0] },
        },
      ],
    };
  });

  formatMonth(ym: string): string {
    const [year, month] = ym.split('-').map(Number);
    return new Date(year, month - 1).toLocaleString('default', { month: 'long', year: 'numeric' });
  }

  categoryName(id: string): string {
    return this.categoriesService.categoriesById().get(id)?.name ?? 'Uncategorized';
  }
  categoryIcon(id: string): string {
    return this.categoriesService.categoriesById().get(id)?.icon ?? 'help_outline';
  }
  categoryColor(id: string): string {
    return this.categoriesService.categoriesById().get(id)?.color ?? '#8D99AE';
  }
}