import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Menu, LogOut, Building2 } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import './Header.css';

export function Header({ onMenuToggle }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const initiales = user ? `${(user.prenom || ' ')[0]}${(user.nom || ' ')[0]}`.toUpperCase() : '';

  return (
    <header className="header">
      <div className="header-brand">
        {onMenuToggle && (
          <button className="header-menu-btn" onClick={onMenuToggle} aria-label="Menu">
            <Menu size={20} />
          </button>
        )}
        <div className="header-logo" aria-hidden="true">
          <Building2 size={20} />
          <span className="header-logo-flag" />
        </div>
        <div className="header-text">
          <h1>SIGES-MINPOSTEL</h1>
          <span>Gestion des Salles de Réunion</span>
        </div>
      </div>
      {user && (
        <div className="header-user">
          <div className="header-avatar" aria-hidden="true">{initiales}</div>
          <span className="header-user-name">{user.prenom} {user.nom}</span>
          <button className="header-logout" onClick={handleLogout}>
            <LogOut size={16} />
            <span className="header-logout-label">Déconnexion</span>
          </button>
        </div>
      )}
    </header>
  );
}
