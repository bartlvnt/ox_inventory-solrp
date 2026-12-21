// Hungarian number formats for the inventory (decimal comma, space as thousands separator).

const MONEY_ITEMS = new Set(['money', 'black_money', 'cash']);

export const isMoneyItem = (name?: string) => !!name && MONEY_ITEMS.has(name);

export const formatCount = (count: number) => count.toLocaleString('hu-HU');

export const formatMoney = (amount: number) => `$${amount.toLocaleString('hu-HU')}`;

// 12400 g -> "12,4"; whole kilograms without decimals ("30").
export const formatKg = (grams: number) => {
  const kg = grams / 1000;
  return kg.toLocaleString('hu-HU', {
    minimumFractionDigits: Number.isInteger(kg) ? 0 : 1,
    maximumFractionDigits: 1,
  });
};

// One item's weight: grams under a kilogram, otherwise kilograms.
export const formatWeight = (grams: number) => (grams >= 1000 ? `${formatKg(grams)} kg` : `${formatCount(grams)} g`);
