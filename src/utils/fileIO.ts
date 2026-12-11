import * as XLSX from 'xlsx';
import type { AnalyticsResult, EmployeeRecord, ExitType, FilterState } from '../types/hr';
import { formatSalary } from './analytics';

export interface ParsedUploadResult {
  records: EmployeeRecord[];
  warnings: string[];
  detectedColumns: string[];
  skippedRows: number;
}

function normalizeHeader(header: string): string {
  return header
    .replace(/^\uFEFF/, '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

const COLUMN_ALIASES: Record<keyof EmployeeRecord, string[]> = {
  employeeId: ['employeeid', 'empid', 'id', 'employeenumber', 'staffid', 'workerid', 'employeecode'],
  department: ['department', 'dept', 'businessunit', 'division', 'function', 'team'],
  jobLevel: ['joblevel', 'level', 'grade', 'band', 'rolelevel', 'seniority', 'jobgrade', 'designation'],
  location: ['location', 'city', 'officelocation', 'worklocation', 'site', 'region', 'branch', 'office'],
  attrition: ['attrition', 'exited', 'left', 'attritionflag', 'isattrition', 'turnover', 'separated', 'status'],
  exitType: ['exittype', 'attritiontype', 'leavetype', 'separationtype', 'terminationtype'],
  tenureYears: ['tenureyears', 'tenure', 'yearsatcompany', 'companytenure', 'lengthofservice', 'serviceyears', 'yearsofservice'],
  jobSatisfaction: ['jobsatisfaction', 'satisfaction', 'satisfactionscore', 'employeesatisfaction', 'jobsat'],
  overtime: ['overtime', 'worksovertime', 'ot', 'isovertime', 'overtimeflag'],
  annualSalary: ['annualctclakh', 'ctclakh', 'annualctc', 'annualsalary', 'salary', 'monthlyincome', 'compensation', 'ctc', 'pay', 'income', 'basesalary'],
  managerRating: ['managerrating', 'managerscore', 'supervisorrating', 'managerfeedback', 'mgrrating', 'managerrelationship'],
  promotionGapYears: ['yearssincepromotion', 'yearssincelastpromotion', 'promotiongapyears', 'promotiongap', 'lastpromotionyears', 'promotionwait'],
  performanceRating: ['performancerating', 'performance', 'performancescore', 'perfrating', 'appraisalrating'],
  gender: ['gender', 'sex'],
  age: ['age'],
  workMode: ['workmode', 'workarrangement', 'worktype'],
  commuteMinutes: ['commuteminutes', 'commute'],
  workLifeBalance: ['worklifebalance', 'wlb'],
  trainingHours: ['traininghours', 'training'],
  exitDate: ['exitdate', 'separationdate', 'leavingdate'],
  exitReason: ['exitreason', 'reasonforexit', 'attritionreason'],
};

function findColumnKey(headers: string[], aliases: string[]): string | null {
  const normalizedMap = new Map<string, string>();
  for (const h of headers) {
    normalizedMap.set(normalizeHeader(h), h);
  }
  for (const alias of aliases) {
    const exact = normalizedMap.get(alias);
    if (exact) return exact;
  }
  for (const [norm, original] of normalizedMap.entries()) {
    for (const alias of aliases) {
      if (
        norm.length >= 4 &&
        alias.length >= 4 &&
        (norm.includes(alias) || alias.includes(norm))
      ) {
        return original;
      }
    }
  }
  return null;
}

/**
 * RFC-4180 compliant CSV parser that strips UTF-8 BOM, supports quoted values
 * containing commas/newlines, and returns cleanly keyed row objects.
 */
export function parseCsvText(csvText: string): Record<string, string>[] {
  const cleaned = csvText.replace(/^\uFEFF/, '');
  const firstLine = cleaned.split(/\r?\n/, 1)[0] ?? '';
  const commaCount = (firstLine.match(/,/g) ?? []).length;
  const semicolonCount = (firstLine.match(/;/g) ?? []).length;
  const delimiter = commaCount === 0 && semicolonCount >= 2 ? ';' : ',';

  const matrix: string[][] = [];
  let currentRow: string[] = [];
  let currentCell = '';
  let inQuotes = false;

  for (let i = 0; i < cleaned.length; i++) {
    const ch = cleaned[i];
    const next = cleaned[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        currentCell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        currentCell += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === delimiter) {
        currentRow.push(currentCell.trim());
        currentCell = '';
      } else if (ch === '\r' && next === '\n') {
        currentRow.push(currentCell.trim());
        if (currentRow.some((cell) => cell !== '')) {
          matrix.push(currentRow);
        }
        currentRow = [];
        currentCell = '';
        i++;
      } else if (ch === '\n' || ch === '\r') {
        currentRow.push(currentCell.trim());
        if (currentRow.some((cell) => cell !== '')) {
          matrix.push(currentRow);
        }
        currentRow = [];
        currentCell = '';
      } else {
        currentCell += ch;
      }
    }
  }

  if (currentCell !== '' || currentRow.length > 0) {
    currentRow.push(currentCell.trim());
    if (currentRow.some((cell) => cell !== '')) {
      matrix.push(currentRow);
    }
  }

  if (matrix.length < 2) {
    return [];
  }

  const headers = matrix[0].map((h) => h.replace(/^\uFEFF/, '').trim());
  if (headers.filter(Boolean).length < 2) {
    throw new Error(
      'Invalid CSV structure: could not detect multiple comma-separated column headers in the first row.'
    );
  }

  const rows: Record<string, string>[] = [];
  for (let r = 1; r < matrix.length; r++) {
    const values = matrix[r];
    if (values.every((v) => v === '')) continue;
    const obj: Record<string, string> = {};
    for (let c = 0; c < headers.length; c++) {
      const key = headers[c];
      if (key) {
        obj[key] = values[c] ?? '';
      }
    }
    rows.push(obj);
  }
  return rows;
}

function parseAttritionStrict(raw: unknown): boolean | null {
  if (typeof raw === 'boolean') return raw;
  if (typeof raw === 'number') {
    if (raw === 1) return true;
    if (raw === 0) return false;
    return null;
  }
  const s = String(raw ?? '').trim().toLowerCase();
  if (['yes', 'y', 'true', '1', 'exited', 'left', 'resigned', 'terminated', 'separated', 'attrited', 'inactive'].includes(s)) {
    return true;
  }
  if (['no', 'n', 'false', '0', 'active', 'retained', 'current', 'stayed'].includes(s)) {
    return false;
  }
  return null;
}

function parseBooleanOvertime(raw: unknown): boolean {
  if (typeof raw === 'boolean') return raw;
  if (typeof raw === 'number') return raw > 0;
  const s = String(raw ?? '').trim().toLowerCase();
  return ['yes', 'y', 'true', '1', 'high', 'frequent', 'often'].includes(s);
}

function parseNumber(raw: unknown, fallback: number): number {
  if (typeof raw === 'number' && Number.isFinite(raw)) return raw;
  const cleaned = String(raw ?? '').replace(/[^0-9.-]/g, '');
  const n = Number(cleaned);
  return Number.isFinite(n) && cleaned !== '' ? n : fallback;
}

function normalizeExitType(raw: unknown, attrition: boolean): ExitType | string {
  if (!attrition) return 'Active';
  const s = String(raw ?? '').trim();
  if (!s || ['none', 'na', 'n/a', 'active', '-'].includes(s.toLowerCase())) {
    return 'Voluntary';
  }
  const lower = s.toLowerCase();
  if (lower.includes('invol')) return 'Involuntary';
  if (lower.includes('vol')) return 'Voluntary';
  if (lower.includes('retir')) return 'Retirement';
  if (lower.includes('contract') || lower.includes('temp')) return 'Contract End';
  return s;
}

function normalizeJobLevel(raw: unknown): string {
  const s = String(raw ?? '').trim();
  if (!s) return 'Mid-Level';
  if (s === '1') return 'L1 Entry';
  if (s === '2') return 'L2 Executive';
  if (s === '3') return 'L3 Manager';
  if (s === '4') return 'L4 Senior Manager';
  if (s === '5') return 'Director';
  return s;
}

export function parseRawRowsToEmployees(rawRows: Record<string, unknown>[]): ParsedUploadResult {
  if (rawRows.length === 0) {
    throw new Error('The uploaded file contains no employee data rows.');
  }

  const headers = Object.keys(rawRows[0]).map((h) => h.replace(/^\uFEFF/, ''));
  const mapping: Partial<Record<keyof EmployeeRecord, string>> = {};
  const detectedColumns: string[] = [];
  const warnings: string[] = [];

  (Object.keys(COLUMN_ALIASES) as Array<keyof EmployeeRecord>).forEach((field) => {
    const matched = findColumnKey(headers, COLUMN_ALIASES[field]);
    if (matched) {
      mapping[field] = matched;
      detectedColumns.push(`${field} ← "${matched}"`);
    }
  });

  // Strict validation of required columns so invalid CSVs get a clear, helpful error
  const missingRequired: string[] = [];
  if (!mapping.attrition) missingRequired.push('Attrition (e.g., Yes/No)');
  if (!mapping.department) missingRequired.push('Department');
  if (!mapping.tenureYears && !mapping.jobSatisfaction && !mapping.annualSalary) {
    missingRequired.push('HR metric columns (Tenure_Years, Job_Satisfaction, or Annual_CTC_Lakh)');
  }

  if (missingRequired.length > 0) {
    throw new Error(
      `Invalid HR dataset format. Missing required column(s): ${missingRequired.join(', ')}. Please upload Employee_Data.csv or a valid HR attrition file.`
    );
  }

  const optionalChecks: Array<{ key: keyof EmployeeRecord; label: string }> = [
    { key: 'jobLevel', label: 'Job Level' },
    { key: 'location', label: 'Location' },
    { key: 'exitType', label: 'Exit Type' },
    { key: 'jobSatisfaction', label: 'Job Satisfaction' },
    { key: 'overtime', label: 'Overtime' },
    { key: 'annualSalary', label: 'Salary / Annual CTC' },
    { key: 'tenureYears', label: 'Tenure' },
    { key: 'managerRating', label: 'Manager Rating' },
    { key: 'promotionGapYears', label: 'Years Since Promotion' },
    { key: 'performanceRating', label: 'Performance Rating' },
  ];

  for (const check of optionalChecks) {
    if (!mapping[check.key]) {
      warnings.push(`"${check.label}" column was not found; neutral defaults were applied.`);
    }
  }

  const records: EmployeeRecord[] = [];
  let skippedRows = 0;

  rawRows.forEach((row, idx) => {
    const attritionVal = parseAttritionStrict(row[mapping.attrition!]);
    const departmentRaw = String(row[mapping.department!] ?? '').trim();

    if (attritionVal === null || !departmentRaw) {
      skippedRows++;
      return;
    }

    const rawSat = mapping.jobSatisfaction ? parseNumber(row[mapping.jobSatisfaction], 3) : 3;
    const rawMgr = mapping.managerRating ? parseNumber(row[mapping.managerRating], 3) : 3;
    const rawPerf = mapping.performanceRating ? parseNumber(row[mapping.performanceRating], 3) : 3;

    const jobSatisfaction = Math.max(1, Math.min(5, Math.round(rawSat)));
    const managerRating = Math.max(1, Math.min(5, Math.round(rawMgr)));
    const performanceRating = Math.max(1, Math.min(5, Math.round(rawPerf)));

    const tenureYears = Math.max(
      0,
      Number((mapping.tenureYears ? parseNumber(row[mapping.tenureYears], 2.0) : 2.0).toFixed(2))
    );
    const promotionGapYears = Math.max(
      0,
      Number((mapping.promotionGapYears ? parseNumber(row[mapping.promotionGapYears], 1.0) : 1.0).toFixed(2))
    );
    // Preserve exact decimals (essential for Annual_CTC_Lakh like 4.53 or 17.85)
    const annualSalary = Math.max(
      0,
      Number((mapping.annualSalary ? parseNumber(row[mapping.annualSalary], 8.0) : 8.0).toFixed(2))
    );

    const employeeId = mapping.employeeId
      ? String(row[mapping.employeeId] || `EMP${String(idx + 1).padStart(4, '0')}`).trim()
      : `EMP${String(idx + 1).padStart(4, '0')}`;
    const jobLevel = mapping.jobLevel
      ? normalizeJobLevel(row[mapping.jobLevel])
      : 'L2 Executive';
    const location = mapping.location
      ? String(row[mapping.location] || 'Headquarters').trim()
      : 'Headquarters';
    const exitType = normalizeExitType(
      mapping.exitType ? row[mapping.exitType] : undefined,
      attritionVal
    );
    const overtime = mapping.overtime ? parseBooleanOvertime(row[mapping.overtime]) : false;

    const record: EmployeeRecord = {
      employeeId,
      department: departmentRaw,
      jobLevel,
      location,
      attrition: attritionVal,
      exitType,
      tenureYears,
      jobSatisfaction,
      overtime,
      annualSalary,
      managerRating,
      promotionGapYears,
      performanceRating,
    };

    if (mapping.gender) record.gender = String(row[mapping.gender] ?? '').trim() || undefined;
    if (mapping.age) record.age = Math.round(parseNumber(row[mapping.age], 0)) || undefined;
    if (mapping.workMode) record.workMode = String(row[mapping.workMode] ?? '').trim() || undefined;
    if (mapping.commuteMinutes) record.commuteMinutes = Math.round(parseNumber(row[mapping.commuteMinutes], 0));
    if (mapping.workLifeBalance) record.workLifeBalance = Math.round(parseNumber(row[mapping.workLifeBalance], 0)) || undefined;
    if (mapping.trainingHours) record.trainingHours = Math.round(parseNumber(row[mapping.trainingHours], 0));
    if (mapping.exitDate) record.exitDate = String(row[mapping.exitDate] ?? '').trim() || undefined;
    if (mapping.exitReason) record.exitReason = String(row[mapping.exitReason] ?? '').trim() || undefined;

    records.push(record);
  });

  if (records.length === 0) {
    throw new Error(
      'No valid employee records could be read. Ensure the Attrition column uses Yes/No (or 1/0) and Department values are populated.'
    );
  }

  if (skippedRows > 0) {
    warnings.push(`${skippedRows} row(s) with missing Department or unrecognized Attrition values were skipped.`);
  }

  return { records, warnings, detectedColumns, skippedRows };
}

export async function parseUploadedFile(file: File): Promise<ParsedUploadResult> {
  if (!file || file.size === 0) {
    throw new Error('The selected file is empty. Please choose a valid CSV or Excel dataset.');
  }

  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  if (!['csv', 'xlsx', 'xls'].includes(ext)) {
    throw new Error(
      `Unsupported file format ".${ext || 'unknown'}". Please upload a CSV (.csv) or Excel (.xlsx, .xls) file such as Employee_Data.csv.`
    );
  }

  if (ext === 'csv') {
    const text = await file.text();
    if (!text.trim()) {
      throw new Error('The uploaded CSV file is empty.');
    }
    const rawRows = parseCsvText(text);
    return parseRawRowsToEmployees(rawRows);
  }

  // Excel (.xlsx, .xls) via SheetJS
  let workbook: XLSX.WorkBook;
  try {
    const buffer = await file.arrayBuffer();
    workbook = XLSX.read(buffer, { type: 'array' });
  } catch {
    throw new Error('Unable to read the Excel workbook. Ensure the file is not corrupted or password-protected.');
  }

  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) {
    throw new Error('The uploaded Excel workbook contains no readable worksheets.');
  }

  const sheet = workbook.Sheets[firstSheetName];
  const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' });
  return parseRawRowsToEmployees(rawRows);
}

