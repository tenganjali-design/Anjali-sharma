export const REQUIRED_COLUMNS = [
  'Employee_ID',
  'Department',
  'Job_Level',
  'Location',
  'Gender',
  'Age',
  'Tenure_Years',
  'Annual_CTC_Lakh',
  'Work_Mode',
  'Commute_Minutes',
  'Overtime',
  'Job_Satisfaction',
  'Work_Life_Balance',
  'Manager_Rating',
  'Performance_Rating',
  'Years_Since_Promotion',
  'Training_Hours',
  'Attrition',
  'Exit_Date',
  'Exit_Type',
  'Exit_Reason',
] as const;

export type RequiredColumn = (typeof REQUIRED_COLUMNS)[number];

export interface EmployeeRecord {
  Employee_ID: string;
  Department: string;
  Job_Level: string;
  Location: string;
  Gender: string;
  Age: number;
  Tenure_Years: number;
  Annual_CTC_Lakh: number;
  Work_Mode: string;
  Commute_Minutes: number;
  Overtime: string;
  Job_Satisfaction: number;
  Work_Life_Balance: number;
  Manager_Rating: number;
  Performance_Rating: number;
  Years_Since_Promotion: number;
  Training_Hours: number;
  Attrition: string;
  Exit_Date: string | null;
  Exit_Type: string | null;
  Exit_Reason: string | null;
  // Normalized internal helpers derived strictly from the raw row
  isAttrition: boolean;
  exitTypeNormalized: 'Voluntary' | 'Involuntary' | 'Other' | null;
  exitReasonNormalized: string | null;
}

export interface SheetRow {
  [key: string]: string | number | boolean | null | undefined;
}

export interface DatasetMetadata {
  fileName: string;
  uploadedAt: string;
  sheetName: string;
  totalRows: number;
  reportingPeriod: string;
  dataDictionary: SheetRow[];
  notes: string[];
}

export interface DatasetPayload {
  records: EmployeeRecord[];
  metadata: DatasetMetadata;
}

export interface FilterState {
  departments: string[];
  jobLevels: string[];
  locations: string[];
  workModes: string[];
  overtimes: string[];
}

export interface FilterOptions {
  departments: string[];
  jobLevels: string[];
  locations: string[];
  workModes: string[];
  overtimes: string[];
}

export interface KpiMetrics {
  totalHeadcount: number;
  totalActive: number;
  totalExits: number;
  overallAttritionRate: number;
  avgTenureLeavers: number;
  avgTenureStayers: number;
  voluntaryExits: number;
  involuntaryExits: number;
  otherOrBlankTypeExits: number;
  voluntaryShareOfExits: number;
  highPerformerTotal: number;
  highPerformerExits: number;
  highPerformerAttritionRate: number;
  recordedExitReasonCount: number;
  missingExitReasonCount: number;
  avgCommuteStayed: number;
  avgCommuteLeft: number;
  avgTrainingStayed: number;
  avgTrainingLeft: number;
}

export interface GroupAttritionStat {
  label: string;
  headcount: number;
  active: number;
  exits: number;
  voluntaryExits: number;
  involuntaryExits: number;
  attritionRate: number;
  voluntaryRate: number;
  avgTenureLeavers: number;
  avgCtcStayed: number;
  avgCtcLeft: number;
  avgYearsSincePromotion: number;
  highPerformerExits: number;
}

export interface SalaryLevelComparison {
  level: string;
  stayedAvg: number;
  leftAvg: number;
  stayedCount: number;
  leftCount: number;
  gap: number;
}

export interface SalaryComparisonSummary {
  overallStayedAvg: number;
  overallLeftAvg: number;
  overallStayedMedian: number;
  overallLeftMedian: number;
  byJobLevel: SalaryLevelComparison[];
}

export interface ExitReasonStat {
  reason: string;
  count: number;
  shareOfRecorded: number;
  voluntaryCount: number;
  involuntaryCount: number;
  otherOrBlankCount: number;
  topDepartment: string;
}

export interface MonthlyExitPoint {
  monthKey: string;
  label: string;
  total: number;
  voluntary: number;
  involuntary: number;
}

export interface HighPerformerSummary {
  totalHighPerformers: number;
  stayedHighPerformers: number;
  exitedHighPerformers: number;
  highPerformerAttritionRate: number;
  shareOfAllExits: number;
  voluntaryExits: number;
  involuntaryExits: number;
  avgTenureLeavers: number;
  avgTenureStayers: number;
  avgCtcStayed: number;
  avgCtcLeft: number;
  byDepartment: GroupAttritionStat[];
  byJobLevel: GroupAttritionStat[];
  recordedExitReasons: ExitReasonStat[];
  missingExitReasonCount: number;
}

export interface ExperienceMetricRow {
  metricKey: string;
  label: string;
  unit: string;
  stayedMean: number;
  leftMean: number;
  stayedMedian: number;
  leftMedian: number;
  diff: number;
  isPercentage?: boolean;
  patternNote: string;
}

export interface ExperienceComparisonSummary {
  stayedCount: number;
  leftCount: number;
  rows: ExperienceMetricRow[];
}

export interface RecommendedAction {
  id: string;
  rank: number;
  priority: 'High' | 'Medium';
  title: string;
  businessProblem: string;
  identifiedPattern: string;
  proposedAction: string;
  businessImportance: string;
  kpi: string;
  target: string;
  owner: string;
  timeline: string;
  affectedCohort: string;
}

export interface StoryInsightPoint {
  title: string;
  metricHighlight: string;
  comparisonNote: string;
  detail: string;
}

export interface StoryPayload {
  contextHeadline: string;
  contextParagraphs: string[];
  insightPoints: StoryInsightPoint[];
  actions: RecommendedAction[];
}

export interface FullAnalytics {
  kpis: KpiMetrics;
  byDepartment: GroupAttritionStat[];
  byJobLevel: GroupAttritionStat[];
  byLocation: GroupAttritionStat[];
  byWorkMode: GroupAttritionStat[];
  byOvertime: GroupAttritionStat[];
  byJobSatisfaction: GroupAttritionStat[];
  byWorkLifeBalance: GroupAttritionStat[];
  byManagerRating: GroupAttritionStat[];
  byPerformanceRating: GroupAttritionStat[];
  byTenureBucket: GroupAttritionStat[];
  byPromotionGapBucket: GroupAttritionStat[];
  byTrainingBucket: GroupAttritionStat[];
  salaryComparison: SalaryComparisonSummary;
  experienceComparison: ExperienceComparisonSummary;
  exitReasons: ExitReasonStat[];
  monthlyExits: MonthlyExitPoint[];
  highPerformer: HighPerformerSummary;
  story: StoryPayload;
}

export type SectionId =
  | 'executive-overview'
  | 'attrition-analysis'
  | 'department-analysis'
  | 'job-level-analysis'
  | 'location-analysis'
  | 'employee-experience'
  | 'high-performer'
  | 'exit-reasons'
  | 'story-desk'
  | 'recommendations'
  | 'data-management';
