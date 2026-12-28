export default function AuthLayout({ title, subtitle, children }) {
  return (
    <div className="auth-shell">
      <aside className="auth-aside">
        <div className="aside-body">
          <h2>Secure access to your workspace.</h2>
          <p>Sign in with your email or Google account.</p>
          <ul className="aside-list">
            <li>JWT-based sessions that expire automatically</li>
            <li>One-click sign-in with Google</li>
            <li>Passwords hashed with bcrypt</li>
          </ul>
        </div>
      </aside>

      <main className="auth-main">
        <div className="auth-panel">
          <header className="auth-header">
            <h1>{title}</h1>
            <p>{subtitle}</p>
          </header>
          {children}
        </div>
      </main>
    </div>
  );
}
