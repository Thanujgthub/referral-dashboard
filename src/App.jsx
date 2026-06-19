import {useEffect, useMemo, useState} from 'react';
import {
  BrowserRouter,
  Link,
  Navigate,
  Route,
  Routes,
  useNavigate,
  useParams,
} from 'react-router-dom';
import Cookies from 'js-cookie';
import './App.css';

const LOGIN_URL =
  'https://v9fes04dwf.execute-api.eu-north-1.amazonaws.com/api/auth/signin';
const REFERRALS_URL =
  'https://v9fes04dwf.execute-api.eu-north-1.amazonaws.com/api/referrals';
const PAGE_SIZE = 10;

const metricIcons = ['$', 'CARD', 'LINK', 'HR', '%', 'USD', '2', 'TX'];

function getToken() {
  return Cookies.get('jwt_token');
}

function normalizeDashboardData(responseData) {
  const source = responseData?.data || responseData || {};
  return {
    metrics: source.metrics || [],
    serviceSummary: source.serviceSummary || {},
    referral: source.referral || {},
    referrals: source.referrals || [],
  };
}

function normalizeReferral(responseData, referralId) {
  const source = responseData?.data || responseData || {};
  const rows = source.referrals || [];
  const singleRow = source.id ? source : null;
  const match = singleRow || rows.find(row => String(row.id) === String(referralId));
  return match && String(match.id) === String(referralId) ? match : null;
}

async function readJson(response) {
  let body = {};
  try {
    body = await response.json();
  } catch (error) {
    body = {};
  }

  if (!response.ok) {
    const message = body.message
      ? `${body.message} (${response.status})`
      : `Request failed (${response.status})`;
    throw new Error(message);
  }

  return body;
}

function formatDate(dateString) {
  return dateString ? dateString.replaceAll('-', '/') : '';
}

function formatCurrency(value) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(Number(value || 0));
}

function ProtectedRoute({children}) {
  return getToken() ? children : <Navigate to="/login" replace />;
}

function PublicOnlyRoute({children}) {
  return getToken() ? <Navigate to="/" replace /> : children;
}

function LoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setIsSubmitting(true);
    setError('');

    try {
      const response = await fetch(LOGIN_URL, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({email, password}),
      });
      const responseJson = await readJson(response);
      const token = responseJson?.data?.token;

      if (!token) {
        throw new Error('Invalid email or password');
      }

      Cookies.set('jwt_token', token);
      navigate('/', {replace: true});
    } catch (apiError) {
      setError(apiError.message || 'Invalid email or password');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="login-page">
      <form className="login-card" onSubmit={handleSubmit}>
        <h1>Go Business</h1>
        <p>Sign in to open your referral dashboard.</p>

        <label htmlFor="email">Email</label>
        <input
          id="email"
          placeholder="you@example.com"
          type="email"
          value={email}
          onChange={event => setEmail(event.target.value)}
        />

        <label htmlFor="password">Password</label>
        <input
          id="password"
          type="password"
          value={password}
          onChange={event => setPassword(event.target.value)}
        />

        {error ? (
          <p className="form-error" role="alert">
            {error}
          </p>
        ) : null}

        <button type="submit" disabled={isSubmitting}>
          Sign in
        </button>
      </form>
    </main>
  );
}

function Navbar() {
  const navigate = useNavigate();

  function handleLogout() {
    Cookies.remove('jwt_token');
    navigate('/login', {replace: true});
  }

  return (
    <header className="topbar">
      <div className="shell nav-inner">
        <Link className="brand" to="/" aria-label="Go to dashboard home">
          Go Business
        </Link>
        <nav className="primary-nav" aria-label="Primary">
          <Link to="/">Home</Link>
          <a className="try-button" href="#try">
            Try for free
          </a>
          <button className="logout-button" type="button" onClick={handleLogout}>
            Log out
          </button>
        </nav>
      </div>
    </header>
  );
}

