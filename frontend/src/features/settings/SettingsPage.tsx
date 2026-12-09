import { Building2, ShieldCheck, UserRound } from 'lucide-react'

export function SettingsPage({
  email,
  workspaceName,
  role,
}: {
  email: string
  workspaceName?: string
  role?: string
}) {
  return (
    <section className="settings-page app-content-section">
      <header className="page-heading">
        <div>
          <p className="page-eyebrow">ACCOUNT & WORKSPACE</p>
          <h2>Settings</h2>
          <p>Review your signed-in account and current workspace access.</p>
        </div>
      </header>
      <div className="settings-layout">
        <section className="settings-card">
          <div className="settings-card-title">
            <div><h3>Account</h3><p>Your authenticated Nexora identity.</p></div>
            <UserRound size={17} aria-hidden="true" />
          </div>
          <dl className="settings-facts">
            <div><dt>Email</dt><dd>{email || 'No email available'}</dd></div>
          </dl>
        </section>
        <section className="settings-card">
          <div className="settings-card-title">
            <div><h3>Workspace access</h3><p>Context and permissions for the selected workspace.</p></div>
            <Building2 size={17} aria-hidden="true" />
          </div>
          <dl className="settings-facts">
            <div><dt>Active workspace</dt><dd>{workspaceName || 'No workspace selected'}</dd></div>
            <div><dt>Your role</dt><dd className="role-value"><ShieldCheck size={13} aria-hidden="true" />{role?.toLowerCase() || 'Not available'}</dd></div>
          </dl>
          <p className="settings-hint">Workspace members, roles and invitations are managed in the Members section.</p>
        </section>
      </div>
    </section>
  )
}
