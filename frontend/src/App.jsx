import React, { useState, useEffect } from 'react';
import Chat from './Chat';

function App() {
  const [theme, setTheme] = useState(() => {
    return localStorage.getItem('nova-theme') || 'dark';
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('nova-theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => prev === 'dark' ? 'light' : 'dark');
  };

  return <Chat theme={theme} toggleTheme={toggleTheme} />;
}

export default App;
