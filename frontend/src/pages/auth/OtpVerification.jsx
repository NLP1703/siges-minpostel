import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { authApi } from '../../api/authApi';
import { AlertMessage } from '../../components/ui/AlertMessage';
import './Auth.css';

export function OtpVerification() {
  const [code, setCode] = useState('');
  const [errors, setErrors] = useState({});
  const [globalError, setGlobalError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const [resendLoading, setResendLoading] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  
  // Récupérer l'email depuis le state ou le localStorage
  const email = location.state?.email || localStorage.getItem('pendingVerificationEmail');

  const validate = () => {
    const newErrors = {};
    if (!code.trim()) {
      newErrors.code = 'Le code est obligatoire';
    } else if (!/^\d{6}$/.test(code)) {
      newErrors.code = 'Le code doit contenir 6 chiffres';
    }
    return newErrors;
  };

  const handleChange = (e) => {
    const value = e.target.value.replace(/\D/g, '').slice(0, 6);
    setCode(value);
    setErrors(prev => ({ ...prev, code: '' }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setGlobalError('');
    setSuccess('');

    const newErrors = validate();
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    if (!email) {
      setGlobalError('Email non trouvé. Veuillez vous inscrire à nouveau.');
      return;
    }

    setLoading(true);
    try {
      const response = await authApi.verifyOtp({ email, code });
      setSuccess('Compte confirmé avec succès !');
      
      // Nettoyer le localStorage
      localStorage.removeItem('pendingVerificationEmail');
      
      // Rediriger vers la page de connexion après 2 secondes
      setTimeout(() => navigate('/login'), 2000);
    } catch (err) {
      const msg = err.response?.data?.message || 'Code incorrect ou expiré';
      setGlobalError(msg);
      
      // Si le code a expiré, permettre de renvoyer
      if (err.response?.data?.expired) {
        setErrors({ code: 'Le code a expiré. Vous pouvez demander un nouveau code.' });
      }
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (!email) {
      setGlobalError('Email non trouvé. Veuillez vous inscrire à nouveau.');
      return;
    }

    setResendLoading(true);
    try {
      await authApi.resendOtp({ email });
      setSuccess('Nouveau code envoyé !');
      setErrors({});
    } catch (err) {
      const msg = err.response?.data?.message || 'Erreur lors de l\'envoi du code';
      setGlobalError(msg);
    } finally {
      setResendLoading(false);
    }
  };

  if (!email) {
    return (
      <div className="auth-page">
        <div className="auth-container">
          <div className="auth-header">
            <div className="auth-logo">CM</div>
            <h1 className="auth-title">Confirmation</h1>
            <p className="auth-subtitle">Email non trouvé</p>
          </div>
          <AlertMessage type="error" message="Session expirée. Veuillez vous inscrire à nouveau." />
          <p className="auth-footer">
            <Link to="/register">S'inscrire</Link>
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-page">
      <div className="auth-container">
        <div className="auth-header">
          <div className="auth-logo">CM</div>
          <h1 className="auth-title">Confirmation</h1>
          <p className="auth-subtitle">Entrez le code envoyé à votre email</p>
        </div>

        {globalError && <AlertMessage type="error" message={globalError} />}
        {success && <AlertMessage type="success" message={success} />}

        <form className="auth-form" onSubmit={handleSubmit}>
          <div className="auth-field">
            <label htmlFor="email">Email</label>
            <input 
              id="email" 
              value={email} 
              disabled 
              className="auth-input-disabled"
            />
            <span className="auth-hint">Email utilisé lors de l'inscription</span>
          </div>

          <div className="auth-field">
            <label htmlFor="code">Code de confirmation</label>
            <input 
              id="code" 
              name="code" 
              type="text" 
              value={code} 
              onChange={handleChange}
              placeholder="123456"
              maxLength={6}
              className={errors.code ? 'auth-input-error' : ''}
              autoComplete="one-time-code"
            />
            {errors.code && <span className="auth-error-text">{errors.code}</span>}
          </div>

          <button type="submit" className="auth-btn" disabled={loading}>
            {loading ? 'Vérification...' : 'Confirmer mon compte'}
          </button>
        </form>

        <div className="auth-resend">
          <button 
            type="button" 
            className="auth-link-btn" 
            onClick={handleResend}
            disabled={resendLoading}
          >
            {resendLoading ? 'Envoi en cours...' : 'Renvoyer le code'}
          </button>
        </div>

        <p className="auth-footer">
          <Link to="/register">Retour à l\'inscription</Link>
        </p>
      </div>
    </div>
  );
}