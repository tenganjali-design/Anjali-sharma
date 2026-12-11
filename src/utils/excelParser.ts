import * as XLSX from 'xlsx';
import {
  DatasetPayload,
  EmployeeRecord,
  REQUIRED_COLUMNS,
  RequiredColumn,
  SheetRow,
} from '../types/hr';

export interface ParseResult {
  success: boolean;
  payload?: DatasetPayload;
  error?: string;
}

const MISSING_TOKENS = new Set([
  '',
  'na',
  'n/a',
  'null',
  'none',
  'nan',
  '-',
  '--',
  'not applicable',
  'not recorded',
]);

function cleanString(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  const str = String(value).trim();
  if (MISSING_TOKENS.has(str.toLowerCase())) return null;
  return str;
}

function toNumber(value: unknown, fallback = 0): number {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (value === null || value === undefined) return fallback;
  const cleaned = String(value).replace(/,/g, '').trim();
  if (!cleaned) return fallback;
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function formatExcelDate(value: unknown): string | null {
  if (value === null || value === undefined) return null;

  if (typeof value === 'number' && Number.isFinite(value)) {
    const parsed = XLSX.SSF.parse_date_code(value);
    if (parsed && parsed.y && parsed.m && parsed.d) {
      const yyyy = String(parsed.y).padStart(4, '0');
      const mm = String(parsed.m).padStart(2, '0');
      const dd = String(parsed.d).padStart(2, '0');
      return `${yyyy}-${mm}-${dd}`;
    }
  }

  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    const yyyy = value.getFullYear();
    const mm = String(value.getMonth() + 1).padStart(2, '0');
    const dd = String(value.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  }

  const str = cleanString(value);
  if (!str) return null;

  // Handle DD-MM-YYYY or DD/MM/YYYY or YYYY-MM-DD
  const isoMatch = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/.exec(str);
  if (isoMatch) {
    return `${isoMatch[1]}-${isoMatch[2].padStart(2, '0')}-${isoMatch[3].padStart(2, '0')}`;
  }

  const dmyMatch = /^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/.exec(str);
  if (dmyMatch) {
    const day = Number(dmyMatch[1]);
    const month = Number(dmyMatch[2]);
    const year = dmyMatch[3];
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    }
  }

  const dt = new Date(str);
  if (!Number.isNaN(dt.getTime())) {
    const yyyy = dt.getFullYear();
    const mm = String(dt.getMonth() + 1).padStart(2, '0');
    const dd = String(dt.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  }

  return str;
}

function parseAttritionFlag(value: unknown): boolean {
  const s = cleanString(value);
  if (!s) return false;
  const lower = s.toLowerCase();
  return lower === 'yes' || lower === 'y' || lower === '1' || lower === 'true' || lower === 'left';
}

function normalizeExitType(value: string | null): 'Voluntary' | 'Involuntary' | 'Other' | null {
  if (!value) return null;
  const lower = value.toLowerCase();
  if (
    lower.includes('involuntary') ||
    lower.includes('non-voluntary') ||
    lower.includes('non voluntary') ||
    lower === 'terminated' ||
    lower === 'layoff'
  ) {
    return 'Involuntary';
  }
  if (lower.includes('voluntary') || lower === 'resigned' || lower === 'resignation') {
    return 'Voluntary';
  }
  return 'Other';
}

function cleanHeaderName(header: unknown): string {
  if (header === null || header === undefined) return '';
  return String(header).replace(/^\uFEFF/, '').trim();
}

function normalizeHeaderIndexLookup(headers: string[]): Map<RequiredColumn, number> {
  const map = new Map<RequiredColumn, number>();
  const ciLookup = new Map<string, number>();

  headers.forEach((h, idx) => {
    const clean = cleanHeaderName(h);
    if (!clean) return;
    const lower = clean.toLowerCase();
    if (!ciLookup.has(lower)) {
      ciLookup.set(lower, idx);
    }
  });

  for (const req of REQUIRED_COLUMNS) {
    const exactIdx = headers.findIndex((h) => cleanHeaderName(h) === req);
    if (exactIdx !== -1) {
      map.set(req, exactIdx);
    } else {
      const ciIdx = ciLookup.get(req.toLowerCase());
      if (ciIdx !== undefined) {
        map.set(req, ciIdx);
      }
    }
  }

  return map;
}

function deriveReportingPeriod(records: EmployeeRecord[], notes: string[]): string {
  const explicitPeriod = notes.find((n) =>
    /reporting\s*period|1\s*april|\b\d{4}-\d{2}-\d{2}\s*to\s*\d{4}-\d{2}-\d{2}\b/i.test(n)
  );
  if (explicitPeriod && explicitPeriod.length <= 120) {
    const stripped = explicitPeriod.replace(/^reporting\s*period\s*[:\-—]\s*/i, '').trim();
    return stripped || explicitPeriod;
  }
  const dates = records
    .map((r) => r.Exit_Date)
    .filter((d): d is string => Boolean(d && /^\d{4}-\d{2}-\d{2}$/.test(d)))
    .sort();
  if (dates.length >= 2) {
    const min = dates[0];
    const max = dates[dates.length - 1];
    if (min >= '2025-04-01' && max <= '2026-03-31') {
      return '1 April 2025 to 31 March 2026';
    }
    return `${min} to ${max}`;
  }
  return '1 April 2025 to 31 March 2026';
}

export function parseWorkbookBuffer(buffer: ArrayBuffer, fileName: string): ParseResult {
  try {
    if (!buffer || buffer.byteLength === 0) {
      return {
        success: false,
        error: `The uploaded file "${fileName}" is empty (0 bytes). Please upload a valid .xlsx or .csv file.`,
      };
    }

    const ext = fileName.split('.').pop()?.toLowerCase() ?? '';
    if (!['xlsx', 'xls', 'csv'].includes(ext)) {
      return {
        success: false,
        error: `Unsupported file format "${ext ? `.${ext}` : 'unknown'}". Please upload an Excel (.xlsx, .xls) or CSV (.csv) file.`,
      };
    }

    const workbook = XLSX.read(buffer, { type: 'array', cellDates: false });
    if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
      return { success: false, error: 'The uploaded workbook contains no readable worksheets.' };
    }

    // Prefer Employee_Data sheet if present
    const employeeSheetName =
      workbook.SheetNames.find((s) => s.trim().toLowerCase() === 'employee_data') ??
      workbook.SheetNames[0];

    const employeeSheet = workbook.Sheets[employeeSheetName];
    if (!employeeSheet) {
      return { success: false, error: `Could not read sheet "${employeeSheetName}".` };
    }

    // Read full sheet as 2D matrix so trimmed/BOM headers map cleanly by column index
    const sheetMatrix = XLSX.utils.sheet_to_json<unknown[]>(employeeSheet, {
      header: 1,
      defval: null,
      raw: true,
    });

    if (sheetMatrix.length === 0) {
      return {
        success: false,
        error: `Sheet "${employeeSheetName}" is empty and contains no column headers.`,
      };
    }

    const rawHeaders = (sheetMatrix[0] ?? []).map((cell) => cleanHeaderName(cell));
    const nonEmptyHeaderCount = rawHeaders.filter((h) => h.length > 0).length;
    if (nonEmptyHeaderCount === 0) {
      return {
        success: false,
        error: `No column headers were found in row 1 of "${employeeSheetName}".`,
      };
    }

    const headerIndexMap = normalizeHeaderIndexLookup(rawHeaders);
    const missingColumns = REQUIRED_COLUMNS.filter((col) => !headerIndexMap.has(col));

    if (missingColumns.length > 0) {
      return {
        success: false,
        error: `Missing ${missingColumns.length} required column(s) in "${employeeSheetName}": ${missingColumns.join(', ')}. Please verify all 21 required HR dataset columns are present.`,
      };
    }

    if (sheetMatrix.length < 2) {
      return {
        success: false,
        error: `Sheet "${employeeSheetName}" contains column headers but no employee data rows.`,
      };
    }

    const records: EmployeeRecord[] = [];
    for (let rIdx = 1; rIdx < sheetMatrix.length; rIdx += 1) {
      const rowArr = sheetMatrix[rIdx];
      if (!rowArr || rowArr.length === 0) continue;

      const getVal = (col: RequiredColumn) => {
        const colIdx = headerIndexMap.get(col)!;
        return rowArr[colIdx];
      };

      const empId = cleanString(getVal('Employee_ID'));
      if (!empId) continue;

      const attritionRaw = cleanString(getVal('Attrition')) ?? 'No';
      const isAttrition = parseAttritionFlag(attritionRaw);

      const exitDate = isAttrition ? formatExcelDate(getVal('Exit_Date')) : null;
      const exitTypeRaw = isAttrition ? cleanString(getVal('Exit_Type')) : null;
      const exitReasonRaw = isAttrition ? cleanString(getVal('Exit_Reason')) : null;

      records.push({
        Employee_ID: empId,
        Department: cleanString(getVal('Department')) ?? 'Unspecified',
        Job_Level: cleanString(getVal('Job_Level')) ?? 'Unspecified',
        Location: cleanString(getVal('Location')) ?? 'Unspecified',
        Gender: cleanString(getVal('Gender')) ?? 'Unspecified',
        Age: toNumber(getVal('Age')),
        Tenure_Years: toNumber(getVal('Tenure_Years')),
        Annual_CTC_Lakh: toNumber(getVal('Annual_CTC_Lakh')),
        Work_Mode: cleanString(getVal('Work_Mode')) ?? 'Unspecified',
        Commute_Minutes: toNumber(getVal('Commute_Minutes')),
        Overtime: cleanString(getVal('Overtime')) ?? 'No',
        Job_Satisfaction: toNumber(getVal('Job_Satisfaction')),
        Work_Life_Balance: toNumber(getVal('Work_Life_Balance')),
        Manager_Rating: toNumber(getVal('Manager_Rating')),
        Performance_Rating: toNumber(getVal('Performance_Rating')),
        Years_Since_Promotion: toNumber(getVal('Years_Since_Promotion')),
        Training_Hours: toNumber(getVal('Training_Hours')),
        Attrition: attritionRaw,
        Exit_Date: exitDate,
        Exit_Type: exitTypeRaw,
        Exit_Reason: exitReasonRaw,
        isAttrition,
        exitTypeNormalized: isAttrition ? normalizeExitType(exitTypeRaw) : null,
        exitReasonNormalized: isAttrition ? exitReasonRaw : null,
      });
    }

    if (records.length === 0) {
      return {
        success: false,
        error: `No valid employee records with an Employee_ID were found in "${employeeSheetName}".`,
      };
    }

    // Parse optional Data_Dictionary sheet
    const dictSheetName = workbook.SheetNames.find(
      (s) => s.trim().toLowerCase() === 'data_dictionary'
    );
    const dataDictionary: SheetRow[] = dictSheetName
      ? XLSX.utils.sheet_to_json<SheetRow>(workbook.Sheets[dictSheetName], { defval: '' })
      : [];

    // Parse optional Notes sheet
    const notesSheetName = workbook.SheetNames.find(
      (s) => s.trim().toLowerCase() === 'notes'
    );
    const notes: string[] = [];
    if (notesSheetName) {
      const noteMatrix = XLSX.utils.sheet_to_json<unknown[]>(workbook.Sheets[notesSheetName], {
        header: 1,
        defval: null,
      });
      for (const r of noteMatrix) {
        const line = r
          .map((cell) => cleanString(cell))
          .filter((cell): cell is string => Boolean(cell))
          .join(' — ');
        if (line) notes.push(line);
      }
    }

    return {
      success: true,
      payload: {
        records,
        metadata: {
          fileName,
          uploadedAt: new Date().toISOString(),
          sheetName: employeeSheetName,
          totalRows: records.length,
          reportingPeriod: deriveReportingPeriod(records, notes),
          dataDictionary,
          notes,
        },
      },
    };
  } catch (err) {
    return {
      success: false,
      error:
        err instanceof Error
          ? `Failed to read file: ${err.message}`
          : 'Failed to parse uploaded file.',
    };
  }
}
