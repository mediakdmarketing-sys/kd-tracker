import { Suspense } from 'react';
import Link from 'next/link';
import { api, requireUser } from '@/lib/api';
import RangeFilter from '@/components/RangeFilter';
import GeneratePayroll from './GeneratePayroll';
import FinalizeControls from '@/components/FinalizeControls';
import { currentMonth, dateLabel } from '@/lib/format';
import { money } from '@/lib/money';
import { EmailAllPayslips, EmailPayslipButton, EmailStatus } from '@/components/EmailPayslip';

export const metadata = { title: 'Payroll · WorkBuddy' };

export default async function PayrollPage({ searchParams }) {
  const params = await searchParams;
  const user = await requireUser({ accountAdminOnly: true });

  const month = /^\d{4}-\d{2}$/.test(params.month || '') ? params.month : currentMonth(user.timezone);
  const [result, mail, closing] = await Promise.all([
    api(`/api/payroll?month=${month}`),
    api(`/api/payroll/payslips/status?month=${month}`),
    api(`/api/payroll/finalize/status?month=${month}`),
  ]);
  // Once the month is final the payment file is the next step: who to be paid has no bank details?
  let noBank = [];
  if (closing.final) {
    const onFile = new Set((await api('/api/admin/bank-details/status')).rows.map((r) => r.employeeId));
    noBank = result.rows.filter((r) => r.netPay > 0 && !onFile.has(r.employeeId));
  }
  const mailByEmployee = Object.fromEntries(mail.rows.map((r) => [r.employeeId, r]));
  const pendingMail = mail.rows.filter((r) => r.status === 'queued' || r.status === 'sending').length;

  const totalHours = result.rows.reduce((sum, r) => sum + r.totalHours, 0);
  const totalNet = result.rows.reduce((sum, r) => sum + r.netPay, 0);
  const missingRates = result.rows.filter((r) => r.rateMissingDays > 0);
  const unsynced = result.rows.filter((r) => !r.syncedToPayroll).length;

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Payroll</h1>
          <p>Monthly worked hours, ready for the payroll provider.</p>
        </div>
        <div className="btn-row">
          <Link className="btn" href="/admin/payroll/rates">Pay rates</Link>
          <Link className="btn" href={`/admin/payroll/bonuses?month=${month}`}>Bonuses</Link>
          <Link className="btn" href={`/admin/payroll/holidays?year=${month.slice(0, 4)}`}>Holidays</Link>
          <GeneratePayroll month={month} hasRows={result.rows.length > 0} locked={closing.final} />
          <FinalizeControls month={month} final={closing.final} hasRows={result.rows.length > 0} />
          {result.rows.length ? (
            <EmailAllPayslips
              month={month}
              count={result.rows.length}
              emailConfigured={mail.emailConfigured}
              pending={pendingMail}
              alreadySent={mail.rows.filter((r) => r.status === 'sent').length}
            />
          ) : null}
          {closing.final ? (
            <a className="btn btn-info" href={`/bff/api/payroll/payment-list?month=${month}`} title="Who is paid how much this month, from the frozen payslips">
              Payment list (CSV)
            </a>
          ) : null}
          {result.rows.length ? (
            <a className="btn btn-primary" href={`/bff/api/payroll/export?month=${month}`}>
              Export CSV
            </a>
          ) : null}
          <a className="btn" href={`/bff/api/payroll/daily-attendance?month=${month}`} title="One row per employee per day — punch in/out, break minutes, worked hours, day kind">
            Daily Attendance (CSV)
          </a>
        </div>
      </div>

      <div className="stack">
        <div className="card card-pad">
          <Suspense fallback={null}>
            <RangeFilter
              fields={[{ name: 'month', label: 'Month', type: 'month', defaultValue: month }]}
            />
          </Suspense>
        </div>

        {closing.final ? (
          <div className="notice notice-info">
            <strong>{month} is finalized</strong> on {new Date(closing.finalizedAt).toLocaleDateString('en-US', { timeZone: 'America/New_York' })}
            {' '}({closing.employees} payslips, {money(closing.netTotal)} in all). Payslips are frozen and employees can
            see theirs. To change anything, use <strong>Reopen month</strong>.
          </div>
        ) : result.rows.length > 0 ? (
          <div className="notice notice-warn">
            <strong>{month} is not finalized yet.</strong> Employees cannot see their payslips until you finalize it.
            Finalize after you have checked the figures, added bonuses and sent or printed what you need.
          </div>
        ) : null}

        {noBank.length > 0 && (
          <div className="notice notice-warn">
            <strong>{noBank.length}</strong> {noBank.length === 1 ? 'person to be paid has' : 'people to be paid have'} no
            bank details, so the payment file cannot pay {noBank.length === 1 ? 'them' : 'them'}:{' '}
            {noBank.map((r, i) => (
              <span key={r.employeeId}>
                {i > 0 ? ', ' : ''}
                <Link href={`/admin/employees/${r.employeeId}`}>{r.name}</Link>
              </span>
            ))}
            . Add their bank details on their employee page, then download the Payment list (CSV).
          </div>
        )}

        {missingRates.length > 0 && (
          <div className="notice notice-warn">
            <strong>{missingRates.length}</strong> {missingRates.length === 1 ? 'employee has' : 'employees have'} worked
            days with no pay rate, so those days pay nothing:{' '}
            {missingRates.map((r) => r.name).join(', ')}. Set their rates on the{' '}
            <Link href="/admin/payroll/rates">Pay rates</Link> page, then <strong>Regenerate</strong>.
          </div>
        )}

        {result.rows.length === 0 ? (
          <div className="card">
            <div className="empty">
              Nothing generated for {month} yet. Use <strong>Generate</strong> to aggregate closed
              shifts into a payroll summary. Re-running it later is safe — it overwrites rather
              than duplicating.
            </div>
          </div>
        ) : (
          <>
            <div className="grid grid-stats">
              <div className="stat">
                <div className="label">Employees</div>
                <div className="value">{result.rows.length}</div>
              </div>
              <div className="stat">
                <div className="label">Total hours</div>
                <div className="value">{totalHours.toFixed(2)}</div>
              </div>
              <div className="stat">
                <div className="label">Net pay</div>
                <div className="value">{money(totalNet)}</div>
                <div className="sub">full / half days, hours, + bonuses</div>
              </div>
              <div className="stat">
                <div className="label">Not yet synced</div>
                <div className="value" style={unsynced ? { color: 'var(--warn)' } : undefined}>
                  {unsynced}
                </div>
                <div className="sub">export, then mark as synced</div>
              </div>
              <div className="stat">
                <div className="label">Generated</div>
                <div className="value" style={{ fontSize: 18 }}>
                  {dateLabel(result.rows[0].generatedOn?.slice(0, 10))}
                </div>
              </div>
            </div>

            <div className="card">
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Employee</th>
                      <th>Department</th>
                      <th>Days</th>
                      <th>Worked</th>
                      <th>Hours</th>
                      <th>Full</th>
                      <th>Half</th>
                      <th>Other hrs</th>
                      <th>Base pay</th>
                      <th>Leave / holiday</th>
                      <th>Bonus</th>
                      <th>Net pay</th>
                      <th>Idle</th>
                      <th title="Worked time minus idle time">Active</th>
                      <th>Flagged</th>
                      <th>Synced</th>
                      <th>Emailed</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {result.rows.map((row) => (
                      <tr key={row.id}>
                        <td>
                          <Link href={`/admin/employees/${row.employeeId}`}>{row.name}</Link>
                        </td>
                        <td className="muted">{row.department || '—'}</td>
                        <td className="num">{row.daysPresent}</td>
                        <td className="num">{row.workedFormatted}</td>
                        <td className="num">{row.totalHours.toFixed(2)}</td>
                        <td className="num">{row.fullDays}</td>
                        <td className="num">{row.halfDays}</td>
                        <td className="num" title={row.otherDays ? `Over ${row.otherDays} day${row.otherDays === 1 ? '' : 's'} that were neither full nor half` : undefined}>
                          {row.otherHours ? row.otherHours.toFixed(2) : <span className="faint">—</span>}
                          {row.rateMissingDays ? (
                            <span className="pill pill-flag" title="Worked days with no pay rate" style={{ marginLeft: 6 }}>
                              +{row.rateMissingDays} unpaid
                            </span>
                          ) : null}
                        </td>
                        <td className="num">{money(row.basePay)}</td>
                        <td className="num" title={`${row.paidLeaveDays} paid leave, ${row.holidayDays} holiday`}>
                          {row.paidLeaveDays + row.holidayDays ? row.paidLeaveDays + row.holidayDays : <span className="faint">—</span>}
                        </td>
                        <td className="num">{row.bonusTotal ? money(row.bonusTotal) : <span className="faint">—</span>}</td>
                        <td className="num"><strong>{money(row.netPay)}</strong></td>
                        <td className="num muted">{row.idleFormatted}</td>
                        <td className="num">{row.activeFormatted}</td>
                        <td className="num">
                          {row.daysFlagged ? (
                            <span className="pill pill-flag">{row.daysFlagged}</span>
                          ) : (
                            <span className="faint">—</span>
                          )}
                        </td>
                        <td>
                          <span className={`pill ${row.syncedToPayroll ? 'pill-working' : 'pill-none'}`}>
                            {row.syncedToPayroll ? 'Synced' : 'Pending'}
                          </span>
                        </td>
                        <td>
                          <EmailStatus {...(mailByEmployee[row.employeeId] || {})} />
                        </td>
                        <td>
                          <div className="inline" style={{ gap: 6, flexWrap: 'wrap' }}>
                            <Link className="btn" href={`/admin/payroll/payslip/${row.employeeId}?month=${month}`}>
                              Payslip
                            </Link>
                            <EmailPayslipButton
                              month={month}
                              employeeId={row.employeeId}
                              status={mailByEmployee[row.employeeId]?.status}
                            />
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="notice notice-info">
              Idle time is {result.rows[0]?.idleDeducted
                ? <><strong>deducted</strong> from paid hours in this summary (<code>PAYROLL_DEDUCT_IDLE=true</code>).</>
                : <><strong>not deducted</strong> from paid hours — it is reported for visibility only. Set <code>PAYROLL_DEDUCT_IDLE=true</code> in the server environment and regenerate to deduct it.</>
              }
            </div>
          </>
        )}
      </div>
    </>
  );
}
