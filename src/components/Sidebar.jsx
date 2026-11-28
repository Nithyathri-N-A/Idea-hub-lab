import { SIDEBAR_NAV_ITEMS } from '../data/studentProfileData.js';
import {
  CloseIcon,
  DashboardIcon,
  LightbulbIcon,
  LogoMark,
  LogoutIcon,
  MessagesIcon,
  SettingsIcon,
  TeamsIcon,
  UserIcon,
} from './Icons.jsx';
import './Sidebar.css';

const ICON_MAP = {
  dashboard: DashboardIcon,
  profile: UserIcon,
  ideas: LightbulbIcon,
  teams: TeamsIcon,
  messages: MessagesIcon,
  settings: SettingsIcon,
};

/**
 * Left navigation sidebar for the student dashboard.
 * Keeps `My Profile` highlighted as active and collapses into a drawer on smaller screens.
 */
function Sidebar({
  activeItemId = 'profile',
  isOpen,
  onClose,
  onSelectNav,
  onLogoutClick,
}) {
  return (
    <>
      <div
        className={`sidebar-backdrop ${isOpen ? 'is-visible' : ''}`}
        onClick={onClose}
        aria-hidden="true"
      />

      <aside
        className={`sidebar ${isOpen ? 'is-open' : ''}`}
        aria-label="Student dashboard navigation"
      >
        <div className="sidebar-brand">
          <div className="sidebar-brand-group">
            <span className="sidebar-logo" aria-hidden="true">
              <LogoMark size={20} />
            </span>
            <div>
              <span className="sidebar-brand-title">Idea Lab Hub</span>
              <span className="sidebar-brand-subtitle">Student Portal</span>
            </div>
          </div>

          <button
            type="button"
            className="sidebar-close-btn"
            onClick={onClose}
            aria-label="Close navigation menu"
          >
            <CloseIcon size={18} />
          </button>
        </div>

        <nav className="sidebar-nav">
          <ul className="sidebar-nav-list">
            {SIDEBAR_NAV_ITEMS.map((item) => {
              const Icon = ICON_MAP[item.icon] ?? UserIcon;
              const isActive = item.id === activeItemId;

              return (
                <li key={item.id}>
                  <button
                    type="button"
                    className={`sidebar-nav-link ${isActive ? 'is-active' : ''}`}
                    aria-current={isActive ? 'page' : undefined}
                    onClick={() => {
                      onSelectNav(item);
                      onClose();
                    }}
                  >
                    <Icon size={18} />
                    <span>{item.label}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="sidebar-footer">
          <button
            type="button"
            className="sidebar-logout-btn"
            onClick={() => {
              onLogoutClick();
              onClose();
            }}
          >
            <LogoutIcon size={18} />
            <span>Logout</span>
          </button>
        </div>
      </aside>
    </>
  );
}

export default Sidebar;
