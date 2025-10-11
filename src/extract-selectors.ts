import { chromium } from 'playwright';
import { loadConfig } from './config';
import * as fs from 'fs';

async function extractSelectors() {
  const config = loadConfig();

  console.log('Opening browser...');
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();

  await page.goto(config.startUrl);
  await page.waitForLoadState('networkidle');

  console.log('Extracting page HTML...');
  const html = await page.content();

  // Save HTML for inspection
  fs.writeFileSync('page-login.html', html);
  console.log('Saved page HTML to page-login.html');

  // Extract input fields
  const inputs = await page.$$eval('input', (elements) =>
    elements.map(el => ({
      type: el.type,
      name: el.name,
      id: el.id,
      placeholder: el.placeholder,
      className: el.className,
    }))
  );

  console.log('\n=== Input Fields Found ===');
  console.log(JSON.stringify(inputs, null, 2));

  // Extract buttons
  const buttons = await page.$$eval('button, input[type="submit"]', (elements) =>
    elements.map(el => ({
      type: el.tagName,
      text: el.textContent?.trim(),
      id: el.id,
      className: el.className,
    }))
  );

  console.log('\n=== Buttons Found ===');
  console.log(JSON.stringify(buttons, null, 2));

  await browser.close();
}

extractSelectors().catch(console.error);
