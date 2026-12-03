'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import Link from 'next/link';
import NavLink from './NavLink';
import LogoutButton from './LogoutButton';
import NotificationBadge from './NotificationBadge';
import NotificationBell from './NotificationBell';
import BackButton from './BackButton';
import NewYorkClock from './NewYorkClock';
import ThemeToggle from './ThemeToggle';
import { call } from '@/lib/client';

const COLLAPSE_KEY = 'kd_sidebar_collapsed';
const COLLAPSE_WIDTH_PX = 900; // matches the old auto-collapse breakpoint, now just the default

// Collapsed sidebar always shows the icon strip — text labels slide out but icons stay.
// The sidebar itself is never fully hidden.

// The bracket-and-bar glyph Hubstaff itself uses (a rounded rectangle split by a vertical
// line, with a small arrowhead in the wider panel showing which way the toggle slides) —
// mirrored left/right by state, not swapped for a different icon.
function PanelToggleIcon({ collapsed }) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.25"
      strokeLinecap="round"
      strokeLinejoin="round"
      style={collapsed ? { transform: 'scaleX(-1)' } : undefined}
    >
      <rect x="3" y="4" width="18" height="16" rx="2.5" />
      <line x1="9" y1="4" x2="9" y2="20" />
      <path d="M15 9l-3 3 3 3" />
    </svg>
  );
}

// Small inline icon set — one file, no icon-library dependency for a dozen glyphs.
const Icon = {
  dashboard: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M3 3v18h18" />
      <path d="M7 16l4-5 3 3 5-7" />
      <circle cx="19" cy="7" r="1" />
    </svg>
  ),
  board: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="3" y="3" width="7" height="9" rx="2" />
      <rect x="14" y="3" width="7" height="5" rx="2" />
      <rect x="14" y="12" width="7" height="9" rx="2" />
      <rect x="3" y="16" width="7" height="5" rx="2" />
    </svg>
  ),
  productivity: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M12 3a9 9 0 1 0 9 9" />
      <path d="M12 12l5-5" />
      <circle cx="12" cy="12" r="1.5" />
    </svg>
  ),
  reports: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M3 3v18h18" />
      <path d="M7 15l4-6 4 3 5-8" />
    </svg>
  ),
  employees: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  ),
  departments: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="3" y="7" width="18" height="14" rx="2" />
      <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
    </svg>
  ),
  payroll: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="2" y="5" width="20" height="14" rx="2" />
      <line x1="2" y1="10" x2="22" y2="10" />
    </svg>
  ),
  settings: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
    </svg>
  ),
  screenshots: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="3" y="4" width="18" height="14" rx="2.5" />
      <circle cx="9" cy="10" r="1.6" />
      <path d="M21 15l-5-5-8 8" />
      <path d="M8 21h8" />
    </svg>
  ),
  mic: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="9" y="2" width="6" height="12" rx="3" />
      <path d="M5 11a7 7 0 0 0 14 0" />
      <path d="M12 18v4" />
    </svg>
  ),
  bell: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
      <path d="M13.7 21a2 2 0 0 1-3.4 0" />
    </svg>
  ),
  help: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="9" />
      <path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 .9-1 1.7" />
      <circle cx="12" cy="17" r="0.6" />
    </svg>
  ),
  download: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M12 3v12" />
      <path d="M7 11l5 5 5-5" />
      <path d="M4 20h16" />
    </svg>
  ),
  me: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c0-4 3.5-7 8-7s8 3 8 7" />
    </svg>
  ),
  history: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </svg>
  ),
  team: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  ),
  leave: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <path d="M3 9h18M8 2v4M16 2v4" />
      <path d="M9 15l2 2 4-4" />
    </svg>
  ),
  customize: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M4 6h16M4 12h10M4 18h7" />
      <circle cx="19" cy="17" r="2.5" />
      <path d="M19 14.5v-1M19 21.5v-2" />
      <path d="M16.4 15.4l-.7-.7M22.3 20.6l-1.4-1.4" />
      <path d="M14 17h1.5M23.5 17H22" />
      <path d="M16.4 18.6l-.7.7M22.3 13.4l-1.4 1.4" />
    </svg>
  ),
};

