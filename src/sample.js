import { html } from 'lit';
import { IgcGridLite } from 'igniteui-grid-lite';
import {
  defineComponents, IgcAvatarComponent, IgcBadgeComponent, IgcButtonComponent,
  IgcChatComponent, IgcIconButtonComponent, IgcIconComponent, IgcNavbarComponent,
} from 'igniteui-webcomponents';

defineComponents(IgcAvatarComponent, IgcBadgeComponent, IgcButtonComponent,
  IgcChatComponent, IgcIconButtonComponent, IgcIconComponent, IgcNavbarComponent);
IgcGridLite.register();

const orders = [
  { customer: 'Maya Chen', region: 'West', status: 'Delivered', amount: 4280 },
  { customer: 'Noah Silva', region: 'East', status: 'Pending', amount: 1890 },
  { customer: 'Ella Park', region: 'South', status: 'Shipped', amount: 6750 },
  { customer: 'Leo Baker', region: 'North', status: 'Delivered', amount: 3240 },
  { customer: 'Zara Khan', region: 'West', status: 'Pending', amount: 8540 },
  { customer: 'Hugo Diaz', region: 'South', status: 'Delivered', amount: 2160 },
  { customer: 'Ivy Reed', region: 'East', status: 'Shipped', amount: 5320 },
  { customer: 'Sam Patel', region: 'North', status: 'Pending', amount: 3970 },
];
const colors = [
  ['#e5ebff', '#40559b'], ['#ddf3f4', '#126168'], ['#fce7de', '#974a37'],
  ['#eae4fa', '#674696'], ['#dff2ea', '#276653'], ['#fde5ec', '#9b3d60'],
  ['#deefff', '#215783'], ['#f9eecd', '#81601b'],
];
const money = amount => amount.toLocaleString('en-US', {
  style: 'currency', currency: 'USD', minimumFractionDigits: 0, maximumFractionDigits: 2,
});
const sum = rows => rows.reduce((total, row) => total + row.amount, 0);
const get = id => document.getElementById(id);
const grid = get('grid');
const chat = get('chat');
const history = [];
let rows = orders;

grid.adoptRootStyles = true;
grid.sortingOptions = { mode: 'single' };
get('customer').cellTemplate = ({ value: name }) => {
  const [tint, tone] = colors[orders.findIndex(row => row.customer === name)];
  const initials = name.split(' ').map(part => part[0]).join('');
  return html`<span class="person">
    <igc-avatar shape="circle" initials=${initials} aria-hidden="true"
      style=${`--tint:${tint};--tone:${tone}`}></igc-avatar>${name}
  </span>`;
};
get('status').cellTemplate = ({ value: status }) =>
  html`<igc-badge class=${status}>${status}</igc-badge>`;
get('amount').cellTemplate = ({ value: amount }) => html`<span class="money">${money(amount)}</span>`;

const intro = ['Show the 3 largest orders', 'Show pending orders', 'Compare totals by region'];
chat.options = {
  currentUserId: 'me',
  disableInputAttachments: true,
  inputPlaceholder: 'Ask about these orders…',
  suggestions: intro,
  renderers: { messageActions: () => null },
};

function show(next, sorting = []) {
  rows = next;
  grid.data = [...rows];
  grid.sortingExpressions = sorting;
  get('count').textContent = `${rows.length} of ${orders.length} orders`;
  get('total').textContent = money(sum(rows));
  get('undo').hidden = !history.length;
  get('reset').hidden = rows.length === orders.length;
  get('empty').hidden = rows.length !== 0;
}
show(orders);

function change(next, sorting, description = '') {
  history.push({ rows, sorting: grid.sortingExpressions });
  show(next, sorting);
  if (!rows.length) return 'No orders matched in this view. Undo the filter or show all orders.';
  if (rows.length === 1) return `${rows[0].customer} has one ${rows[0].status.toLowerCase()} order for ${money(rows[0].amount)}.`;
  return `Showing ${rows.length} ${description}orders totaling ${money(sum(rows))}.`;
}

function undo() {
  const previous = history.pop();
  if (!previous) return 'There are no more changes to undo.';
  show(previous.rows, previous.sorting);
  return `Restored the previous view (${rows.length} of ${orders.length} orders).`;
}

