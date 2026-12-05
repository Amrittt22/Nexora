import { Moon, Sun, Users } from 'lucide-react'

export function SettingsPage({
  theme,
  onTheme,
  email,
  workspaceName,
  role,
}: {
  theme: 'light' | 'dark'
  onTheme: (theme: 'light' | 'dark') => void
  email: string
  workspaceName?: string
  role?: string
}) {
  return (
    <section className="settings-page pt-7 pb-12">
      <header className="mb-6">
        <p className="text-[10px] font-bold uppercase tracking-[.13em] text-brand">
          Preferences
        </p>
        <h2 className="mt-2 font-display text-2xl font-bold">Settings</h2>
        <p className="mt-1 text-sm text-quiet">
          Manage your appearance and review your current account context.
        </p>
      </header>

      <div className="settings-layout">
        <section className="settings-card">
          <div className="settings-card-title">
            <div>
              <h3>Appearance</h3>
              <p>Choose how Nexora looks across the landing page and workspace.</p>
            </div>
            <Sun size={17} />
          </div>

          <div className="theme-options">
            {([
              {
                value: 'light',
                title: 'Light mode',
                description: 'Soft surfaces and bright workspace',
                icon: Sun,
              },
              {
                value: 'dark',
                title: 'Night mode',
                description: 'Dark surfaces with calm contrast',
                icon: Moon,
              },
            ] as const).map(({ value, title, description, icon: Icon }) => (
              <button
                key={value}
                onClick={() => onTheme(value)}
                aria-pressed={theme === value}
                className={`theme-option ${theme === value ? 'selected' : ''}`}
              >
                <span className={`theme-option-art ${value}`}>
                  <Icon size={18} />
                  <i />
                  <i />
                  <i />
                </span>
                <span>
                  <b>{title}</b>
                  <small>{description}</small>
                </span>
                <span className="theme-radio" />
              </button>
            ))}
          </div>

          <p className="settings-hint">
            Your choice is saved to this browser and follows you between Nexora pages.
          </p>
        </section>

        <section className="settings-card">
          <div className="settings-card-title">
            <div>
              <h3>Account</h3>
              <p>Signed-in identity for this session.</p>
            </div>
            <Users size={17} />
          </div>
          <dl className="settings-facts">
            <div>
              <dt>Email</dt>
              <dd>{email || 'No email available'}</dd>
            </div>
            <div>
              <dt>Active workspace</dt>
              <dd>{workspaceName || 'No workspace selected'}</dd>
            </div>
            <div>
              <dt>Your role</dt>
              <dd>{role?.toLowerCase() || 'Not available'}</dd>
            </div>
          </dl>
        </section>
      </div>
    </section>
  )
}
