import builtinCsvRaw from '../../public/assets/aistudio/Employee_Data_44ac881b.csv?raw';
import { DatasetPayload, SheetRow } from '../types/hr';
import { parseWorkbookBuffer } from './excelParser';

export const BUILTIN_DATA_DICTIONARY: SheetRow[] = [
  { Column: 'Employee_ID', Type: 'String', Description: 'Unique employee identifier (EMP0001–EMP1200)' },
  { Column: 'Department', Type: 'Category', Description: 'Functional department of the employee' },
  { Column: 'Job_Level', Type: 'Category', Description: 'Hierarchy band (L1 Entry to L4 Senior Manager)' },
  { Column: 'Location', Type: 'Category', Description: 'Primary office hub (Bengaluru, Gurugram, Hyderabad, Noida, Pune)' },
  { Column: 'Gender', Type: 'Category', Description: 'Employee gender classification' },
  { Column: 'Age', Type: 'Numeric', Description: 'Employee age in years' },
  { Column: 'Tenure_Years', Type: 'Numeric', Description: 'Total service tenure in the organization (years)' },
  { Column: 'Annual_CTC_Lakh', Type: 'Numeric', Description: 'Annual Cost to Company in INR Lakhs' },
  { Column: 'Work_Mode', Type: 'Category', Description: 'Working arrangement (Office, Hybrid, Remote)' },
  { Column: 'Commute_Minutes', Type: 'Numeric', Description: 'One-way commute duration in minutes (0 for Remote)' },
  { Column: 'Overtime', Type: 'Binary', Description: 'Whether employee regularly logs overtime (Yes / No)' },
  { Column: 'Job_Satisfaction', Type: 'Ordinal (1–5)', Description: 'Self-reported job satisfaction rating (1 = Lowest, 5 = Highest)' },
  { Column: 'Work_Life_Balance', Type: 'Ordinal (1–5)', Description: 'Self-reported work-life balance score (1 = Lowest, 5 = Highest)' },
  { Column: 'Manager_Rating', Type: 'Ordinal (1–5)', Description: 'Employee rating of direct manager effectiveness (1–5)' },
  { Column: 'Performance_Rating', Type: 'Ordinal (1–5)', Description: 'Annual appraisal rating; 4 and 5 denote High Performers' },
  { Column: 'Years_Since_Promotion', Type: 'Numeric', Description: 'Years elapsed since the employee’s last promotion' },
  { Column: 'Training_Hours', Type: 'Numeric', Description: 'Completed learning and training hours during the period' },
  { Column: 'Attrition', Type: 'Binary', Description: 'Separation indicator (Yes = Exited, No = Retained)' },
  { Column: 'Exit_Date', Type: 'Date', Description: 'Recorded separation date for exited employees (YYYY-MM-DD)' },
  { Column: 'Exit_Type', Type: 'Category', Description: 'Voluntary or Involuntary separation classification' },
  { Column: 'Exit_Reason', Type: 'Category', Description: 'Primary recorded exit driver for separated employees' },
];

export const BUILTIN_NOTES: string[] = [
  'Dataset: HR_Attrition_Dataset.xlsx (Employee_Data sheet, 1,200 synthetic employee records across 21 columns).',
  'Reporting Period: 1 April 2025 to 31 March 2026.',
  'High Performers are defined as employees with Performance_Rating of 4 or 5.',
  'Active employees (Attrition = No) carry blank Exit_Date, Exit_Type, and Exit_Reason fields and are excluded from exit-driver distributions.',
];

export async function loadBuiltinDataset(): Promise<DatasetPayload | null> {
  try {
    let buffer: ArrayBuffer | null = null;
    if (builtinCsvRaw && builtinCsvRaw.trim().length > 0) {
      buffer = new TextEncoder().encode(builtinCsvRaw).buffer;
    } else {
      const response = await fetch('/assets/aistudio/Employee_Data_44ac881b.csv');
      if (!response.ok) return null;
      buffer = await response.arrayBuffer();
    }

    const parsed = parseWorkbookBuffer(buffer, 'HR_Attrition_Dataset.csv');
    if (!parsed.success || !parsed.payload) return null;

    return {
      records: parsed.payload.records,
      metadata: {
        ...parsed.payload.metadata,
        fileName: 'HR_Attrition_Dataset.xlsx',
        sheetName: 'Employee_Data',
        reportingPeriod: '1 April 2025 to 31 March 2026',
        dataDictionary: BUILTIN_DATA_DICTIONARY,
        notes: BUILTIN_NOTES,
      },
    };
  } catch {
    return null;
  }
}