function answer(text) {
  const q = text.toLowerCase().replaceAll(',', '');
  if (/\b(undo|go back)\b/.test(q)) return undo();
  if (/\b(reset|start over|clear filters?)\b/.test(q) || /\bshow all( orders)?[.!?]*$/.test(q.trim())) return change(orders);
  if (!rows.length) return 'No orders in this view. Try “Show all orders”.';
  if (/\b(delete|edit|remove|update|cancel)\b/.test(q)) return 'This sample only changes the view, not the orders.';

  const sort = /\b(sort|order by|ascending|descending)\b/.test(q);
  const by = !sort && (q.match(/\b(?:by|per|each|across) (region|status)/)?.[1]
    ?? q.match(/\b(?:which|what) (region|status)\b/)?.[1]);
  const status = q.match(/\b(pending|shipped|delivered)\b/)?.[1];
  const region = q.match(/\b(east|west|north|south)\b/)?.[1];
  const amount = q.match(/\b(over|above|more than|under|below|less than)\s*\$?(\d+(?:\.\d+)?)(k)?\b/);
  const filter = status || region || amount;
  const selected = rows.filter(row => {
    if (status && row.status.toLowerCase() !== status) return false;
    if (region && row.region.toLowerCase() !== region) return false;
    if (!amount) return true;
    const limit = Number(amount[2]) * (amount[3] ? 1000 : 1);
    return ['over', 'above', 'more than'].includes(amount[1]) ? row.amount > limit : row.amount < limit;
  });
  if (by) {
    const groups = Object.groupBy(selected, row => row[by]);
    const totals = Object.entries(groups).map(([name, group]) => [name, sum(group)]);
    if (!totals.length) return 'No matching orders in this view.';
    return `Totals by ${by}:\n${totals.sort((a, b) => b[1] - a[1])
      .map(([name, total]) => `${name}: ${money(total)}`).join('\n')}`;
  }
  const orderCount = `${selected.length} ${selected.length === 1 ? 'order' : 'orders'}`;
  if (/\b(how many|count)\b/.test(q)) return `Matches in this view: ${orderCount}.`;
  if (/\b(average|mean|avg)\b/.test(q)) {
    return selected.length ? `The average is ${money(sum(selected) / selected.length)} across ${orderCount}.`
      : 'No matching orders to average.';
  }
  if (sort) {
    const key = q.match(/\b(region|status|customer)\b/)?.[1] ?? 'amount';
    const direction = /\b(descending|highest|largest|high to low)\b/.test(q) ? 'descending' : 'ascending';
    const result = change(selected, [{ key, direction }]);
    return selected.length ? `Sorted by ${key}, ${direction}. ${result}` : result;
  }
  const rank = q.match(/\b(?:top|bottom|largest|highest|biggest|smallest|lowest|cheapest)\b/);
  if (rank) {
    const ascending = ['bottom', 'lowest', 'smallest', 'cheapest'].includes(rank[0]);
    const n = q.match(/\b(?:top|bottom)\s+(\d+)|(\d+)\s+(?:largest|highest|biggest|smallest|lowest|cheapest)/);
    const count = Number(n?.[1] ?? n?.[2] ?? 1);
    const direction = ascending ? 'ascending' : 'descending';
    selected.sort((a, b) => ascending ? a.amount - b.amount : b.amount - a.amount);
    return change(selected.slice(0, count), [{ key: 'amount', direction }], ascending ? 'smallest ' : 'largest ');
  }
  if (/\b(total|sum|how much|revenue)\b/.test(q)) return `The total is ${money(sum(selected))} across ${orderCount}.`;
  if (filter) return change(selected, [], status ? `${status} ` : '');
  return null;
}

// When the browser already has an on-device model, let it match other phrasings
// to supported prompts. No model download, remote endpoint, or generated code.
const choices = [...intro, 'Show delivered orders', 'Show shipped orders',
  'Show the largest order', 'Show the smallest order', 'Compare totals by status',
  'What is the average amount?', 'What is the total?', 'Show all orders', 'Undo', 'Unsupported'];
const mode = get('mode');
let model;
async function enableLocalAI() {
  if (!window.LanguageModel) return;
  try {
    const options = { expectedOutputs: [{ type: 'text', languages: ['en'] }] };
    if (await LanguageModel.availability(options) !== 'available') return;
    model = await LanguageModel.create(options);
    mode.textContent = 'Local demo · On-device AI for extra phrasing';
  } catch (error) {
    console.warn('On-device AI unavailable. Using local rules.', error);
    mode.textContent = 'AI unavailable · Rule-based replies';
  }
}
enableLocalAI();

function reply(text) {
  get('restart').hidden = false;
  chat.messages = [...chat.messages, { id: crypto.randomUUID(), sender: 'assistant', text }];
  chat.options = { ...chat.options, isTyping: false,
    suggestions: rows.length === 0 ? ['Show all orders'] :
      rows.length < orders.length ? ['What is the average amount?', 'Show all orders'] : intro.slice(0, 2) };
}
let busy = false;
chat.addEventListener('igcMessageCreated', async event => {
  if (busy) {
    event.preventDefault();
    return;
  }
  busy = true;
  // The Chat appends the outgoing message after its cancelable event returns.
  await Promise.resolve();
  try {
    const text = event.detail.text;
    let result = answer(text);
    if (!result && model) {
      for (const id of ['undo', 'reset', 'restart']) get(id).disabled = true;
      chat.options = { ...chat.options, isTyping: true };
      const match = await model.prompt(`Choose the equivalent order prompt or Unsupported: ${text}`,
        { responseConstraint: { type: 'string', enum: choices }, signal: AbortSignal.timeout(8000) });
      const prompt = JSON.parse(match);
      if (choices.includes(prompt)) result = answer(prompt);
    }
    reply(result ?? 'Try “Orders over $4,000”, “Show shipped orders”, “Sort by amount” or “Total by status”.');
  } catch (error) {
    console.error('Could not answer the grid prompt.', error);
    reply('I couldn’t process that request. Try one of the suggested prompts.');
  } finally {
    for (const id of ['undo', 'reset', 'restart']) get(id).disabled = false;
    busy = false;
  }
});
get('undo').addEventListener('click', () => reply(undo()));
get('reset').addEventListener('click', () => reply(change(orders)));
get('restart').addEventListener('click', () => {
  history.length = 0;
  show(orders);
  chat.messages = [];
  chat.draftMessage = { text: '' };
  chat.options = { ...chat.options, suggestions: intro };
  get('restart').hidden = true;
});
function toggle() {
  const panel = get('assistant');
  panel.hidden = !panel.hidden;
  get('toggle').setAttribute('aria-expanded', String(!panel.hidden));
  if (panel.hidden) get('toggle').focus();
  else chat.focusInput();
}
get('toggle').addEventListener('click', toggle);
get('close').addEventListener('click', toggle);
chat.addEventListener('keydown', event => {
  if (event.key === 'Escape') toggle();
});
