import { chromium, Page } from 'playwright';
import { ProbaseEntry, Config } from './types';

export class ProbaseAutomation {
  private page: Page | null = null;

  async initialize(headless: boolean = false) {
    const browser = await chromium.launch({ headless });
    this.page = await browser.newPage();
  }

  async login(config: Config) {
    if (!this.page) throw new Error('Page not initialized');

    console.log('Opening PROBASE...');
    await this.page.goto(config.startUrl);

    console.log('Logging in...');
    // Login form fields identified from page inspection
    await this.page.fill('input[name="email"]', config.userId);
    await this.page.fill('input[name="password"]', config.userPassword);
    await this.page.click('button.js-form-submit:has-text("ログイン")');

    // Wait for navigation after login
    await this.page.waitForLoadState('networkidle');
    console.log('Logged in successfully');
  }

  async navigateToReport(yearMonth: string) {
    if (!this.page) throw new Error('Page not initialized');

    console.log(`Navigating to report for ${yearMonth}...`);

    // Find the 業務報告書 link and get its href
    // Links have target="_blank" so we need to navigate directly
    const reportLink = this.page.locator(`a[href*="/partner/reports/"][href*="/${yearMonth}"]`);
    const href = await reportLink.getAttribute('href');

    if (!href) {
      throw new Error(`Report link for ${yearMonth} not found`);
    }

    // Navigate to the report URL
    await this.page.goto(href);
    await this.page.waitForLoadState('networkidle');
    console.log('Navigated to monthly report');
  }

  async startEdit() {
    if (!this.page) throw new Error('Page not initialized');

    console.log('Starting edit mode...');

    // Click "編集" (Edit) link - it's an <a> tag, not a button
    const editLink = this.page.locator('a.btn-cancel:has-text("編集")');
    await editLink.click();

    await this.page.waitForLoadState('networkidle');
    console.log('Edit mode activated');
  }

  async fillEntries(entries: ProbaseEntry[]) {
    if (!this.page) throw new Error('Page not initialized');

    console.log(`Filling ${entries.length} entries...`);

    // IDEMPOTENCY: Clear all existing data first
    console.log('Clearing existing data for idempotency...');
    await this.clearAllEntries();

    // Group entries by date (YYYYMMDD format)
    const entriesByDate = new Map<string, ProbaseEntry[]>();
    for (const entry of entries) {
      // Convert "2025年10月01日" to "20251001"
      const dateMatch = entry.date.match(/(\d{4})年(\d{1,2})月(\d{1,2})日/);
      if (!dateMatch) {
        console.warn(`⚠️  Skipping entry with invalid date format: ${entry.date}`);
        continue;
      }

      const [_, year, month, day] = dateMatch;
      const formattedDate = `${year}${month.padStart(2, '0')}${day.padStart(2, '0')}`;

      if (!entriesByDate.has(formattedDate)) {
        entriesByDate.set(formattedDate, []);
      }
      entriesByDate.get(formattedDate)!.push(entry);
    }

    // Fill entries for each date
    let totalFilled = 0;
    for (const [date, dateEntries] of entriesByDate) {
      console.log(`\n  Date ${date}: ${dateEntries.length} entries`);

      // Fill existing rows
      for (let i = 0; i < dateEntries.length; i++) {
        const entry = dateEntries[i];

        // Get current rows for this date
        let rows = await this.page.locator(`tr[data-base_day="${date}"]`).all();

        if (rows.length === 0) {
          console.warn(`⚠️  No row found for date ${date}, skipping...`);
          break;
        }

        // If we need more rows than exist, click the "add row" button
        if (i >= rows.length) {
          console.log(`    Adding extra row for ${date}...`);
          const lastRow = rows[rows.length - 1];
          const addButton = lastRow.locator('.js-add-time-row');

          // Get current row count
          const beforeCount = rows.length;

          // Hover to make button visible
          await lastRow.hover();
          await addButton.click();

          // Wait for the new row to actually appear by checking count increases
          let retries = 0;
          while (retries < 15) {
            await this.page.waitForTimeout(800);
            rows = await this.page.locator(`tr[data-base_day="${date}"]`).all();
            if (rows.length > beforeCount) {
              console.log(`    New row added (now ${rows.length} rows for ${date})`);
              // Extra wait for DOM/JS to fully initialize the inputs
              await this.page.waitForTimeout(1500);
              break;
            }
            retries++;
          }

          if (rows.length <= beforeCount) {
            console.warn(`⚠️  Failed to add new row for ${date} after retries`);
            break;
          }
        }

        const row = rows[i];
        const rowId = await row.getAttribute('data-id');

        if (!rowId) {
          console.warn(`⚠️  Row ${i} for ${date} has no data-id, skipping...`);
          continue;
        }

        console.log(`    Row ${i + 1}: ${entry.startTime}-${entry.endTime} ${entry.detail.substring(0, 30)}...`);

        // Fill the inputs using row-relative selectors (not relying on IDs)
        // This works better for dynamically added rows
        const startTimeInput = row.locator('input.start').first();
        const endTimeInput = row.locator('input.end').first();
        const breakInput = row.locator('input[name^="breaking_duration"]').first();
        const contentInput = row.locator('input[name^="contents"]').first();

        await startTimeInput.fill(entry.startTime);
        await endTimeInput.fill(entry.endTime);
        await breakInput.fill(entry.breakTime);
        await contentInput.fill(entry.detail);

        await this.page.waitForTimeout(300);
        totalFilled++;
      }
    }

    console.log(`\n✓ Filled ${totalFilled} entries across ${entriesByDate.size} dates`);

    // Wait for all inputs to settle before validating
    console.log('Waiting for inputs to settle...');
    await this.page.waitForTimeout(3000);

    // Validate total working time
    await this.validateTotalTime(entries);

    console.log('⚠️  NOT submitting as per requirements - please review and submit manually');
  }

