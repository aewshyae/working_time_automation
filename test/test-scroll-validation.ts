import { ProbaseAutomation } from '../src/automation';
import { parseCsv, extractYearMonth } from '../src/csvParser';
import { convertToProbaseFormat } from '../src/converter';
import { loadConfig } from '../src/config';
import * as path from 'path';

(async () => {
  console.log('=== Testing Scroll-based Validation ===\n');

  const config = loadConfig();
  const yearMonth = extractYearMonth(config.csvFilename);
  const csvPath = path.resolve(process.cwd(), config.csvFilename);
  const workloads = parseCsv(csvPath);
  const probaseEntries = convertToProbaseFormat(workloads);

  const automation = new ProbaseAutomation();

  try {
    await automation.initialize(false);
    await automation.login(config);
    await automation.navigateToReport(yearMonth);
    await automation.startEdit();
    await automation.fillEntries(probaseEntries);

    console.log('\n✓ Test completed successfully!');
    console.log('Waiting 10 seconds before closing...');
    await new Promise(resolve => setTimeout(resolve, 10000));

    await automation.close();
  } catch (error) {
    console.error('Error:', error);
    await automation.close();
    process.exit(1);
  }
})();
