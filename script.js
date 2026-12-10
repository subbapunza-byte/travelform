const form = document.querySelector('#tripForm');
const panels = [...document.querySelectorAll('.panel')];
const steps = [...document.querySelectorAll('.steps li')];
const planner = document.querySelector('#planner');
const confirmation = document.querySelector('#confirmation');
const back = document.querySelector('#back');
const next = document.querySelector('#next');
const fields = form.elements;
let step = 0;

// Local calendar dates keep a trip on the same day in every time zone.
function dateLabel(value) {
  if (!value) return 'To be decided';
  return new Date(value + 'T12:00:00').toLocaleDateString('en-IN', {
    day: 'numeric', month: 'short', year: 'numeric'
  });
}

function validateDetails() {
  for (const name of ['fullName', 'destination']) {
    const input = fields[name];
    input.setCustomValidity(input.value && !input.value.trim() ? 'Please enter a value.' : '');
  }
  const phone = fields.phone.value.trim();
  const digits = phone.replace(/\D/g, '');
  const validPhone = /^\+?[\d ()-]+$/.test(phone) && digits.length >= 7 && digits.length <= 15;
  fields.phone.setCustomValidity(phone && !validPhone ? 'Enter a phone number with 7 to 15 digits.' : '');
  const departure = fields.departure.value;
  const arrival = fields.returnDate;
  arrival.removeAttribute('min');
  if (departure) {
    const tomorrow = new Date(departure + 'T00:00:00Z');
    tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
    arrival.min = tomorrow.toISOString().split('T')[0];
  }
  arrival.setCustomValidity(departure && arrival.value && arrival.value <= departure
    ? 'Choose a return date after your departure date.' : '');
}

function showStep(index, focus = true) {
  step = index;
  panels.forEach((panel, i) => {
    panel.hidden = i !== index;
    steps[i].removeAttribute('aria-current');
  });
  steps[index].setAttribute('aria-current', 'step');
  back.hidden = index === 0;
  next.textContent = index === panels.length - 1 ? 'Submit trip plan →' : 'Continue →';
  if (focus) panels[index].querySelector('h2').focus();
}

// Use textContent so typed requests and destination names are displayed literally.
function fillList(list, entries) {
  list.replaceChildren();
  for (const [label, value] of entries) {
    const row = document.createElement('div');
    const term = document.createElement('dt');
    const detail = document.createElement('dd');
    term.textContent = label;
    detail.textContent = value;
    row.append(term, detail);
    list.append(row);
  }
}

function updateBrief() {
  fillList(document.querySelector('#brief'), [
    ['Destination', fields.destination.value.trim() || 'To be decided'],
    ['Departure', dateLabel(fields.departure.value)],
    ['Travellers', fields.travellers.value || 'To be decided']
  ]);
}

function showConfirmation() {
  const data = new FormData(form);
  const value = name => String(data.get(name) || '').trim();
  const groups = [
    ['Personal information', [['Full name', value('fullName')], ['Email address', value('email')], ['Phone number', value('phone')]]],
    ['Trip details', [['Destination', value('destination')], ['Departure', dateLabel(value('departure'))],
      ['Return', dateLabel(value('returnDate'))], ['Travellers', value('travellers')], ['Travel budget', value('budget')],
      ['Travel type', value('type')], ['Preferred transport', value('transport')]]],
    ['Travel preferences', [['Accommodation', value('stay')], ['Activities', data.getAll('activity').join(', ') || 'None selected'],
      ['Meal preference', value('meal')], ['Special requests', value('requests') || 'None specified']]]
  ];
  const summary = document.querySelector('#summary');
  summary.replaceChildren();
  for (const [title, entries] of groups) {
    const section = document.createElement('section');
    const heading = document.createElement('h3');
    const list = document.createElement('dl');
    heading.textContent = title;
    fillList(list, entries);
    section.append(heading, list);
    summary.append(section);
  }
  document.querySelector('#route').textContent = value('destination') + ' · ' +
    dateLabel(value('departure')) + ' – ' + dateLabel(value('returnDate'));
  planner.hidden = true;
  confirmation.hidden = false;
  document.querySelector('#success').focus();
}

form.addEventListener('input', () => {
  validateDetails();
  updateBrief();
});
form.addEventListener('submit', event => {
  event.preventDefault();
  validateDetails();
  // Validate the visible step when advancing and every step before submission.
  const toCheck = step === panels.length - 1 ? panels : [panels[step]];
  for (const panel of toCheck) {
    const invalid = panel.querySelector('input:invalid, select:invalid, textarea:invalid');
    if (invalid) {
      if (panel.hidden) showStep(panels.indexOf(panel));
      invalid.reportValidity();
      return;
    }
  }
  if (step < panels.length - 1) showStep(step + 1);
  else showConfirmation();
});
back.addEventListener('click', () => showStep(step - 1));
form.addEventListener('reset', () => {
  // Native reset restores the defaults after the event handler returns.
  requestAnimationFrame(() => {
    validateDetails();
    updateBrief();
    showStep(0);
  });
});
document.querySelector('#edit').addEventListener('click', () => {
  confirmation.hidden = true;
  planner.hidden = false;
  showStep(0);
});
document.querySelector('#print').addEventListener('click', () => window.print());
updateBrief();
