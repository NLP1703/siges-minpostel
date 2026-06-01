import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, CalendarPlus, CalendarCheck, UserCircle,
  Building2, ClipboardList, Users, LogOut, X
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import './Sidebar.css';

const userLinks = [
  { to: '/dashboard', label: 'Tableau de bord', icon: LayoutDashboard },
  { to: '/nouvelle-reservation', label: 'Nouvelle reservation', icon: CalendarPlus },
  { to: '/mes-reservations', label: 'Mes reservations', icon: CalendarCheck },
  { to: '/mon-profil', label: 'Mon profil', icon: UserCircle }
];

const adminLinks = [
  { to: '/admin', label: 'Dashboard Admin', icon: LayoutDashboard },
  { to: '/admin/salles', label: 'Gestion Salles', icon: Building2 },
  { to: '/admin/reservations', label: 'Gestion Reservations', icon: ClipboardList },
  { to: '/admin/utilisateurs', label: 'Gestion Utilisateurs', icon: Users }
];

export function Sidebar({ isOpen, onClose }) {
  const { user, role, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const links = role === 'admin' ? adminLinks : userLinks;
  const initiales = user ? `${(user.prenom || ' ')[0]}${(user.nom || ' ')[0]}`.toUpperCase() : '';

  return (
    <>
      {isOpen && <div className="sidebar-overlay" onClick={onClose} />}
      <aside className={`sidebar ${isOpen ? 'sidebar-open' : ''}`}>
        <div className="sidebar-header">
          <div className="sidebar-brand">
            <span className="sidebar-brand-mark">CM</span>
            <span className="sidebar-brand-text">SIGES</span>
          </div>
          <button className="sidebar-close" onClick={onClose} aria-label="Fermer">
            <X size={20} />
          </button>
        </div>

        <nav className="sidebar-nav">
          {links.map(link => {
            const Icon = link.icon;
            return (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.to === '/admin'}
                className={({ isActive }) =>
                  `sidebar-link ${isActive ? 'sidebar-link-active' : ''}`
                }
                onClick={onClose}
              >
                <Icon className="sidebar-link-icon" size={19} />
                <span className="sidebar-link-label">{link.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          {user && (
            <div className="sidebar-user">
              <div className="sidebar-user-avatar">{initiales}</div>
              <div className="sidebar-user-meta">
                <span className="sidebar-user-name">{user.prenom} {user.nom}</span>
                <span className="sidebar-user-role">{role === 'admin' ? 'Administrateur' : 'Utilisateur'}</span>
              </div>
            </div>
          )}
          <button className="sidebar-logout" onClick={handleLogout}>
            <LogOut size={16} />
            Deconnexion
          </button>
        </div>
      </aside>
    </>
  );
}
