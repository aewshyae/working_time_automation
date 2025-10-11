import { chromium } from 'playwright';
import { loadConfig } from './config';
import { extractYearMonth } from './csvParser';

async function debugRows() {
  const config = loadConfig();
  const yearMonth = extractYearMonth(config.csvFilename);

  const browser = await chromium.launch({ headless: false });
  const page = await browser.newPage();

  // Login
  await page.goto(config.startUrl);
  await page.fill('input[name="email"]', config.userId);
  await page.fill('input[name="password"]', config.userPassword);
  await page.click('button.js-form-submit:has-text("ログイン")');
  await page.waitForLoadState('networkidle');

  // Navigate to report
  const reportLink = page.locator(`a[href*="/partner/reports/"][href*="/${yearMonth}"]`);
  const href = await reportLink.getAttribute('href');
  await page.goto(href!);
  await page.waitForLoadState('networkidle');

  // Click edit
  const editLink = page.locator('a.btn-cancel:has-text("編集")');
  await editLink.click();
  await page.waitForLoadState('networkidle');

  // Check Oct 2 rows
  const date = '20251002';
  console.log(`\n=== Rows for ${date} BEFORE adding ===`);
  let rows = await page.locator(`tr[data-base_day="${date}"]`).all();
  console.log(`Count: ${rows.length}`);

  for (let i = 0; i < rows.length; i++) {
    const rowId = await rows[i].getAttribute('data-id');
    console.log(`  Row ${i}: data-id=${rowId}`);
  }

  // Add a row
  console.log('\n=== Adding a row ===');
  const lastRow = rows[rows.length - 1];
  const addButton = lastRow.locator('.js-add-time-row');
  await lastRow.hover();
  await addButton.click();

  // Wait for new row
  let retries = 0;
  const beforeCount = rows.length;
  while (retries < 10) {
    await page.waitForTimeout(500);
    rows = await page.locator(`tr[data-base_day="${date}"]`).all();
    if (rows.length > beforeCount) {
      console.log(`Row added! New count: ${rows.length}`);
      break;
    }
    retries++;
  }

  console.log(`\n=== Rows for ${date} AFTER adding ===`);
  console.log(`Count: ${rows.length}`);

  for (let i = 0; i < rows.length; i++) {
    const rowId = await rows[i].getAttribute('data-id');
    console.log(`  Row ${i}: data-id=${rowId}`);
  }

  console.log('\n=== Browser will stay open ===');
  await new Promise(() => {});
}

debugRows().catch(console.error);
