import { SiteAutomation } from '../src/automation';
import { parseCsv, extractYearMonth } from '../src/csvParser';
import { convertToSiteFormat } from '../src/converter';
import { loadConfig } from '../src/config';
import * as path from 'path';

(async () => {
  console.log('=== Testing Total Time Validation ===\n');

  const config = loadConfig();
  const yearMonth = extractYearMonth(config.csvFilename);
  const csvPath = path.resolve(process.cwd(), config.csvFilename);
  const workloads = parseCsv(csvPath);
  const siteEntries = convertToSiteFormat(workloads);

  const automation = new SiteAutomation();

  try {
    await automation.initialize(false); // headless=false to see what's happening
    await automation.login(config);
    await automation.navigateToReport(yearMonth);
    await automation.startEdit();
    await automation.fillEntries(siteEntries);

    console.log('\n✓ Test completed - keeping browser open for your review');
    console.log('Press Ctrl+C to exit when done\n');

    // Keep alive
    await automation.keepAlive();
  } catch (error) {
    console.error('Error:', error);
    await automation.close();
    process.exit(1);
  }
})();
