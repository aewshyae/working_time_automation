// CSV row from freee export
export interface FreeeWorkloadRow {
  '工数登録日': string;
  'プロジェクト': string;
  '工数実績(分)': string;
}

// PROBASE entry format
export interface ProbaseEntry {
  date: string; // 日付: YYYY-MM-DD
  startTime: string; // 出勤: HH:mm
  endTime: string; // 退勤: HH:mm
  breakTime: string; // 休憩: HH:mm
  detail: string; // 業務内容: project name
}

// Config from .env
export interface Config {
  userId: string;
  userPassword: string;
  startUrl: string;
  csvFilename: string;
}
