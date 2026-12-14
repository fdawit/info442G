//navbar at the top of every page

import { NavLink, useLocation, useNavigate } from 'react-router';
import ZipSearchBar from './ZipSearchBar';
import './NavBar.css';

export default function NavBar() {
  const navigate = useNavigate();
  const location = useLocation();
  let searchedZip = '';
  if (location.pathname === '/' || location.pathname.startsWith('/resource-details/')) {
    const parameters = new URLSearchParams(location.search);
    searchedZip = (parameters.get('zip') || '').trim();
  }

  function handleSearch(zip) {
    const address = '/?zip=' + zip;
    const alreadyOpen = location.pathname + location.search === address;
    navigate(address, { replace: alreadyOpen });
  }

  return (
    <header className="navbar">
      <div className="navbar-content">
        <NavLink to="/" className="navbar-brand">Neighborly</NavLink>
        <nav aria-label="Main">
          <ul className="navbar-links">
            <li><NavLink to="/" end>Home</NavLink></li>
            <li><NavLink to="/benefits-check">Benefits Help</NavLink></li>
            <li><NavLink to="/about">About</NavLink></li>
          </ul>
        </nav>

        <ZipSearchBar id="nav-zip" initialZip={searchedZip} onSearch={handleSearch} />
      </div>
    </header>
  );
}
