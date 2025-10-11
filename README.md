# Freee to PROBASE Automation

Automates monthly work report submission to PROBASE from freee CSV exports.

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
USER_ID=your_probase_user_id
USER_PASSWORD=your_probase_password
START_URL=https://your-probase-url.com
CSV_FILENAME=workloads_detail_202510.csv
```

## How It Works

1. Reads CSV from freee export (工数登録日, プロジェクト, 工数実績)
2. Converts to PROBASE format with time calculations
3. Opens browser, logs in, navigates to monthly report
4. Fills in the data (does NOT auto-submit)
5. Leaves browser open for manual review

## Important

**Before first run**: Update selectors in `src/automation.ts` to match your PROBASE site structure.

See `context.md` for detailed implementation notes.
