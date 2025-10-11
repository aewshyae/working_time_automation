import { chromium } from 'playwright';
import { loadConfig } from './config';
import * as fs from 'fs';

async function testLogin() {
  const config = loadConfig();

  console.log('Opening browser...');
  const browser = await chromium.launch({ headless: false });
  const page = await browser.newPage();

  try {
    console.log('Navigating to PROBASE...');
    await page.goto(config.startUrl);

    console.log('Filling login form...');
    await page.fill('input[name="email"]', config.userId);
    await page.fill('input[name="password"]', config.userPassword);

    console.log('Clicking login button...');
    await page.click('button.js-form-submit:has-text("ログイン")');

    console.log('Waiting for navigation...');
    await page.waitForLoadState('networkidle');

    console.log('Login successful! Current URL:', page.url());

    // Save the post-login page HTML
    const html = await page.content();
    fs.writeFileSync('page-after-login.html', html);
    console.log('Saved post-login HTML to page-after-login.html');

    // Look for links containing "業務報告書"
    const reportLinks = await page.$$eval('a', (elements) =>
      elements
        .filter(el => el.textContent?.includes('業務報告書') || el.textContent?.includes('報告'))
        .map(el => ({
          text: el.textContent?.trim(),
          href: el.href,
          className: el.className,
        }))
    );

    console.log('\n=== Links related to reports ===');
    console.log(JSON.stringify(reportLinks, null, 2));

    console.log('\n=== Browser will stay open for inspection ===');
    console.log('Press Ctrl+C when done');

    await new Promise(() => {});

  } catch (error) {
    console.error('Error:', error);
    await browser.close();
  }
}

testLogin().catch(console.error);
