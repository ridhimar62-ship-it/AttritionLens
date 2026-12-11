import type {
  AnalyticsResult,
  BusinessStory,
  DepartmentStat,
  EmployeeRecord,
  ExitReasonStat,
  ExitTypeStat,
  FactorAnalysis,
  FactorBucket,
  FactorKey,
  FilterState,
  KpiMetrics,
  RetentionRecommendation,
  SalaryUnit,
  SatisfactionStat,
  StoryActionItem,
} from '../types/hr';

const SATISFACTION_LABELS_5: Record<number, string> = {
  1: '1 · Very Low',
  2: '2 · Low',
  3: '3 · Moderate',
  4: '4 · High',
  5: '5 · Very High',
};

const SATISFACTION_LABELS_4: Record<number, string> = {
  1: '1 · Low',
  2: '2 · Moderate',
  3: '3 · High',
  4: '4 · Very High',
};

const MANAGER_LABELS: Record<number, string> = {
  1: '1 · Needs Support',
  2: '2 · Developing',
  3: '3 · Effective',
  4: '4 · Strong',
  5: '5 · Exceptional',
};

const PERFORMANCE_LABELS_5: Record<number, string> = {
  1: '1 · Needs Improvement',
  2: '2 · Developing',
  3: '3 · Meets',
  4: '4 · Exceeds',
  5: '5 · Exceptional',
};

const PERFORMANCE_LABELS_4: Record<number, string> = {
  1: '1 · Below',
  2: '2 · Meets',
  3: '3 · Exceeds',
  4: '4 · Outstanding',
};

const JOB_LEVEL_ORDER = [
  'l1 entry',
  'entry',
  'junior',
  'associate',
  'l2 executive',
  'mid-level',
  'mid',
  'senior',
  'lead',
  'l3 manager',
  'manager',
  'l4 senior manager',
  'senior manager',
  'director',
  'vp',
  'executive',
];

export function getFilterOptions(records: EmployeeRecord[]) {
  const departments = Array.from(new Set(records.map((r) => r.department))).sort((a, b) =>
    a.localeCompare(b)
  );
  const jobLevels = Array.from(new Set(records.map((r) => r.jobLevel))).sort((a, b) => {
    const idxA = JOB_LEVEL_ORDER.findIndex((lvl) => lvl === a.toLowerCase());
    const idxB = JOB_LEVEL_ORDER.findIndex((lvl) => lvl === b.toLowerCase());
    if (idxA !== -1 && idxB !== -1) return idxA - idxB;
    if (idxA !== -1) return -1;
    if (idxB !== -1) return 1;
    return a.localeCompare(b);
  });
  const locations = Array.from(new Set(records.map((r) => r.location))).sort((a, b) =>
    a.localeCompare(b)
  );

  return { departments, jobLevels, locations };
}

export function filterRecords(records: EmployeeRecord[], filters: FilterState): EmployeeRecord[] {
  return records.filter((r) => {
    if (filters.department !== 'All' && r.department !== filters.department) return false;
    if (filters.jobLevel !== 'All' && r.jobLevel !== filters.jobLevel) return false;
    if (filters.location !== 'All' && r.location !== filters.location) return false;
    return true;
  });
}

function pct(numerator: number, denominator: number): number {
  if (denominator <= 0) return 0;
  return Number(((numerator / denominator) * 100).toFixed(1));
}

function mean(values: number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((acc, v) => acc + v, 0) / values.length;
}

export function detectSalaryUnit(records: EmployeeRecord[]): SalaryUnit {
  const values = records.map((r) => r.annualSalary).filter((s) => s > 0);
  if (values.length === 0) return 'lakh';
  const sorted = [...values].sort((a, b) => a - b);
  const median = sorted[Math.floor(sorted.length / 2)];
  if (median < 250) return 'lakh';
  if (median >= 300000) return 'inr';
  return 'usd';
}

export function formatSalary(value: number, unit: SalaryUnit = 'lakh'): string {
  if (!Number.isFinite(value) || value === 0) {
    return unit === 'usd' ? '$0' : unit === 'lakh' ? '₹0.00L' : '₹0';
  }
  if (unit === 'lakh') {
    return `₹${value.toFixed(2)}L`;
  }
  if (unit === 'inr') {
    return `₹${Math.round(value).toLocaleString('en-IN')}`;
  }
  if (value >= 1000000) {
    return `$${(value / 1000000).toFixed(2)}M`;
  }
  return `$${Math.round(value).toLocaleString('en-US')}`;
}

export function formatCompactSalary(value: number, unit: SalaryUnit = 'lakh'): string {
  if (!Number.isFinite(value) || value === 0) {
    return unit === 'usd' ? '$0' : unit === 'lakh' ? '₹0L' : '₹0';
  }
  if (unit === 'lakh') {
    return `₹${value.toFixed(1)}L`;
  }
  const symbol = unit === 'inr' ? '₹' : '$';
  if (value >= 1000000) return `${symbol}${(value / 1000000).toFixed(1)}M`;
  if (value >= 1000) return `${symbol}${Math.round(value / 1000)}k`;
  return `${symbol}${Math.round(value)}`;
}

function buildFactorBuckets(
  records: EmployeeRecord[],
  groups: Array<{ label: string; shortLabel: string; predicate: (r: EmployeeRecord) => boolean }>
): FactorBucket[] {
  const totalExits = records.filter((r) => r.attrition).length;
  return groups.map((g) => {
    const subset = records.filter(g.predicate);
    const exits = subset.filter((r) => r.attrition).length;
    return {
      label: g.label,
      shortLabel: g.shortLabel,
      headcount: subset.length,
      exits,
      attritionRate: pct(exits, subset.length),
      shareOfExits: pct(exits, totalExits),
    };
  });
}

function finalizeFactor(
  key: FactorKey,
  title: string,
  subtitle: string,
  buckets: FactorBucket[],
  leaverMeanText: string,
  activeMeanText: string,
  associationBuilder: (highest: FactorBucket | null, lowest: FactorBucket | null, spreadPp: number) => string
): FactorAnalysis {
  const populated = buckets.filter((b) => b.headcount > 0);
  if (populated.length === 0) {
    return {
      key,
      title,
      subtitle,
      buckets,
      highestBucket: null,
      lowestBucket: null,
      spreadPp: 0,
      leaverMeanText,
      activeMeanText,
      associationSummary: 'No employee records match the active filter selection for this factor.',
    };
  }

  const sortedByRate = [...populated].sort((a, b) => b.attritionRate - a.attritionRate);
  const highest = sortedByRate[0];
  const lowest = sortedByRate[sortedByRate.length - 1];
  const spreadPp = Number((highest.attritionRate - lowest.attritionRate).toFixed(1));

  return {
    key,
    title,
    subtitle,
    buckets,
    highestBucket: highest,
    lowestBucket: lowest,
    spreadPp,
    leaverMeanText,
    activeMeanText,
    associationSummary: associationBuilder(highest, lowest, spreadPp),
  };
}