function DashboardPage() {
  const [dashboard, setDashboard] = useState({
    metrics: [],
    serviceSummary: {},
    referral: {},
    referrals: [],
  });
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('desc');
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();

    async function fetchDashboard() {
      setIsLoading(true);
      setError('');

      const params = new URLSearchParams();
      if (search.trim()) {
        params.set('search', search.trim());
      }
      params.set('sort', sort);

      try {
        const response = await fetch(`${REFERRALS_URL}?${params.toString()}`, {
          headers: {Authorization: `Bearer ${getToken()}`},
          signal: controller.signal,
        });
        const responseJson = await readJson(response);
        setDashboard(normalizeDashboardData(responseJson));
        setPage(1);
      } catch (apiError) {
        if (apiError.name !== 'AbortError') {
          setError(apiError.message || 'Unable to load referrals.');
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    fetchDashboard();
    return () => controller.abort();
  }, [search, sort]);

  const totalPages = Math.max(1, Math.ceil(dashboard.referrals.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const visibleRows = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return dashboard.referrals.slice(start, start + PAGE_SIZE);
  }, [dashboard.referrals, safePage]);
  const from = dashboard.referrals.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1;
  const to = Math.min(safePage * PAGE_SIZE, dashboard.referrals.length);

  return (
    <>
      <Navbar />
      <main className="shell dashboard-page">
        <section className="page-heading">
          <h1>Referral Dashboard</h1>
          <p>Track your referrals, earnings, and partner activity in one place.</p>
        </section>

        {isLoading ? <p className="status-message">Loading referrals...</p> : null}
        {error ? (
          <p className="status-message error-message" role="alert">
            {error}
          </p>
        ) : null}

        <section className="panel overview-panel" aria-label="Overview metrics">
          <h2>Overview</h2>
          <div className="metrics-grid">
            {dashboard.metrics.map((metric, index) => (
              <article className="metric-card" key={metric.id || metric.label}>
                <span className="metric-icon">{metricIcons[index] || '$'}</span>
                <strong>{metric.value}</strong>
                <span>{metric.label}</span>
              </article>
            ))}
          </div>
        </section>

        <ServiceSummary summary={dashboard.serviceSummary} />
        <ShareReferral referral={dashboard.referral} />

        <section className="panel referrals-panel">
          <div className="table-title">
            <h2>All referrals</h2>
          </div>
          <div className="table-controls">
            <label className="search-control">
              <span>Search</span>
              <input
                aria-label="Search referrals"
                placeholder="Name or service…"
                value={search}
                onChange={event => setSearch(event.target.value)}
              />
            </label>

            <label className="sort-control">
              <span>Sort by date</span>
              <select value={sort} onChange={event => setSort(event.target.value)}>
                <option value="desc">Newest first</option>
                <option value="asc">Oldest first</option>
              </select>
            </label>
          </div>

          <ReferralTable rows={visibleRows} />

          <div className="pagination-bar">
            <span>
              Showing {from}–{to} of {dashboard.referrals.length} entries
            </span>
            <div className="pagination-actions">
              <button disabled={safePage === 1} onClick={() => setPage(safePage - 1)}>
                Previous
              </button>
              {Array.from({length: totalPages}, (_, index) => index + 1).map(pageNumber => (
                <button
                  className={pageNumber === safePage ? 'active-page' : ''}
                  key={pageNumber}
                  onClick={() => setPage(pageNumber)}
                >
                  {pageNumber}
                </button>
              ))}
              <button
                disabled={safePage === totalPages}
                onClick={() => setPage(safePage + 1)}
              >
                Next
              </button>
            </div>
          </div>
        </section>
      </main>
      <DashboardFooter />
    </>
  );
}

function ServiceSummary({summary}) {
  const items = [
    ['Service', summary.service],
    ['Your Referrals', summary.yourReferrals],
    ['Active Referrals', summary.activeReferrals],
    ['Total Ref. Earnings', summary.totalRefEarnings],
  ];

  return (
    <section className="panel service-panel" aria-label="Service summary">
      <h2>Service summary</h2>
      <div className="summary-grid">
        {items.map(([label, value]) => (
          <article className="summary-card" key={label}>
            <span>{label}</span>
            <strong className={label === 'Service' ? 'link-like' : ''}>{value || '-'}</strong>
          </article>
        ))}
      </div>
    </section>
  );
}

function ShareReferral({referral}) {
  function copyValue(value) {
    if (value && navigator.clipboard) {
      navigator.clipboard.writeText(value);
    }
  }

  return (
    <section className="panel share-panel" aria-label="Share referral">
      <h2>Refer friends and earn more</h2>
      <div className="share-grid">
        <label>
          <span>Your Referral Link</span>
          <div className="copy-field">
            <input readOnly value={referral.link || ''} />
            <button type="button" onClick={() => copyValue(referral.link)}>
              Copy
            </button>
          </div>
        </label>
        <label>
          <span>Your Referral Code</span>
          <div className="copy-field">
            <input readOnly value={referral.code || ''} />
            <button type="button" onClick={() => copyValue(referral.code)}>
              Copy
            </button>
          </div>
        </label>
      </div>
    </section>
  );
}

function ReferralTable({rows}) {
  const navigate = useNavigate();

  if (rows.length === 0) {
    return <p className="empty-state">No matching entries</p>;
  }

  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Name</th>
            <th>Service</th>
            <th>Date</th>
            <th>Profit</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(row => (
            <tr
              tabIndex="0"
              key={row.id}
              onClick={() => navigate(`/referral/${row.id}`)}
              onKeyDown={event => {
                if (event.key === 'Enter') {
                  navigate(`/referral/${row.id}`);
                }
              }}
            >
              <td>{row.name}</td>
              <td>{row.serviceName}</td>
              <td>{formatDate(row.date)}</td>
              <td className="profit-cell">{formatCurrency(row.profit)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ReferralDetailPage() {
  const {id} = useParams();
  const [referral, setReferral] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();

    async function fetchReferral() {
      setIsLoading(true);
      setError('');

      try {
        const response = await fetch(`${REFERRALS_URL}?id=${id}`, {
          headers: {Authorization: `Bearer ${getToken()}`},
          signal: controller.signal,
        });
        const responseJson = await readJson(response);
        setReferral(normalizeReferral(responseJson, id));
      } catch (apiError) {
        if (apiError.name !== 'AbortError') {
          setError(apiError.message || 'Unable to load referral.');
          setReferral(null);
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    fetchReferral();
    return () => controller.abort();
  }, [id]);

  return (
    <>
      <Navbar />
      <main className="shell detail-page">
        <Link className="back-link" to="/">
          ← Back to dashboard
        </Link>
        <section className="page-heading">
          <h1>Referral Details</h1>
          <p>Full information for this referral partner.</p>
        </section>

        {isLoading ? <p className="status-message">Loading referral...</p> : null}
        {error ? (
          <p className="status-message error-message" role="alert">
            {error}
          </p>
        ) : null}

        {!isLoading && !referral ? (
          <section className="detail-card">
            <h2>Referral not found</h2>
          </section>
        ) : null}

        {referral ? (
          <section className="detail-card">
            <div className="detail-head">
              <h2>{referral.name}</h2>
              <span>{referral.serviceName}</span>
            </div>
            <dl>
              <div>
                <dt>Referral ID</dt>
                <dd>{referral.id}</dd>
              </div>
              <div>
                <dt>Name</dt>
                <dd>{referral.name}</dd>
              </div>
              <div>
                <dt>Service Name</dt>
                <dd>{referral.serviceName}</dd>
              </div>
              <div>
                <dt>Date</dt>
                <dd>{formatDate(referral.date)}</dd>
              </div>
              <div>
                <dt>Profit</dt>
                <dd>{formatCurrency(referral.profit)}</dd>
              </div>
            </dl>
          </section>
        ) : null}
      </main>
    </>
  );
}

function DashboardFooter() {
  return (
    <footer className="footer">
      <div className="shell footer-inner">
        <strong>Go Business</strong>
        <nav aria-label="Footer">
          <a href="#about">About</a>
          <a href="#contact">Contact</a>
          <a href="#privacy">Privacy</a>
          <a href="#terms">Terms</a>
        </nav>
        <span>© 2024 Go Business, Inc.</span>
      </div>
    </footer>
  );
}

function NotFoundPage() {
  return (
    <main className="not-found-page">
      <h1>404</h1>
      <p>Page not found</p>
      <Link to="/">Back to dashboard</Link>
    </main>
  );
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/login"
          element={
            <PublicOnlyRoute>
              <LoginPage />
            </PublicOnlyRoute>
          }
        />
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <DashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/referrals"
          element={
            <ProtectedRoute>
              <Navigate to="/" replace />
            </ProtectedRoute>
          }
        />
        <Route
          path="/referral/:id"
          element={
            <ProtectedRoute>
              <ReferralDetailPage />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