function toExportRow(r: EmployeeRecord, salaryUnit: 'lakh' | 'inr' | 'usd') {
  const base: Record<string, string | number> = {
    Employee_ID: r.employeeId,
    Department: r.department,
    Job_Level: r.jobLevel,
    Location: r.location,
  };
  if (r.gender) base.Gender = r.gender;
  if (r.age) base.Age = r.age;
  base.Tenure_Years = r.tenureYears;
  if (salaryUnit === 'lakh') {
    base.Annual_CTC_Lakh = r.annualSalary;
  } else {
    base.Annual_Salary = r.annualSalary;
  }
  if (r.workMode) base.Work_Mode = r.workMode;
  base.Overtime = r.overtime ? 'Yes' : 'No';
  base.Job_Satisfaction = r.jobSatisfaction;
  if (r.workLifeBalance) base.Work_Life_Balance = r.workLifeBalance;
  base.Manager_Rating = r.managerRating;
  base.Performance_Rating = r.performanceRating;
  base.Years_Since_Promotion = r.promotionGapYears;
  base.Attrition = r.attrition ? 'Yes' : 'No';
  base.Exit_Type = r.attrition ? r.exitType : '';
  if (r.exitReason !== undefined) base.Exit_Reason = r.exitReason ?? '';
  return base;
}