function computeQuartileThresholds(values: number[]): [number, number, number] {
  if (values.length === 0) return [5, 8, 15];
  const sorted = [...values].sort((a, b) => a - b);
  const at = (q: number) => sorted[Math.min(sorted.length - 1, Math.floor(q * (sorted.length - 1)))];
  return [at(0.25), at(0.5), at(0.75)];
}

function buildScopeLabel(filters: FilterState): string {
  const parts: string[] = [];
  if (filters.department !== 'All') parts.push(filters.department);
  if (filters.jobLevel !== 'All') parts.push(filters.jobLevel);
  if (filters.location !== 'All') parts.push(filters.location);
  return parts.length === 0 ? 'All Departments · All Job Levels · All Locations' : parts.join(' · ');
}

export function computeAnalytics(
  filtered: EmployeeRecord[],
  allRecords: EmployeeRecord[],
  filters: FilterState
): AnalyticsResult {
  const totalHeadcount = filtered.length;
  const exited = filtered.filter((r) => r.attrition);
  const active = filtered.filter((r) => !r.attrition);
  const totalExits = exited.length;
  const activeCount = active.length;
  const attritionRate = pct(totalExits, totalHeadcount);

  const allExits = allRecords.filter((r) => r.attrition).length;
  const baselineAttritionRate = pct(allExits, allRecords.length);

  const avgTenureLeft = Number(mean(exited.map((r) => r.tenureYears)).toFixed(2));
  const avgTenureActive = Number(mean(active.map((r) => r.tenureYears)).toFixed(2));

  const voluntaryExits = exited.filter((r) => r.exitType.toLowerCase() === 'voluntary').length;
  const otherExits = totalExits - voluntaryExits;
  const voluntaryExitShare = pct(voluntaryExits, totalExits);
  const otherExitShare = pct(otherExits, totalExits);
  const headcountShareOfTotal = pct(totalHeadcount, allRecords.length);

  const kpis: KpiMetrics = {
    totalHeadcount,
    totalExits,
    activeCount,
    attritionRate,
    baselineAttritionRate,
    avgTenureLeft,
    avgTenureActive,
    voluntaryExits,
    otherExits,
    voluntaryExitShare,
    otherExitShare,
    headcountShareOfTotal,
  };

  // Detect exact dataset scales without distorting uploaded values
  const salaryUnit = detectSalaryUnit(allRecords.length > 0 ? allRecords : filtered);
  const satisfactionMax = allRecords.some((r) => r.jobSatisfaction > 4) ? 5 : 4;
  const performanceMax = allRecords.some((r) => r.performanceRating > 4) ? 5 : 4;
  const satLabels = satisfactionMax === 5 ? SATISFACTION_LABELS_5 : SATISFACTION_LABELS_4;
  const perfLabels = performanceMax === 5 ? PERFORMANCE_LABELS_5 : PERFORMANCE_LABELS_4;

  // 1. Department-wise attrition rate
  const deptMap = new Map<string, EmployeeRecord[]>();
  for (const r of filtered) {
    const list = deptMap.get(r.department) ?? [];
    list.push(r);
    deptMap.set(r.department, list);
  }
  const departmentStats: DepartmentStat[] = Array.from(deptMap.entries())
    .map(([department, rows]) => {
      const deptExits = rows.filter((r) => r.attrition);
      return {
        department,
        headcount: rows.length,
        exits: deptExits.length,
        attritionRate: pct(deptExits.length, rows.length),
        avgTenureLeft: Number(mean(deptExits.map((r) => r.tenureYears)).toFixed(2)),
      };
    })
    .sort((a, b) => b.attritionRate - a.attritionRate || b.exits - a.exits);

  // 2. Attrition by exit type (distinguishing Voluntary vs Other/Involuntary exits)
  const exitMap = new Map<string, number>();
  for (const r of exited) {
    const label = r.exitType && r.exitType !== 'Active' ? r.exitType : 'Other';
    exitMap.set(label, (exitMap.get(label) ?? 0) + 1);
  }
  const exitTypeStats: ExitTypeStat[] = Array.from(exitMap.entries())
    .map(([exitType, count]) => ({
      exitType,
      category: (exitType.toLowerCase() === 'voluntary' ? 'Voluntary' : 'Other') as 'Voluntary' | 'Other',
      count,
      share: pct(count, totalExits),
    }))
    .sort((a, b) => {
      if (a.category !== b.category) return a.category === 'Voluntary' ? -1 : 1;
      return b.count - a.count;
    });

  // Top voluntary exit reasons (computed when Exit_Reason column is available)
  const reasonMap = new Map<string, number>();
  const voluntaryRows = exited.filter((r) => r.exitType.toLowerCase() === 'voluntary');
  for (const r of voluntaryRows) {
    const reason = r.exitReason?.trim();
    if (reason) {
      reasonMap.set(reason, (reasonMap.get(reason) ?? 0) + 1);
    }
  }
  const exitReasonStats: ExitReasonStat[] = Array.from(reasonMap.entries())
    .map(([reason, count]) => ({
      reason,
      count,
      share: pct(count, voluntaryRows.length),
    }))
    .sort((a, b) => b.count - a.count);

  // 3. Job satisfaction vs attrition (exact 1..4 or 1..5 scale)
  const satLevels = Array.from({ length: satisfactionMax }, (_, i) => i + 1);
  const satisfactionStats: SatisfactionStat[] = satLevels.map((level) => {
    const subset = filtered.filter((r) => Math.round(r.jobSatisfaction) === level);
    const exits = subset.filter((r) => r.attrition).length;
    return {
      level,
      label: satLabels[level] ?? String(level),
      headcount: subset.length,
      exits,
      attritionRate: pct(exits, subset.length),
    };
  });

  // 4. Six Factor Association Analyses
  // Factor A: Overtime
  const overtimeExitedRate = pct(exited.filter((r) => r.overtime).length, totalExits);
  const overtimeActiveRate = pct(active.filter((r) => r.overtime).length, activeCount);
  const overtimeFactor = finalizeFactor(
    'overtime',
    'Overtime',
    'Attrition rate comparison between employees logging overtime and standard-hour peers.',
    buildFactorBuckets(filtered, [
      { label: 'Overtime: Yes', shortLabel: 'Overtime', predicate: (r) => r.overtime },
      { label: 'Overtime: No', shortLabel: 'Standard Hours', predicate: (r) => !r.overtime },
    ]),
    `${overtimeExitedRate}% logged overtime`,
    `${overtimeActiveRate}% logged overtime`,
    (high, low, spread) => {
      if (!high || !low) return 'Insufficient data in active filter.';
      return `${high.label} is associated with a ${high.attritionRate}% attrition rate (${high.exits} exits of ${high.headcount}), a ${spread} percentage-point gap compared with ${low.label} (${low.attritionRate}%).`;
    }
  );

  // Factor B: Salary (Dynamic quartiles from active slice)
  const salaryValues = filtered.map((r) => r.annualSalary).filter((s) => s > 0);
  const [q1, q2, q3] = computeQuartileThresholds(salaryValues);
  const leaverAvgSalary = mean(exited.map((r) => r.annualSalary));
  const activeAvgSalary = mean(active.map((r) => r.annualSalary));
  const salaryFactor = finalizeFactor(
    'salary',
    salaryUnit === 'lakh' ? 'Annual CTC (Lakh Quartiles)' : 'Compensation (Salary Quartiles)',
    'Observed attrition across four dynamic compensation quartiles within the active selection.',
    buildFactorBuckets(filtered, [
      {
        label: `Q1 (≤ ${formatCompactSalary(q1, salaryUnit)})`,
        shortLabel: 'Q1 Lowest',
        predicate: (r) => r.annualSalary <= q1,
      },
      {
        label: `Q2 (${formatCompactSalary(q1, salaryUnit)}–${formatCompactSalary(q2, salaryUnit)})`,
        shortLabel: 'Q2 Lower-Mid',
        predicate: (r) => r.annualSalary > q1 && r.annualSalary <= q2,
      },
      {
        label: `Q3 (${formatCompactSalary(q2, salaryUnit)}–${formatCompactSalary(q3, salaryUnit)})`,
        shortLabel: 'Q3 Upper-Mid',
        predicate: (r) => r.annualSalary > q2 && r.annualSalary <= q3,
      },
      {
        label: `Q4 (> ${formatCompactSalary(q3, salaryUnit)})`,
        shortLabel: 'Q4 Highest',
        predicate: (r) => r.annualSalary > q3,
      },
    ]),
    formatSalary(leaverAvgSalary, salaryUnit),
    formatSalary(activeAvgSalary, salaryUnit),
    (high, low, spread) => {
      if (!high || !low) return 'Insufficient salary data in active filter.';
      return `${high.shortLabel} compensation shows the highest observed attrition at ${high.attritionRate}%, compared with ${low.attritionRate}% in ${low.shortLabel} (${spread} pp difference). Average compensation among exited employees is ${formatSalary(leaverAvgSalary, salaryUnit)} versus ${formatSalary(activeAvgSalary, salaryUnit)} among active staff.`;
    }
  );

  // Factor C: Tenure
  const tenureFactor = finalizeFactor(
    'tenure',
    'Tenure Cohorts',
    'Distribution of observed attrition rates across employee length-of-service bands.',
    buildFactorBuckets(filtered, [
      { label: 'Under 1.5 Years', shortLabel: '< 1.5 yrs', predicate: (r) => r.tenureYears < 1.5 },
      { label: '1.5–3 Years', shortLabel: '1.5–3 yrs', predicate: (r) => r.tenureYears >= 1.5 && r.tenureYears < 3 },
      { label: '3–6 Years', shortLabel: '3–6 yrs', predicate: (r) => r.tenureYears >= 3 && r.tenureYears < 6 },
      { label: '6–9 Years', shortLabel: '6–9 yrs', predicate: (r) => r.tenureYears >= 6 && r.tenureYears < 9 },
      { label: '9+ Years', shortLabel: '9+ yrs', predicate: (r) => r.tenureYears >= 9 },
    ]),
    `${avgTenureLeft.toFixed(1)} yrs avg`,
    `${avgTenureActive.toFixed(1)} yrs avg`,
    (high, low, spread) => {
      if (!high || !low) return 'Insufficient tenure data in active filter.';
      return `The ${high.label} cohort exhibits the highest attrition rate at ${high.attritionRate}% (${high.shareOfExits}% of all exits), versus ${low.attritionRate}% in the ${low.label} group (${spread} pp spread).`;
    }
  );

  // Factor D: Manager Rating
  const leaverAvgMgr = Number(mean(exited.map((r) => r.managerRating)).toFixed(2));
  const activeAvgMgr = Number(mean(active.map((r) => r.managerRating)).toFixed(2));
  const managerRatingFactor = finalizeFactor(
    'managerRating',
    'Manager Rating',
    'Observed attrition segmented by direct manager rating (1–5 scale).',
    buildFactorBuckets(
      filtered,
      [1, 2, 3, 4, 5].map((rating) => ({
        label: MANAGER_LABELS[rating],
        shortLabel: `Rating ${rating}`,
        predicate: (r) => Math.round(r.managerRating) === rating,
      }))
    ),
    `${leaverAvgMgr.toFixed(2)} / 5.0`,
    `${activeAvgMgr.toFixed(2)} / 5.0`,
    (high, low, spread) => {
      if (!high || !low) return 'Insufficient manager rating data in active filter.';
      return `Employees reporting ${high.label} show a ${high.attritionRate}% attrition rate, compared with ${low.attritionRate}% among those reporting ${low.label} (${spread} pp gap).`;
    }
  );

  // Factor E: Promotion Gap (Continuous non-overlapping bands for decimal years)
  const leaverAvgPromo = Number(mean(exited.map((r) => r.promotionGapYears)).toFixed(2));
  const activeAvgPromo = Number(mean(active.map((r) => r.promotionGapYears)).toFixed(2));
  const promotionGapFactor = finalizeFactor(
    'promotionGap',
    'Promotion Gap',
    'Association between years elapsed since last promotion and observed employee exits.',
    buildFactorBuckets(filtered, [
      { label: 'Under 1 Year', shortLabel: '< 1 yr', predicate: (r) => r.promotionGapYears < 1 },
      { label: '1–2 Years', shortLabel: '1–2 yrs', predicate: (r) => r.promotionGapYears >= 1 && r.promotionGapYears < 2 },
      { label: '2–4 Years', shortLabel: '2–4 yrs', predicate: (r) => r.promotionGapYears >= 2 && r.promotionGapYears < 4 },
      { label: '4+ Years', shortLabel: '4+ yrs', predicate: (r) => r.promotionGapYears >= 4 },
    ]),
    `${leaverAvgPromo.toFixed(1)} yrs avg`,
    `${activeAvgPromo.toFixed(1)} yrs avg`,
    (high, low, spread) => {
      if (!high || !low) return 'Insufficient promotion gap data in active filter.';
      return `Employees in the ${high.label} promotion-gap band record ${high.attritionRate}% attrition compared with ${low.attritionRate}% in the ${low.label} band (${spread} pp difference).`;
    }
  );

  // Factor F: Performance Rating (Exact 1..4 or 1..5 scale)
  const leaverAvgPerf = Number(mean(exited.map((r) => r.performanceRating)).toFixed(2));
  const activeAvgPerf = Number(mean(active.map((r) => r.performanceRating)).toFixed(2));
  const highPerfThreshold = performanceMax === 5 ? 4 : 3;
  const highPerfExits = exited.filter((r) => r.performanceRating >= highPerfThreshold).length;
  const highPerfExitShare = pct(highPerfExits, totalExits);
  const perfLevels = Array.from({ length: performanceMax }, (_, i) => i + 1);
  const performanceRatingFactor = finalizeFactor(
    'performanceRating',
    'Performance Rating',
    `Observed exit rates across annual performance tiers (1 to ${performanceMax} scale).`,
    buildFactorBuckets(
      filtered,
      perfLevels.map((rating) => ({
        label: perfLabels[rating] ?? `Tier ${rating}`,
        shortLabel: `Rating ${rating}`,
        predicate: (r) => Math.round(r.performanceRating) === rating,
      }))
    ),
    `${leaverAvgPerf.toFixed(2)} / ${performanceMax}.0`,
    `${activeAvgPerf.toFixed(2)} / ${performanceMax}.0`,
    (high, low, spread) => {
      if (!high || !low) return 'Insufficient performance rating data in active filter.';
      return `${high.label} shows the highest tier attrition rate at ${high.attritionRate}% versus ${low.attritionRate}% for ${low.label} (${spread} pp spread). Notably, ${highPerfExitShare}% of total exits (${highPerfExits} employees) held top performance ratings (${highPerfThreshold}–${performanceMax}).`;
    }
  );

  const factors: Record<FactorKey, FactorAnalysis> = {
    overtime: overtimeFactor,
    salary: salaryFactor,
    tenure: tenureFactor,
    managerRating: managerRatingFactor,
    promotionGap: promotionGapFactor,
    performanceRating: performanceRatingFactor,
  };

  const factorList: FactorAnalysis[] = [
    overtimeFactor,
    salaryFactor,
    tenureFactor,
    managerRatingFactor,
    promotionGapFactor,
    performanceRatingFactor,
  ];

  // Compute job level and location group breakdowns for richer Story Desk insights
  const groupStats = (selector: (r: EmployeeRecord) => string) => {
    const map = new Map<string, EmployeeRecord[]>();
    for (const r of filtered) {
      const key = selector(r);
      const list = map.get(key) ?? [];
      list.push(r);
      map.set(key, list);
    }
    return Array.from(map.entries())
      .map(([name, rows]) => {
        const groupExits = rows.filter((r) => r.attrition).length;
        return {
          name,
          headcount: rows.length,
          exits: groupExits,
          attritionRate: pct(groupExits, rows.length),
        };
      })
      .sort((a, b) => b.attritionRate - a.attritionRate || b.exits - a.exits);
  };

  const jobLevelStats = groupStats((r) => r.jobLevel);
  const locationStats = groupStats((r) => r.location);

  // Dynamic Business Story Panel (Strictly Association-Only Language)
  const scopeLabel = buildScopeLabel(filters);
  const story = buildBusinessStory({
    kpis,
    departmentStats,
    jobLevelStats,
    locationStats,
    exitReasonStats,
    satisfactionStats,
    factors,
    factorList,
    scopeLabel,
    filtered,
    exited,
    salaryUnit,
    highPerfExits,
    highPerfExitShare,
    satisfactionMax,
    highPerfThreshold,
    performanceMax,
  });

  // Dynamic 3 Practical HR Retention Recommendations with Measurable Success Metrics
  const recommendations = buildRecommendations({
    kpis,
    departmentStats,
    satisfactionStats,
    factors,
    filtered,
    exited,
    salaryUnit,
    highPerfThreshold,
    performanceMax,
    highPerfExitShare,
  });

  return {
    kpis,
    departmentStats,
    exitTypeStats,
    exitReasonStats,
    satisfactionStats,
    factors,
    factorList,
    story,
    recommendations,
    salaryUnit,
    satisfactionMax,
    performanceMax,
  };
}

