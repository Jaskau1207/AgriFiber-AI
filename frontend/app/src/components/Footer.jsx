
import { Sprout, ArrowUpRight, Leaf } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container">

        <div className="footer-main">

          <div className="footer-brand">
            <a href="#home" className="brand">
              <span className="brand-icon">
                <Sprout size={23} />
              </span>

              <span className="brand-name">
                AgriFiber<span>AI</span>
                <small>INTELLIGENT FIBRE SOLUTIONS</small>
              </span>
            </a>

            <p>
              Exploring the hidden potential of agricultural
              residues through material science and intelligent analysis.
            </p>
          </div>

          <div className="footer-links">
            <h4>EXPLORE</h4>
            <a href="#home">Home</a>
            <a href="#explore">Residues</a>
            <a href="#technology">Our Approach</a>
            <a href="#about">About Us</a>
          </div>

          <div className="footer-note">
            <div className="footer-leaf">
              <Leaf size={22} />
            </div>
            <h4>Think circular. Think sustainable.</h4>
            <p>
              Giving agricultural by-products a new perspective
              through technology.
            </p>
          </div>

        </div>

        <div className="footer-bottom">
          <span>© 2026 AgriFiber AI. Academic project.</span>
          <span>Built with purpose and sustainability <Leaf size={13} /></span>
        </div>

      </div>
    </footer>
  );
}