function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function buildFilterSlug(filters: FilterState): string {
  const parts: string[] = [];
  if (filters.department !== 'All') parts.push(filters.department);
  if (filters.jobLevel !== 'All') parts.push(filters.jobLevel);
  if (filters.location !== 'All') parts.push(filters.location);
  if (parts.length === 0) return 'all_records';
  return parts
    .join('_')
    .toLowerCase()
    .replace(/[^a-z0-9_]+/g, '_');
}

export function downloadFilteredCsv(
  records: EmployeeRecord[],
  filters: FilterState,
  salaryUnit: 'lakh' | 'inr' | 'usd' = 'lakh'
) {
  const rows = records.map((r) => toExportRow(r, salaryUnit));
  const ws = XLSX.utils.json_to_sheet(rows);
  const csv = XLSX.utils.sheet_to_csv(ws);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  triggerBlobDownload(blob, `attritionlens_filtered_${buildFilterSlug(filters)}.csv`);
}

export function downloadFilteredExcel(
  records: EmployeeRecord[],
  analytics: AnalyticsResult,
  filters: FilterState,
  datasetName: string
) {
  const wb = XLSX.utils.book_new();

  const recordsSheet = XLSX.utils.json_to_sheet(
    records.map((r) => toExportRow(r, analytics.salaryUnit))
  );
  XLSX.utils.book_append_sheet(wb, recordsSheet, 'Filtered Records');

  const summaryRows: Array<{ Section: string; Metric: string; Value: string | number }> = [
    { Section: 'Metadata', Metric: 'Dataset', Value: datasetName },
    { Section: 'Metadata', Metric: 'Active Filter Scope', Value: analytics.story.scopeLabel },
    { Section: 'KPI', Metric: 'Total Headcount', Value: analytics.kpis.totalHeadcount },
    { Section: 'KPI', Metric: 'Total Exits', Value: analytics.kpis.totalExits },
    { Section: 'KPI', Metric: 'Voluntary Exits', Value: `${analytics.kpis.voluntaryExits} (${analytics.kpis.voluntaryExitShare}%)` },
    { Section: 'KPI', Metric: 'Involuntary / Other Exits', Value: `${analytics.kpis.otherExits} (${analytics.kpis.otherExitShare}%)` },
    { Section: 'KPI', Metric: 'Overall Attrition Rate (%)', Value: `${analytics.kpis.attritionRate}%` },
    { Section: 'KPI', Metric: 'Avg Tenure of Employees Who Left (yrs)', Value: analytics.kpis.avgTenureLeft },
    { Section: 'KPI', Metric: 'Avg Tenure of Active Employees (yrs)', Value: analytics.kpis.avgTenureActive },
    { Section: 'Business Story', Metric: 'Headline Finding', Value: analytics.story.headlineFinding },
    { Section: 'Business Story', Metric: 'Context', Value: analytics.story.context },
    { Section: 'Business Story', Metric: 'Insight (Associations Only)', Value: analytics.story.insight },
  ];

  analytics.story.actions.forEach((a) => {
    summaryRows.push(
      { Section: `Action ${a.number}`, Metric: `${a.title} — Suggested Action`, Value: a.suggestedAction },
      { Section: `Action ${a.number}`, Metric: `${a.title} — Reason Based on Data`, Value: a.dataReason },
      { Section: `Action ${a.number}`, Metric: `${a.title} — Measurable Success Metric`, Value: a.successMetric }
    );
  });

  const summarySheet = XLSX.utils.json_to_sheet(summaryRows);
  XLSX.utils.book_append_sheet(wb, summarySheet, 'Executive Story');

  const deptSheet = XLSX.utils.json_to_sheet(
    analytics.departmentStats.map((d) => ({
      Department: d.department,
      Headcount: d.headcount,
      Exits: d.exits,
      Attrition_Rate_Pct: d.attritionRate,
      Avg_Tenure_Left_Yrs: d.avgTenureLeft,
    }))
  );
  XLSX.utils.book_append_sheet(wb, deptSheet, 'Department Summary');

  const out = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  const blob = new Blob([out], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  triggerBlobDownload(blob, `attritionlens_report_${buildFilterSlug(filters)}.xlsx`);
}

export function downloadBuiltInCsvTemplate(records: EmployeeRecord[], salaryUnit: 'lakh' | 'inr' | 'usd' = 'lakh') {
  const rows = records.map((r) => toExportRow(r, salaryUnit));
  const ws = XLSX.utils.json_to_sheet(rows);
  const csv = XLSX.utils.sheet_to_csv(ws);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  triggerBlobDownload(blob, 'Employee_Data.csv');
}

export function formatBusinessStoryReport(
  analytics: AnalyticsResult,
  filters: FilterState,
  datasetName: string
): string {
  const lines: string[] = [];
  const divider = '========================================================================';
  const subDivider = '------------------------------------------------------------------------';

  lines.push(divider);
  lines.push('ATTRITIONLENS: HR ATTRITION STORY DESK — EXECUTIVE BRIEF');
  lines.push('Bennett University Business Storytelling Project');
  lines.push(divider);
  lines.push(`Dataset Source : ${datasetName}`);
  lines.push(`Filter Scope   : ${analytics.story.scopeLabel}`);
  lines.push(`Generated On   : ${new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}`);
  lines.push('Methodology    : Observational associations only. No causal claims are made.');
  lines.push('');

  lines.push('1. EXECUTIVE KPI SNAPSHOT');
  lines.push(subDivider);
  lines.push(`Total Headcount                  : ${analytics.kpis.totalHeadcount.toLocaleString()}`);
  lines.push(`Total Exits                      : ${analytics.kpis.totalExits.toLocaleString()} (Voluntary Share: ${analytics.kpis.voluntaryExitShare}%)`);
  lines.push(`Overall Attrition Rate           : ${analytics.kpis.attritionRate}% (Dataset Baseline: ${analytics.kpis.baselineAttritionRate}%)`);
  lines.push(`Avg Tenure of Employees Who Left : ${analytics.kpis.avgTenureLeft.toFixed(1)} years (Active Avg: ${analytics.kpis.avgTenureActive.toFixed(1)} years)`);
  lines.push('');

  lines.push('2. BUSINESS STORY DESK');
  lines.push(subDivider);
  lines.push('HEADLINE FINDING');
  lines.push(analytics.story.headlineFinding);
  lines.push('');
  lines.push('CONTEXT');
  lines.push(analytics.story.context);
  lines.push('');
  lines.push('INSIGHT (OBSERVED PATTERNS & ASSOCIATIONS)');
  lines.push(analytics.story.insightLead);
  analytics.story.insightPatterns.forEach((p) => lines.push(`  - ${p}`));
  lines.push('');
  lines.push('ACTION (3 PRACTICAL RECOMMENDATIONS FOR THE HR HEAD)');
  if (analytics.story.actions.length > 0) {
    analytics.story.actions.forEach((a) => {
      lines.push(`  ${a.number}. ${a.title}`);
      lines.push(`     Suggested action         : ${a.suggestedAction}`);
      lines.push(`     Reason based on the data : ${a.dataReason}`);
      lines.push(`     Measurable success metric: ${a.successMetric}`);
      lines.push('');
    });
  } else {
    lines.push(analytics.story.recommendedAction);
    lines.push('');
  }

  lines.push('3. DEPARTMENT-WISE ATTRITION RATE');
  lines.push(subDivider);
  for (const d of analytics.departmentStats) {
    lines.push(
      `- ${d.department.padEnd(20)} | Headcount: ${String(d.headcount).padStart(4)} | Exits: ${String(d.exits).padStart(3)} | Attrition Rate: ${d.attritionRate}%`
    );
  }
  lines.push('');

  lines.push('4. SIX-FACTOR ASSOCIATION SUMMARY');
  lines.push(subDivider);
  for (const factor of analytics.factorList) {
    lines.push(`${factor.title} (Observed Spread: ${factor.spreadPp} pp | Exited: ${factor.leaverMeanText} vs Active: ${factor.activeMeanText})`);
    lines.push(`  Summary: ${factor.associationSummary}`);
    for (const b of factor.buckets) {
      if (b.headcount > 0) {
        lines.push(`    • ${b.label}: ${b.attritionRate}% (${b.exits}/${b.headcount})`);
      }
    }
    lines.push('');
  }

  lines.push('5. PRACTICAL HR RETENTION RECOMMENDATIONS & SUCCESS METRICS');
  lines.push(subDivider);
  for (const rec of analytics.recommendations) {
    lines.push(`${rec.index}. ${rec.title} [${rec.focusArea}]`);
    lines.push(`   Owner: ${rec.owner} | Horizon: ${rec.timeline}`);
    lines.push(`   Observed Evidence: ${rec.evidenceSummary}`);
    lines.push('   Key Actions:');
    rec.actions.forEach((a) => lines.push(`     - ${a}`));
    lines.push('   Measurable Success Metrics:');
    rec.successMetrics.forEach((m) =>
      lines.push(`     * ${m.metric}: Baseline ${m.baseline} -> Target ${m.target} (${m.cadence})`)
    );
    lines.push('');
  }

  lines.push(divider);
  lines.push(`Export Filter Slug: ${buildFilterSlug(filters)} | Compensation Format: ${formatSalary(10, analytics.salaryUnit)}`);
  return lines.join('\n');
}

export function downloadBusinessStory(
  analytics: AnalyticsResult,
  filters: FilterState,
  datasetName: string
) {
  const report = formatBusinessStoryReport(analytics, filters, datasetName);
  const blob = new Blob([report], { type: 'text/plain;charset=utf-8;' });
  triggerBlobDownload(blob, `attritionlens_business_story_${buildFilterSlug(filters)}.txt`);
}
