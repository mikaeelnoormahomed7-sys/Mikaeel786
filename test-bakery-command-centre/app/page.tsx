"use client";

import {
  ArrowUpRight,
  Banknote,
  Bell,
  BookOpen,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronRight,
  CircleDollarSign,
  Clock3,
  Download,
  Flame,
  LayoutDashboard,
  Menu as MenuIcon,
  MessageCircleMore,
  MoreHorizontal,
  PackageCheck,
  Plus,
  ReceiptText,
  Search,
  Settings,
  ShoppingBag,
  Sparkles,
  TrendingUp,
  Users,
  WalletCards,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";

type View =
  | "Overview"
  | "Orders"
  | "Production"
  | "Calendar"
  | "Menu"
  | "Customers"
  | "Finance"
  | "WhatsApp"
  | "Settings";

type OrderStatus = "New" | "Accepted" | "In production" | "Ready" | "Collected";

type Order = {
  id: string;
  customer: string;
  initials: string;
  phone: string;
  items: string;
  collection: string;
  time: string;
  total: number;
  paid: number;
  status: OrderStatus;
  channel: "WhatsApp" | "Counter" | "Online";
};

type Product = {
  id: number;
  name: string;
  category: string;
  price: number;
  cost: number;
  stock: number;
  active: boolean;
  initials: string;
};

type Expense = {
  id: number;
  date: string;
  supplier: string;
  category: string;
  amount: number;
};

type Financials = { sales: number; cogs: number; operatingExpenses: number; profit: number };

const initialOrders: Order[] = [
  { id: "TTB-1048", customer: "Aaliyah Khan", initials: "AK", phone: "082 448 9130", items: "2× Baklava Croissant, 1× Opera Cake", collection: "Today", time: "10:30", total: 218, paid: 218, status: "Ready", channel: "WhatsApp" },
  { id: "TTB-1049", customer: "Sarah Moola", initials: "SM", phone: "074 303 1186", items: "1× Chocolate Bounty Cake", collection: "Today", time: "11:00", total: 680, paid: 340, status: "In production", channel: "Online" },
  { id: "TTB-1050", customer: "Yusuf Ismail", initials: "YI", phone: "083 711 4092", items: "3× Classic Country Loaf", collection: "Today", time: "12:30", total: 255, paid: 255, status: "Accepted", channel: "WhatsApp" },
  { id: "TTB-1051", customer: "Nadia Essop", initials: "NE", phone: "079 222 7530", items: "1× Pistachio Knafeh Cheesecake", collection: "Today", time: "14:00", total: 850, paid: 0, status: "New", channel: "WhatsApp" },
  { id: "TTB-1052", customer: "Imraan Patel", initials: "IP", phone: "082 607 2241", items: "4× Banoffee Croissant, 2× Kouign Amann", collection: "Tomorrow", time: "09:30", total: 388, paid: 388, status: "Accepted", channel: "Counter" },
];

const initialProducts: Product[] = [
  { id: 1, name: "Baklava Croissant", category: "Viennoiserie", price: 65, cost: 24, stock: 18, active: true, initials: "BC" },
  { id: 2, name: "Banoffee Croissant", category: "Viennoiserie", price: 68, cost: 26, stock: 12, active: true, initials: "BA" },
  { id: 3, name: "Kouign Amann", category: "Viennoiserie", price: 58, cost: 19, stock: 9, active: true, initials: "KA" },
  { id: 4, name: "Classic Country Loaf", category: "Breads", price: 85, cost: 31, stock: 14, active: true, initials: "CL" },
  { id: 5, name: "Olive & Rosemary", category: "Breads", price: 90, cost: 36, stock: 8, active: true, initials: "OR" },
  { id: 6, name: "Traditional Baguette", category: "Breads", price: 75, cost: 22, stock: 16, active: true, initials: "TB" },
  { id: 7, name: "Chocolate Bounty Cake", category: "Cakes & tarts", price: 85, cost: 34, stock: 6, active: true, initials: "CB" },
  { id: 8, name: "Lemon Meringue Tart", category: "Cakes & tarts", price: 75, cost: 29, stock: 7, active: true, initials: "LM" },
  { id: 9, name: "Opera Cake", category: "Cakes & tarts", price: 88, cost: 39, stock: 4, active: true, initials: "OC" },
  { id: 10, name: "Flat White", category: "Café & drinks", price: 42, cost: 12, stock: 40, active: true, initials: "FW" },
  { id: 11, name: "Signature Soft Serve", category: "Café & drinks", price: 55, cost: 17, stock: 25, active: true, initials: "SS" },
  { id: 12, name: "Pistachio Rose Waffles", category: "Weekend specials", price: 95, cost: 38, stock: 0, active: false, initials: "PW" },
  { id: 13, name: "Sourdough Pizza", category: "Weekend specials", price: 120, cost: 46, stock: 10, active: true, initials: "SP" },
  { id: 14, name: "Croissant Breakfast Sandwich", category: "Savoury", price: 98, cost: 39, stock: 11, active: true, initials: "CS" },
];

const initialExpenses: Expense[] = [
  { id: 1, date: "10 Aug 2026", supplier: "Bidfood SA", category: "Ingredients", amount: 4280 },
  { id: 2, date: "09 Aug 2026", supplier: "City of Johannesburg", category: "Utilities", amount: 1840 },
  { id: 3, date: "08 Aug 2026", supplier: "West Pack", category: "Packaging", amount: 965 },
  { id: 4, date: "06 Aug 2026", supplier: "Henlo Coffee", category: "Ingredients", amount: 2380 },
];

const navGroups: { label: string; items: { name: View; icon: typeof LayoutDashboard; badge?: string }[] }[] = [
  { label: "WORKSPACE", items: [
    { name: "Overview", icon: LayoutDashboard },
    { name: "Orders", icon: ShoppingBag, badge: "4" },
    { name: "Production", icon: Flame, badge: "12" },
    { name: "Calendar", icon: CalendarDays },
  ]},
  { label: "BUSINESS", items: [
    { name: "Menu", icon: BookOpen },
    { name: "Customers", icon: Users },
    { name: "Finance", icon: WalletCards },
    { name: "WhatsApp", icon: MessageCircleMore },
  ]},
];

const money = (value: number) => new Intl.NumberFormat("en-ZA", { style: "currency", currency: "ZAR", maximumFractionDigits: 0 }).format(value);

function StatusPill({ status }: { status: OrderStatus }) {
  return <span className={`status status-${status.toLowerCase().replaceAll(" ", "-")}`}><span />{status}</span>;
}

function Metric({ icon: Icon, label, value, change, tone }: { icon: typeof TrendingUp; label: string; value: string; change: string; tone: string }) {
  return (
    <article className="metric-card">
      <div className={`metric-icon ${tone}`}><Icon size={18} /></div>
      <div className="metric-label">{label}</div>
      <div className="metric-value">{value}</div>
      <div className={`metric-change ${change.startsWith("+") ? "positive" : "neutral"}`}>
        {change.startsWith("+") && <ArrowUpRight size={13} />} {change}
      </div>
    </article>
  );
}

export default function Home() {
  const [view, setView] = useState<View>("Overview");
  const [orders, setOrders] = useState(initialOrders);
  const [products, setProducts] = useState(initialProducts);
  const [expenses, setExpenses] = useState(initialExpenses);
  const [financials, setFinancials] = useState<Financials>({ sales: 42680, cogs: 14938, operatingExpenses: 9465, profit: 18277 });
  const [query, setQuery] = useState("");
  const [orderModal, setOrderModal] = useState(false);
  const [expenseModal, setExpenseModal] = useState(false);
  const [invoice, setInvoice] = useState<Order | null>(null);
  const [toast, setToast] = useState("");
  const [mobileNav, setMobileNav] = useState(false);

  const applySnapshot = (data: { orders: Order[]; products: Product[]; expenses: Expense[]; financials: Financials }) => {
    setOrders(data.orders); setProducts(data.products); setExpenses(data.expenses); setFinancials(data.financials);
  };

  useEffect(() => {
    fetch("/api/data").then(async (response) => {
      if (!response.ok) throw new Error("Unable to load saved records");
      applySnapshot(await response.json());
    }).catch(() => { /* The designed seed data remains visible during local fallback. */ });
  }, []);

  const saveAction = async (action: string, payload: Record<string, unknown>) => {
    const response = await fetch("/api/data", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action, ...payload }) });
    if (!response.ok) throw new Error("The change could not be saved");
    const data = await response.json() as { orders: Order[]; products: Product[]; expenses: Expense[]; financials: Financials };
    applySnapshot(data); return data;
  };

  const showToast = (message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(""), 2600);
  };

  const updateStatus = async (id: string, status: OrderStatus) => {
    const previous = orders;
    setOrders((all) => all.map((order) => order.id === id ? { ...order, status } : order));
    try { await saveAction("update_status", { id, status }); showToast(`${id} moved to ${status.toLowerCase()}`); }
    catch { setOrders(previous); showToast("Could not save that status change"); }
  };

  const filteredOrders = orders.filter((order) => `${order.id} ${order.customer} ${order.items}`.toLowerCase().includes(query.toLowerCase()));

  const createOrder = async (form: FormData) => {
    const customer = String(form.get("customer") || "Walk-in customer");
    const total = Number(form.get("total") || 0);
    const id = `TTB-${1053 + orders.length - initialOrders.length}`;
    const draft: Order = {
      id,
      customer,
      initials: customer.split(" ").map((part) => part[0]).join("").slice(0, 2).toUpperCase(),
      phone: String(form.get("phone") || "—"),
      items: String(form.get("items") || "Custom order"),
      collection: String(form.get("collection") || "Today"),
      time: String(form.get("time") || "12:00"),
      total,
      paid: Number(form.get("deposit") || 0),
      status: "New",
      channel: "Counter",
    };
    setOrders((all) => [draft, ...all]);
    setOrderModal(false);
    try { await saveAction("create_order", { customer, phone: draft.phone, items: draft.items, collection: draft.collection, time: draft.time, total, paid: draft.paid }); showToast("New order saved successfully"); }
    catch { showToast("Order is visible but could not be saved"); }
  };

  const addExpense = async (form: FormData) => {
    const draft = {
      id: Date.now(),
      date: "10 Aug 2026",
      supplier: String(form.get("supplier") || "Supplier"),
      category: String(form.get("category") || "Other"),
      amount: Number(form.get("amount") || 0),
    };
    setExpenses((all) => [draft, ...all]);
    setExpenseModal(false);
    try { await saveAction("add_expense", { supplier: draft.supplier, category: draft.category, amount: draft.amount }); showToast("Expense posted to cashbook and ledger"); }
    catch { showToast("Expense is visible but could not be saved"); }
  };

  const exportCsv = () => {
    const rows = ["Order,Customer,Collection,Total,Paid,Status", ...orders.map((o) => [o.id, o.customer, `${o.collection} ${o.time}`, o.total, o.paid, o.status].join(","))];
    const blob = new Blob([rows.join("\n")], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "test-bakery-orders.csv";
    link.click();
    URL.revokeObjectURL(url);
    showToast("Orders exported");
  };

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileNav ? "sidebar-open" : ""}`}>
        <button className="mobile-close" onClick={() => setMobileNav(false)} aria-label="Close navigation"><X /></button>
        <div className="brand">
          <div className="brand-mark"><span>t</span></div>
          <div><strong>the test bakery</strong><small>before Pablo & Pistachio</small></div>
        </div>
        <div className="venue"><span className="live-dot" /> MILPARK · JOHANNESBURG</div>
        <nav>
          {navGroups.map((group) => (
            <div className="nav-group" key={group.label}>
              <p>{group.label}</p>
              {group.items.map(({ name, icon: Icon, badge }) => (
                <button key={name} className={view === name ? "active" : ""} onClick={() => { setView(name); setMobileNav(false); }}>
                  <Icon size={18} strokeWidth={1.8} /><span>{name}</span>{badge && <em>{badge}</em>}
                </button>
              ))}
            </div>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <button className={view === "Settings" ? "active" : ""} onClick={() => setView("Settings")}><Settings size={18} /> Settings</button>
          <div className="profile"><div className="avatar">SL</div><div><strong>Sadika Lavangee</strong><span>Owner · Full access</span></div><ChevronRight size={16} /></div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <button className="mobile-menu" onClick={() => setMobileNav(true)} aria-label="Open navigation"><MenuIcon /></button>
          <div className="global-search"><Search size={17} /><input aria-label="Search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search orders, customers or products..." /><kbd>⌘ K</kbd></div>
          <div className="top-actions">
            <span className="service-open"><i /> Orders open</span>
            <button className="icon-button" aria-label="Notifications"><Bell size={18} /><b>3</b></button>
            <button className="primary-button" onClick={() => setOrderModal(true)}><Plus size={17} /> New order</button>
          </div>
        </header>

        <div className="page-wrap">
          {view === "Overview" && <Overview orders={orders} products={products} setView={setView} updateStatus={updateStatus} setInvoice={setInvoice} />}
          {view === "Orders" && <OrdersView orders={filteredOrders} updateStatus={updateStatus} setInvoice={setInvoice} exportCsv={exportCsv} />}
          {view === "Production" && <ProductionView orders={orders} updateStatus={updateStatus} products={products} />}
          {view === "Calendar" && <CalendarView orders={orders} />}
          {view === "Menu" && <MenuView products={products} setProducts={setProducts} notify={showToast} saveAction={saveAction} />}
          {view === "Customers" && <CustomersView orders={orders} />}
          {view === "Finance" && <FinanceView orders={orders} expenses={expenses} financials={financials} onAddExpense={() => setExpenseModal(true)} />}
          {view === "WhatsApp" && <WhatsAppView />}
          {view === "Settings" && <SettingsView notify={showToast} />}
        </div>
      </main>

      {orderModal && <Modal title="Create order" subtitle="Capture a counter, phone or manual order." onClose={() => setOrderModal(false)}>
        <form action={createOrder} className="form-grid">
          <label>Customer name<input name="customer" required placeholder="Full name" /></label>
          <label>Mobile number<input name="phone" placeholder="082 000 0000" /></label>
          <label className="full">Order items<textarea name="items" required placeholder="e.g. 2× Baklava Croissant" /></label>
          <label>Collection day<select name="collection"><option>Today</option><option>Tomorrow</option><option>Friday</option><option>Saturday</option><option>Sunday</option></select></label>
          <label>Collection time<input name="time" type="time" defaultValue="12:00" /></label>
          <label>Order total (R)<input name="total" type="number" required min="0" /></label>
          <label>Deposit received (R)<input name="deposit" type="number" min="0" defaultValue="0" /></label>
          <button className="primary-button full submit" type="submit"><Check size={17} /> Create order</button>
        </form>
      </Modal>}

      {expenseModal && <Modal title="Record expense" subtitle="Post a business expense to the cashbook." onClose={() => setExpenseModal(false)}>
        <form action={addExpense} className="form-grid">
          <label className="full">Supplier<input name="supplier" required placeholder="Supplier or payee" /></label>
          <label>Category<select name="category"><option>Ingredients</option><option>Packaging</option><option>Utilities</option><option>Payroll</option><option>Rent</option><option>Marketing</option><option>Other</option></select></label>
          <label>Amount (R)<input name="amount" required type="number" min="0" /></label>
          <button className="primary-button full submit" type="submit"><ReceiptText size={17} /> Post expense</button>
        </form>
      </Modal>}

      {invoice && <InvoiceModal order={invoice} onClose={() => setInvoice(null)} notify={showToast} />}
      {toast && <div className="toast"><Check size={16} /> {toast}</div>}
      {mobileNav && <button className="scrim" onClick={() => setMobileNav(false)} aria-label="Close navigation overlay" />}
    </div>
  );
}

function PageHeading({ eyebrow, title, description, action }: { eyebrow: string; title: string; description: string; action?: React.ReactNode }) {
  return <div className="page-heading"><div><p>{eyebrow}</p><h1>{title}</h1><span>{description}</span></div>{action && <div className="heading-action">{action}</div>}</div>;
}

function Overview({ orders, products, setView, updateStatus, setInvoice }: { orders: Order[]; products: Product[]; setView: (view: View) => void; updateStatus: (id: string, status: OrderStatus) => void; setInvoice: (order: Order) => void }) {
  return <>
    <PageHeading eyebrow="MONDAY, 10 AUGUST" title="Good morning, Sadika." description="Here’s how the bakery is moving today." action={<div className="week-select"><CalendarDays size={16} /> This week <ChevronDown size={15} /></div>} />
    <section className="metrics-grid">
      <Metric icon={CircleDollarSign} label="Today’s revenue" value="R 8,460" change="+18.4% vs last Monday" tone="green" />
      <Metric icon={ShoppingBag} label="Orders today" value="24" change="+4 from last Monday" tone="cream" />
      <Metric icon={Banknote} label="Outstanding" value="R 2,190" change="6 payments pending" tone="amber" />
      <Metric icon={PackageCheck} label="Ready to collect" value="7" change="Next collection 10:30" tone="blush" />
    </section>
    <section className="overview-grid">
      <div className="panel revenue-panel">
        <div className="panel-head"><div><p>REVENUE</p><h2>This week</h2></div><span className="trend"><ArrowUpRight size={14} /> 14.2%</span></div>
        <div className="revenue-total">R 42,680 <span>gross sales</span></div>
        <div className="chart-wrap">
          <div className="y-labels"><span>R10k</span><span>R7.5k</span><span>R5k</span><span>R2.5k</span><span>R0</span></div>
          <div className="bar-chart">{[{d:"Mon",v:58},{d:"Tue",v:42},{d:"Wed",v:70},{d:"Thu",v:52},{d:"Fri",v:88},{d:"Sat",v:100},{d:"Sun",v:76}].map((bar) => <div className="bar-col" key={bar.d}><div className={`bar ${bar.d === "Sat" ? "peak" : ""}`} style={{height:`${bar.v}%`}}><span>{bar.d === "Sat" ? "R9,840" : ""}</span></div><small>{bar.d}</small></div>)}</div>
        </div>
      </div>
      <div className="panel pulse-panel">
        <div className="panel-head"><div><p>LIVE OPERATIONS</p><h2>Today’s pulse</h2></div><span className="live-label"><i /> Live</span></div>
        <div className="pulse-row"><div className="pulse-icon pistachio"><Flame /></div><div><strong>12</strong><span>items in production</span></div><button onClick={() => setView("Production")}>View board <ChevronRight /></button></div>
        <div className="pulse-row"><div className="pulse-icon gold"><Clock3 /></div><div><strong>5</strong><span>collections next 2 hrs</span></div><button onClick={() => setView("Calendar")}>Open schedule <ChevronRight /></button></div>
        <div className="pulse-row"><div className="pulse-icon rose"><MessageCircleMore /></div><div><strong>3</strong><span>WhatsApp chats need you</span></div><button onClick={() => setView("WhatsApp")}>Open chats <ChevronRight /></button></div>
      </div>
    </section>
    <section className="panel order-panel">
      <div className="panel-head"><div><p>ORDER DESK</p><h2>Next collections</h2></div><button className="text-button" onClick={() => setView("Orders")}>View all orders <ChevronRight size={15} /></button></div>
      <OrderTable orders={orders.slice(0, 4)} updateStatus={updateStatus} setInvoice={setInvoice} compact />
    </section>
    <section className="bottom-grid">
      <div className="panel bestsellers"><div className="panel-head"><div><p>MENU SIGNALS</p><h2>Weekend bestsellers</h2></div><button className="icon-button"><MoreHorizontal /></button></div>
        {products.slice(0,4).map((product, index) => <div className="best-row" key={product.id}><b>0{index+1}</b><div className="product-monogram">{product.initials}</div><div><strong>{product.name}</strong><span>{18-index*3} sold · {money(product.price)}</span></div><div className="mini-track"><i style={{width:`${95-index*14}%`}} /></div></div>)}
      </div>
      <div className="panel capacity"><div className="panel-head"><div><p>PRODUCTION CAPACITY</p><h2>This weekend</h2></div><span className="capacity-ok">On track</span></div>
        <div className="capacity-date"><strong>FRI<span>14</span></strong><div><b>68%</b><span>42 of 62 slots</span></div><i><em style={{width:"68%"}} /></i></div>
        <div className="capacity-date"><strong>SAT<span>15</span></strong><div><b>92%</b><span>58 of 63 slots</span></div><i><em className="warn" style={{width:"92%"}} /></i></div>
        <div className="capacity-date"><strong>SUN<span>16</span></strong><div><b>54%</b><span>34 of 63 slots</span></div><i><em style={{width:"54%"}} /></i></div>
      </div>
    </section>
  </>;
}

function OrderTable({ orders, updateStatus, setInvoice, compact = false }: { orders: Order[]; updateStatus: (id: string, status: OrderStatus) => void; setInvoice: (order: Order) => void; compact?: boolean }) {
  const next: Record<OrderStatus, OrderStatus> = { New: "Accepted", Accepted: "In production", "In production": "Ready", Ready: "Collected", Collected: "Collected" };
  return <div className="table-scroll"><table><thead><tr><th>Order</th><th>Customer</th><th>Collection</th><th>Total</th><th>Payment</th><th>Status</th><th /></tr></thead><tbody>{orders.map((order) => <tr key={order.id}>
    <td><strong>{order.id}</strong><span>{order.items}</span></td>
    <td><div className="customer-cell"><div className="tiny-avatar">{order.initials}</div><div><strong>{order.customer}</strong><span>{order.channel}</span></div></div></td>
    <td><strong>{order.collection}</strong><span>{order.time}</span></td>
    <td><strong>{money(order.total)}</strong></td>
    <td><span className={`payment ${order.paid === order.total ? "paid" : order.paid > 0 ? "partial" : "unpaid"}`}>{order.paid === order.total ? "Paid" : order.paid > 0 ? `${money(order.total-order.paid)} due` : "Unpaid"}</span></td>
    <td><StatusPill status={order.status} /></td>
    <td><div className="row-actions"><button title="Open invoice" onClick={() => setInvoice(order)}><ReceiptText size={16} /></button>{order.status !== "Collected" && <button className="advance" title={`Move to ${next[order.status]}`} onClick={() => updateStatus(order.id, next[order.status])}><ChevronRight size={16} /></button>}</div></td>
  </tr>)}</tbody></table>{orders.length === 0 && <div className="empty-state"><Search /><strong>No matching orders</strong><span>Try a different search.</span></div>}{compact && <div className="mobile-order-cards">{orders.map((o) => <div key={o.id}><strong>{o.id} · {o.customer}</strong><span>{o.time} · {money(o.total)}</span><StatusPill status={o.status} /></div>)}</div>}</div>;
}

function OrdersView({ orders, updateStatus, setInvoice, exportCsv }: { orders: Order[]; updateStatus: (id: string, status: OrderStatus) => void; setInvoice: (order: Order) => void; exportCsv: () => void }) {
  const [filter, setFilter] = useState("All");
  const visible = filter === "All" ? orders : orders.filter((o) => o.status === filter);
  return <><PageHeading eyebrow="ORDER MANAGEMENT" title="Every order, under control." description="Track enquiries from acceptance through production and collection." action={<button className="secondary-button" onClick={exportCsv}><Download size={16} /> Export CSV</button>} />
    <div className="filter-tabs">{["All","New","Accepted","In production","Ready","Collected"].map((item) => <button className={filter===item?"active":""} key={item} onClick={() => setFilter(item)}>{item}<span>{item === "All" ? orders.length : orders.filter((o) => o.status === item).length}</span></button>)}</div>
    <section className="panel full-table"><OrderTable orders={visible} updateStatus={updateStatus} setInvoice={setInvoice} /></section>
  </>;
}

function ProductionView({ orders, updateStatus, products }: { orders: Order[]; updateStatus: (id: string, status: OrderStatus) => void; products: Product[] }) {
  const columns: OrderStatus[] = ["Accepted", "In production", "Ready"];
  return <><PageHeading eyebrow="KITCHEN COMMAND" title="Production board" description="Move work through the kitchen and keep collection promises visible." action={<div className="capacity-chip"><Flame size={16} /> 68% capacity today</div>} />
    <div className="production-summary"><span><b>46</b> total items</span><span><b>12</b> in progress</span><span><b>7</b> ready</span><span className="warning"><b>2</b> due within 60 min</span></div>
    <div className="kanban">{columns.map((column) => <section className="kanban-column" key={column}><div className="kanban-head"><StatusPill status={column} /><strong>{orders.filter((o)=>o.status===column).length}</strong></div>{orders.filter((o)=>o.status===column).map((order) => <article className="production-card" key={order.id}><div><small>{order.id}</small><span>{order.time}</span></div><h3>{order.items}</h3><p>{order.customer}</p><div className="production-tags"><span>Collection</span><b>{order.collection} · {order.time}</b></div>{column !== "Ready" && <button onClick={() => updateStatus(order.id, column === "Accepted" ? "In production" : "Ready")}><Check size={15} /> {column === "Accepted" ? "Start production" : "Mark ready"}</button>}</article>)}<button className="column-add"><Plus size={15} /> Add kitchen note</button></section>)}</div>
    <section className="panel prep-list"><div className="panel-head"><div><p>PREP FORECAST</p><h2>Ingredients to prepare</h2></div><span>Based on confirmed orders</span></div><div className="prep-grid">{products.slice(0,6).map((p,i)=><div key={p.id}><div className="product-monogram">{p.initials}</div><span>{p.name}</span><strong>{[18,14,11,9,8,6][i]} units</strong></div>)}</div></section>
  </>;
}

function CalendarView({ orders }: { orders: Order[] }) {
  const days = ["MON 10","TUE 11","WED 12","THU 13","FRI 14","SAT 15","SUN 16"];
  return <><PageHeading eyebrow="COLLECTION SCHEDULE" title="The week at a glance." description="Balance collection traffic against production capacity." action={<button className="secondary-button"><ChevronDown size={16} /> Week view</button>} />
    <section className="panel calendar-panel"><div className="calendar-toolbar"><button>‹</button><strong>10–16 August 2026</strong><button>›</button><span>Johannesburg · SAST</span></div><div className="week-grid">{days.map((day,i)=><div className={`day-column ${i===0?"today":""}`} key={day}><div><span>{day.split(" ")[0]}</span><strong>{day.split(" ")[1]}</strong></div>{i===0 && orders.slice(0,4).map((o,index)=><article style={{marginTop:index===0?"36px":"10px"}} key={o.id}><small>{o.time}</small><b>{o.customer}</b><span>{o.items.split(",")[0]}</span></article>)}{i===4 && <><article className="future" style={{marginTop:"70px"}}><small>09:00</small><b>Weekend batch</b><span>42 pre-orders</span></article><article className="future"><small>14:00</small><b>Celebration cakes</b><span>6 collections</span></article></>}{i===5&&<article className="busy" style={{marginTop:"34px"}}><small>08:30–16:30</small><b>92% booked</b><span>58 order slots</span></article>}</div>)}</div></section>
  </>;
}

function MenuView({ products, setProducts, notify, saveAction }: { products: Product[]; setProducts: React.Dispatch<React.SetStateAction<Product[]>>; notify: (message: string) => void; saveAction: (action:string, payload:Record<string,unknown>)=>Promise<unknown> }) {
  const [category, setCategory] = useState("All");
  const categories = ["All", ...Array.from(new Set(products.map((p)=>p.category)))];
  const visible = category === "All" ? products : products.filter((p)=>p.category===category);
  const toggle = async (id:number) => { const product=products.find(p=>p.id===id); if(!product)return; setProducts((all)=>all.map((p)=>p.id===id?{...p,active:!p.active}:p)); try{await saveAction("toggle_product",{id,active:!product.active});notify("Menu availability saved");}catch{setProducts((all)=>all.map((p)=>p.id===id?{...p,active:product.active}:p));notify("Could not save availability");} };
  return <><PageHeading eyebrow="MENU & AVAILABILITY" title="Curate the weekend collection." description="Public menu items sourced from The Test Bakery’s published range. Prices remain fully editable." action={<button className="primary-button"><Plus size={16} /> Add product</button>} />
    <div className="menu-toolbar"><div className="category-select"><span>Category</span><select value={category} onChange={(e)=>setCategory(e.target.value)}>{categories.map(c=><option key={c}>{c}</option>)}</select></div><div className="menu-stat"><i className="available" /> {products.filter(p=>p.active).length} available</div><div className="menu-stat"><i className="soldout" /> {products.filter(p=>!p.active).length} sold out</div></div>
    <section className="product-grid">{visible.map((p)=><article className={`product-card ${!p.active?"inactive":""}`} key={p.id}><div className="product-card-top"><div className="large-monogram">{p.initials}</div><button className={`toggle ${p.active?"on":""}`} aria-label={`Toggle ${p.name}`} onClick={()=>toggle(p.id)}><i /></button></div><span className="product-category">{p.category}</span><h3>{p.name}</h3><div className="product-price"><strong>{money(p.price)}</strong><span>Cost {money(p.cost)} · {Math.round((p.price-p.cost)/p.price*100)}% margin</span></div><div className="stock-line"><span>{p.active?`${p.stock} available today`:"Sold out"}</span><button onClick={()=>notify(`${p.name} edit panel ready`)}>Edit</button></div></article>)}</section>
  </>;
}

function CustomersView({ orders }: { orders: Order[] }) {
  const totalSpend = orders.reduce((sum,o)=>sum+o.total,0);
  return <><PageHeading eyebrow="CUSTOMER BOOK" title="Know who comes back." description="Order history, lifetime value and contact details in one place." action={<button className="secondary-button"><Download size={16} /> Export customers</button>} />
    <section className="customer-metrics"><Metric icon={Users} label="Active customers" value="1,248" change="+86 this month" tone="green"/><Metric icon={TrendingUp} label="Repeat order rate" value="38%" change="+6.2% this quarter" tone="cream"/><Metric icon={Sparkles} label="VIP customers" value="42" change="Top 10% by spend" tone="amber"/></section>
    <section className="panel customer-list"><div className="panel-head"><div><p>RECENT CUSTOMERS</p><h2>Customer records</h2></div><div className="global-search small"><Search size={16}/><input placeholder="Search customers" /></div></div>{orders.map((o,i)=><div className="customer-row" key={o.id}><div className="avatar large">{o.initials}</div><div><strong>{o.customer}</strong><span>{o.phone}</span></div><div><span>Last order</span><strong>{o.collection}</strong></div><div><span>Orders</span><strong>{[8,4,12,2,6][i]||3}</strong></div><div><span>Lifetime value</span><strong>{money(o.total*([8,4,12,2,6][i]||3))}</strong></div><button><ChevronRight/></button></div>)}<footer>Current visible order value: <strong>{money(totalSpend)}</strong></footer></section>
  </>;
}

function FinanceView({ orders, expenses, financials, onAddExpense }: { orders: Order[]; expenses: Expense[]; financials: Financials; onAddExpense: () => void }) {
  const sales = financials.sales;
  const expenseTotal = financials.operatingExpenses;
  const cogs = financials.cogs;
  const profit = financials.profit;
  const outstanding = orders.reduce((sum,o)=>sum+(o.total-o.paid),0);
  return <><PageHeading eyebrow="FINANCE & ACCOUNTING" title="Your numbers, baked in." description="A live sales ledger, cashbook and management profit view—ready for month-end export." action={<div className="finance-actions"><button className="secondary-button" onClick={()=>downloadFinance(expenses)}><Download size={16}/> Export ledger</button><button className="primary-button" onClick={onAddExpense}><Plus size={16}/> Add expense</button></div>} />
    <div className="accounting-strip"><div><span>Accounting period</span><strong>August 2026</strong></div><div><span>VAT status</span><strong>Not VAT registered</strong></div><div><span>Books status</span><strong className="reconciled"><Check size={14}/> Up to date</strong></div><button><Settings size={15}/> Accounting settings</button></div>
    <section className="finance-metrics"><Metric icon={CircleDollarSign} label="Gross sales" value={money(sales)} change="+14.2% vs July" tone="green"/><Metric icon={ReceiptText} label="Operating expenses" value={money(expenseTotal)} change={`${expenses.length} transactions`} tone="blush"/><Metric icon={Banknote} label="Outstanding debtors" value={money(outstanding)} change={`${orders.filter(o=>o.paid<o.total).length} open balances`} tone="amber"/><Metric icon={TrendingUp} label="Net profit" value={money(profit)} change={`${sales ? Math.round(profit/sales*100) : 0}% margin`} tone="cream"/></section>
    <section className="finance-grid">
      <div className="panel pnl"><div className="panel-head"><div><p>MANAGEMENT ACCOUNTS</p><h2>Profit & loss</h2></div><span>Month to date</span></div><div className="pnl-line"><span>Sales revenue</span><strong>{money(sales)}</strong></div><div className="pnl-line negative"><span>Cost of ingredients & production</span><strong>({money(cogs)})</strong></div><div className="pnl-line subtotal"><span>Gross profit</span><strong>{money(sales-cogs)}</strong></div><div className="pnl-line negative"><span>Operating expenses</span><strong>({money(expenseTotal)})</strong></div><div className="pnl-line total"><span>Net operating profit</span><strong>{money(profit)}</strong></div><div className="margin-meter"><span><i style={{width:`${Math.max(0,profit/sales*100)}%`}} /></span><p><b>{Math.round(profit/sales*100)}%</b> net margin <em>Target: 30%</em></p></div></div>
      <div className="panel allocation"><div className="panel-head"><div><p>SALES MIX</p><h2>Revenue by channel</h2></div></div><div className="donut"><div><strong>R42.7k</strong><span>Total sales</span></div></div><div className="legend"><span><i/> WhatsApp <b>48%</b></span><span><i/> Counter <b>31%</b></span><span><i/> Online <b>21%</b></span></div><div className="channel-note"><ArrowUpRight/> WhatsApp orders grew 22% this month</div></div>
    </section>
    <section className="panel cashbook"><div className="panel-head"><div><p>CASHBOOK</p><h2>Recent expenses</h2></div><button className="text-button">View all <ChevronRight size={15}/></button></div><div className="expense-table">{expenses.map(e=><div key={e.id}><div className="expense-icon"><ReceiptText/></div><div><strong>{e.supplier}</strong><span>{e.date}</span></div><span className="expense-category">{e.category}</span><strong>-{money(e.amount)}</strong><button><MoreHorizontal/></button></div>)}</div></section>
    <section className="accounting-callout"><div className="callout-icon"><Banknote/></div><div><strong>Accounting integration centre</strong><span>The ledger automatically captures accepted sales, deposits, outstanding balances and expenses. Export clean CSV journals for Xero, Sage or your accountant.</span></div><button>Configure exports <ChevronRight/></button></section>
  </>;
}

function downloadFinance(expenses: Expense[]) {
  const rows=["Date,Supplier,Category,Debit,Credit",...expenses.map(e=>`${e.date},${e.supplier},${e.category},${e.amount},0`)];
  const blob=new Blob([rows.join("\n")],{type:"text/csv"}); const url=URL.createObjectURL(blob); const a=document.createElement("a"); a.href=url;a.download="test-bakery-general-ledger.csv";a.click();URL.revokeObjectURL(url);
}

function WhatsAppView() {
  const chats=[{n:"Nadia Essop",m:"I’ve uploaded the proof of payment",t:"2m",unread:2},{n:"Farzana Arbee",m:"Can I move my collection to 15:00?",t:"8m",unread:1},{n:"Yusuf Ismail",m:"Thank you, see you at 12:30",t:"24m",unread:0},{n:"Tahir Khan",m:"What is available this Saturday?",t:"41m",unread:0}];
  const [selected,setSelected]=useState(0); const [sent,setSent]=useState<string[]>([]); const [draft,setDraft]=useState("");
  const send=()=>{if(!draft.trim())return;setSent(s=>[...s,draft]);setDraft("");};
  return <><PageHeading eyebrow="WHATSAPP DESK" title="Human when it matters." description="Monitor automated orders and take over any conversation instantly." action={<span className="bot-status"><i/> Ordering assistant online</span>}/><section className="chat-shell"><div className="chat-list"><div className="chat-search"><Search/><input placeholder="Search conversations"/></div>{chats.map((c,i)=><button className={selected===i?"active":""} onClick={()=>setSelected(i)} key={c.n}><div className="avatar">{c.n.split(" ").map(x=>x[0]).join("")}</div><div><strong>{c.n}</strong><span>{c.m}</span></div><time>{c.t}</time>{c.unread>0&&<b>{c.unread}</b>}</button>)}</div><div className="conversation"><div className="chat-head"><div className="avatar">{chats[selected].n.split(" ").map(x=>x[0]).join("")}</div><div><strong>{chats[selected].n}</strong><span><i/> WhatsApp · Bot paused</span></div><button>Customer record</button></div><div className="messages"><span className="date-chip">TODAY</span><div className="message bot">Salaam {chats[selected].n.split(" ")[0]} 👋 Welcome to The Test Bakery. How may we help with your order today?<small>09:42 · automated</small></div><div className="message customer">{chats[selected].m}<small>09:44</small></div><div className="order-summary-card"><span>ORDER DETECTED</span><strong>TTB-1051 · R850</strong><p>Pistachio Knafeh Cheesecake</p><button>Open order <ChevronRight/></button></div>{sent.map((m,i)=><div className="message bot human" key={i}>{m}<small>Now · Sadika</small></div>)}</div><div className="chat-compose"><button><Plus/></button><input value={draft} onChange={e=>setDraft(e.target.value)} onKeyDown={e=>{if(e.key==="Enter")send();}} placeholder="Type a reply as Sadika..."/><button className="send" onClick={send}>Send</button></div></div><aside className="chat-details"><p>CUSTOMER</p><div className="avatar jumbo">{chats[selected].n.split(" ").map(x=>x[0]).join("")}</div><h3>{chats[selected].n}</h3><span>Johannesburg</span><div><small>Lifetime spend</small><strong>R2,460</strong></div><div><small>Total orders</small><strong>4</strong></div><div><small>Last order</small><strong>18 Jul 2026</strong></div><button><Users/> Open full profile</button></aside></section></>;
}

function SettingsView({ notify }: { notify:(m:string)=>void }) {
  return <><PageHeading eyebrow="SYSTEM SETTINGS" title="Shape the way you work." description="Control order rules, business details, notifications and accounting preferences."/><section className="settings-grid"><div className="settings-nav"><button className="active">Business profile</button><button>Order rules</button><button>Payments</button><button>Accounting</button><button>Team & access</button><button>Notifications</button></div><form className="panel settings-form" onSubmit={(e)=>{e.preventDefault();notify("Business settings saved");}}><div className="panel-head"><div><p>BUSINESS PROFILE</p><h2>The Test Bakery</h2></div></div><div className="form-grid"><label className="full">Trading name<input defaultValue="The Test Bakery"/></label><label>Business phone<input defaultValue="+27 63 074 9781"/></label><label>Email<input defaultValue="orders@thetestbakery.co.za"/></label><label className="full">Address<input defaultValue="5 Quince Street, Milpark, Johannesburg"/></label><label>Default collection window<select defaultValue="30"><option value="15">15 minutes</option><option value="30">30 minutes</option><option value="60">60 minutes</option></select></label><label>Order deposit<select defaultValue="50"><option value="0">No deposit</option><option value="50">50%</option><option value="100">Full payment</option></select></label><label className="full switch-label"><span><strong>Accept WhatsApp orders</strong><small>Allow the ordering assistant to create new orders.</small></span><button type="button" className="toggle on"><i/></button></label><label className="full switch-label"><span><strong>Automatic invoices</strong><small>Generate an invoice after the bakery accepts an order.</small></span><button type="button" className="toggle on"><i/></button></label></div><button className="primary-button save" type="submit">Save changes</button></form></section></>;
}

function Modal({title,subtitle,onClose,children}:{title:string;subtitle:string;onClose:()=>void;children:React.ReactNode}) { return <div className="modal-layer"><button className="modal-scrim" aria-label="Close" onClick={onClose}/><section className="modal"><button className="modal-x" onClick={onClose}><X/></button><p>THE TEST BAKERY</p><h2>{title}</h2><span>{subtitle}</span>{children}</section></div>; }

function InvoiceModal({order,onClose,notify}:{order:Order;onClose:()=>void;notify:(m:string)=>void}) {return <div className="modal-layer"><button className="modal-scrim" aria-label="Close" onClick={onClose}/><section className="modal invoice-modal"><button className="modal-x" onClick={onClose}><X/></button><div className="invoice-brand"><div className="brand-mark"><span>t</span></div><div><strong>the test bakery</strong><small>before Pablo & Pistachio</small></div></div><div className="invoice-title"><div><p>INVOICE</p><h2>{order.id}</h2></div><StatusPill status={order.status}/></div><div className="invoice-meta"><div><span>BILLED TO</span><strong>{order.customer}</strong><small>{order.phone}</small></div><div><span>COLLECTION</span><strong>{order.collection}, {order.time}</strong><small>5 Quince Street, Milpark</small></div></div><div className="invoice-items"><span>Description</span><span>Amount</span><strong>{order.items}</strong><strong>{money(order.total)}</strong></div><div className="invoice-totals"><span>Subtotal <b>{money(order.total)}</b></span><span>VAT <b>R0</b></span><strong>Total <b>{money(order.total)}</b></strong><span>Paid <b>-{money(order.paid)}</b></span><strong className="balance">Balance due <b>{money(order.total-order.paid)}</b></strong></div><div className="invoice-actions"><button className="secondary-button" onClick={()=>window.print()}><Download/> Download</button><button className="primary-button" onClick={()=>{notify("Invoice queued for WhatsApp");onClose();}}><MessageCircleMore/> Send on WhatsApp</button></div></section></div>}