function buildBusinessStory(params: {
  kpis: KpiMetrics;
  departmentStats: DepartmentStat[];
  jobLevelStats: Array<{ name: string; headcount: number; exits: number; attritionRate: number }>;
  locationStats: Array<{ name: string; headcount: number; exits: number; attritionRate: number }>;
  exitReasonStats: ExitReasonStat[];
  satisfactionStats: SatisfactionStat[];
  factors: Record<FactorKey, FactorAnalysis>;
  factorList: FactorAnalysis[];
  scopeLabel: string;
  filtered: EmployeeRecord[];
  exited: EmployeeRecord[];
  salaryUnit: SalaryUnit;
  highPerfExits: number;
  highPerfExitShare: number;
  satisfactionMax: number;
  highPerfThreshold: number;
  performanceMax: number;
}): BusinessStory {
  const {
    kpis,
    departmentStats,
    jobLevelStats,
    locationStats,
    exitReasonStats,
    satisfactionStats,
    factors,
    factorList,
    scopeLabel,
    filtered,
    exited,
    salaryUnit,
    highPerfExits,
    highPerfExitShare,
    satisfactionMax,
    highPerfThreshold,
    performanceMax,
  } = params;

  if (kpis.totalHeadcount === 0) {
    return {
      headlineFinding: 'No employee records match the current filter combination.',
      context: `The active selection (${scopeLabel}) contains 0 employee records out of the loaded dataset.`,
      insightLead: 'No attrition patterns can be evaluated for an empty selection.',
      insightPatterns: [
        'Broaden at least one filter (Department, Job Level, or Location) to inspect live workforce patterns.',
      ],
      insight: 'Broaden at least one filter (Department, Job Level, or Location) to inspect attrition associations.',
      recommendedAction: 'Reset active filters to restore the full organizational baseline and executive recommendations.',
      actions: [],
      scopeLabel,
      strongestFactors: [],
    };
  }

  const topDept = departmentStats[0];
  const secondDept = departmentStats[1];
  const lowDept = departmentStats[departmentStats.length - 1];
  const topLevel = jobLevelStats[0];
  const lowLevel = jobLevelStats[jobLevelStats.length - 1];
  const topLocation = locationStats[0];
  const lowLocation = locationStats[locationStats.length - 1];
  const topReason = exitReasonStats[0];
  const secondReason = exitReasonStats[1];

  const rankedFactors = [...factorList].sort((a, b) => b.spreadPp - a.spreadPp);
  const strongestFactor = rankedFactors[0];

  const otYes = factors.overtime.buckets.find((b) => b.shortLabel === 'Overtime');
  const otNo = factors.overtime.buckets.find((b) => b.shortLabel === 'Standard Hours');
  const lowSatSubset = filtered.filter((r) => r.jobSatisfaction <= 2);
  const lowSatExits = lowSatSubset.filter((r) => r.attrition).length;
  const lowSatRate = pct(lowSatExits, lowSatSubset.length);
  const higherSatSubset = filtered.filter((r) => r.jobSatisfaction >= 3);
  const higherSatRate = pct(
    higherSatSubset.filter((r) => r.attrition).length,
    higherSatSubset.length
  );

  const lowMgrSubset = filtered.filter((r) => r.managerRating <= 2);
  const lowMgrExits = lowMgrSubset.filter((r) => r.attrition).length;
  const lowMgrRate = pct(lowMgrExits, lowMgrSubset.length);
  const highMgrSubset = filtered.filter((r) => r.managerRating >= 4);
  const highMgrRate = pct(
    highMgrSubset.filter((r) => r.attrition).length,
    highMgrSubset.length
  );

  const earlyTenureSubset = filtered.filter((r) => r.tenureYears < 1.5);
  const earlyTenureExits = earlyTenureSubset.filter((r) => r.attrition).length;
  const earlyTenureRate = pct(earlyTenureExits, earlyTenureSubset.length);
  const q1Salary = factors.salary.buckets[0];
  const q4Salary = factors.salary.buckets[factors.salary.buckets.length - 1];
  const promoHigh = factors.promotionGap.highestBucket;
  const promoLow = factors.promotionGap.lowestBucket;

  const plural = (n: number, singular: string, pluralWord = `${singular}s`) =>
    `${n.toLocaleString()} ${n === 1 ? singular : pluralWord}`;

  const isCompanyWide = kpis.headcountShareOfTotal >= 99.95;

  const deltaVsOrg = Number((kpis.attritionRate - kpis.baselineAttritionRate).toFixed(1));
  const deltaPhrase =
    Math.abs(deltaVsOrg) < 0.1
      ? 'in line with the overall company baseline'
      : deltaVsOrg > 0
        ? `${deltaVsOrg.toFixed(1)} percentage points higher than the overall company rate (${kpis.baselineAttritionRate.toFixed(1)}%)`
        : `${Math.abs(deltaVsOrg).toFixed(1)} percentage points lower than the overall company rate (${kpis.baselineAttritionRate.toFixed(1)}%)`;

  const headlineFinding =
    kpis.totalExits === 0
      ? `Zero employee exits recorded across ${plural(kpis.totalHeadcount, 'employee')} in ${scopeLabel}.`
      : departmentStats.length > 1 && topDept
        ? `${kpis.attritionRate.toFixed(1)}% of employees left (${kpis.totalExits} of ${kpis.totalHeadcount.toLocaleString()}), with the highest attrition in ${topDept.department} (${topDept.attritionRate.toFixed(1)}%) and the widest factor gap in ${strongestFactor.title.toLowerCase()} (${strongestFactor.spreadPp.toFixed(1)} pp).`
        : `${kpis.attritionRate.toFixed(1)}% of employees left (${kpis.totalExits} of ${kpis.totalHeadcount.toLocaleString()}) in ${scopeLabel}, with the widest factor gap observed in ${strongestFactor.title.toLowerCase()} (${strongestFactor.spreadPp.toFixed(1)} pp).`;

  const contextLeadSentence = isCompanyWide
    ? `Across the entire company, ${kpis.totalExits.toLocaleString()} out of ${kpis.totalHeadcount.toLocaleString()} employees left the organization—an overall attrition rate of ${kpis.attritionRate.toFixed(1)}%.`
    : `Across ${scopeLabel}, ${kpis.totalExits.toLocaleString()} out of ${kpis.totalHeadcount.toLocaleString()} employees (${kpis.headcountShareOfTotal.toFixed(1)}% of company headcount) left the organization—an attrition rate of ${kpis.attritionRate.toFixed(1)}%, which is ${deltaPhrase}.`;

  const context =
    kpis.totalExits === 0
      ? `This selection includes ${plural(kpis.totalHeadcount, 'active employee')} (${kpis.headcountShareOfTotal.toFixed(1)}% of the workforce) with an average tenure of ${kpis.avgTenureActive.toFixed(1)} years and zero exits recorded.`
      : `${contextLeadSentence} Most departures were voluntary (${plural(kpis.voluntaryExits, 'exit')}, or ${kpis.voluntaryExitShare.toFixed(1)}%), while ${plural(kpis.otherExits, 'exit')} (${kpis.otherExitShare.toFixed(1)}%) were involuntary or other exits.${
          topReason
            ? ` The most common voluntary exit ${secondReason ? 'reasons recorded are' : 'reason recorded is'} ${topReason.reason} (${plural(topReason.count, 'exit')}, ${topReason.share.toFixed(1)}%)${
                secondReason ? ` and ${secondReason.reason} (${plural(secondReason.count, 'exit')}, ${secondReason.share.toFixed(1)}%)` : ''
              }.`
            : ''
        } Employees who left stayed an average of ${kpis.avgTenureLeft.toFixed(1)} years, compared with ${kpis.avgTenureActive.toFixed(1)} years for active employees.`;

  // Build clear, business-ready Insight lead + scannable pattern findings covering groups + all 6 factors
  const groupHighlights: string[] = [];
  if (departmentStats.length > 1 && topDept && lowDept) {
    groupHighlights.push(
      `Attrition is most concentrated in ${topDept.department} (${topDept.attritionRate.toFixed(1)}%, ${topDept.exits}/${topDept.headcount})${
        secondDept && secondDept.department !== lowDept.department
          ? ` and ${secondDept.department} (${secondDept.attritionRate.toFixed(1)}%, ${secondDept.exits}/${secondDept.headcount})`
          : ''
      }, compared with ${lowDept.department} at ${lowDept.attritionRate.toFixed(1)}%.`
    );
  }
  if (jobLevelStats.length > 1 && topLevel && lowLevel) {
    groupHighlights.push(
      `By job level, ${topLevel.name} shows the highest exit rate at ${topLevel.attritionRate.toFixed(1)}% (${topLevel.exits}/${topLevel.headcount}) versus ${lowLevel.attritionRate.toFixed(1)}% for ${lowLevel.name}.`
    );
  }
  if (locationStats.length > 1 && topLocation && lowLocation) {
    groupHighlights.push(
      `Across office locations, ${topLocation.name} records ${topLocation.attritionRate.toFixed(1)}% attrition (${topLocation.exits}/${topLocation.headcount}) compared with ${lowLocation.attritionRate.toFixed(1)}% in ${lowLocation.name}.`
    );
  }

  const insightLead =
    kpis.totalExits === 0
      ? 'No departures occurred in this slice, making it a strong internal benchmark for workforce stability.'
      : groupHighlights.length > 0
        ? groupHighlights.join(' ')
        : `Within ${scopeLabel}, ${plural(kpis.totalExits, 'exit')} occurred across ${plural(kpis.totalHeadcount, 'employee')} (${kpis.attritionRate.toFixed(1)}% attrition).`;

  const insightPatterns: string[] = [];
  if (kpis.totalExits > 0) {
    if (otYes && otNo && otYes.headcount > 0 && otNo.headcount > 0) {
      const otDiff = Number((otYes.attritionRate - otNo.attritionRate).toFixed(1));
      const otComparison =
        Math.abs(otDiff) < 0.1
          ? 'matching non-overtime peers'
          : otDiff > 0
            ? `${otDiff.toFixed(1)} pp higher`
            : `${Math.abs(otDiff).toFixed(1)} pp lower`;
      insightPatterns.push(
        `Overtime: Employees working overtime show a ${otYes.attritionRate.toFixed(1)}% attrition rate (${otYes.exits}/${otYes.headcount}), compared with ${otNo.attritionRate.toFixed(1)}% for non-overtime peers (${otComparison}).`
      );
    }
    if (lowSatSubset.length > 0 && higherSatSubset.length > 0) {
      const sat1 = satisfactionStats.find((s) => s.level === 1);
      const sat2 = satisfactionStats.find((s) => s.level === 2);
      insightPatterns.push(
        `Job satisfaction: Lower satisfaction scores (Levels 1–2 out of ${satisfactionMax}) are associated with ${lowSatRate.toFixed(1)}% attrition${
          sat1 && sat2 ? ` (Level 1: ${sat1.attritionRate.toFixed(1)}%, Level 2: ${sat2.attritionRate.toFixed(1)}%)` : ''
        }, versus ${higherSatRate.toFixed(1)}% for Levels 3–${satisfactionMax}.`
      );
    }
    if (q1Salary && q4Salary && q1Salary.headcount > 0 && q4Salary.headcount > 0) {
      const leaverAvgSal = formatSalary(mean(exited.map((r) => r.annualSalary)), salaryUnit);
      const activeAvgSal = formatSalary(
        mean(filtered.filter((r) => !r.attrition).map((r) => r.annualSalary)),
        salaryUnit
      );
      insightPatterns.push(
        `Salary & tenure: Lower-quartile pay, ${q1Salary.label}, is associated with ${q1Salary.attritionRate.toFixed(1)}% attrition versus ${q4Salary.attritionRate.toFixed(1)}% in the top quartile (exited avg ${leaverAvgSal} vs. active ${activeAvgSal}), while employees under 1.5 years of tenure show ${earlyTenureRate.toFixed(1)}% attrition.`
      );
    }
    if (lowMgrSubset.length > 0 && highMgrSubset.length > 0) {
      insightPatterns.push(
        `Manager rating & promotion gap: Teams with lower manager ratings (1–2) show ${lowMgrRate.toFixed(1)}% attrition versus ${highMgrRate.toFixed(1)}% for highly rated managers (4–5); across promotion intervals, ${promoHigh ? `${promoHigh.label} shows ${promoHigh.attritionRate.toFixed(1)}% attrition` : 'longer gaps show varied rates'}${
          promoLow && promoHigh && promoLow.label !== promoHigh.label ? ` versus ${promoLow.attritionRate.toFixed(1)}% in ${promoLow.label}` : ''
        }.`
      );
    }
    insightPatterns.push(
      highPerfExits > 0
        ? `Regrettable talent mix: ${highPerfExitShare.toFixed(1)}% of exits (${plural(highPerfExits, 'employee')}) held top performance ratings (${highPerfThreshold}–${performanceMax}), indicating attrition is not limited to lower performers.`
        : `Regrettable talent mix: None of the exits in this selection held top performance ratings (${highPerfThreshold}–${performanceMax}).`
    );
  } else {
    insightPatterns.push(
      'Review current manager check-in routines, workload balance, and pay positioning in this group to identify practices worth sharing with higher-attrition units.'
    );
  }

  // 3 Practical, Structured Recommendations directly for the HR Head (Suggested Action + Reason Based on Data + Measurable Success Metric)
  const otRate = otYes?.attritionRate ?? 0;
  const otTarget = Math.max(5, Number((otRate * 0.75).toFixed(1)));
  const lowMgrTarget = Math.max(5, Number((lowMgrRate * 0.75).toFixed(1)));
  const earlyTenureTarget = Math.max(5, Number((earlyTenureRate * 0.75).toFixed(1)));
  const targetFocusUnit = topDept && departmentStats.length > 1 ? topDept.department : scopeLabel;

  const otMetricLead =
    otRate > otTarget
      ? `Lower overtime-group attrition from ${otRate.toFixed(1)}% to ≤ ${otTarget.toFixed(1)}%`
      : `Keep overtime-group attrition at ≤ 5.0% (currently ${otRate.toFixed(1)}%)`;

  const mgrMetricLead =
    lowMgrRate > lowMgrTarget
      ? `Reduce attrition in low manager-rating teams from ${lowMgrRate.toFixed(1)}% to ≤ ${lowMgrTarget.toFixed(1)}%`
      : `Keep attrition in low manager-rating teams at ≤ 5.0% (currently ${lowMgrRate.toFixed(1)}%)`;

  const highPerfMetricTail =
    highPerfExits > 0
      ? `cut top-performer exits (${highPerfExits} baseline) by ≥ 30% over 6 months`
      : `maintain zero top-performer exits over the next 6 months`;

  const earlyMetricLead =
    earlyTenureRate > earlyTenureTarget
      ? `Lower under-1.5-year attrition from ${earlyTenureRate.toFixed(1)}% to ≤ ${earlyTenureTarget.toFixed(1)}%`
      : `Keep under-1.5-year attrition at ≤ 5.0% (currently ${earlyTenureRate.toFixed(1)}%)`;

  const actions: StoryActionItem[] =
    kpis.totalExits === 0
      ? [
          {
            number: '01',
            title: 'Capture & Share Retention Practices',
            suggestedAction: `Conduct a short listening review with managers and employees in ${scopeLabel} to document workload scheduling and team rituals.`,
            dataReason: `Zero exits occurred across all ${plural(kpis.totalHeadcount, 'employee')} in this slice (average tenure ${kpis.avgTenureActive.toFixed(1)} years).`,
            successMetric: `Maintain 0–5% annual attrition in ${scopeLabel} while publishing 1 repeatable manager playbook next quarter.`,
          },
          {
            number: '02',
            title: 'Protect Against Emerging Overtime & Satisfaction Risk',
            suggestedAction: 'Monitor monthly overtime hours and quarterly job satisfaction pulse scores so early warning signals are addressed proactively.',
            dataReason: `${pct(filtered.filter((r) => r.overtime).length, filtered.length).toFixed(1)}% of employees in this slice currently log overtime.`,
            successMetric: 'Keep overtime participation below 20% and job satisfaction Levels 1–2 below 15% each quarter.',
          },
          {
            number: '03',
            title: 'Formalize Semi-Annual Career Conversations',
            suggestedAction: 'Run twice-yearly career growth and compensation transparency reviews to sustain high retention.',
            dataReason: `Average promotion interval in this retained group is ${mean(filtered.map((r) => r.promotionGapYears)).toFixed(1)} years.`,
            successMetric: 'Achieve ≥ 90% documented individual development plans reviewed every 6 months.',
          },
        ]
      : [
          {
            number: '01',
            title: 'Rebalance Workloads & Cap Chronic Overtime',
            suggestedAction: `Introduce monthly overtime alerts, shift rebalancing, and mandatory recovery days starting in ${targetFocusUnit} for teams logging recurring extra hours.`,
            dataReason: `Employees logging overtime show ${otRate.toFixed(1)}% attrition (${otYes?.exits ?? 0}/${otYes?.headcount ?? 0}) versus ${(otNo?.attritionRate ?? 0).toFixed(1)}% for standard-hour peers, and lower job satisfaction (Levels 1–2) is associated with ${lowSatRate.toFixed(1)}% attrition.`,
            successMetric: `${otMetricLead} and reduce low-satisfaction headcount share by ≥ 8 percentage points within 2 quarters.`,
          },
          {
            number: '02',
            title: 'Strengthen People-Manager Coaching & Career Check-Ins',
            suggestedAction: `Provide targeted coaching and upward feedback reviews for managers rated 1–2, alongside structured semi-annual career progression conversations for high performers.`,
            dataReason: `Employees with lower manager ratings (1–2) record ${lowMgrRate.toFixed(1)}% attrition (${lowMgrExits}/${lowMgrSubset.length}) versus ${highMgrRate.toFixed(1)}% for managers rated 4–5, and ${highPerfExitShare.toFixed(1)}% of exits (${highPerfExits}) were top performers (Ratings ${highPerfThreshold}–${performanceMax}).`,
            successMetric: `${mgrMetricLead} and ${highPerfMetricTail}.`,
          },
          {
            number: '03',
            title: 'Upgrade 0–18 Month Onboarding & Lower-Quartile Pay Reviews',
            suggestedAction: `Launch 30-60-90-180 day onboarding check-ins with peer mentors and run market pay benchmarking for ${topLevel && jobLevelStats.length > 1 ? `${topLevel.name} and ` : ''}Q1 compensation bands.`,
            dataReason: `Early-tenure staff (<1.5 years) show ${earlyTenureRate.toFixed(1)}% attrition (${earlyTenureExits}/${earlyTenureSubset.length}), overall leaver tenure averages ${kpis.avgTenureLeft.toFixed(1)} years, and lowest-quartile earners — ${q1Salary?.label ?? 'Q1'} — record ${(q1Salary?.attritionRate ?? 0).toFixed(1)}% attrition.`,
            successMetric: `${earlyMetricLead} and narrow Q1 pay-quartile attrition to within 4 pp of the company rate within 12 months.`,
          },
        ];

  const insight = [insightLead, ...insightPatterns].join(' ');
  const recommendedAction = actions
    .map((a) => `${a.number}. ${a.title}: ${a.suggestedAction} Target: ${a.successMetric}`)
    .join(' ');

  return {
    headlineFinding,
    context,
    insightLead,
    insightPatterns,
    insight,
    recommendedAction,
    actions,
    scopeLabel,
    strongestFactors: rankedFactors.slice(0, 3).map((f) => `${f.title} (${f.spreadPp.toFixed(1)} pp)`),
  };
}

