/* Greek postal code (Τ.Κ.) → cost-calculator zone: 'city' | 'attica' | 'gr' | null (not a Greek code).
   shortcut: decided by the first 3 digits (Attica = 100–199), not CPS's street-level list;
   swap in their list of Τ.Κ. per zone when they send it. Test: node tests/tk-zone.test.js */
function zoneFromTK(tk){
  const d = String(tk).replace(/\s/g, '');
  if(!/^\d{5}$/.test(d)) return null;
  const p = +d.slice(0, 3);
  if(p < 100 || p > 859) return null;   // Greek codes run 100 00 – 859 99
  if(p <= 188) return 'city';           // Athens, Piraeus & suburbs
  if(p <= 199) return 'attica';         // Salamina, East & West Attica
  return 'gr';                          // rest of Greece
}
if(typeof module !== 'undefined') module.exports = zoneFromTK; else window.zoneFromTK = zoneFromTK;
