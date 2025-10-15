import { CsvWorkloadRow, SiteEntry } from './types';

interface DailyWorkload {
  date: string;
  projects: { name: string; minutes: number }[];
}

// Group workloads by date and aggregate minutes by project
function groupByDateAndProject(rows: CsvWorkloadRow[]): DailyWorkload[] {
  const dateMap = new Map<string, Map<string, number>>();

  for (const row of rows) {
    const date = row['工数登録日'];
    const project = row['プロジェクト'];
    const minutes = parseInt(row['工数実績(分)'], 10);

    if (!dateMap.has(date)) {
      dateMap.set(date, new Map());
    }

    const projectMap = dateMap.get(date)!;
    projectMap.set(project, (projectMap.get(project) || 0) + minutes);
  }

  // Convert to array and sort by date
  const result: DailyWorkload[] = [];
  for (const [date, projectMap] of dateMap.entries()) {
    const projects = Array.from(projectMap.entries())
      .map(([name, minutes]) => ({ name, minutes }))
      .sort((a, b) => a.name.localeCompare(b.name));

    result.push({ date, projects });
  }

  result.sort((a, b) => a.date.localeCompare(b.date));
  return result;
}

// Convert minutes to HH:mm format
function minutesToTime(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return `${hours.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}`;
}

// Convert CSV data to site format
export function convertToSiteFormat(rows: CsvWorkloadRow[]): SiteEntry[] {
  const dailyWorkloads = groupByDateAndProject(rows);
  const entries: SiteEntry[] = [];

  for (const daily of dailyWorkloads) {
    let currentTime = 9 * 60; // Start at 9:00 (in minutes from midnight)
    let isFirstLine = true;

    for (const project of daily.projects) {
      const startTime = currentTime;
      const workMinutes = project.minutes;
      const breakMinutes = isFirstLine ? 60 : 0; // 1 hour break for first line, 0 for others
      const endTime = startTime + workMinutes + breakMinutes;

      entries.push({
        date: daily.date,
        startTime: minutesToTime(startTime),
        endTime: minutesToTime(endTime),
        breakTime: minutesToTime(breakMinutes),
        detail: project.name,
      });

      // Next line starts where this one ended
      currentTime = endTime;
      isFirstLine = false;
    }
  }

  return entries;
}
