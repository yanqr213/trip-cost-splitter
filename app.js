(function () {
  const State = window.TripCostState;
  const categoryNames = {
    lodging: "住宿",
    transport: "交通",
    food: "餐饮",
    tickets: "门票",
    other: "其它"
  };
  let trip = State.loadState();

  const $ = (selector) => document.querySelector(selector);
  const emptyTemplate = $("#emptyTemplate");

  function currency(value) {
    return `${trip.baseCurrency} ${State.money(value).toLocaleString("zh-CN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })}`;
  }

  function setSaved(label) {
    $("#saveStatus").textContent = label || "已保存";
  }

  function persist() {
    trip = State.saveState(trip);
    setSaved("已保存");
    render();
  }

  function option(value, label, selected) {
    return `<option value="${escapeHtml(value)}"${selected ? " selected" : ""}>${escapeHtml(label)}</option>`;
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (char) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      "\"": "&quot;",
      "'": "&#039;"
    }[char]));
  }

  function renderSelects() {
    const currencyOptions = State.CURRENCIES.map((code) => option(code, code, code === trip.baseCurrency)).join("");
    $("#tripForm select[name='baseCurrency']").innerHTML = currencyOptions;
    $("#expenseForm select[name='currency']").innerHTML = State.CURRENCIES
      .map((code) => option(code, code, code === trip.baseCurrency))
      .join("");
    $("#expenseForm select[name='category']").innerHTML = State.CATEGORIES
      .map((category) => option(category, categoryNames[category], category === "food"))
      .join("");
    $("#expenseForm select[name='payerId']").innerHTML = trip.members
      .map((member) => option(member.id, member.name, false))
      .join("");
  }

  function renderTripForm() {
    const form = $("#tripForm");
    form.tripName.value = trip.tripName;
    form.baseCurrency.value = trip.baseCurrency;
    form.totalBudget.value = trip.totalBudget;
    form.dailyBudget.value = trip.dailyBudget;
    form.startDate.value = trip.startDate;
    form.days.value = trip.days;
  }

  function renderStats(summary) {
    $("#totalSpent").textContent = currency(summary.total);
    $("#budgetLeft").textContent = currency(summary.budgetRemaining);
    $("#averageDay").textContent = currency(summary.averagePerDay);
    $("#averagePerson").textContent = currency(summary.perPersonAverage);
  }

  function renderMembers() {
    const list = $("#membersList");
    list.innerHTML = "";
    trip.members.forEach((member) => {
      const row = document.createElement("div");
      row.className = "row";
      row.innerHTML = `
        <div class="row-main">
          <strong>${escapeHtml(member.name)}</strong>
          <span>${trip.expenses.filter((expense) => expense.participants.includes(member.id)).length} 个参与项目</span>
        </div>
        <button class="danger" type="button" data-remove-member="${escapeHtml(member.id)}">移除</button>
      `;
      list.appendChild(row);
    });
  }

  function renderParticipants() {
    const box = $("#participantsBox");
    box.innerHTML = trip.members.map((member) => `
      <label>
        <input type="checkbox" name="participants" value="${escapeHtml(member.id)}" checked>
        ${escapeHtml(member.name)}
      </label>
    `).join("");
  }

  function renderExpenses() {
    const list = $("#expensesList");
    list.innerHTML = "";
    if (!trip.expenses.length) {
      list.appendChild(emptyTemplate.content.cloneNode(true));
      return;
    }
    const memberName = Object.fromEntries(trip.members.map((member) => [member.id, member.name]));
    trip.expenses
      .slice()
      .sort((a, b) => `${b.date}${b.id}`.localeCompare(`${a.date}${a.id}`))
      .forEach((expense) => {
        const card = document.createElement("article");
        card.className = "expense-card";
        const participants = expense.participants.map((id) => memberName[id]).filter(Boolean).join("、");
        const baseAmount = State.convertToBase(expense.amount, expense.currency, trip);
        card.innerHTML = `
          <div class="expense-top">
            <strong>${escapeHtml(expense.title)}</strong>
            <span class="amount">${escapeHtml(expense.currency)} ${State.money(expense.amount).toFixed(2)}</span>
          </div>
          <div class="expense-meta">
            <span>${escapeHtml(expense.date)} · ${escapeHtml(categoryNames[expense.category])} · 折合 ${escapeHtml(currency(baseAmount))}</span>
            <span>付款：${escapeHtml(memberName[expense.payerId] || "未知")}</span>
          </div>
          <div class="expense-meta">
            <span>参与：${escapeHtml(participants || "无")}${expense.note ? " · " + escapeHtml(expense.note) : ""}</span>
            <button class="danger" type="button" data-remove-expense="${escapeHtml(expense.id)}">删除</button>
          </div>
        `;
        list.appendChild(card);
      });
  }

  function renderBalances(summary) {
    const balanceList = $("#balanceList");
    balanceList.innerHTML = "";
    summary.byMember.forEach((member) => {
      const row = document.createElement("div");
      row.className = "row";
      row.innerHTML = `
        <div class="row-main">
          <strong>${escapeHtml(member.name)}</strong>
          <span>已付 ${escapeHtml(currency(member.paid))} · 应摊 ${escapeHtml(currency(member.share))}</span>
        </div>
        <span class="amount">${escapeHtml(currency(member.balance))}</span>
      `;
      balanceList.appendChild(row);
    });

    const settlements = State.settlementSuggestions(trip);
    const list = $("#settlementsList");
    list.innerHTML = "";
    if (!settlements.length) {
      const item = document.createElement("li");
      item.textContent = "当前无需结算。";
      list.appendChild(item);
      return;
    }
    settlements.forEach((transfer) => {
      const item = document.createElement("li");
      item.textContent = `${transfer.from} 向 ${transfer.to} 支付 ${currency(transfer.amount)}`;
      list.appendChild(item);
    });
  }

  function renderCategoryBars(summary) {
    const max = Math.max(...Object.values(summary.byCategory), 1);
    $("#categoryBars").innerHTML = State.CATEGORIES.map((category) => {
      const value = summary.byCategory[category] || 0;
      const width = Math.round((value / max) * 100);
      return `
        <div class="bar-row">
          <div class="expense-top">
            <strong>${escapeHtml(categoryNames[category])}</strong>
            <span>${escapeHtml(currency(value))}</span>
          </div>
          <div class="bar-track"><div class="bar-fill" style="width:${width}%"></div></div>
        </div>
      `;
    }).join("");
  }

  function renderChecklist() {
    const list = $("#checklistItems");
    list.innerHTML = "";
    trip.checklist.forEach((item) => {
      const row = document.createElement("div");
      row.className = "row";
      row.innerHTML = `
        <label class="check-row">
          <input type="checkbox" data-toggle-check="${escapeHtml(item.id)}"${item.done ? " checked" : ""}>
          <span>${escapeHtml(item.text)}</span>
        </label>
        <button class="danger" type="button" data-remove-check="${escapeHtml(item.id)}">删除</button>
      `;
      list.appendChild(row);
    });
  }

  function render() {
    trip = State.normalizeState(trip);
    renderSelects();
    renderTripForm();
    const summary = State.summarize(trip);
    renderStats(summary);
    renderMembers();
    renderParticipants();
    renderExpenses();
    renderBalances(summary);
    renderCategoryBars(summary);
    renderChecklist();
  }

  function wireForms() {
    $("#tripForm").addEventListener("input", (event) => {
      const form = event.currentTarget;
      trip.tripName = form.tripName.value;
      trip.baseCurrency = form.baseCurrency.value;
      trip.totalBudget = Number(form.totalBudget.value);
      trip.dailyBudget = Number(form.dailyBudget.value);
      trip.startDate = form.startDate.value;
      trip.days = Number(form.days.value);
      setSaved("保存中");
      persist();
    });

    $("#memberForm").addEventListener("submit", (event) => {
      event.preventDefault();
      const input = event.currentTarget.memberName;
      const member = State.makeMember(input.value);
      trip.members.push(member);
      trip.expenses.forEach((expense) => expense.participants.push(member.id));
      input.value = "";
      persist();
    });

    $("#expenseForm").addEventListener("submit", (event) => {
      event.preventDefault();
      const form = event.currentTarget;
      const participants = Array.from(form.querySelectorAll("input[name='participants']:checked")).map((input) => input.value);
      trip.expenses.push(State.makeExpense({
        title: form.title.value,
        date: form.date.value,
        category: form.category.value,
        amount: Number(form.amount.value),
        currency: form.currency.value,
        payerId: form.payerId.value,
        participants,
        note: form.note.value
      }, trip));
      form.reset();
      form.date.value = new Date().toISOString().slice(0, 10);
      persist();
    });

    $("#checklistForm").addEventListener("submit", (event) => {
      event.preventDefault();
      const input = event.currentTarget.checkText;
      const text = input.value.trim();
      if (text) {
        trip.checklist.push({ id: `c_${Date.now().toString(36)}`, text, done: false });
        input.value = "";
        persist();
      }
    });
  }

  function wireActions() {
    document.body.addEventListener("click", (event) => {
      const memberId = event.target.dataset.removeMember;
      const expenseId = event.target.dataset.removeExpense;
      const checkId = event.target.dataset.removeCheck;
      if (memberId && trip.members.length > 1) {
        trip.members = trip.members.filter((member) => member.id !== memberId);
        trip.expenses = trip.expenses
          .filter((expense) => expense.payerId !== memberId)
          .map((expense) => ({
            ...expense,
            participants: expense.participants.filter((id) => id !== memberId)
          }));
        persist();
      }
      if (expenseId) {
        trip.expenses = trip.expenses.filter((expense) => expense.id !== expenseId);
        persist();
      }
      if (checkId) {
        trip.checklist = trip.checklist.filter((item) => item.id !== checkId);
        persist();
      }
    });

    document.body.addEventListener("change", (event) => {
      const checkId = event.target.dataset.toggleCheck;
      if (checkId) {
        const item = trip.checklist.find((entry) => entry.id === checkId);
        if (item) {
          item.done = event.target.checked;
          persist();
        }
      }
    });

    $("#exportBtn").addEventListener("click", () => {
      const blob = new Blob([State.exportTrip(trip)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${trip.tripName || "trip-cost-splitter"}.json`;
      link.click();
      URL.revokeObjectURL(url);
    });

    $("#importFile").addEventListener("change", async (event) => {
      const file = event.target.files[0];
      if (!file) return;
      try {
        trip = State.importTrip(await file.text());
        persist();
      } catch (error) {
        alert(error.message);
      } finally {
        event.target.value = "";
      }
    });

    $("#printBtn").addEventListener("click", () => window.print());
  }

  function registerServiceWorker() {
    if ("serviceWorker" in navigator) {
      window.addEventListener("load", () => {
        navigator.serviceWorker.register("sw.js").catch(() => {
          setSaved("离线缓存未启用");
        });
      });
    }
  }

  function init() {
    render();
    $("#expenseForm input[name='date']").value = new Date().toISOString().slice(0, 10);
    wireForms();
    wireActions();
    registerServiceWorker();
  }

  init();
})();
