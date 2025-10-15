# Freee to PROBASE Automation - Implementation Context

## Project Overview
Automated tool to convert freee work time CSV exports into PROBASE monthly reports using browser automation.

## Status: ✅ COMPLETE & FULLY TESTED

### Completed Components

#### 1. Project Setup ✓
- TypeScript + Playwright + Node.js stack
- Dependencies: csv-parse, dotenv, playwright
- Build scripts: `npm start` (dev), `npm run build` (prod)
- Location: `package.json`, `tsconfig.json`

#### 2. Type Definitions ✓
- `FreeeWorkloadRow`: CSV input format
- `ProbaseEntry`: Output format (日付, 出勤, 退勤, 休憩, 業務内容)
- `Config`: Environment variables
- Location: `src/types.ts`

#### 3. CSV Parser ✓
- Parses freee CSV with BOM handling
- Extracts: 工数登録日, プロジェクト, 工数実績(分)
- Filename parser: extracts yyyymm (e.g., "202510")
- Location: `src/csvParser.ts`

#### 4. Data Converter ✓
- Groups workloads by date and aggregates by project
- Time calculation logic:
  - First entry: starts 9:00, includes 1-hour break
  - Subsequent entries: start after previous, 0 break
  - Output: HH:mm format
- Location: `src/converter.ts`

#### 5. Environment Config ✓
- Loads .env variables: USER_ID, USER_PASSWORD, START_URL, CSV_FILENAME
- Validation of required fields
- Location: `src/config.ts`

#### 6. Browser Automation ✓
- Playwright Chromium automation
- Flow:
  1. Login to PROBASE
  2. Navigate to monthly report (matches yyyymm)
  3. Click 編集 button
  4. Fill table with entries
  5. Keep browser open (NO auto-submit)
- Location: `src/automation.ts`

#### 7. Main Entry Point ✓
- Orchestrates full pipeline
- Console logging for progress tracking
- Error handling
- Keeps browser open for manual review
- Location: `src/index.ts`

## File Structure
```
freee_to_probase/
├── src/                   # Main source code
│   ├── types.ts           # Type definitions
│   ├── config.ts          # .env loader
│   ├── csvParser.ts       # CSV parsing
│   ├── converter.ts       # Data conversion logic
│   ├── automation.ts      # Browser automation
│   └── index.ts           # Main entry point
├── test/                  # Test scripts
│   ├── test-login.ts      # Login flow test
│   ├── test-report-page.ts # Report navigation test
│   └── test-edit-page.ts  # Form editing test
├── tmp/                   # Debug & temp files (not in git)
│   ├── *.html             # Page HTML dumps
│   ├── debug-rows.ts      # Row debugging script
│   ├── extract-selectors.ts # Selector extraction script
│   └── inspect.ts         # Page inspection script
├── data/                  # Input CSV files (not in git)
│   └── workloads_detail_*.csv
├── .env                   # Environment variables (not in git)
├── .gitignore
├── package.json
├── tsconfig.json
├── README.md
├── AGENT.md               # Requirements doc
└── CONTEXT.md             # This file

## Usage

### Setup
```bash
npm install
npx playwright install chromium
```

### Configure .env
```
USER_ID=your_user_id
USER_PASSWORD=your_password
START_URL=https://probase.example.com
CSV_FILENAME=data/workloads_detail_202510.csv  # Note: include data/ prefix
```

### Run
```bash
npm start
```

## Selector Discovery Results ✓

### Login Page
- Email: `input[name="email"]`
- Password: `input[name="password"]`
- Submit: `button.js-form-submit:has-text("ログイン")`

### Report Navigation
- Link format: `a[href*="/partner/reports/"][href*="/YYYYMM"]`
- Uses target="_blank", so navigate directly via href

### Edit Mode
- Edit button: `a.btn-cancel:has-text("編集")`
- Opens: `/partner/reports/ID/YYYYMM/timecharge_edit`

### Form Structure (Edit Page)
- Table: `#time-table`
- Input names (each day has unique ID):
  - `start_time[ID]` (出勤)
  - `end_time[ID]` (退勤)
  - `breaking_duration[ID]` (休憩)
  - `contents[ID]` (業務内容)
  - `target_date[ID]` (hidden, contains date)

## Test Results (2025-10-11)

### ✅ End-to-End Test PASSED
Successfully tested with real PROBASE site and CSV data:
- **Login**: ✅ Working
- **Navigation**: ✅ Found and opened Oct 2025 report
- **Edit Mode**: ✅ Activated successfully
- **Idempotency**: ✅ Cleared 128 existing fields before filling
- **Data Filling**: ✅ Filled 16 entries across 8 dates
- **Dynamic Rows**: ✅ Added extra rows for 7 dates (Oct 2,3,6,7,8,9,10)
- **Manual Review**: ✅ Browser stays open (no auto-submit)

### Implementation Details

#### Idempotency (AGENT.md requirement)
- Clears ALL existing input fields before filling
- Safe to re-run multiple times with same CSV
- Prevents duplicate or stale data

#### Dynamic Row Addition
- Hovers over last row for date
- Clicks `.js-add-time-row` button
- Waits up to 15 retries (800ms each) for row to appear
- Additional 1.5s wait for DOM/JS initialization
- Uses class-based selectors (`input.start`, `input.end`) to avoid ID issues

#### Known Issues & Solutions
**Issue**: Dynamic row IDs unpredictable after adding rows
**Solution**: Use class-based and attribute-prefix selectors instead of ID-based

**Issue**: New row inputs not immediately ready
**Solution**: 1.5s stabilization wait after row creation detected

### Optional Enhancements
- Add dry-run mode (preview without browser)
- Better error messages for login failures
- Screenshot on errors
- Support for multiple CSV files batch processing
- Validation of PROBASE form constraints

## Data Flow Example

### Input CSV (freee)
```
工数登録日,プロジェクト,工数実績(分)
2025年10月01日,Project A,120
2025年10月01日,Project B,180
2025年10月02日,Project A,240
```

### Converted (PROBASE format)
```
日付: 2025年10月01日, 出勤: 09:00, 退勤: 11:00, 休憩: 01:00, 業務内容: Project A
日付: 2025年10月01日, 出勤: 11:00, 退勤: 14:00, 休憩: 00:00, 業務内容: Project B
日付: 2025年10月02日, 出勤: 09:00, 退勤: 13:00, 休憩: 01:00, 業務内容: Project A
```

## Notes
- Browser stays open for manual review - this is by design (requirement: DO NOT SUBMIT)
- Headless mode available by changing `automation.initialize(true)`
- CSV must follow freee export format exactly
- Date sorting is automatic
