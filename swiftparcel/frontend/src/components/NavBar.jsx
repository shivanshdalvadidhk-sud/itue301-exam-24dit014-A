import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function NavBar() {
  const { customer, token, role, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <nav className="navbar">
      <Link to={token ? (role === 'agent' ? '/agent' : '/my-parcels') : '/'} className="navbar-brand">
        SwiftParcel
      </Link>

      <div className="navbar-links">
        {token ? (
          <>
            {role !== 'agent' && <Link to="/book">Book Parcel</Link>}
            {role !== 'agent' && <Link to="/my-parcels">My Parcels</Link>}
            {role === 'agent' && <Link to="/agent">Agent Panel</Link>}
            <span className="user-pill">
              {customer?.name} ({role})
            </span>
            <button type="button" className="btn btn-outline" onClick={handleLogout}>
              Logout
            </button>
          </>
        ) : (
          <Link to="/">Login</Link>
        )}
      </div>
    </nav>
  );
}