// Grouped so related pages sit together — matches how the nav reads, not an arbitrary split.
const ADMIN_GROUPS = [
  {
    label: 'Overview',
    links: [
      { href: '/admin/dashboard', label: 'Dashboard', icon: Icon.dashboard },
      { href: '/admin', label: 'Live board', icon: Icon.board },
      { href: '/admin/timesheet', label: 'Timesheet', icon: Icon.history },
      { href: '/admin/screenshots', label: 'Screenshots', icon: Icon.screenshots },
      { href: '/admin/productivity', label: 'Productivity', icon: Icon.productivity },
      { href: '/admin/reports', label: 'Reports', icon: Icon.reports },
    ],
  },
  {
    label: 'People',
    links: [
      { href: '/admin/employees', label: 'Employees', icon: Icon.employees },
      { href: '/admin/departments', label: 'Departments', icon: Icon.departments },
    ],
  },
  {
    label: 'Operations',
    links: [
      { href: '/admin/payroll', label: 'Payroll', icon: Icon.payroll },
      { href: '/admin/leave', label: 'Leave requests', icon: Icon.leave },
      { href: '/admin/corrections', label: 'Time corrections', icon: Icon.history },
      { href: '/admin/mic-log', label: 'Mic log', icon: Icon.mic },
      { href: '/admin/agent-updates', label: 'Agent updates', icon: Icon.settings },
      { href: '/admin/audit', label: 'Audit log', icon: Icon.reports },
      { href: '/admin/settings', label: 'Settings', icon: Icon.settings },

    ],
  },
];

const LEADER_GROUPS = [
  {
    label: 'Team',
    links: [
      { href: '/leader', label: 'My team', icon: Icon.team },
      { href: '/leader/members', label: 'Live board', icon: Icon.board },
      { href: '/leader/timesheet', label: 'Timesheet', icon: Icon.history },
      { href: '/leader/leave', label: 'Leave requests', icon: Icon.leave },
      { href: '/leader/agent-updates', label: 'Agent updates', icon: Icon.settings },

    ],
  },
];

const USER_GROUP = {
  label: 'Me',
  links: [
    { href: '/me', label: 'My shift', icon: Icon.me },
    { href: '/me/history', label: 'My history', icon: Icon.history },
    { href: '/me/leave', label: 'Leave', icon: Icon.leave },
    { href: '/me/corrections', label: 'Time corrections', icon: Icon.history },
    { href: '/security', label: 'Security', icon: Icon.settings },
    { href: '/me/payslips', label: 'Payslips', icon: Icon.payroll },
    { href: '/calendar', label: 'Calendar', icon: Icon.history },
    { href: '/notifications', label: 'Notifications', icon: Icon.bell },
    // Same group for every role: right under the links people use every day, not after the
    // team/admin sections where it was easy to miss.
    { href: '/download', label: 'Download', icon: Icon.download },
    { href: '/help', label: 'Help', icon: Icon.help },
  ],
};

// Drag handle icon
function DragHandle() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ opacity: 0.4, flexShrink: 0 }}>
      <circle cx="9" cy="5" r="1.2" fill="currentColor" stroke="none" />
      <circle cx="15" cy="5" r="1.2" fill="currentColor" stroke="none" />
      <circle cx="9" cy="12" r="1.2" fill="currentColor" stroke="none" />
      <circle cx="15" cy="12" r="1.2" fill="currentColor" stroke="none" />
      <circle cx="9" cy="19" r="1.2" fill="currentColor" stroke="none" />
      <circle cx="15" cy="19" r="1.2" fill="currentColor" stroke="none" />
    </svg>
  );
}

