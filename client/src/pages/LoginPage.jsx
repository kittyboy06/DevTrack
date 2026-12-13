import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../app/AuthContext.jsx';
import { ErrorBanner } from '../components/FeedbackStates.jsx';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await login({ email, password });
      navigate('/dashboard');
    } catch (err) {
      setError(err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="dt-auth-page">
      <div className="dt-card dt-auth-card">
        <div className="dt-brand" style={{ marginBottom: 20 }}>
          <span className="dt-brand-mark">DT</span>
          <span>DevTrack</span>
        </div>
        <h1 className="dt-auth-title">Sign in to DevTrack</h1>
        <p className="dt-auth-sub">Enter your account email and password.</p>

        <form onSubmit={handleSubmit} className="dt-form">
          <ErrorBanner error={error} />
          <div className="dt-field">
            <label htmlFor="login-email">Email</label>
            <input
              id="login-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@company.com"
            />
          </div>
          <div className="dt-field">
            <label htmlFor="login-password">Password</label>
            <input
              id="login-password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          <button
            type="submit"
            className="dt-btn dt-btn-primary dt-btn-full"
            disabled={submitting}
          >
            {submitting ? 'Signing in...' : 'Sign in'}
          </button>
        </form>

        <p className="dt-auth-foot">
          Need an account? <Link to="/register">Create account</Link>
        </p>
      </div>
    </div>
  );
}
