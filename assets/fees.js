/* Keelsheets fee engine: shared by the web calculators and unit-tested in Node (site/tests).
   Same rules as the Excel tracker's Settings tab. Default rates are STARTER ESTIMATES; users can edit them. */
(function (root) {
  var PLATFORMS = [
    { id: "ebay",     name: "eBay",           pct: 0.136, fixed: 0.40, onShipping: true,  threshold: 0,  flatBelow: 0 },
    { id: "poshmark", name: "Poshmark",       pct: 0.20,  fixed: 0,    onShipping: false, threshold: 15, flatBelow: 2.95 },
    { id: "mercari",  name: "Mercari",        pct: 0.129, fixed: 0.50, onShipping: true,  threshold: 0,  flatBelow: 0 },
    { id: "depop",    name: "Depop",          pct: 0.033, fixed: 0.45, onShipping: true,  threshold: 0,  flatBelow: 0 },
    { id: "etsy",     name: "Etsy",           pct: 0.095, fixed: 0.45, onShipping: true,  threshold: 0,  flatBelow: 0 },
    { id: "whatnot",  name: "Whatnot",        pct: 0.109, fixed: 0.30, onShipping: true,  threshold: 0,  flatBelow: 0 },
    { id: "fb",       name: "Facebook Local", pct: 0,     fixed: 0,    onShipping: false, threshold: 0,  flatBelow: 0 }
  ];

  function num(v) { var n = parseFloat(v); return isFinite(n) ? n : 0; }
  function round2(n) { return Math.round((n + Number.EPSILON) * 100) / 100; }

  /** Platform fee for one sale. */
  function fee(p, salePrice, shippingCharged) {
    var price = num(salePrice), ship = num(shippingCharged);
    if (price <= 0) return 0;
    if (p.threshold > 0 && price < p.threshold) return p.flatBelow;
    return (price + (p.onShipping ? ship : 0)) * p.pct + p.fixed;
  }

  /** Full breakdown. i = {price, shippingCharged, shippingCost, itemCost, otherCosts} */
  function breakdown(p, i) {
    var price = num(i.price), sc = num(i.shippingCharged), scost = num(i.shippingCost),
        cost = num(i.itemCost), other = num(i.otherCosts);
    var f = fee(p, price, sc);
    var revenue = price + sc;
    var net = revenue - f - scost - cost - other;
    var basis = cost + other;
    return {
      platform: p.name,
      fee: round2(f),
      revenue: round2(revenue),
      net: round2(net),
      margin: revenue > 0 ? net / revenue : 0,
      roi: basis > 0 ? net / basis : null,
      feeShare: revenue > 0 ? f / revenue : 0
    };
  }

  /** Lowest sale price that reaches targetNet profit (inverse of breakdown). Returns null if impossible. */
  function priceForProfit(p, i, targetNet) {
    var sc = num(i.shippingCharged), base = num(targetNet) + num(i.shippingCost) + num(i.itemCost) + num(i.otherCosts) - sc;
    // Case 1: below threshold, flat fee
    if (p.threshold > 0) {
      var flatPrice = base + p.flatBelow;
      if (flatPrice > 0 && flatPrice < p.threshold) return round2Up(flatPrice);
    }
    if (p.pct >= 1) return null;
    var price = (base + p.fixed + (p.onShipping ? sc * p.pct : 0)) / (1 - p.pct);
    if (p.threshold > 0 && price < p.threshold) price = p.threshold; // percentage tier starts at threshold
    return price > 0 ? round2Up(price) : 0.01;
  }
  function round2Up(n) { return Math.ceil(n * 100 - 1e-9) / 100; }

  var api = { PLATFORMS: PLATFORMS, fee: fee, breakdown: breakdown, priceForProfit: priceForProfit };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.KeelFees = api;
})(this);
