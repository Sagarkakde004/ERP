export function calcTotals(items = [], discountPercent = 0) {
  const disc = parseFloat(discountPercent) || 0;
  const subtotal = items.reduce((s, it) => s + it.quantity * it.rate, 0);
  const discountAmount = Math.round(subtotal * (disc / 100));
  let totalTax = 0;
  items.forEach((it) => {
    const base = it.quantity * it.rate;
    const lineDisc = base * (disc / 100);
    totalTax += (base - lineDisc) * ((it.taxPercent || 0) / 100);
  });
  const grandTotal = Math.round(subtotal - discountAmount + totalTax);
  return {
    subtotal: Math.round(subtotal),
    discountAmount: Math.round(discountAmount),
    taxAmount: Math.round(totalTax),
    grandTotal,
  };
}