  private async validateTotalTime(entries: ProbaseEntry[]) {
    if (!this.page) throw new Error('Page not initialized');

    console.log('\nValidating total working time...');

    // Calculate expected total from CSV entries
    let expectedTotalMinutes = 0;
    for (const entry of entries) {
      const [startHour, startMin] = entry.startTime.split(':').map(Number);
      const [endHour, endMin] = entry.endTime.split(':').map(Number);
      const [breakHour, breakMin] = entry.breakTime.split(':').map(Number);

      const startMinutes = startHour * 60 + startMin;
      const endMinutes = endHour * 60 + endMin;
      const breakMinutes = breakHour * 60 + breakMin;

      const workMinutes = endMinutes - startMinutes - breakMinutes;
      expectedTotalMinutes += workMinutes;
    }

    // Trigger calculation by focusing and pressing Tab
    // PROBASE recalculates totals when you tab out of time inputs
    console.log('  Triggering calculation by tabbing through time fields...');

    // Scroll to top first to ensure first input is visible
    await this.page.evaluate(() => window.scrollTo(0, 0));
    await this.page.waitForTimeout(500);

    // Click on the FIRST time input and press Tab (this worked partially before - gave 48.75h)
    const firstTimeInput = this.page.locator('#time-table input.start').first();
    await firstTimeInput.scrollIntoViewIfNeeded();
    await this.page.waitForTimeout(300);
    await firstTimeInput.click();
    await this.page.waitForTimeout(500);
    await this.page.keyboard.press('Tab');

    // Wait for initial calculation
    await this.page.waitForTimeout(2000);

    // Now scroll through the page to trigger full recalculation
    await this.page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await this.page.waitForTimeout(1000);
    await this.page.evaluate(() => window.scrollTo(0, 0));
    await this.page.waitForTimeout(2000);

    // Read the calculated total from PROBASE
    // PROBASE shows time in base 100 (decimal hours), e.g., "64.25h" means 64 hours and 15 minutes
    const totalContainer = this.page.locator('div:has-text("合計稼働時間")').filter({hasText: /合計稼働時間\s+[\d.]+h/}).first();
    const totalText = await totalContainer.textContent() || '';

    let probaseDecimalHours = 0;
    const totalMatch = totalText.trim().match(/合計稼働時間\s+([\d.]+)h/);
    if (totalMatch) {
      probaseDecimalHours = parseFloat(totalMatch[1]);
    }

    // Convert expected minutes to decimal hours (base 100)
    const expectedDecimalHours = expectedTotalMinutes / 60;

    console.log(`  CSV total work time: ${expectedTotalMinutes} minutes`);
    console.log(`  Expected (decimal):  ${expectedDecimalHours.toFixed(2)}h`);
    console.log(`  PROBASE display:     ${probaseDecimalHours}h`);

    if (probaseDecimalHours === 0) {
      console.log('  ⚠️  PROBASE total is still 0h - calculation may not have triggered yet');
      console.log('  ⚠️  Please verify the total manually in the browser');
    } else if (Math.abs(probaseDecimalHours - expectedDecimalHours) < 0.01) {
      console.log('  ✓ Totals match!');
    } else {
      const diffHours = probaseDecimalHours - expectedDecimalHours;
      const diffMinutes = diffHours * 60;
      console.log(`  ❌ MISMATCH: Difference of ${Math.abs(diffMinutes).toFixed(0)} minutes (${diffMinutes > 0 ? 'more' : 'less'} than expected)`);
    }
  }

  private async clearAllEntries() {
    if (!this.page) throw new Error('Page not initialized');

    // Find all input fields and clear them
    const inputs = await this.page.locator('#time-table input[type="text"]').all();
    console.log(`  Clearing ${inputs.length} existing fields...`);

    for (const input of inputs) {
      await input.fill('');
    }
  }

  async close() {
    if (this.page) {
      await this.page.context().browser()?.close();
    }
  }

  // Keep browser open for manual review
  async keepAlive() {
    console.log('Browser will remain open for manual review...');
    console.log('Press Ctrl+C to exit');

    // Wait indefinitely
    await new Promise(() => {});
  }
}
