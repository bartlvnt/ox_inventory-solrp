import React from 'react';
import { useAppSelector } from '../../store';
import { selectLeftInventory } from '../../store/inventory';
import { Locale } from '../../store/locale';
import { AccentTitle } from '../../solrp/Title';

// SolRP page header (design/mockups/leltar.html): the screen title with the character's name
// and server ID on the left, the close key on the right. The player inventory's label is the
// character name and its id the server ID.
const InventoryHeader: React.FC = () => {
  const left = useAppSelector(selectLeftInventory);

  return (
    <>
      <header className="inventory-page-header">
        <AccentTitle text="Saját leltár" className="inventory-page-title" />
        {left.label && (
          <div className="inventory-page-subtitle">
            {left.label}
            {left.id !== '' && ` · ID ${left.id}`}
          </div>
        )}
      </header>
      <div className="inventory-page-close">
        <span className="key">Esc</span>
        {Locale.ui_close || 'Bezárás'}
      </div>
    </>
  );
};

export default InventoryHeader;
