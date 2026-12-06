import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.tsx';
import { LanguageProvider } from './i18n/LanguageContext';
import { ThemeProvider } from './theme/ThemeContext';
import { UnitsProvider } from './theme/UnitsContext';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <BrowserRouter>
    <LanguageProvider>
      <ThemeProvider>
        <UnitsProvider>
          <App />
        </UnitsProvider>
      </ThemeProvider>
    </LanguageProvider>
  </BrowserRouter>
);
