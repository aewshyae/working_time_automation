import { chromium } from 'playwright';
import { loadConfig } from './config';
import { extractYearMonth } from './csvParser';
import * as fs from 'fs';

async function testEditPage() {
  const config = loadConfig();
  const yearMonth = extractYearMonth(config.csvFilename);

  console.log('Opening browser...');
  const browser = await chromium.launch({ headless: false });
  const page = await browser.newPage();

  try {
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
    console.log('Clicking edit button...');
    const editLink = page.locator('a.btn-cancel:has-text("編集")');
    await editLink.click();
    await page.waitForLoadState('networkidle');

    console.log('Current URL:', page.url());

    // Save edit page HTML
    const html = await page.content();
    fs.writeFileSync('page-edit.html', html);
    console.log('Saved edit page HTML to page-edit.html');

    // Look for input fields in the time table
    const inputs = await page.$$eval('#time-table input', (elements) =>
      elements.slice(0, 10).map((el, i) => ({
        index: i,
        name: el.getAttribute('name'),
        id: el.id,
        type: el.type,
        placeholder: el.placeholder,
      }))
    );

    console.log('\n=== Input fields found (first 10) ===');
    console.log(JSON.stringify(inputs, null, 2));

    console.log('\n=== Browser will stay open for inspection ===');
    console.log('Press Ctrl+C when done');

    await new Promise(() => {});

  } catch (error) {
    console.error('Error:', error);
    await browser.close();
  }
}

testEditPage().catch(console.error);
