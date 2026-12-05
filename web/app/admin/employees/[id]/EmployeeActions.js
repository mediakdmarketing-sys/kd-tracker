'use client';

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useRouter } from 'next/navigation';
import { patch, call, del } from '@/lib/client';
import { useToast } from '@/lib/toast';
import PasswordField from '@/components/PasswordField';
import InviteCard from '@/components/InviteCard';

// ---------------------------------------------------------------------------
// Custom confirmation dialog — rendered in a portal so it is never part of
// the SSR tree and cannot cause a hydration mismatch.
// ---------------------------------------------------------------------------
function ConfirmDialog({ title, message, confirmLabel = 'Confirm', danger = false, onConfirm, onCancel }) {
  const cancelRef = useRef(null);
  const [mounted, setMounted] = useState(false);

  // Mount only on the client — portals require document.body.
  useEffect(() => { setMounted(true); }, []);

  // Focus Cancel by default so Enter doesn't accidentally confirm.
  useEffect(() => { if (mounted) cancelRef.current?.focus(); }, [mounted]);

  // Close on Escape.
  useEffect(() => {
    if (!mounted) return;
    function onKey(e) { if (e.key === 'Escape') onCancel(); }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [mounted, onCancel]);

  if (!mounted) return null;

  return createPortal(
    <div
      role="presentation"
      onClick={onCancel}
      style={{
        position: 'fixed', inset: 0,
        background: 'rgba(0,0,0,0.35)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        zIndex: 1000,
      }}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="cd-title"
        aria-describedby="cd-msg"
        onClick={(e) => e.stopPropagation()}
        style={{
          background: 'var(--surface)',
          border: '1px solid var(--border)',
          borderRadius: 12,
          padding: '24px 28px',
          maxWidth: 400,
          width: '90vw',
          boxShadow: '0 8px 32px rgba(0,0,0,0.18)',
        }}
      >
        <div id="cd-title" style={{ fontWeight: 650, fontSize: 15, marginBottom: 10 }}>
          {title}
        </div>
        <div id="cd-msg" style={{ color: 'var(--muted)', fontSize: 13, lineHeight: 1.55, marginBottom: 22 }}>
          {message}
        </div>
        <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
          <button ref={cancelRef} type="button" className="btn" onClick={onCancel}>
            Cancel
          </button>
          <button
            type="button"
            className={danger ? 'btn btn-danger' : 'btn btn-primary'}
            onClick={onConfirm}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}

// ---------------------------------------------------------------------------
// Main component
// ---------------------------------------------------------------------------
export default function EmployeeActions({ employee, departments = [], viewer = {}, currentLeaderDepts = [] }) {
  const router = useRouter();
  const showToast = useToast();
  // An account admin gives and takes the right. An ordinary HR admin can only GIVE it, and never to
  // themselves (the server enforces this; the box just does not offer what would be refused).
  const canGrant = Boolean(viewer.isAccountAdmin);
  const canOnlyGive = !canGrant && viewer.id !== employee.id;
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState(null);

  const [dialog, setDialog] = useState(null);

  // The invitation (name, email, temporary password) after a reset, until HR is done with it.
  const [invite, setInvite] = useState(null);

  const [showReset, setShowReset] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [resetError, setResetError] = useState(null);

  // Role + department edit
  const [showEdit, setShowEdit] = useState(false);
  const [editName, setEditName] = useState(employee.name);
  const [editEmail, setEditEmail] = useState(employee.email);
  const [editRole, setEditRole] = useState(employee.role);
  const [editDept, setEditDept] = useState(employee.department || '');
  const [editBirthday, setEditBirthday] = useState(employee.birthday || '');
  const [editAccountAdmin, setEditAccountAdmin] = useState(Boolean(employee.isAccountAdmin));
  const [editError, setEditError] = useState(null);

  // Returns a Promise that resolves true/false based on user choice.
  function confirm({ title, message, confirmLabel = 'Confirm', danger = false }) {
    return new Promise((resolve) => {
      setDialog({
        title,
        message,
        confirmLabel,
        danger,
        onConfirm: () => { setDialog(null); resolve(true); },
        onCancel:  () => { setDialog(null); resolve(false); },
      });
    });
  }

  async function update(body, label, dialogOpts, successMsg) {
    if (dialogOpts) {
      const ok = await confirm(dialogOpts);
      if (!ok) return;
    }
    setBusy(label);
    setError(null);
    try {
      await patch(`/api/admin/employees/${employee.id}`, body);
      if (successMsg) showToast(successMsg, 'success');
      router.refresh();
    } catch (err) {
      setError(err.message);
      showToast(err.message, 'error');
    } finally {
      setBusy(null);
    }
  }

  function openReset() {
    setShowReset(true);
    setNewPassword('');
    setConfirmPassword('');
    setResetError(null);
  }

  function closeReset() {
    setShowReset(false);
    setNewPassword('');
    setConfirmPassword('');
    setResetError(null);
  }

  async function submitReset(e) {
    e.preventDefault();
    setResetError(null);

    const minLength = employee.role === 'admin' ? 12 : 8;
    if (newPassword.length < minLength) {
      setResetError(`Password must be at least ${minLength} characters.`);
      return;
    }
    if (newPassword !== confirmPassword) {
      setResetError('Passwords do not match.');
      return;
    }

    const ok = await confirm({
      title: 'Reset password?',
      message: `${employee.name} will be signed out everywhere immediately and must use the new password to sign back in.`,
      confirmLabel: 'Yes, reset password',
      danger: true,
    });
    if (!ok) return;

    setBusy('reset');
    setResetError(null);
    try {
      const updated = await patch(`/api/admin/employees/${employee.id}`, { password: newPassword });
      closeReset();
      setInvite({ password: updated.temporaryPassword });
      showToast('Password reset successfully', 'success');
      router.refresh();
    } catch (err) {
      setResetError(err.message);
      showToast(err.message, 'error');
    } finally {
      setBusy(null);
    }
  }

  // A new random temporary password and a ready invitation, for someone who never got one or
  // lost it. Signs them out everywhere, like any reset.
  async function sendInvitation() {
    const ok = await confirm({
      title: 'Send a new invitation?',
      message: `${employee.name} gets a new temporary password and is signed out everywhere. Their old password stops working, and they choose their own at the next sign-in.`,
      confirmLabel: 'Create invitation',
      danger: false,
    });
    if (!ok) return;

    setBusy('invite');
    setError(null);
    try {
      const updated = await patch(`/api/admin/employees/${employee.id}`, { generatePassword: true });
      closeReset();
      setInvite({ password: updated.temporaryPassword });
      showToast('Invitation created', 'success');
      router.refresh();
    } catch (err) {
      setError(err.message);
      showToast(err.message, 'error');
    } finally {
      setBusy(null);
    }
  }

  return (
    <>
      {/* Custom dialog rendered at the top level so it sits above everything */}
      {dialog ? (
        <ConfirmDialog
          title={dialog.title}
          message={dialog.message}
          confirmLabel={dialog.confirmLabel}
          danger={dialog.danger}
          onConfirm={dialog.onConfirm}
          onCancel={dialog.onCancel}
        />
      ) : null}

      {employee.isAccountAdmin && !canGrant ? (
        <div className="notice notice-info">
          <strong>Account admin.</strong> Only an account admin can change this account (password, role, status).
        </div>
      ) : (
      <div>
        <div className="btn-row">
          {employee.status === 'active' ? (
            <button
              type="button"
              className="btn btn-danger"
              disabled={busy !== null}
              onClick={() =>
                update(
                  { status: 'inactive' },
                  'deactivate',
                  {
                    title: 'Deactivate employee?',
                    message: `${employee.name} will be signed out everywhere and won't be able to punch in until reactivated.`,
                    confirmLabel: 'Deactivate',
                    danger: true,
                  },
                  `${employee.name} deactivated`
                )
              }
            >
              {busy === 'deactivate' ? 'Deactivating…' : 'Deactivate'}
            </button>
          ) : (
            <button
              type="button"
              className="btn"
              disabled={busy !== null}
              onClick={() => update({ status: 'active' }, 'activate', null, `${employee.name} reactivated`)}
            >
              {busy === 'activate' ? 'Reactivating…' : 'Reactivate'}
            </button>
          )}

          <button type="button" className="btn" disabled={busy !== null} onClick={sendInvitation}>
            {busy === 'invite' ? 'Creating…' : 'Send invitation'}
          </button>

          <button
            type="button"
            className="btn"
            disabled={busy !== null}
            onClick={showReset ? closeReset : openReset}
          >
            {showReset ? 'Cancel' : 'Reset password'}
          </button>

          <button
            type="button"
            className="btn"
            disabled={busy !== null}
            onClick={() => {
              setEditName(employee.name);
              setEditEmail(employee.email);
              setEditRole(employee.role);
              setEditDept(employee.department || '');
              setEditBirthday(employee.birthday || '');
              setEditAccountAdmin(Boolean(employee.isAccountAdmin));
              setEditError(null);
              setShowEdit((v) => !v);
            }}
          >
            {showEdit ? 'Cancel edit' : 'Edit details'}
          </button>

          <button
            type="button"
            className="btn"
            disabled={busy !== null}
            onClick={() =>
              update(
                { screenshotsEnabled: !employee.consent.monitoring },
                'screenshots',
                employee.consent.monitoring
                  ? {
                      title: 'Turn off screenshots?',
                      message: `Screenshots and activity monitoring will be disabled for ${employee.name}. Audio will also be turned off.`,
                      confirmLabel: 'Turn off screenshots',
                      danger: true,
                    }
                  : {
                      title: 'Turn on screenshots?',
                      message: `Screenshots and activity monitoring will be enabled for ${employee.name}.`,
                      confirmLabel: 'Turn on screenshots',
                      danger: false,
                    },
                employee.consent.monitoring
                  ? `Screenshots turned off for ${employee.name}`
                  : `Screenshots turned on for ${employee.name}`
              )
            }
          >
            {busy === 'screenshots'
              ? 'Saving…'
              : employee.consent.monitoring
              ? 'Screenshots ON'
              : 'Screenshots OFF'}
          </button>

          {employee.consent.monitoring && (
            employee.consent.audio ? (
              <button
                type="button"
                className="btn"
                disabled={busy !== null}
                onClick={() =>
                  update(
                    { consentAudio: false },
                    'audio',
                    {
                      title: 'Turn off audio sampling?',
                      message: `Audio recording will be disabled for ${employee.name}.`,
                      confirmLabel: 'Turn off audio',
                      danger: false,
                    },
                    `Audio turned off for ${employee.name}`
                  )
                }
              >
                {busy === 'audio' ? 'Saving…' : 'Audio ON'}
              </button>
            ) : (
              <button
                type="button"
                className="btn"
                disabled={busy !== null}
                onClick={() =>
                  update(
                    { consentAudio: true },
                    'audio',
                    {
                      title: 'Turn on audio sampling?',
                      message: `Audio sampling will be enabled for ${employee.name}.`,
                      confirmLabel: 'Turn on audio',
                      danger: false,
                    },
                    `Audio turned on for ${employee.name}`
                  )
                }
              >
                {busy === 'audio' ? 'Saving…' : 'Audio OFF'}
              </button>
            )
          )}
        </div>

        {invite ? (
          <div style={{ marginTop: 14 }}>
            <InviteCard
              name={employee.name}
              email={employee.email}
              password={invite.password}
              title="Invitation ready"
              onDone={() => setInvite(null)}
            />
          </div>
        ) : null}

        {/* Inline password reset form */}
        {showReset ? (
          <form
            onSubmit={submitReset}
            style={{
              marginTop: 14,
              background: 'var(--surface)',
              border: '1px solid var(--border)',
              borderRadius: 10,
              padding: '18px 20px',
              maxWidth: 380,
            }}
          >
            <div style={{ fontSize: 13, fontWeight: 650, marginBottom: 14, color: 'var(--text)' }}>
              Reset password for {employee.name}
            </div>

            <div style={{ marginBottom: 10 }}>
              <PasswordField
                id="reset-pw"
                label="New password"
                minLength={employee.role === 'admin' ? 12 : 8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                disabled={busy === 'reset'}
                autoComplete="new-password"
              />
            </div>

            <div style={{ marginBottom: 14 }}>
              <PasswordField
                id="reset-pw-confirm"
                label="Confirm new password"
                minLength={employee.role === 'admin' ? 12 : 8}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                disabled={busy === 'reset'}
                autoComplete="new-password"
              />
            </div>

            {resetError ? (
              <div className="notice notice-danger" style={{ marginBottom: 12 }} role="alert">
                {resetError}
              </div>
            ) : null}

            <div style={{ fontSize: 11, color: 'var(--muted)', marginBottom: 14, lineHeight: 1.5 }}>
              The employee will be signed out everywhere immediately, and chooses their own
              password at the next sign-in.
            </div>

            <div className="inline">
              <button type="submit" className="btn btn-primary" disabled={busy === 'reset'}>
                {busy === 'reset' ? 'Saving…' : 'Save new password'}
              </button>
              <button type="button" className="btn" disabled={busy === 'reset'} onClick={closeReset}>
                Cancel
              </button>
            </div>
          </form>
        ) : null}

        {/* Inline role / department edit form */}
        {showEdit && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setBusy('edit');
              setEditError(null);
              try {
                await patch(`/api/admin/employees/${employee.id}`, {
                  name: editName.trim(),
                  email: editEmail.trim(),
                  role: editRole,
                  department: editDept || null,
                  birthday: editBirthday || null,
                  // Only account admins may give or take the right; an HR admin never sends it.
                  ...(canGrant && editRole === 'admin' ? { accountAdmin: editAccountAdmin } : {}),
                  ...(canOnlyGive && editRole === 'admin' && editAccountAdmin ? { accountAdmin: true } : {}),
                });

                // If role is 'leader' and a department is chosen, auto-assign leadership
                // for that department if not already assigned — keeps "Edit details" and the
                // "Department leadership" card in sync without a second manual step.
                if (editRole === 'leader' && editDept && !currentLeaderDepts.includes(editDept)) {
                  try {
                    await call('/api/admin/department-leaders', {
                      method: 'POST',
                      body: { department: editDept, employeeId: employee.id },
                    });
                  } catch {
                    // If the assignment fails (e.g. already exists race), ignore silently —
                    // the employee patch succeeded and a page refresh will show the real state.
                  }
                }

                setShowEdit(false);
                showToast(`${editName.trim()} updated`, 'success');
                router.refresh();
              } catch (err) {
                setEditError(err.message);
                showToast(err.message, 'error');
              } finally {
                setBusy(null);
              }
            }}
            style={{
              marginTop: 14,
              background: 'var(--surface)',
              border: '1px solid var(--border)',
              borderRadius: 10,
              padding: '18px 20px',
              maxWidth: 480,
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
            }}
          >
            <div style={{ fontSize: 13, fontWeight: 650, color: 'var(--text)' }}>
              Edit details
            </div>

            <div className="field" style={{ margin: 0 }}>
              <label htmlFor="ea-name">Name</label>
              <input
                id="ea-name"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                required
                maxLength={200}
                disabled={busy === 'edit'}
              />
            </div>

            <div className="field" style={{ margin: 0 }}>
              <label htmlFor="ea-email">Work email</label>
              <input
                id="ea-email"
                type="email"
                value={editEmail}
                onChange={(e) => setEditEmail(e.target.value)}
                required
                disabled={busy === 'edit'}
              />
            </div>

            <div className="field" style={{ margin: 0 }}>
              <label htmlFor="ea-role">Role</label>
              <select
                id="ea-role"
                value={editRole}
                onChange={(e) => setEditRole(e.target.value)}
                disabled={busy === 'edit'}
              >
                <option value="user">Employee</option>
                <option value="leader">Leader</option>
                <option value="admin">HR / Admin</option>
              </select>
            </div>

            <div className="field" style={{ margin: 0 }}>
              <label htmlFor="ea-dept">Department</label>
              {departments.length > 0 ? (
                <select
                  id="ea-dept"
                  value={editDept}
                  onChange={(e) => setEditDept(e.target.value)}
                  disabled={busy === 'edit'}
                >
                  <option value="">— None —</option>
                  {departments.map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              ) : (
                <input
                  id="ea-dept"
                  value={editDept}
                  onChange={(e) => setEditDept(e.target.value)}
                  placeholder="Department name"
                  disabled={busy === 'edit'}
                />
              )}
            </div>

            {/* Show current department leadership — stays in sync with the card below */}
            {currentLeaderDepts.length > 0 && (
              <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: -4 }}>
                <strong>Currently leads:</strong>{' '}
                {currentLeaderDepts.join(', ')}
                {editRole === 'leader' && editDept && !currentLeaderDepts.includes(editDept) && (
                  <span style={{ color: 'var(--accent-text)', marginLeft: 8 }}>
                    · will also be assigned leader of <strong>{editDept}</strong> on save
                  </span>
                )}
              </div>
            )}
            {currentLeaderDepts.length === 0 && editRole === 'leader' && editDept && (
              <div style={{ fontSize: 12, color: 'var(--accent-text)', marginTop: -4 }}>
                Will be assigned leader of <strong>{editDept}</strong> on save.
              </div>
            )}

            {(canGrant || canOnlyGive) && editRole === 'admin' && (
              <label className="inline" style={{ gap: 8, alignItems: 'flex-start' }}>
                <input
                  type="checkbox"
                  checked={editAccountAdmin}
                  onChange={(e) => setEditAccountAdmin(e.target.checked)}
                  disabled={busy === 'edit'}
                  style={{ marginTop: 3 }}
                />
                <span>
                  <strong>Account admin</strong>
                  <span className="faint" style={{ display: 'block', fontSize: 12 }}>
                    Can see and run payroll and payments: pay rates, bonuses, payslips, the payment list and bank details.
                    An HR admin without this cannot see any of it.
                    {canOnlyGive
                      ? ' Every account admin is told when you give it, and it is recorded. Only an account admin can take it away.'
                      : ' Every other account admin is told when it is given or taken away, and it is recorded.'}
                  </span>
                </span>
              </label>
            )}

            <div className="field" style={{ margin: 0 }}>
              <label htmlFor="ea-birthday">Birthday</label>
              <input
                id="ea-birthday"
                type="date"
                min="1900-01-01"
                max={new Date().toISOString().slice(0, 10)}
                value={editBirthday}
                onChange={(e) => setEditBirthday(e.target.value)}
                disabled={busy === 'edit'}
              />
              <span className="faint" style={{ fontSize: 12 }}>
                Shows on the HR calendar while the person is active. HR and their leader are reminded the day before and on the day. Clear it to remove.
              </span>
            </div>

            {editError && (
              <div className="notice notice-danger" role="alert">{editError}</div>
            )}

            <div className="inline">
              <button type="submit" className="btn btn-primary" disabled={busy === 'edit'}>
                {busy === 'edit' ? 'Saving…' : 'Save changes'}
              </button>
              <button
                type="button"
                className="btn"
                disabled={busy === 'edit'}
                onClick={() => setShowEdit(false)}
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        {canGrant && employee.status === 'inactive' && (
          <div style={{ marginTop: 20, borderTop: '1px solid var(--border)', paddingTop: 16 }}>
            <div style={{ fontSize: 12, color: 'var(--muted)', marginBottom: 10 }}>
              Permanent deletion removes all data: shifts, screenshots, payroll records. This cannot be undone.
            </div>
            <button
              type="button"
              className="btn btn-danger"
              disabled={busy !== null}
              onClick={async () => {
                const ok = await confirm({
                  title: 'Permanently delete employee?',
                  message: `All data for ${employee.name} — shifts, screenshots, payroll, leave — will be deleted forever. This cannot be undone.`,
                  confirmLabel: 'Delete permanently',
                  danger: true,
                });
                if (!ok) return;
                setBusy('delete');
                setError(null);
                try {
                  await del(`/api/admin/employees/${employee.id}`);
                  showToast(`${employee.name} deleted permanently`, 'error');
                  router.push('/admin/employees');
                  router.refresh();
                } catch (err) {
                  setError(err.message);
                  showToast(err.message, 'error');
                  setBusy(null);
                }
              }}
            >
              {busy === 'delete' ? 'Deleting…' : 'Delete permanently'}
            </button>
          </div>
        )}

        {error ? (
          <div className="notice notice-danger" style={{ marginTop: 10 }} role="alert">
            {error}
          </div>
        ) : null}
      </div>
      )}
    </>
  );
}
