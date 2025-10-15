import { chromium } from 'playwright';
import { loadConfig } from './config';
import { extractYearMonth } from './csvParser';
import * as fs from 'fs';

async function testReportPage() {
  const config = loadConfig();
  const yearMonth = extractYearMonth(config.csvFilename);

  console.log('Opening browser...');
  const browser = await chromium.launch({ headless: false });
  const page = await browser.newPage();

  try {
    console.log('Logging in...');
    await page.goto(config.startUrl);
    await page.fill('input[name="email"]', config.userId);
    await page.fill('input[name="password"]', config.userPassword);
    await page.click('button.js-form-submit:has-text("ログイン")');
    await page.waitForLoadState('networkidle');

    console.log('Navigating to report...');
    const reportLink = page.locator(`a[href*="/partner/reports/"][href*="/${yearMonth}"]`);
    const href = await reportLink.getAttribute('href');
    console.log('Report URL:', href);
    await page.goto(href!);
    await page.waitForLoadState('networkidle');

    console.log('Current URL:', page.url());

    // Save report page HTML
    const html = await page.content();
    fs.writeFileSync('page-report.html', html);
    console.log('Saved report page HTML to page-report.html');

    // Look for edit button
    const editButtons = await page.$$eval('button, a', (elements) =>
      elements
        .filter(el => el.textContent?.includes('編集'))
        .map(el => ({
          tag: el.tagName,
          text: el.textContent?.trim(),
          className: el.className,
          id: el.id,
        }))
    );

    console.log('\n=== Edit buttons found ===');
    console.log(JSON.stringify(editButtons, null, 2));

    // Look for table/form structure
    const tables = await page.$$eval('table', (elements) =>
      elements.map((el, i) => ({
        index: i,
        id: el.id,
        className: el.className,
        headers: Array.from(el.querySelectorAll('th')).map(th => th.textContent?.trim()),
      }))
    );

    console.log('\n=== Tables found ===');
    console.log(JSON.stringify(tables, null, 2));

    console.log('\n=== Browser will stay open for inspection ===');
    console.log('Press Ctrl+C when done');

    await new Promise(() => {});

  } catch (error) {
    console.error('Error:', error);
    await browser.close();
  }
}

testReportPage().catch(console.error);
