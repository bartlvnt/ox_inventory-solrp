import React from 'react';

// SolRP: the HUD line meter (DESIGN.md): white on a faint track.
// - weight: turns red when the inventory is almost full (90% or more);
// - durability: turns red below 25%, like every resource meter.
const WeightBar: React.FC<{ percent: number; durability?: boolean }> = ({ percent, durability }) => {
  const value = Math.max(0, Math.min(100, percent));
  const warn = durability ? value < 25 : value >= 90;

  return (
    <div className={`${durability ? 'durability-bar' : 'weight-bar'} ${warn ? 'warn' : ''}`}>
      <div className="meter-fill" style={{ transform: `scaleX(${value / 100})` }} />
    </div>
  );
};
export default WeightBar;
