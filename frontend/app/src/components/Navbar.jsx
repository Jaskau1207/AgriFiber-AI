import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Sprout, Menu, X, ArrowUpRight, ChevronDown } from 'lucide-react';

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const closeMenu = () => { setMenuOpen(false); setLoginOpen(false); };
  return (
    <header className="navbar">
      <div className="nav-container">
        <Link to="/" className="brand" onClick={closeMenu}>
          <span className="brand-icon"><Sprout size={23} strokeWidth={1.8} /></span>
          <span className="brand-name">AgriFiber<span>AI</span><small>INTELLIGENT FIBRE SOLUTIONS</small></span>
        </Link>
        <button className="mobile-menu-btn" onClick={() => setMenuOpen(!menuOpen)} aria-label="Toggle navigation">{menuOpen ? <X size={23} /> : <Menu size={23} />}</button>
        <nav className={`nav-links ${menuOpen ? 'open' : ''}`}>
          <Link to="/" onClick={closeMenu}>Home</Link>
          <Link to="/explore" onClick={closeMenu}>Explore</Link>
          <Link to="/recommendations" onClick={closeMenu}>Discover</Link>
          <Link to="/about" onClick={closeMenu}>About</Link>
          <div className="nav-login-wrap">
            <button className="nav-login-btn" onClick={() => setLoginOpen(v => !v)} aria-expanded={loginOpen}>Login <ChevronDown size={15}/></button>
            {loginOpen && <div className="nav-login-menu"><Link to="/login?role=buyer" onClick={closeMenu}>Login as Buyer</Link><Link to="/login?role=seller" onClick={closeMenu}>Login as Seller</Link></div>}
          </div>
          <Link to="/analysis" className="nav-cta" onClick={closeMenu}>Check Suitability <ArrowUpRight size={15} /></Link>
        </nav>
      </div>
    </header>
  );
}
