(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.TripCostState = factory();
  }
})(typeof self !== "undefined" ? self : this, function () {
  const CATEGORIES = ["lodging", "transport", "food", "tickets", "other"];
  const CURRENCIES = ["CNY", "USD", "EUR", "JPY", "HKD", "GBP", "AUD", "CAD", "SGD", "THB"];
  const DEFAULT_RATES = {
    CNY: 1,
    USD: 7.2,
    EUR: 7.8,
    JPY: 0.05,
    HKD: 0.92,
    GBP: 9.2,
    AUD: 4.75,
    CAD: 5.25,
    SGD: 5.35,
    THB: 0.2
  };

  const STORAGE_KEY = "trip-cost-splitter:v1";
  const VERSION = 1;

  function uid(prefix) {
    const random = Math.random().toString(36).slice(2, 8);
    return `${prefix}_${Date.now().toString(36)}_${random}`;
  }

  function round2(value) {
    return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
  }

  function money(value) {
    return round2(Number.isFinite(Number(value)) ? Number(value) : 0);
  }

  function makeMember(name) {
    return {
      id: uid("m"),
      name: String(name || "").trim() || "新成员"
    };
  }

  function makeExpense(input, state) {
    const members = (state && state.members) || [];
    const firstMember = members[0] && members[0].id;
    const participants = input && Array.isArray(input.participants) && input.participants.length
      ? input.participants
      : members.map((member) => member.id);
    return {
      id: uid("e"),
      title: (input && String(input.title || "").trim()) || "新项目",
      date: (input && input.date) || new Date().toISOString().slice(0, 10),
      category: CATEGORIES.includes(input && input.category) ? input.category : "food",
      amount: money(input && input.amount),
      currency: CURRENCIES.includes(input && input.currency) ? input.currency : ((state && state.baseCurrency) || "CNY"),
      payerId: (input && input.payerId) || firstMember || "",
      participants,
      note: (input && String(input.note || "").trim()) || ""
    };
  }

  function createDefaultState() {
    const alice = { id: "m_alice", name: "阿琳" };
    const ben = { id: "m_ben", name: "小北" };
    const chen = { id: "m_chen", name: "陈陈" };
    return {
      version: VERSION,
      tripName: "周末旅行分账",
      baseCurrency: "CNY",
      totalBudget: 5000,
      dailyBudget: 900,
      startDate: new Date().toISOString().slice(0, 10),
      days: 3,
      exchangeRates: Object.assign({}, DEFAULT_RATES),
      members: [alice, ben, chen],
      expenses: [
        {
          id: "e_hotel",
          title: "民宿两晚",
          date: new Date().toISOString().slice(0, 10),
          category: "lodging",
          amount: 1680,
          currency: "CNY",
          payerId: alice.id,
          participants: [alice.id, ben.id, chen.id],
          note: "含清洁费"
        },
        {
          id: "e_train",
          title: "往返高铁",
          date: new Date().toISOString().slice(0, 10),
          category: "transport",
          amount: 720,
          currency: "CNY",
          payerId: ben.id,
          participants: [alice.id, ben.id, chen.id],
          note: ""
        },
        {
          id: "e_dinner",
          title: "第一晚晚餐",
          date: new Date().toISOString().slice(0, 10),
          category: "food",
          amount: 336,
          currency: "CNY",
          payerId: chen.id,
          participants: [alice.id, ben.id, chen.id],
          note: "到达后聚餐"
        }
      ],
      checklist: [
        { id: "c_ticket", text: "确认车票和酒店订单", done: false },
        { id: "c_cash", text: "准备少量现金和证件", done: false },
        { id: "c_export", text: "出发前导出备份", done: false }
      ],
      updatedAt: new Date().toISOString()
    };
  }

  function normalizeState(raw) {
    const fallback = createDefaultState();
    const source = raw && typeof raw === "object" ? raw : {};
    const members = Array.isArray(source.members) && source.members.length
      ? source.members.map((member) => ({
        id: String(member.id || uid("m")),
        name: String(member.name || "新成员").trim() || "新成员"
      }))
      : fallback.members;
    const memberIds = new Set(members.map((member) => member.id));
    const baseCurrency = CURRENCIES.includes(source.baseCurrency) ? source.baseCurrency : "CNY";
    const rates = Object.assign({}, DEFAULT_RATES, source.exchangeRates || {});
    if (!rates[baseCurrency]) rates[baseCurrency] = 1;
    const expenses = Array.isArray(source.expenses)
      ? source.expenses.map((expense) => ({
        id: String(expense.id || uid("e")),
        title: String(expense.title || "未命名项目").trim() || "未命名项目",
        date: expense.date || new Date().toISOString().slice(0, 10),
        category: CATEGORIES.includes(expense.category) ? expense.category : "other",
        amount: Math.max(0, money(expense.amount)),
        currency: CURRENCIES.includes(expense.currency) ? expense.currency : baseCurrency,
        payerId: memberIds.has(expense.payerId) ? expense.payerId : members[0].id,
        participants: Array.isArray(expense.participants)
          ? expense.participants.filter((id) => memberIds.has(id))
          : members.map((member) => member.id),
        note: String(expense.note || "")
      })).map((expense) => {
        if (!expense.participants.length) expense.participants = members.map((member) => member.id);
        return expense;
      })
      : fallback.expenses;
    return {
      version: VERSION,
      tripName: String(source.tripName || fallback.tripName).trim() || fallback.tripName,
      baseCurrency,
      totalBudget: Math.max(0, money(source.totalBudget ?? fallback.totalBudget)),
      dailyBudget: Math.max(0, money(source.dailyBudget ?? fallback.dailyBudget)),
      startDate: source.startDate || fallback.startDate,
      days: Math.max(1, Math.round(Number(source.days || fallback.days))),
      exchangeRates: rates,
      members,
      expenses,
      checklist: Array.isArray(source.checklist) ? source.checklist.map((item) => ({
        id: String(item.id || uid("c")),
        text: String(item.text || "清单项目").trim() || "清单项目",
        done: Boolean(item.done)
      })) : fallback.checklist,
      updatedAt: source.updatedAt || new Date().toISOString()
    };
  }

  function convertToBase(amount, currency, state) {
    const normalized = normalizeState(state);
    const rate = Number(normalized.exchangeRates[currency]) || 1;
    const baseRate = Number(normalized.exchangeRates[normalized.baseCurrency]) || 1;
    return money((Number(amount) || 0) * rate / baseRate);
  }

  function summarize(state) {
    const normalized = normalizeState(state);
    const byCategory = Object.fromEntries(CATEGORIES.map((category) => [category, 0]));
    const byMember = Object.fromEntries(normalized.members.map((member) => [member.id, {
      memberId: member.id,
      name: member.name,
      paid: 0,
      share: 0,
      balance: 0
    }]));
    let total = 0;

    normalized.expenses.forEach((expense) => {
      const baseAmount = convertToBase(expense.amount, expense.currency, normalized);
      total = money(total + baseAmount);
      byCategory[expense.category] = money((byCategory[expense.category] || 0) + baseAmount);
      if (byMember[expense.payerId]) {
        byMember[expense.payerId].paid = money(byMember[expense.payerId].paid + baseAmount);
      }
      const participants = expense.participants.filter((id) => byMember[id]);
      const share = participants.length ? baseAmount / participants.length : 0;
      participants.forEach((id) => {
        byMember[id].share = money(byMember[id].share + share);
      });
    });

    Object.values(byMember).forEach((member) => {
      member.balance = money(member.paid - member.share);
    });

    return {
      total: money(total),
      totalBudget: normalized.totalBudget,
      dailyBudget: normalized.dailyBudget,
      budgetRemaining: money(normalized.totalBudget - total),
      dailyBudgetRemaining: money(normalized.dailyBudget * normalized.days - total),
      averagePerDay: money(total / normalized.days),
      perPersonAverage: normalized.members.length ? money(total / normalized.members.length) : 0,
      byCategory,
      byMember: Object.values(byMember)
    };
  }

  function settlementSuggestions(state) {
    const summary = summarize(state);
    const debtors = summary.byMember
      .filter((member) => member.balance < -0.009)
      .map((member) => ({ id: member.memberId, name: member.name, amount: money(-member.balance) }))
      .sort((a, b) => b.amount - a.amount);
    const creditors = summary.byMember
      .filter((member) => member.balance > 0.009)
      .map((member) => ({ id: member.memberId, name: member.name, amount: money(member.balance) }))
      .sort((a, b) => b.amount - a.amount);
    const transfers = [];
    let i = 0;
    let j = 0;
    while (i < debtors.length && j < creditors.length) {
      const amount = money(Math.min(debtors[i].amount, creditors[j].amount));
      if (amount > 0) {
        transfers.push({
          fromId: debtors[i].id,
          from: debtors[i].name,
          toId: creditors[j].id,
          to: creditors[j].name,
          amount
        });
      }
      debtors[i].amount = money(debtors[i].amount - amount);
      creditors[j].amount = money(creditors[j].amount - amount);
      if (debtors[i].amount <= 0.009) i += 1;
      if (creditors[j].amount <= 0.009) j += 1;
    }
    return transfers;
  }

  function exportTrip(state) {
    const normalized = normalizeState(state);
    normalized.updatedAt = new Date().toISOString();
    return JSON.stringify(normalized, null, 2);
  }

  function importTrip(text) {
    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch (error) {
      throw new Error("导入失败：文件不是有效 JSON。");
    }
    return normalizeState(parsed);
  }

  function storageAvailable() {
    try {
      return typeof localStorage !== "undefined";
    } catch (error) {
      return false;
    }
  }

  function loadState() {
    if (!storageAvailable()) return createDefaultState();
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? importTrip(saved) : createDefaultState();
  }

  function saveState(state) {
    const normalized = normalizeState(state);
    normalized.updatedAt = new Date().toISOString();
    if (storageAvailable()) {
      localStorage.setItem(STORAGE_KEY, exportTrip(normalized));
    }
    return normalized;
  }

  return {
    CATEGORIES,
    CURRENCIES,
    DEFAULT_RATES,
    STORAGE_KEY,
    VERSION,
    createDefaultState,
    makeMember,
    makeExpense,
    normalizeState,
    convertToBase,
    summarize,
    settlementSuggestions,
    exportTrip,
    importTrip,
    loadState,
    saveState,
    round2,
    money
  };
});