function buildRecommendations(params: {
  kpis: KpiMetrics;
  departmentStats: DepartmentStat[];
  satisfactionStats: SatisfactionStat[];
  factors: Record<FactorKey, FactorAnalysis>;
  filtered: EmployeeRecord[];
  exited: EmployeeRecord[];
  salaryUnit: SalaryUnit;
  highPerfThreshold: number;
  performanceMax: number;
  highPerfExitShare: number;
}): RetentionRecommendation[] {
  const {
    kpis,
    departmentStats,
    satisfactionStats,
    factors,
    filtered,
    exited,
    salaryUnit,
    highPerfThreshold,
    performanceMax,
    highPerfExitShare,
  } = params;

  const topDept = departmentStats[0];
  const otYes = factors.overtime.buckets.find((b) => b.shortLabel === 'Overtime');
  const otNo = factors.overtime.buckets.find((b) => b.shortLabel === 'Standard Hours');
  const otRate = otYes?.attritionRate ?? 0;
  const otTarget = Math.max(5, Number((otRate * 0.72).toFixed(1)));
  const otShareWorkforce = pct(filtered.filter((r) => r.overtime).length, filtered.length);

  const lowMgrSubset = filtered.filter((r) => r.managerRating <= 2);
  const lowMgrExits = lowMgrSubset.filter((r) => r.attrition).length;
  const lowMgrRate = pct(lowMgrExits, lowMgrSubset.length);
  const lowMgrTarget = Math.max(5, Number((lowMgrRate * 0.7).toFixed(1)));

  const promoHighBucket = factors.promotionGap.highestBucket;
  const promoStalledSubset = filtered.filter((r) => r.promotionGapYears >= 2);
  const promoStalledExits = promoStalledSubset.filter((r) => r.attrition).length;
  const promoStalledRate = pct(promoStalledExits, promoStalledSubset.length);
  const highPerfExits = exited.filter((r) => r.performanceRating >= highPerfThreshold).length;

  const earlyTenureSubset = filtered.filter((r) => r.tenureYears < 1.5);
  const earlyTenureExits = earlyTenureSubset.filter((r) => r.attrition).length;
  const earlyTenureRate = pct(earlyTenureExits, earlyTenureSubset.length);
  const earlyTenureTarget = Math.max(5, Number((earlyTenureRate * 0.75).toFixed(1)));

  const q1Salary = factors.salary.buckets[0];
  const lowSatSubset = filtered.filter((r) => r.jobSatisfaction <= 2);
  const lowSatShare = pct(lowSatSubset.length, filtered.length);
  const lowSatRate = pct(
    lowSatSubset.filter((r) => r.attrition).length,
    lowSatSubset.length
  );
  const lowSatLevel1 = satisfactionStats.find((s) => s.level === 1);

  return [
    {
      id: 'rec-workload-overtime',
      index: '01',
      title: 'Overtime Governance & Workload Rebalancing Program',
      focusArea: 'Overtime & Job Satisfaction',
      owner: 'HR Operations & Department Heads',
      timeline: 'Q1–Q2 (90-Day Pilot)',
      evidenceSummary: `In the active slice, employees logging overtime show a ${otRate}% attrition rate versus ${otNo?.attritionRate ?? 0}% for standard-hour peers (${factors.overtime.spreadPp} pp gap), while lower job satisfaction (Levels 1–2) is associated with ${lowSatRate}% attrition${lowSatLevel1 ? ` (${lowSatLevel1.attritionRate}% at Level 1)` : ''}.`,
      actions: [
        `Establish monthly overtime threshold alerts across ${topDept ? topDept.department : 'high-attrition units'} requiring manager review and compensatory time off after consecutive peak weeks.`,
        'Rebalance peak operational loads through cross-trained pods and flexible shift scheduling to reduce sustained overtime reliance.',
        'Run concise bi-monthly job satisfaction and workload pulse surveys in elevated-overtime teams and review progress in monthly HR leadership meetings.',
      ],
      successMetrics: [
        {
          metric: 'Overtime Cohort Attrition Rate',
          baseline: `${otRate}% (${otYes?.exits ?? 0} exits)`,
          target: `≤ ${otTarget}% within 2 quarters`,
          cadence: 'Monthly',
        },
        {
          metric: 'Workforce Logging Regular Overtime',
          baseline: `${otShareWorkforce}% of active slice`,
          target: 'Reduce by ≥ 8 percentage points',
          cadence: 'Monthly',
        },
        {
          metric: 'Low Job Satisfaction Share (Levels 1–2)',
          baseline: `${lowSatShare}% of employees`,
          target: `Reduce below ${Math.max(12, Number((lowSatShare - 8).toFixed(1)))}%`,
          cadence: 'Quarterly Pulse',
        },
      ],
    },
    {
      id: 'rec-manager-progression',
      index: '02',
      title: 'Manager Capability & Transparent Career-Progression Cadence',
      focusArea: 'Manager Rating & Career Growth',
      owner: 'Talent Management & HR Business Partners',
      timeline: 'Q1–Q3 (6-Month Rollout)',
      evidenceSummary: `Employees reporting lower manager ratings (1–2) exhibit ${lowMgrRate}% attrition, while ${promoHighBucket ? `the ${promoHighBucket.label} promotion-gap band records ${promoHighBucket.attritionRate}% attrition` : `2+ year promotion-gap cohorts show ${promoStalledRate}% attrition`} and ${highPerfExits} departures occurred among top-rated performers (${highPerfThreshold}–${performanceMax}).`,
      actions: [
        'Roll out structured 1-on-1 coaching and upward-feedback reviews for managers rated 1–2, paired with mentoring from top-rated managers (4–5).',
        'Institute semi-annual career-progression and internal-mobility check-ins so employees understand clear promotion and skill milestones.',
        `Conduct proactive stay interviews with top performers (Ratings ${highPerfThreshold}–${performanceMax}) in high-attrition departments to surface growth barriers early.`,
      ],
      successMetrics: [
        {
          metric: 'Attrition in Low Manager Rating Teams (1–2)',
          baseline: `${lowMgrRate}% (${lowMgrExits} exits)`,
          target: `≤ ${lowMgrTarget}% within 6 months`,
          cadence: 'Quarterly',
        },
        {
          metric: '2+ Year Promotion-Gap Cohort Attrition',
          baseline: `${promoStalledRate}% (${promoStalledExits} exits)`,
          target: 'Reduce by ≥ 25% relative to baseline',
          cadence: 'Semi-Annual',
        },
        {
          metric: `Top-Performer Exits (Ratings ${highPerfThreshold}–${performanceMax})`,
          baseline: `${highPerfExits} exits (${highPerfExitShare}% of exits)`,
          target: 'Reduce by ≥ 30% within 2 quarters',
          cadence: 'Quarterly',
        },
      ],
    },
    {
      id: 'rec-early-tenure-comp',
      index: '03',
      title: 'Early-Tenure Onboarding & Lower-Quartile Pay Benchmarking',
      focusArea: 'Tenure (<1.5 Years) & Compensation Equity',
      owner: 'Total Rewards & Talent Acquisition',
      timeline: 'Q1–Q4 (Annual Cycle)',
      evidenceSummary: `Employees with under 1.5 years of tenure show ${earlyTenureRate}% attrition (leaver avg tenure is ${kpis.avgTenureLeft.toFixed(1)} yrs vs ${kpis.avgTenureActive.toFixed(1)} yrs active), while lowest-quartile earners — ${q1Salary?.label ?? 'Q1'} — record ${q1Salary?.attritionRate ?? 0}% attrition.`,
      actions: [
        'Deploy structured 30-60-90-180 day onboarding checkpoints with peer buddies and manager alignment reviews across the first 18 months.',
        `Benchmark Q1 compensation bands against market medians (exited employee avg is ${formatSalary(mean(exited.map((r) => r.annualSalary)), salaryUnit)}) to address pay compression in entry and executive levels.`,
        'Publish transparent 12- and 24-month skill-linked pay progression bands to strengthen retention among early-career talent.',
      ],
      successMetrics: [
        {
          metric: 'Early-Tenure Attrition (<1.5 Years)',
          baseline: `${earlyTenureRate}% (${earlyTenureExits} exits)`,
          target: `≤ ${earlyTenureTarget}% in 12 months`,
          cadence: 'Quarterly',
        },
        {
          metric: 'Q1 Compensation Quartile Attrition Rate',
          baseline: `${q1Salary?.attritionRate ?? 0}%`,
          target: 'Within 4 pp of organization baseline',
          cadence: 'Semi-Annual',
        },
        {
          metric: 'Average Tenure of Exited Employees',
          baseline: `${kpis.avgTenureLeft.toFixed(1)} years`,
          target: 'Increase by +0.8 years via early retention',
          cadence: 'Semi-Annual',
        },
      ],
    },
  ];
}
