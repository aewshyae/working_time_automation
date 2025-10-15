# CSV to Site Automation

Automates monthly work report submission to a web site from CSV exports.

## Quick Start

```bash
# Install dependencies
npm install
npx playwright install chromium

# Configure .env file
cp .env.example .env  # Then edit with your credentials

# Run
npm start
```

## Configuration (.env)

```env
USER_ID=your_site_user_id
USER_PASSWORD=your_site_password
START_URL=https://your-site-url.com
CSV_FILENAME=workloads_detail_202510.csv
```

## How It Works

1. Reads CSV export (工数登録日, プロジェクト, 工数実績)
2. Converts to site format with time calculations
3. Opens browser, logs in, navigates to monthly report
4. Fills in the data (does NOT auto-submit)
5. Leaves browser open for manual review

## Important

**Before first run**: Update selectors in `src/automation.ts` to match your site structure.

See `context.md` for detailed implementation notes.
