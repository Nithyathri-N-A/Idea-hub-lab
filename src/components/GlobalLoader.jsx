import ilhLogo from '../assets/ilh_logo.png';
import '../styles/components/GlobalLoader.css';

function GlobalLoader({ message = 'IDEA LAB HUB', fullScreen = true }) {
  const cleanMessage = String(message).replace(/\.+$/, '');

  return (
    <div
      className={`global-loader${
        fullScreen ? ' global-loader--fullscreen' : ' global-loader--inline'
      }`}
      role="status"
      aria-live="polite"
      aria-label="Loading Idea Lab Hub"
    >
      <img
        src={ilhLogo}
        alt="Idea Lab Hub"
        className="global-loader-logo"
        draggable={false}
      />

      {cleanMessage && (
        <p className="global-loader-text">
          <span className="global-loader-shimmer">{cleanMessage}</span>
        </p>
      )}

      <div className="global-loader-track" aria-hidden="true">
        <div className="global-loader-slider" />
      </div>
    </div>
  );
}

export default GlobalLoader;
