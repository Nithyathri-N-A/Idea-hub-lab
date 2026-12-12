import ilhLogo from '../assets/ilh_logo.png';
import '../styles/components/GlobalLoader.css';

function GlobalLoader({ message = 'Loading Idea Lab Hub...', fullScreen = true }) {
  return (
    <div
      className={`global-loader${fullScreen ? ' global-loader--fullscreen' : ' global-loader--inline'}`}
      role="status"
      aria-live="polite"
      aria-label={message}
    >
      <div className="global-loader-core">
        <span className="global-loader-ripple global-loader-ripple--1" aria-hidden="true" />
        <span className="global-loader-ripple global-loader-ripple--2" aria-hidden="true" />
        <img
          src={ilhLogo}
          alt="Idea Lab Hub"
          className="global-loader-logo"
          draggable={false}
        />
      </div>

      <div className="global-loader-bars" aria-hidden="true">
        <span className="global-loader-bar" style={{ '--bar-i': 0 }} />
        <span className="global-loader-bar" style={{ '--bar-i': 1 }} />
        <span className="global-loader-bar" style={{ '--bar-i': 2 }} />
        <span className="global-loader-bar" style={{ '--bar-i': 3 }} />
        <span className="global-loader-bar" style={{ '--bar-i': 4 }} />
      </div>

      {message && <p className="global-loader-text">{message}</p>}
    </div>
  );
}

export default GlobalLoader;
