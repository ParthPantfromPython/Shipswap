const modalBackdrop = document.getElementById('modalBackdrop');
const modalContent = document.getElementById('modalContent');
const modalClose = document.getElementById('modalClose');
const menuToggle = document.getElementById('menuToggle');
const mainNav = document.getElementById('mainNav');
const searchInput = document.getElementById('swapSearch');
const emptyState = document.getElementById('emptyState');

document.getElementById('year').textContent = new Date().getFullYear();

const examples = {
  brand: {
    eyebrow: 'EXAMPLE SWAP / 01',
    title: 'A launch page with a point of view.',
    intro: 'A founder is shaping an early-stage SaaS product and wants a clear, memorable first impression. A brand designer wants to collaborate on a real product launch.',
    need: 'Brand identity + visual direction',
    offer: 'Responsive landing page build',
    format: 'A two-person collaboration · Scope and timeline agreed together',
    outcome: 'A cohesive launch page, a useful case study for both people, and a product that is ready to meet its first users.'
  },
  launch: {
    eyebrow: 'EXAMPLE SWAP / 02',
    title: 'Tell the product story in motion.',
    intro: 'A mobile-app builder needs a concise launch film. A motion creator wants a product story that can become a strong portfolio piece.',
    need: 'Motion design + short-form video',
    offer: 'Product access + UX research',
    format: 'A creative partnership · Deliverables and feedback rounds agreed together',
    outcome: 'A polished launch asset and product insights that both collaborators can use.'
  },
  podcast: {
    eyebrow: 'EXAMPLE SWAP / 03',
    title: 'Build a home for a growing show.',
    intro: 'A podcaster wants an organised episode archive and a better listener experience. A developer wants to build for a real audience.',
    need: 'Website + episode archive',
    offer: 'Podcast editing + show notes',
    format: 'A practical exchange · Milestones and ownership agreed together',
    outcome: 'A useful creator website, better-distributed episodes, and a finished project for both portfolios.'
  }
};

function openModal(content) {
  modalContent.innerHTML = content;
  modalBackdrop.hidden = false;
  document.body.classList.add('modal-open');
  modalClose.focus();
}
function closeModal() {
  modalBackdrop.hidden = true;
  document.body.classList.remove('modal-open');
}
function openProfile() {
  openModal(
    '<div class="eyebrow"><span class="eyebrow-line"></span> YOUR FIRST MOVE</div>' +
    '<h2 id="modalTitle">Make your skills<br>go further.</h2>' +
    '<p class="modal-intro">Create a simple swap card. Tell the community what you can offer and what would help you ship your next idea.</p>' +
    '<form id="swapProfileForm">' +
      '<div class="form-grid">' +
        '<div class="form-field"><label for="profileName">YOUR NAME</label><input id="profileName" name="name" placeholder="e.g. Alex Morgan" required maxlength="60"></div>' +
        '<div class="form-field"><label for="profileHandle">EMAIL OR SOCIAL HANDLE</label><input id="profileHandle" name="handle" placeholder="How can people reach you?" required maxlength="100"></div>' +
        '<div class="form-field full"><label for="profileOffer">I CAN OFFER</label><input id="profileOffer" name="offer" placeholder="e.g. UI design, video editing, copywriting" required maxlength="120"></div>' +
        '<div class="form-field full"><label for="profileNeed">I AM LOOKING FOR</label><input id="profileNeed" name="need" placeholder="e.g. frontend development, brand strategy" required maxlength="120"></div>' +
        '<div class="form-field full"><label for="profileProject">WHAT WOULD YOU LOVE TO SHIP?</label><textarea id="profileProject" name="project" placeholder="A sentence about the idea or project you want to build..." maxlength="400"></textarea></div>' +
      '</div>' +
      '<button class="button button-lime form-submit" type="submit">Create my swap card <span>↗</span></button>' +
      '<p class="form-disclaimer">Prototype note: this demo saves your card only in this browser. It does not publish your details or send them to a server.</p>' +
    '</form>'
  );
  const form = document.getElementById('swapProfileForm');
  form.addEventListener('submit', saveProfile);
}
function saveProfile(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const data = Object.fromEntries(new FormData(form).entries());
  try {
    localStorage.setItem('shipswap-demo-profile', JSON.stringify(data));
  } catch (error) {
    // The success state still works if browser storage is unavailable.
  }
  const safeName = escapeHtml(data.name || 'maker');
  modalContent.innerHTML =
    '<div class="success-mark">✓</div>' +
    '<div class="eyebrow"><span class="eyebrow-line"></span> SWAP CARD CREATED</div>' +
    '<h2 id="modalTitle">Nice one, ' + safeName + '.</h2>' +
    '<p class="modal-intro">Your demo swap card is ready on this device. The next step for the full ShipSwap product is connecting real accounts and a shared swap board.</p>' +
    '<div class="success-note"><strong>You offer:</strong> ' + escapeHtml(data.offer) + '<br><strong>You need:</strong> ' + escapeHtml(data.need) + '</div>' +
    '<button class="button button-dark form-submit" id="modalDone" type="button" style="margin-top:20px">Back to ShipSwap <span>↗</span></button>';
  document.getElementById('modalDone').addEventListener('click', closeModal);
}
function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, function (char) {
    return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char];
  });
}
function openProject(key) {
  const item = examples[key];
  if (!item) return;
  openModal(
    '<div class="eyebrow"><span class="eyebrow-line"></span> ' + item.eyebrow + '</div>' +
    '<h2 id="modalTitle">' + item.title + '</h2>' +
    '<p class="modal-intro">' + item.intro + '</p>' +
    '<div class="detail-swap"><div><span>WHAT IS NEEDED</span><strong>' + item.need + '</strong></div><div><span>WHAT IS OFFERED</span><strong>' + item.offer + '</strong></div></div>' +
    '<div class="detail-meta"><strong>How it could work</strong><br>' + item.format + '<br><br><strong>Shared outcome</strong><br>' + item.outcome + '</div>' +
    '<button class="button button-lime form-submit" id="detailCreate">Build a swap like this <span>↗</span></button>' +
    '<p class="form-disclaimer">This is an illustrative example, not an active member request.</p>'
  );
  document.getElementById('detailCreate').addEventListener('click', openProfile);
}

