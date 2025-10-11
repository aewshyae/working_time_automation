import { chromium } from 'playwright';
import { loadConfig } from './config';

async function inspect() {
  const config = loadConfig();

  console.log('Opening browser for inspection...');
  const browser = await chromium.launch({ headless: false });
  const page = await browser.newPage();

  await page.goto(config.startUrl);
  console.log('\n=== Browser opened at:', config.startUrl);
  console.log('=== Please inspect the page to find the correct selectors');
  console.log('=== Look for:');
  console.log('    1. Login form input fields (email/username, password)');
  console.log('    2. Submit button');
  console.log('    3. After login: navigation structure');
  console.log('    4. Report table structure\n');
  console.log('=== Press Ctrl+C when done inspecting\n');

  // Keep browser open
  await new Promise(() => {});
}

inspect().catch(console.error);
