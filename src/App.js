import firebase from 'firebase/compat/app';
import 'firebase/compat/auth';
import { getMarketDataKey, saveMarketDataKey } from './marketData';
import './App.css';
import Header from './Header';
import NewsFeed from './NewsFeed';
import Stats from './Stats';
import { useEffect, useState } from 'react';
import LoginPage from './LoginPage';

function App() {

  const [showLoginPage, setShowLoginPage] = useState(false);
  const [loggedIn, setloggedIn] = useState(false);      // logged in flag

  const [onStockRowClick, setOnStockRowClick] = useState(false);
  const [timeLineButtonActiveClick, setTimeLineButtonActiveClick] = useState('M');
  const [TotalHoldingsValue, setTotalHoldingsValue] = useState(0.0);   // Initialize with 0.0
  const [holdingsData, setHoldingsData] = useState([]);
  
  const [marketKey, setMarketKey] = useState(getMarketDataKey);

  useEffect(() => firebase.auth().onAuthStateChanged(user => setloggedIn(Boolean(user))), []);

  function connectMarketData(key) {
    saveMarketDataKey(key);
    setMarketKey(key);
  }

  function selectStock(symbol) {
    if (symbol === onStockRowClick) return;
    setOnStockRowClick(symbol);
    setTimeLineButtonActiveClick('M');
    if (window.matchMedia('(max-width: 800px)').matches) {
      document.getElementById('price-history')?.scrollIntoView({ block: 'start' });
    }
  }
  

  function handleShowLoginPage() {
    setShowLoginPage(true);
  }

  function handleCancelLoginPage(){
    setShowLoginPage(false);
  }

  function handleHideLoginPage() {
    setloggedIn(true);        // flag to show logout button
    setShowLoginPage(false);
  }

  function handleOnLoggedOut(){
    setloggedIn(false);        // flag to show login button
  }

  return (
    <div className="App">
      {showLoginPage && 
          <LoginPage 
            onHideLoginPage={handleHideLoginPage} 
            onCancelLoginPage={handleCancelLoginPage}
          />}
      <div className='app_header'>
        <Header 
          onShowLoginPage={handleShowLoginPage} 
          onShowLoggedIn={loggedIn} 
          onLoggedOut={handleOnLoggedOut}
          holdingsData={holdingsData}
        /> 
      </div>
      <div className='app_body'>
        <div className='app_container'>
          <NewsFeed 
            onStockRowClick={onStockRowClick} 
            setTimeLineButtonActiveClick={setTimeLineButtonActiveClick}
            timeLineButtonActiveClick={timeLineButtonActiveClick}
            loggedIn={loggedIn}
            onSignIn={handleShowLoginPage}
            holdings={holdingsData}
            marketKey={marketKey}
            onSelectStock={selectStock}
            TotalHoldingsValue={TotalHoldingsValue}
          />
          <Stats 
            onLoggedIn={loggedIn} 
            OnSetOnStockRowClick={selectStock}
            selectedSymbol={onStockRowClick}
            marketKey={marketKey}
            onConnectMarketData={connectMarketData}
            setTotalHoldingsValue={setTotalHoldingsValue}
            setHoldingsData={setHoldingsData}
          />
        </div>
      </div>
    </div>
  );
}

export default App;