// Inline customize panel with drag-to-reorder + show/hide checkboxes
function CustomizePanel({ allGroups, hidden, order, onToggle, onReorder, onClose }) {
  const dragRef = useRef(null);
  const [dragOver, setDragOver] = useState(null);

  // Flatten all links in current order
  const allLinks = allGroups.flatMap((g) => g.links);
  const orderedLinks = order.length
    ? [...allLinks].sort((a, b) => {
        const ai = order.indexOf(a.href);
        const bi = order.indexOf(b.href);
        if (ai === -1 && bi === -1) return 0;
        if (ai === -1) return 1;
        if (bi === -1) return -1;
        return ai - bi;
      })
    : allLinks;

  function handleDragStart(href) {
    dragRef.current = href;
  }

  function handleDrop(targetHref) {
    if (!dragRef.current || dragRef.current === targetHref) return;
    const hrefs = orderedLinks.map((l) => l.href);
    const fromIdx = hrefs.indexOf(dragRef.current);
    const toIdx = hrefs.indexOf(targetHref);
    const next = [...hrefs];
    next.splice(fromIdx, 1);
    next.splice(toIdx, 0, dragRef.current);
    dragRef.current = null;
    setDragOver(null);
    onReorder(next);
  }

  return (
    <div style={{
      position: 'absolute',
      bottom: '100%',
      left: 0,
      right: 0,
      background: 'var(--surface)',
      border: '1px solid var(--border)',
      borderRadius: 8,
      boxShadow: '0 -4px 16px rgba(0,0,0,0.12)',
      padding: '12px 0 8px',
      zIndex: 100,
      maxHeight: '60vh',
      overflowY: 'auto',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 14px 8px', borderBottom: '1px solid var(--border)', marginBottom: 4 }}>
        <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Customize sidebar</span>
        <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', fontSize: 16, lineHeight: 1 }}>✕</button>
      </div>
      <div style={{ fontSize: 11, color: 'var(--text-muted)', padding: '0 14px 8px' }}>Drag to reorder · toggle to show/hide</div>
      {orderedLinks.map((link) => (
        <div
          key={link.href}
          draggable
          onDragStart={() => handleDragStart(link.href)}
          onDragOver={(e) => { e.preventDefault(); setDragOver(link.href); }}
          onDragLeave={() => setDragOver(null)}
          onDrop={() => handleDrop(link.href)}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            padding: '6px 14px',
            cursor: 'grab',
            fontSize: 13,
            background: dragOver === link.href ? 'var(--accent-soft, rgba(99,102,241,0.08))' : 'transparent',
            borderTop: dragOver === link.href ? '2px solid var(--accent)' : '2px solid transparent',
            transition: 'background 0.1s',
            opacity: hidden.includes(link.href) ? 0.45 : 1,
          }}
        >
          <DragHandle />
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', flex: 1 }}>
            <input
              type="checkbox"
              checked={!hidden.includes(link.href)}
              onChange={() => onToggle(link.href)}
              style={{ width: 15, height: 15, accentColor: 'var(--accent)', cursor: 'pointer' }}
            />
            <span style={{ color: 'var(--text)' }}>{link.label}</span>
          </label>
        </div>
      ))}
    </div>
  );
}

