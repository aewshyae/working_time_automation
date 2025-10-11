# PROBASE report from freee CSV

post monthly report to PROBASE site based on CSV

## general
- when you stack(can't resolve in 3times) please ask me!


## input
- ENV var(load .env)
  - USER_ID
  - USER_PASSWORD
  - START_URL
  - CSV_FILENAME(format: workloads_detail_yyyymm.csv)

## output

- browser manipuration code
  - open START_URL
  - login
  - open 業務報告書 LINK based on yyyymm in table from csv filename
  - start edit from 編集 button
  - update table based on csv file content
  - DO NOT SUBMIT

## spec

IMPORTANT: should be idempotent for csv file with manipuration result.


### CSV format
only needed columns
- 工数登録日: date
- プロジェクト: project name
- 工数実績(分): working_minutes

### conversion
- total working minutes by project name
- every first line of the day start with 9:00
  - after the first line it start at `(end time - start time) + break`
- break is 1:00 for the first line of the day and 0:00 for other lines 

### PROBASE format

each day can have many lines.
if you need to add a line for same day you need to tap plus button on the right end on each line when you see if you hover the cursor on the line

#### line format
- 日付: date
- 出勤: start_time_of_day(HH:mm)
- 退勤: end_time_of_day(HH:mm)
- 休憩: break(HH:mm)
- 業務内容: detail(same to project name)

#### note
- 稼働時間 is calculated by site javascript


