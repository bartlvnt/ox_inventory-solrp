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
import './solrp/lebego/lebego.scss';
import './solrp/lebego/inventory.scss';
import './solrp/lebego/bench.scss';
import { bindRoot } from './solrp/design/theme/theme';
import { ItemNotificationsProvider } from './components/utils/ItemNotifications';
import { isEnvBrowser } from './utils/misc';

// SolRP: the player's interface style (SolRP / Lebegő) and comfort options on <html>.
bindRoot();

const root = document.getElementById('root');

// SolRP: the browser preview background is a local picture (web/dev/, never built or
// committed); stock ox_inventory loaded one from imgur. The sample data is in solrp/demo.ts.
if (isEnvBrowser()) {
  // A workbench stands in a workshop: our own picture of one, blurred as the game does it.
  const shop = /[?&]demo=munkapad/.test(window.location.search);
  root!.style.background = `${shop ? 'url("/dev/muhely.jpg") center / cover no-repeat, ' : ''}url("/dev/preview.jpg") center / cover no-repeat`;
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
