import React from 'react';
import firebase from 'firebase/compat/app';
import 'firebase/compat/auth';
import { Link } from 'react-router-dom';

export default function Header({ onShowLoggedIn, onShowLoginPage, onLoggedOut, holdingsData }) {
  const [error, setError] = React.useState('');
  async function signOut() {
    try {
      await firebase.auth().signOut();
      onLoggedOut();
    } catch {
      setError('Could not sign out. Please try again.');
    }
  }
  return (
    <header className="portfolio-nav">
      <Link className="portfolio-brand" to="/">Stock Monitor</Link>
      <nav aria-label="Portfolio navigation">
        {onShowLoggedIn ? (
          <>
            <Link to="/holdings-page" state={{ holdingsData }}>Holdings</Link>
            <Link to="/transaction-page">Transactions</Link>
            <button type="button" onClick={signOut}>Sign out</button>
          </>
        ) : <button type="button" onClick={onShowLoginPage}>Sign in</button>}
      </nav>
      {error && <p role="alert">{error}</p>}
    </header>
  );
}
