const normalize = value => value.trim().replace(/\s+/g, " ").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("pt-BR");
const cents = value => Number.isFinite(Number(value)) && Number(value) > 0 ? Math.round(Number(value) * 100) : 0;

/** Planning totals, never bank balances or a history of paid transactions. */
export function financeSummary(items) {
  const totals = {income: 0, bill: 0, planned: 0};
  const categories = new Map();
  for (const item of items) {
    if (!(item.kind in totals)) continue;
    const amount = cents(item.amount);
    totals[item.kind] += amount;
    if (item.kind !== "bill") continue;
    const label = item.category.trim().replace(/\s+/g, " ") || "Sem categoria";
    const key = normalize(label);
    const group = categories.get(key) || {key, label, cents: 0, count: 0};
    group.cents += amount;
    group.count++;
    categories.set(key, group);
  }
  return {
    income: totals.income / 100,
    bills: totals.bill / 100,
    planned: totals.planned / 100,
    balance: (totals.income - totals.bill) / 100,
    afterPlans: (totals.income - totals.bill - totals.planned) / 100,
    committed: totals.income > 0 ? totals.bill / totals.income * 100 : null,
    categories: [...categories.values()].sort((a, b) => b.cents - a.cents || a.label.localeCompare(b.label, "pt-BR")).map(group => ({
      key: group.key, label: group.label, amount: group.cents / 100, count: group.count,
      share: totals.bill > 0 ? group.cents / totals.bill * 100 : 0,
    })),
  };
}

export function matchesFinance(item, query, category = "") {
  return (!category || normalize(item.category.trim() || "Sem categoria") === category)
    && normalize([item.title, item.category, item.description].join(" ")).includes(normalize(query));
}

export function simulatePurchase(balance, amount) {
  return (Math.round(balance * 100) - cents(amount)) / 100;
}
