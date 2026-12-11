export type ExitType = 'Active' | 'Voluntary' | 'Involuntary' | 'Retirement' | 'Contract End';

export interface EmployeeRecord {
  employeeId: string;
  department: string;
  jobLevel: string;
  location: string;
  attrition: boolean;
  exitType: ExitType | string;
  tenureYears: number;
  jobSatisfaction: number; // 1 to 5 (or 1 to 4)
  overtime: boolean;
  annualSalary: number;
  managerRating: number; // 1 to 5
  promotionGapYears: number;
  performanceRating: number; // 1 to 5 (or 1 to 4)
  gender?: string;
  age?: number;
  workMode?: string;
  commuteMinutes?: number;
  workLifeBalance?: number;
  trainingHours?: number;
  exitDate?: string;
  exitReason?: string;
}

export interface FilterState {
  department: string;
  jobLevel: string;
  location: string;
}

export interface KpiMetrics {
  totalHeadcount: number;
  totalExits: number;
  activeCount: number;
  attritionRate: number;
  baselineAttritionRate: number;
  avgTenureLeft: number;
  avgTenureActive: number;
  voluntaryExits: number;
  otherExits: number;
  voluntaryExitShare: number;
  otherExitShare: number;
  headcountShareOfTotal: number;
}

export interface DepartmentStat {
  department: string;
  headcount: number;
  exits: number;
  attritionRate: number;
  avgTenureLeft: number;
}

export interface ExitTypeStat {
  exitType: string;
  category: 'Voluntary' | 'Other';
  count: number;
  share: number;
}

export interface ExitReasonStat {
  reason: string;
  count: number;
  share: number;
}

export interface SatisfactionStat {
  level: number;
  label: string;
  headcount: number;
  exits: number;
  attritionRate: number;
}

export interface FactorBucket {
  label: string;
  shortLabel: string;
  headcount: number;
  exits: number;
  attritionRate: number;
  shareOfExits: number;
}

export type FactorKey =
  | 'overtime'
  | 'salary'
  | 'tenure'
  | 'managerRating'
  | 'promotionGap'
  | 'performanceRating';

export interface FactorAnalysis {
  key: FactorKey;
  title: string;
  subtitle: string;
  buckets: FactorBucket[];
  highestBucket: FactorBucket | null;
  lowestBucket: FactorBucket | null;
  spreadPp: number;
  leaverMeanText: string;
  activeMeanText: string;
  associationSummary: string;
}

export interface StoryActionItem {
  number: string;
  title: string;
  suggestedAction: string;
  dataReason: string;
  successMetric: string;
}

export interface BusinessStory {
  headlineFinding: string;
  context: string;
  insightLead: string;
  insightPatterns: string[];
  insight: string;
  recommendedAction: string;
  actions: StoryActionItem[];
  scopeLabel: string;
  strongestFactors: string[];
}

export interface SuccessMetric {
  metric: string;
  baseline: string;
  target: string;
  cadence: string;
}

export interface RetentionRecommendation {
  id: string;
  index: string;
  title: string;
  focusArea: string;
  owner: string;
  timeline: string;
  evidenceSummary: string;
  actions: string[];
  successMetrics: SuccessMetric[];
}

export type SalaryUnit = 'lakh' | 'inr' | 'usd';

export interface AnalyticsResult {
  kpis: KpiMetrics;
  departmentStats: DepartmentStat[];
  exitTypeStats: ExitTypeStat[];
  exitReasonStats: ExitReasonStat[];
  satisfactionStats: SatisfactionStat[];
  factors: Record<FactorKey, FactorAnalysis>;
  factorList: FactorAnalysis[];
  story: BusinessStory;
  recommendations: RetentionRecommendation[];
  salaryUnit: SalaryUnit;
  satisfactionMax: number;
  performanceMax: number;
}

export interface DatasetMetadata {
  name: string;
  sourceType: 'built-in' | 'uploaded';
  recordCount: number;
  uploadedAt?: string;
  warnings?: string[];
  detectedColumns?: string[];
}
