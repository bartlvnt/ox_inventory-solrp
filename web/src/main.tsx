import './solrp/design/net/fetch'; // SolRP: has to stay the very first, see there
import React from 'react';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import { DndProvider } from 'react-dnd';
import { TouchBackend } from 'react-dnd-touch-backend';
import { store } from './store';
import App from './App';
import './solrp/design/tokens.css';
import './index.scss';
import './solrp/design/shelf/shelf.css';
import './solrp/lebego/lebego.scss';
import './solrp/lebego/inventory.scss';
import { bindRoot } from './solrp/design/theme/theme';
import { ItemNotificationsProvider } from './components/utils/ItemNotifications';
import { isEnvBrowser } from './utils/misc';

// SolRP: the player's interface style (SolRP / Lebegő) and comfort options on <html>.
bindRoot();

const root = document.getElementById('root');

// SolRP: the browser preview background is a local picture (web/dev/, never built or
// committed); stock ox_inventory loaded one from imgur. The sample data is in solrp/demo.ts.
if (isEnvBrowser()) {
  root!.style.background = 'var(--color-bg) url("/dev/preview.jpg") center / cover no-repeat';
  import('./solrp/demo');
}

createRoot(root!).render(
  <React.StrictMode>
    <Provider store={store}>
      <DndProvider backend={TouchBackend} options={{ enableMouseEvents: true }}>
        <ItemNotificationsProvider>
          <App />
        </ItemNotificationsProvider>
      </DndProvider>
    </Provider>
  </React.StrictMode>
);
