import { loadConfig } from './config';
import { parseCsv, extractYearMonth } from './csvParser';
import { convertToSiteFormat } from './converter';
import { SiteAutomation } from './automation';
import * as path from 'path';

async function main() {
  try {
    console.log('=== CSV to Site Automation ===\n');

    // Load configuration
    console.log('Loading configuration...');
    const config = loadConfig();
    console.log(`CSV file: ${config.csvFilename}`);

    // Extract year-month from filename
    const yearMonth = extractYearMonth(config.csvFilename);
    console.log(`Target period: ${yearMonth}\n`);

    // Parse CSV
    console.log('Parsing CSV...');
    const csvPath = path.resolve(process.cwd(), config.csvFilename);
    const workloads = parseCsv(csvPath);
    console.log(`Loaded ${workloads.length} workload entries\n`);

    // Convert to site format
    console.log('Converting to site format...');
    const siteEntries = convertToSiteFormat(workloads);
    console.log(`Generated ${siteEntries.length} site entries\n`);

    // Show sample of converted data
    console.log('Sample entries (first 3):');
    siteEntries.slice(0, 3).forEach((entry, i) => {
      console.log(`  ${i + 1}. ${entry.date} ${entry.startTime}-${entry.endTime} (休憩${entry.breakTime}) - ${entry.detail}`);
    });
    console.log();

    // Initialize browser automation
    console.log('Initializing browser automation...');
    const automation = new SiteAutomation();
    await automation.initialize(false); // Set to true for headless mode

    // Login
    await automation.login(config);

    // Navigate to the correct monthly report
    await automation.navigateToReport(yearMonth);

    // Start edit mode
    await automation.startEdit();

    // Fill in the entries
    await automation.fillEntries(siteEntries);

    console.log('\n=== Process Complete ===');
    console.log('Please review the filled data in the browser.');
    console.log('Submit manually when ready.\n');

    // Keep browser open for manual review
    await automation.keepAlive();

  } catch (error) {
    console.error('Error:', error instanceof Error ? error.message : error);
    process.exit(1);
  }
}

// Run if this is the main module
if (require.main === module) {
  main();
}