document.querySelectorAll('[data-open-profile]').forEach(function (button) {
  button.addEventListener('click', openProfile);
});
document.querySelectorAll('[data-project]').forEach(function (button) {
  button.addEventListener('click', function () { openProject(button.dataset.project); });
});
modalClose.addEventListener('click', closeModal);
modalBackdrop.addEventListener('click', function (event) {
  if (event.target === modalBackdrop) closeModal();
});
document.addEventListener('keydown', function (event) {
  if (event.key === 'Escape' && !modalBackdrop.hidden) closeModal();
});

menuToggle.addEventListener('click', function () {
  const isOpen = mainNav.classList.toggle('is-open');
  menuToggle.setAttribute('aria-expanded', String(isOpen));
  menuToggle.setAttribute('aria-label', isOpen ? 'Close navigation' : 'Open navigation');
});
mainNav.querySelectorAll('a').forEach(function (link) {
  link.addEventListener('click', function () {
    mainNav.classList.remove('is-open');
    menuToggle.setAttribute('aria-expanded', 'false');
    menuToggle.setAttribute('aria-label', 'Open navigation');
  });
});

let activeFilter = 'all';
function filterCards() {
  const query = (searchInput.value || '').trim().toLowerCase();
  let visible = 0;
  document.querySelectorAll('.swap-card').forEach(function (card) {
    const categoryMatch = activeFilter === 'all' || card.dataset.category === activeFilter;
    const searchMatch = !query || (card.dataset.search + ' ' + card.textContent).toLowerCase().includes(query);
    const show = categoryMatch && searchMatch;
    card.hidden = !show;
    if (show) visible++;
  });
  emptyState.hidden = visible !== 0;
}
document.querySelectorAll('[data-filter]').forEach(function (button) {
  button.addEventListener('click', function () {
    activeFilter = button.dataset.filter;
    document.querySelectorAll('[data-filter]').forEach(function (tab) {
      const selected = tab === button;
      tab.classList.toggle('is-active', selected);
      tab.setAttribute('aria-pressed', String(selected));
    });
    filterCards();
  });
});
searchInput.addEventListener('input', filterCards);
