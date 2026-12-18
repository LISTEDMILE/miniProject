import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth, homeFor } from '../AuthContext';

const links = {
  student: [
    ['/recommendations', 'For you'],
    ['/internships', 'Browse'],
    ['/applications', 'Applications'],
    ['/profile', 'Profile'],
  ],
  industry: [
    ['/company', 'Company dashboard'],
    ['/internships', 'All listings'],
  ],
  admin: [
    ['/admin', 'Placement dashboard'],
    ['/internships', 'Listings'],
  ],
};

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <header className="sticky top-0 z-20 border-b border-line bg-ink/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
        <Link to={user ? homeFor(user.role) : '/login'} className="flex items-center gap-2 font-extrabold">
          <span className="grid h-8 w-8 place-items-center rounded-full bg-[#0b4a99] text-[11px] font-black">IPEC</span>
          <span className="hidden sm:inline">Skill Mapping &amp; Placement Portal</span>
        </Link>

        {user && (
          <nav className="flex flex-1 flex-wrap gap-1">
            {links[user.role].map(([to, label]) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  `rounded-lg px-3 py-1.5 text-sm font-semibold ${isActive ? 'bg-violet/20 text-violet-soft' : 'text-muted hover:text-white'}`
                }
              >
                {label}
              </NavLink>
            ))}
          </nav>
        )}

        <div className="ml-auto flex items-center gap-3 text-sm">
          {user ? (
            <>
              <span className="text-muted">{user.name} <span className="chip ml-1">{user.role}</span></span>
              <button className="btn-ghost !py-1.5" onClick={() => { logout(); navigate('/login'); }}>Log out</button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn-ghost !py-1.5">Log in</Link>
              <Link to="/register" className="btn-primary !py-1.5">Create account</Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
