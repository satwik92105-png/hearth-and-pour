import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { initMotionCore } from './motion/motion-core.js';
import { mountCafeChoreography } from './motion/cafe-choreography.js';

let motionEnabled = true;
let core = initMotionCore({ enabled: true });
let choreography = mountCafeChoreography(document.body, {
  lenis: core.lenis,
  enabled: true,
  skipPreloader: false,
});

const motionToggleBtn = document.querySelector('[data-motion-toggle]');

function setMotionState(nextEnabled) {
  if (nextEnabled === motionEnabled) return;
  motionEnabled = nextEnabled;

  choreography.unmount?.();
  core.destroy();

  core = initMotionCore({ enabled: motionEnabled });
  choreography = mountCafeChoreography(document.body, {
    lenis: core.lenis,
    enabled: motionEnabled,
    skipPreloader: true,
  });

  if (motionToggleBtn) {
    motionToggleBtn.textContent = motionEnabled ? 'Motion: ON' : 'Motion: OFF';
    motionToggleBtn.setAttribute('aria-pressed', String(motionEnabled));
  }
}

motionToggleBtn?.addEventListener('click', () => {
  setMotionState(!motionEnabled);
});

// Smooth anchor navigation via unified Lenis instance
document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
  anchor.addEventListener('click', (e) => {
    const targetId = anchor.getAttribute('href');
    if (!targetId || targetId === '#') return;
    const targetEl = document.querySelector(targetId);
    if (!targetEl) return;

    if (core.lenis) {
      e.preventDefault();
      core.lenis.scrollTo(targetEl, { offset: -20 });
    }
  });
});

// Menu category filter
const filterChips = document.querySelectorAll('.filter-chip');
const menuCards = document.querySelectorAll('#menu-cards-grid .menu-card');

filterChips.forEach((chip) => {
  chip.addEventListener('click', () => {
    const filter = chip.dataset.filter;
    filterChips.forEach((c) => {
      const active = c === chip;
      c.classList.toggle('is-active', active);
      c.setAttribute('aria-selected', String(active));
    });

    menuCards.forEach((card) => {
      const match = filter === 'all' || card.dataset.category === filter;
      card.hidden = !match;
    });

    if (motionEnabled) {
      ScrollTrigger.refresh();
    }
  });
});

// Accessible tasting reservation dialog
const dialog = document.getElementById('booking-dialog');
const openButtons = document.querySelectorAll('[data-open-booking]');
const closeButtons = document.querySelectorAll('[data-close-booking]');
const bookingForm = document.getElementById('booking-form');
const bookingConfirmation = document.getElementById('booking-confirmation');
const confirmationSummary = document.getElementById('confirmation-summary');
const resetButton = document.querySelector('[data-reset-booking]');

let lastFocusedTrigger = null;

function openDialog(trigger) {
  lastFocusedTrigger = trigger;
  dialog.hidden = false;
  core.lenis?.stop();
  const focusTarget = dialog.querySelector('select, input, button');
  focusTarget?.focus();
}

function closeDialog() {
  dialog.hidden = true;
  core.lenis?.start();
  lastFocusedTrigger?.focus();
}

openButtons.forEach((btn) => {
  btn.addEventListener('click', () => openDialog(btn));
});

closeButtons.forEach((btn) => {
  btn.addEventListener('click', closeDialog);
});

dialog?.addEventListener('click', (e) => {
  if (e.target === dialog) closeDialog();
});

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && dialog && !dialog.hidden) {
    closeDialog();
  }
});

bookingForm?.addEventListener('submit', (e) => {
  e.preventDefault();
  const data = new FormData(bookingForm);
  const name = String(data.get('name') || '').trim() || 'Guest';
  const guests = String(data.get('guests') || '2 guests');
  const flight = String(data.get('flight') || 'Filter Flight');
  const slot = String(data.get('slot') || 'Saturday at 10:00');

  confirmationSummary.textContent = `${name} — ${guests} reserved for ${flight} on ${slot} at 418 Alder Street.`;
  bookingForm.hidden = true;
  bookingConfirmation.hidden = false;
});

resetButton?.addEventListener('click', () => {
  bookingForm.reset();
  bookingConfirmation.hidden = true;
  bookingForm.hidden = false;
});

// Expose minimal cleanup & inspection hook for QA verification
window.__motionCraft = {
  destroy: () => {
    choreography.unmount?.();
    core.destroy();
  },
  refresh: () => ScrollTrigger.refresh(),
  getGuardStates: () => choreography.getGuardStates?.() || [],
  getWebGLStats: () => choreography.getWebGLStats?.() || null,
  isEnabled: () => motionEnabled,
};
