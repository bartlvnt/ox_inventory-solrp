import InventoryComponent from './components/inventory';
import useNuiEvent from './hooks/useNuiEvent';
import { Items } from './store/items';
import { Locale } from './store/locale';
import { setImagePath } from './store/imagepath';
import { setupInventory } from './store/inventory';
import { Inventory } from './typings';
import { useAppDispatch } from './store';
import DragPreview from './components/utils/DragPreview';
import { fetchNui } from './utils/fetchNui';
import { useDragDropManager } from 'react-dnd';
import KeyPress from './components/utils/KeyPress';
import { withHungarianLabel } from './solrp/labels';
import { setScreenBlur } from './solrp/screenblur';

// SolRP: the stock English sample data is replaced by solrp/demo.ts (loaded in main.tsx).

const App: React.FC = () => {
  const dispatch = useAppDispatch();
  const manager = useDragDropManager();

  useNuiEvent<{
    locale: { [key: string]: string };
    items: typeof Items;
    leftInventory: Inventory;
    imagepath: string;
    screenblur?: boolean;
  }>('init', ({ locale, items, leftInventory, imagepath, screenblur }) => {
    for (const name in locale) Locale[name] = locale[name];
    // SolRP: Hungarian names for the stock items (solrp/labels.ts).
    for (const name in items) Items[name] = withHungarianLabel(name, items[name]);

    setImagePath(imagepath);
    setScreenBlur(screenblur); // SolRP: the glass is darker when the game does not blur behind it
    dispatch(setupInventory({ leftInventory }));
  });

  fetchNui('uiLoaded', {});

  useNuiEvent('closeInventory', () => {
    manager.dispatch({ type: 'dnd-core/END_DRAG' });
  });

  return (
    <div className="app-wrapper">
      <InventoryComponent />
      <DragPreview />
      <KeyPress />
    </div>
  );
};

addEventListener('dragstart', function (event) {
  event.preventDefault();
});

export default App;
