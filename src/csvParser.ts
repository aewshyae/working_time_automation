import { parse } from 'csv-parse/sync';
import * as fs from 'fs';
import { FreeeWorkloadRow } from './types';

export function parseCsv(filePath: string): FreeeWorkloadRow[] {
  const fileContent = fs.readFileSync(filePath, 'utf-8');

  const records = parse(fileContent, {
    columns: true,
    skip_empty_lines: true,
    bom: true, // Handle BOM in CSV files
  });

  // Extract only needed columns
  return records.map((record: any) => ({
    '工数登録日': record['工数登録日'],
    'プロジェクト': record['プロジェクト'],
    '工数実績(分)': record['工数実績(分)'],
  }));
}

// Extract yyyymm from filename like "workloads_detail_202510.csv"
export function extractYearMonth(filename: string): string {
  const match = filename.match(/(\d{6})/);
  if (!match) {
    throw new Error(`Cannot extract year-month from filename: ${filename}`);
  }
  return match[1]; // "202510"
}