export default function AppShell({ user, children }) {
  // Starts uncollapsed on the server render (no way to know viewport/localStorage there) and
  // corrects itself on mount — same one-frame flash every client-only-preference UI has, not
  // worth a cookie round-trip to avoid for a nav width.
  const [collapsed, setCollapsed] = useState(false);
  const [hidden, setHidden] = useState([]);
  const [order, setOrder] = useState([]);
  const [customizing, setCustomizing] = useState(false);

  useEffect(() => {
    let stored = null;
    try {
      stored = localStorage.getItem(COLLAPSE_KEY);
    } catch {
      // Private browsing / storage disabled — fall through to the width-based default.
    }
    if (stored !== null) {
      setCollapsed(stored === '1');
    } else {
      setCollapsed(window.innerWidth < COLLAPSE_WIDTH_PX);
    }
  }, []);

  // Load sidebar prefs from server on mount
  useEffect(() => {
    call('/api/auth/me/sidebar-prefs')
      .then((data) => {
        if (Array.isArray(data?.hidden)) setHidden(data.hidden);
        if (Array.isArray(data?.order)) setOrder(data.order);
      })
      .catch(() => {});
  }, []);

  function toggleCollapsed() {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(COLLAPSE_KEY, next ? '1' : '0');
      } catch {
        // Nothing to persist to — the toggle still works for this page view.
      }
      return next;
    });
  }

  const toggleHidden = useCallback((href) => {
    setHidden((prev) => {
      const next = prev.includes(href) ? prev.filter((h) => h !== href) : [...prev, href];
      call('/api/auth/me/sidebar-prefs', { method: 'PATCH', body: { hidden: next } }).catch(() => {});
      return next;
    });
  }, []);

  const handleReorder = useCallback((nextOrder) => {
    setOrder(nextOrder);
    call('/api/auth/me/sidebar-prefs', { method: 'PATCH', body: { order: nextOrder } }).catch(() => {});
  }, []);

  // "Me" leads for every role, with "Team" sitting right after it for a Leader — the
  // account's own shift/leave links are what a person reaches for first when they open
  // the app, ahead of the department- or company-wide sections below them.
  // Payroll is for account admins only; an ordinary HR admin does not see the link.
  const adminGroups = ADMIN_GROUPS.map((group) => ({
    ...group,
    links: group.links.filter((link) => link.href !== '/admin/payroll' || user.isAccountAdmin),
  }));

  const allGroups =
    user.role === 'admin'
      ? [USER_GROUP, ...adminGroups]
      : user.role === 'leader'
      ? [USER_GROUP, ...LEADER_GROUPS]
      : [{ ...USER_GROUP, label: null }];

  // All links flat, filtered
  const allLinks = allGroups.flatMap((g) => g.links).filter((l) => !hidden.includes(l.href));

  // When user has a custom order, render as one flat list (cross-group reorder works).
  // Otherwise keep the original grouped layout.
  const groups = order.length
    ? [{
        label: null,
        links: [...allLinks].sort((a, b) => {
          const ai = order.indexOf(a.href);
          const bi = order.indexOf(b.href);
          if (ai === -1 && bi === -1) return 0;
          if (ai === -1) return 1;
          if (bi === -1) return -1;
          return ai - bi;
        }),
      }]
    : allGroups.map((group) => ({
        ...group,
        links: group.links.filter((link) => !hidden.includes(link.href)),
      })).filter((g) => g.links.length > 0);

  const initials = (user.name || '?')
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  // Only admins and leaders can customize their sidebar
  const canCustomize = user.role === 'admin' || user.role === 'leader';

  return (
    <div className="shell">
      <div className="sidebar-rail">
        <aside className={`sidebar${collapsed ? ' collapsed' : ''}`}>
          <div className="brand-row">
            <Link href={user.role === 'admin' ? '/admin' : user.role === 'leader' ? '/leader' : '/me'} className="brand">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/icons/icon-192.png" alt="" className="brand-mark" />
              <span className="brand-word">WorkBuddy</span>
            </Link>
          </div>

          {groups.map((group) => (
            <div key={group.label || 'nav'}>
              {group.label && <div className="nav-group-label">{group.label}</div>}
              <nav className="nav">
                {group.links.map((link) => (
                  <NavLink key={link.href} href={link.href} title={link.label}>
                    {link.icon}
                    <span>{link.label}</span>
                    {link.href === '/notifications' && <NotificationBadge />}
                  </NavLink>
                ))}
              </nav>
            </div>
          ))}

          <div className="sidebar-foot" style={{ position: 'relative' }}>
            {customizing && canCustomize && (
              <CustomizePanel
                allGroups={allGroups}
                hidden={hidden}
                order={order}
                onToggle={toggleHidden}
                onReorder={handleReorder}
                onClose={() => setCustomizing(false)}
              />
            )}
            <div className="inline" style={{ width: '100%' }}>
              <div className="avatar">{initials}</div>
              <div className="whoami">
                <div className="name">{user.name}</div>
                <div className="role">
                  {user.role === 'admin'
                    ? 'HR / Admin'
                    : user.role === 'leader'
                    ? `Team Lead · ${user.department || ''}`
                    : user.department || 'Employee'}
                </div>
              </div>
            </div>
            {!collapsed && (
              <Link
                href="/change-password"
                style={{ fontSize: 12, color: 'var(--text-muted)', textAlign: 'center' }}
              >
                Change password
              </Link>
            )}
            {canCustomize && (
              <button
                type="button"
                onClick={() => setCustomizing((v) => !v)}
                title="Customize sidebar"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  background: customizing ? 'var(--accent-soft, rgba(99,102,241,0.1))' : 'none',
                  border: 'none',
                  borderRadius: 6,
                  cursor: 'pointer',
                  color: customizing ? 'var(--accent)' : 'var(--text-muted)',
                  fontSize: 12,
                  padding: '5px 8px',
                  width: '100%',
                  justifyContent: collapsed ? 'center' : 'flex-start',
                  transition: 'color 0.15s',
                }}
              >
                {Icon.customize}
                {!collapsed && <span>Customize sidebar</span>}
              </button>
            )}
            <ThemeToggle collapsed={collapsed} />
            <LogoutButton />
          </div>
        </aside>

        <button
          type="button"
          className="sidebar-toggle"
          onClick={toggleCollapsed}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          <PanelToggleIcon collapsed={collapsed} />
        </button>
      </div>

      <main className="main">
        {/* Stays at the top while the page scrolls, for every role. */}
        <div className="topbar">
          <NewYorkClock />
          <NotificationBell />
        </div>
        <BackButton />
        {children}
      </main>
    </div>
  );
}
