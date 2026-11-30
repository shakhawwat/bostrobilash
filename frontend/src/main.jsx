import React from 'react';
import ReactDOM from 'react-dom/client';
import './i18n';
import App from './App';

import 'bootstrap/dist/css/bootstrap.min.css';
import './styles/variables.css';
import './styles/global.css';
import './styles/components.css';
import './styles/layout.css';
import './styles/home.css';
import './styles/chat.css';
import './styles/storefront-theme.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
