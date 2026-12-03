'use strict';

const { db } = require('../db');
const { uuid } = require('../utils/ids');
const { now } = require('../utils/time');
const logger = require('../utils/logger');

/**
 * Spec 7.4 / story D-4: every admin view of screenshots or audio is recorded.
 *
 * Failures are logged but never thrown: an audit write that fails must not hand the admin a
 * 500 and hide the fact that they *did* see the data. A missing row is a monitoring problem;
 * a swallowed read is a compliance problem.
 */
async function record(req, { action, targetEmployeeId, targetType, targetId, details }) {
  try {
    await db()('audit_logs').insert({
      id: uuid(),
      admin_id: req.user.id,
      action,
      target_employee_id: targetEmployeeId || null,
      target_type: targetType || null,
      target_id: targetId || null,
      ip_address: req.ip || null,
      details: details ? JSON.stringify(details) : null,
      timestamp: now(),
    });
  } catch (err) {
    logger.error('Failed to write audit log', { action, adminId: req.user?.id, message: err.message });
  }
}

const ACTIONS = {
  VIEWED_SCREENSHOT: 'viewed_screenshot',
  LISTED_SCREENSHOTS: 'listed_screenshots',
  VIEWED_AUDIO: 'viewed_audio',
  LISTED_AUDIO: 'listed_audio',
  VIEWED_ACTIVITY: 'viewed_activity',
  VIEWED_ATTENDANCE: 'viewed_attendance',
  EXPORTED_REPORT: 'exported_report',
  EXPORTED_PAYROLL: 'exported_payroll',
  GENERATED_PAYROLL: 'generated_payroll',
  CREATED_EMPLOYEE: 'created_employee',
  UPDATED_EMPLOYEE: 'updated_employee',
  DEACTIVATED_EMPLOYEE: 'deactivated_employee',
  DELETED_EMPLOYEE: 'deleted_employee',
  ASSIGNED_LEADER: 'assigned_leader',
  REMOVED_LEADER: 'removed_leader',
  UPDATED_SETTINGS: 'updated_settings',
  REVIEWED_LEAVE_REQUEST: 'reviewed_leave_request',
  VIEWED_LEAVE_PROOF: 'viewed_leave_proof',
  SET_PAY_RATE: 'set_pay_rate',
  UPDATED_PAY_RATE: 'updated_pay_rate',
  UPLOADED_PAY_RATES: 'uploaded_pay_rates',
  ADDED_BONUS: 'added_bonus',
  DELETED_BONUS: 'deleted_bonus',
  UPLOADED_BONUSES: 'uploaded_bonuses',
  VIEWED_PAYSLIP: 'viewed_payslip',
  EMAILED_PAYSLIPS: 'emailed_payslips',
  FINALIZED_PAYROLL: 'finalized_payroll',
  REOPENED_PAYROLL: 'reopened_payroll',
  ADDED_HOLIDAY: 'added_holiday',
  REMOVED_HOLIDAY: 'removed_holiday',
  UPDATED_HOLIDAY: 'updated_holiday',
  UPLOADED_HOLIDAYS: 'uploaded_holidays',
  VIEWED_BANK_DETAILS: 'viewed_bank_details',
  UPDATED_BANK_DETAILS: 'updated_bank_details',
  REMOVED_BANK_DETAILS: 'removed_bank_details',
  GRANTED_ACCOUNT_ADMIN: 'granted_account_admin',
  REVOKED_ACCOUNT_ADMIN: 'revoked_account_admin',
  REVIEWED_TIME_CORRECTION: 'reviewed_time_correction',
  RESET_TWO_FACTOR: 'reset_two_factor',
  ENDED_SESSIONS: 'ended_sessions',
  VIEWED_SECURITY: 'viewed_security',
  CHANGED_TWO_FACTOR_RULE: 'changed_two_factor_rule',
  PUBLISHED_AGENT_RELEASE: 'published_agent_release',
  REPEATED_SCREENSHOT_DETECTED: 'repeated_screenshot_detected',
};

module.exports = { record, ACTIONS };
