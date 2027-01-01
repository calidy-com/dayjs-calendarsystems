/** Connects `convert.mjs` with the page. */
import {
  CALENDARS, codeFor, convertToAll, convertToIso, fieldsOf,
} from './convert.mjs';

const NAMES = {
  amazigh: 'Amazigh',
  'ethiopian-amete-alem': 'Ethiopian, Amete Alem',
  buddhist: 'Buddhist',
  chinese: 'Chinese',
  coptic: 'Coptic',
  dangi: 'Korean',
  ethiopian: 'Ethiopian',
  gregory: 'Gregorian',
  hebrew: 'Hebrew',
  hijri: 'Hijri (Umm al-Qura)',
  indian: 'Indian',
  'islamic-civil': 'Islamic, civil',
  'islamic-tabular': 'Islamic, tabular',
  japanese: 'Japanese',
  mars: 'Mars',
  persian: 'Persian',
  roc: 'Minguo',
};
const FIELDS = ['year', 'month', 'day'];
const $ = (id) => document.getElementById(id);

const pad = (number) => String(number).padStart(2, '0');
const today = () => {
  const now = new Date();
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
};
const state = { iso: today(), code: 'persian' };
const rows = {};

/** Writes the date into all rows, except the fields in which the reader types. */
function show(typing) {
  const locale = $('locale').value;
  if ($('iso').value !== state.iso) $('iso').value = state.iso;
  convertToAll(state.iso, locale).forEach(({ name, text, isEnglish }) => {
    const { date, inputs, button } = rows[name];
    date.textContent = text;
    date.lang = isEnglish ? 'en' : locale;
    if (name !== typing) {
      fieldsOf(name, state.iso).forEach((value, i) => { inputs[i].value = value; });
    }
    button.setAttribute('aria-pressed', name === state.code);
  });
  $('code').textContent = codeFor(state.code, state.iso);
}

function setMessage(text, invalid = []) {
  $('message').textContent = text;
  Object.values(rows).flatMap(({ inputs }) => inputs)
    .forEach((input) => input.setAttribute('aria-invalid', invalid.includes(input)));
}

function readRow(name) {
  const { inputs } = rows[name];
  const { iso, error } = convertToIso(name, ...inputs.map((input) => (input.value === '' ? NaN : Number(input.value))));
  if (error) {
    setMessage(`${NAMES[name]}: this ${error} does not exist.`, [inputs[FIELDS.indexOf(error)]]);
    return;
  }
  // The date field of the page has four digits for the year.
  if (!/^\d{4}-/.test(iso) || iso.startsWith('0000')) {
    setMessage(`${NAMES[name]}: choose a date between the Gregorian years 1 and 9999.`, [inputs[0]]);
    return;
  }
  try {
    convertToAll(iso);
  } catch {
    setMessage('Not every calendar has this date. The Chinese one has the years 2 to 4000.', [inputs[0]]);
    return;
  }
  setMessage('');
  state.iso = iso;
  state.code = name;
  show(name);
}

CALENDARS.forEach(({ name }) => {
  const row = document.createElement('tr');
  const title = document.createElement('th');
  title.scope = 'row';
  title.textContent = NAMES[name];
  const date = document.createElement('td');
  date.dir = 'auto';
  const cell = document.createElement('td');
  const fields = document.createElement('div');
  fields.className = 'fields';
  const inputs = FIELDS.map((field) => {
    const input = document.createElement('input');
    input.type = 'number';
    input.setAttribute('aria-label', `${NAMES[name]}, ${field}`);
    input.addEventListener('input', () => readRow(name));
    fields.append(input);
    return input;
  });
  cell.append(fields);
  const action = document.createElement('td');
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = 'Show';
  button.setAttribute('aria-label', `Show the code for ${NAMES[name]}`);
  button.addEventListener('click', () => {
    state.code = name;
    show();
  });
  action.append(button);
  row.append(title, date, cell, action);
  $('rows').append(row);
  rows[name] = { date, inputs, button };
});

$('controls').addEventListener('submit', (event) => event.preventDefault());
$('iso').addEventListener('input', ({ target }) => {
  if (!target.value) return;
  const before = state.iso;
  state.iso = target.value;
  try {
    show();
    setMessage('');
  } catch {
    state.iso = before;
    setMessage('Not every calendar has this date. The Chinese one has the years 2 to 4000.');
  }
});
$('locale').addEventListener('change', () => show());
$('today').addEventListener('click', () => {
  state.iso = today();
  setMessage('');
  show();
});
$('copy').addEventListener('click', async ({ target }) => {
  try {
    await navigator.clipboard.writeText($('code').textContent);
    target.textContent = 'Copied';
  } catch {
    // For example from a file: the reader can copy the selected text.
    getSelection().selectAllChildren($('code'));
    target.textContent = 'Press Ctrl+C';
  }
  setTimeout(() => { target.textContent = 'Copy code'; }, 2000);
});

show();
