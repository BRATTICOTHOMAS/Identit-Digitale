const ALLOWED_THEMES = ['luna-blue', 'olive-green', 'silver', 'high-contrast'];
const THEME_STORAGE_KEY = 'chiave_digitale_theme';
const FONT_STORAGE_KEY = 'chiave_digitale_font_level';
const fontLevels = [
  { scale: 1, label: '100%' },
  { scale: 1.15, label: '115%' },
  { scale: 1.3, label: '130%' }
];

let initialTheme = 'luna-blue';
let initialFontLevel = 0;

try {
  const savedTheme = window.localStorage.getItem(THEME_STORAGE_KEY);
  if (savedTheme && ALLOWED_THEMES.includes(savedTheme)) {
    initialTheme = savedTheme;
  }
  const savedFont = window.localStorage.getItem(FONT_STORAGE_KEY);
  if (savedFont !== null) {
    const parsedFont = Number.parseInt(savedFont, 10);
    if (Number.isInteger(parsedFont) && parsedFont >= 0 && parsedFont < fontLevels.length) {
      initialFontLevel = parsedFont;
    }
  }
} catch (_) {
  initialTheme = 'luna-blue';
  initialFontLevel = 0;
}

document.documentElement.dataset.theme = initialTheme;
document.documentElement.dataset.fontScale = String(initialFontLevel);
document.documentElement.style.setProperty('--font-scale', String(fontLevels[initialFontLevel].scale));

document.addEventListener('DOMContentLoaded', () => {
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const siteHeader = document.getElementById('site-header');
  const startMenu = document.getElementById('start-menu');
  let frameManager = null;
  const startToggle = document.getElementById('start-toggle');
  const startClose = document.getElementById('start-close');
  const startOpenSettings = document.getElementById('start-open-settings');
  const settingsBackdrop = document.getElementById('settings-backdrop');
  const settingsDialog = document.getElementById('settings-dialog');
  const settingsToggle = document.getElementById('settings-toggle');
  const settingsClose = document.getElementById('settings-close');
  const settingsCloseFooter = document.getElementById('settings-close-footer');
  const readingProgressFill = document.getElementById('reading-progress-fill');

  let startIsOpen = false;
  let settingsIsOpen = false;
  let startCloseTimer = null;
  let settingsTriggerEl = settingsToggle;
  let currentActiveSection = 'hero';
  let progressTicking = false;

  const updateScrollOffset = () => {
    const headerHeight = siteHeader ? siteHeader.offsetHeight : 60;
    document.documentElement.style.setProperty('--taskbar-height', `${headerHeight}px`);
  };

  const updateReadingProgress = () => {
    progressTicking = false;
    if (!readingProgressFill) {
      return;
    }
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    const progress = maxScroll > 0 ? Math.min(1, Math.max(0, window.scrollY / maxScroll)) : 0;
    readingProgressFill.style.clipPath = `inset(0 ${((1 - progress) * 100).toFixed(2)}% 0 0)`;
  };

  const requestProgressUpdate = () => {
    if (!progressTicking) {
      progressTicking = true;
      window.requestAnimationFrame(updateReadingProgress);
    }
  };

  const syncBodyScrollLock = () => {
    document.body.style.overflow = startIsOpen || settingsIsOpen ? 'hidden' : '';
  };

  const getFocusableElements = (container) => {
    if (!container) {
      return [];
    }
    return Array.from(
      container.querySelectorAll(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      )
    ).filter((el) => !el.hasAttribute('hidden') && el.offsetParent !== null);
  };

  const trapFocus = (event, container) => {
    if (event.key !== 'Tab') {
      return;
    }
    const focusables = getFocusableElements(container);
    if (focusables.length === 0) {
      return;
    }
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (!container.contains(document.activeElement)) {
      event.preventDefault();
      first.focus();
    } else if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  const canAnimate = (el) => !prefersReducedMotion.matches && typeof el.animate === 'function';

  const fadeIn = (el) => {
    if (canAnimate(el)) {
      el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 150, easing: 'linear' });
    }
  };

  // Scorrimento verticale come i riquadri attività di Esplora risorse
  const slideToggle = (el, show, done) => {
    if (typeof el.getAnimations === 'function') {
      el.getAnimations().forEach((animation) => animation.cancel());
    }
    if (!canAnimate(el)) {
      el.hidden = !show;
      el.style.overflow = '';
      if (done) {
        done();
      }
      return;
    }
    el.hidden = false;
    const style = window.getComputedStyle(el);
    const full = {
      height: `${el.offsetHeight}px`,
      marginTop: style.marginTop,
      paddingTop: style.paddingTop,
      paddingBottom: style.paddingBottom,
      borderTopWidth: style.borderTopWidth,
      borderBottomWidth: style.borderBottomWidth,
      opacity: 1
    };
    const none = {
      height: '0px',
      marginTop: '0px',
      paddingTop: '0px',
      paddingBottom: '0px',
      borderTopWidth: '0px',
      borderBottomWidth: '0px',
      opacity: 0
    };
    el.style.overflow = 'hidden';
    const animation = el.animate(show ? [none, full] : [full, none], { duration: 200, easing: 'linear' });
    animation.onfinish = () => {
      el.style.overflow = '';
      el.hidden = !show;
      if (done) {
        done();
      }
    };
  };

  // ---- Icona principale del menu: segue la voce puntata, in dissolvenza ----
  const iconStack = document.getElementById('whistler-icon-stack');
  const menuIcons = new Map();

  if (startMenu && iconStack) {
    menuIcons.set(null, iconStack.querySelector('.whistler-logo'));
    startMenu.querySelectorAll('.whistler-option').forEach((option) => {
      const source = option.querySelector('.whistler-option-icon svg');
      if (!source) {
        return;
      }
      const icon = source.cloneNode(true);
      icon.setAttribute('class', 'whistler-logo');
      icon.setAttribute('stroke-width', '1.4');
      iconStack.appendChild(icon);
      menuIcons.set(option, icon);
    });
  }

  const showMenuIcon = (option) => {
    const next = menuIcons.get(option) || menuIcons.get(null);
    menuIcons.forEach((icon) => icon.classList.toggle('is-active', icon === next));
  };

  if (startMenu) {
    const optionsList = startMenu.querySelector('.whistler-options');
    menuIcons.forEach((icon, option) => {
      if (!option) {
        return;
      }
      option.addEventListener('pointerenter', () => showMenuIcon(option));
      // solo il focus da tastiera: quello automatico all'apertura lascia il logo
      option.addEventListener('focus', () => {
        if (option.matches(':focus-visible')) {
          showMenuIcon(option);
        }
      });
    });
    if (optionsList) {
      optionsList.addEventListener('pointerleave', () => showMenuIcon(null));
    }
  }

  const closeStartMenu = (restoreFocus = true) => {
    if (!startMenu || !startIsOpen) {
      return;
    }
    startIsOpen = false;
    window.clearTimeout(startCloseTimer);
    startMenu.classList.remove('is-open');
    if (startToggle) {
      startToggle.setAttribute('aria-expanded', 'false');
    }

    const finalizeClose = () => {
      if (!startIsOpen) {
        startMenu.hidden = true;
        syncBodyScrollLock();
        if (restoreFocus && startToggle) {
          startToggle.focus();
        }
      }
    };

    if (prefersReducedMotion.matches) {
      finalizeClose();
      return;
    }

    const onEnd = (event) => {
      if (event.target === startMenu) {
        startMenu.removeEventListener('transitionend', onEnd);
        finalizeClose();
      }
    };
    startMenu.addEventListener('transitionend', onEnd);
    startCloseTimer = window.setTimeout(finalizeClose, 320);
  };

  const closeSettings = (restoreFocus = true) => {
    if (!settingsBackdrop || !settingsIsOpen) {
      return;
    }
    settingsIsOpen = false;
    settingsBackdrop.hidden = true;
    if (settingsToggle) {
      settingsToggle.setAttribute('aria-expanded', 'false');
    }
    syncBodyScrollLock();
    if (restoreFocus && settingsTriggerEl) {
      settingsTriggerEl.focus();
    }
  };

  const openStartMenu = () => {
    if (!startMenu) {
      return;
    }
    if (settingsIsOpen) {
      closeSettings(false);
    }
    window.clearTimeout(startCloseTimer);
    startIsOpen = true;
    startMenu.hidden = false;
    showMenuIcon(null);
    syncBodyScrollLock();
    if (startToggle) {
      startToggle.setAttribute('aria-expanded', 'true');
    }

    if (prefersReducedMotion.matches) {
      startMenu.classList.add('is-open');
    } else {
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => {
          if (startIsOpen) {
            startMenu.classList.add('is-open');
          }
        });
      });
    }

    const focusTarget =
      startMenu.querySelector(`.whistler-option[data-section="${currentActiveSection}"]`) ||
      startMenu.querySelector('.whistler-option') ||
      startClose;
    if (focusTarget) {
      focusTarget.focus();
    }
  };

  const openSettings = (triggerEl) => {
    if (!settingsBackdrop || !settingsDialog) {
      return;
    }
    if (startIsOpen) {
      closeStartMenu(false);
    }
    settingsTriggerEl = triggerEl || settingsToggle;
    settingsIsOpen = true;
    settingsBackdrop.hidden = false;
    syncBodyScrollLock();
    if (settingsToggle) {
      settingsToggle.setAttribute('aria-expanded', 'true');
    }

    const focusTarget = settingsClose || document.getElementById('font-decrease');
    if (focusTarget) {
      focusTarget.focus();
    }
  };

  if (startToggle && startMenu) {
    startToggle.addEventListener('click', () => {
      if (startIsOpen) {
        closeStartMenu(true);
      } else {
        openStartMenu();
      }
    });

    if (startClose) {
      startClose.addEventListener('click', () => closeStartMenu(true));
    }

  }

  document.addEventListener('keydown', (event) => {
    const container = settingsIsOpen ? settingsDialog : startIsOpen ? startMenu : null;
    if (!container) {
      return;
    }
    if (event.key === 'Escape') {
      event.preventDefault();
      if (settingsIsOpen) {
        closeSettings(true);
      } else {
        closeStartMenu(true);
      }
      return;
    }
    trapFocus(event, container);
  });

  if (settingsToggle && settingsBackdrop && settingsDialog) {
    settingsToggle.addEventListener('click', () => {
      if (settingsIsOpen) {
        closeSettings(true);
      } else {
        openSettings(settingsToggle);
      }
    });

    if (startOpenSettings) {
      startOpenSettings.addEventListener('click', () => openSettings(settingsToggle));
    }

    if (settingsClose) {
      settingsClose.addEventListener('click', () => closeSettings(true));
    }
    if (settingsCloseFooter) {
      settingsCloseFooter.addEventListener('click', () => closeSettings(true));
    }

    settingsBackdrop.addEventListener('click', (event) => {
      if (!settingsDialog.contains(event.target)) {
        closeSettings(true);
      }
    });
  }

  updateScrollOffset();
  window.addEventListener('resize', updateScrollOffset, { passive: true });
  window.addEventListener('orientationchange', updateScrollOffset, { passive: true });

  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener('click', (event) => {
      const href = anchor.getAttribute('href');
      if (!href || href.length < 2) {
        return;
      }
      const targetId = href.slice(1);
      const target = document.getElementById(targetId);
      if (!target) {
        return;
      }

      event.preventDefault();
      const fromMenu = startIsOpen;
      if (startIsOpen) {
        closeStartMenu(false);
      }

      const scrollBehavior = prefersReducedMotion.matches ? 'auto' : 'smooth';

      if (anchor.classList.contains('skip-link')) {
        const mainTop = Math.max(0, target.getBoundingClientRect().top + window.scrollY);
        window.scrollTo({ top: mainTop, behavior: scrollBehavior });
        target.focus({ preventScroll: true });
        return;
      }

      // Come in: clic sul pulsante della finestra attiva = riduci a icona
      const onTaskbar = Boolean(anchor.closest('#taskbar-tabs'));
      if (onTaskbar && anchor.getAttribute('aria-current') && frameManager && frameManager.isVisible(targetId)) {
        frameManager.minimize(targetId);
        return;
      }
      if (frameManager) {
        frameManager.show(targetId);
      }

      const targetTop =
        targetId === 'hero' ? 0 : Math.max(0, target.getBoundingClientRect().top + window.scrollY);

      window.scrollTo({ top: targetTop, behavior: scrollBehavior });
      if (fromMenu) {
        target.setAttribute('tabindex', '-1');
        target.focus({ preventScroll: true });
      }
      if (window.history && typeof window.history.pushState === 'function') {
        window.history.pushState(null, '', href);
      }
    });
  });

  const taskbarLinks = Array.from(document.querySelectorAll('#taskbar-tabs a[href^="#"]'));
  const startLinks = Array.from(document.querySelectorAll('#start-menu a[data-section]'));
  const sectionToTaskbarId = {
    hero: 'hero',
    timeline: 'timeline',
    comparison: 'comparison',
    'law-focus': 'law-focus',
    myths: 'myths',
    takeaways: 'takeaways'
  };
  const trackedSections = Object.keys(sectionToTaskbarId)
    .map((id) => document.getElementById(id))
    .filter(Boolean);

  const setActiveNav = (exactSectionId) => {
    currentActiveSection = exactSectionId || 'hero';
    const taskbarTargetId = sectionToTaskbarId[currentActiveSection] || 'hero';

    taskbarLinks.forEach((link) => {
      const isCurrent = link.getAttribute('href') === `#${taskbarTargetId}`;
      link.classList.toggle('is-active', isCurrent);
      if (isCurrent) {
        link.setAttribute('aria-current', 'location');
      } else {
        link.removeAttribute('aria-current');
      }
    });

    startLinks.forEach((link) => {
      const isCurrent = link.dataset.section === currentActiveSection;
      link.classList.toggle('is-active', isCurrent);
      if (isCurrent) {
        link.setAttribute('aria-current', 'location');
      } else {
        link.removeAttribute('aria-current');
      }
    });
  };

  const resolveActiveByPosition = () => {
    const visible = trackedSections.filter((sec) => sec.offsetHeight > 0);
    if (visible.length === 0) {
      setActiveNav('hero');
      taskbarLinks.forEach((link) => {
        link.classList.remove('is-active');
        link.removeAttribute('aria-current');
      });
      return;
    }
    if (window.scrollY > 0 && window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 32) {
      setActiveNav(visible[visible.length - 1].id);
      return;
    }
    const probeY = window.innerHeight * 0.35;
    let currentKey = visible[0].id;

    visible.forEach((sec) => {
      if (sec.getBoundingClientRect().top <= probeY) {
        currentKey = sec.id;
      }
    });

    setActiveNav(currentKey);
  };

  if ('IntersectionObserver' in window && trackedSections.length > 0) {
    const spyObserver = new IntersectionObserver(
      () => {
        resolveActiveByPosition();
      },
      {
        rootMargin: '-20% 0px -55% 0px',
        threshold: [0, 0.15, 0.5]
      }
    );
    trackedSections.forEach((sec) => spyObserver.observe(sec));
  }

  window.addEventListener('scroll', resolveActiveByPosition, { passive: true });
  resolveActiveByPosition();

  window.addEventListener('scroll', requestProgressUpdate, { passive: true });
  window.addEventListener('resize', requestProgressUpdate, { passive: true });
  updateReadingProgress();

  const fontDecreaseBtn = document.getElementById('font-decrease');
  const fontIncreaseBtn = document.getElementById('font-increase');
  const fontValueEl = document.getElementById('font-size-value');
  const fontStatusEl = document.getElementById('font-size-status');
  let currentFontLevel = initialFontLevel;

  const applyFontLevel = (levelIndex, persistAndAnnounce) => {
    currentFontLevel = Math.min(fontLevels.length - 1, Math.max(0, levelIndex));
    const current = fontLevels[currentFontLevel];
    document.documentElement.dataset.fontScale = String(currentFontLevel);
    document.documentElement.style.setProperty('--font-scale', String(current.scale));

    if (fontDecreaseBtn) {
      fontDecreaseBtn.disabled = currentFontLevel === 0;
    }
    if (fontIncreaseBtn) {
      fontIncreaseBtn.disabled = currentFontLevel === fontLevels.length - 1;
    }
    if (persistAndAnnounce && (document.activeElement === document.body || document.activeElement.disabled)) {
      const other = currentFontLevel === 0 ? fontIncreaseBtn : fontDecreaseBtn;
      if (other) {
        other.focus();
      }
    }
    if (fontValueEl) {
      fontValueEl.textContent = current.label;
    }
    if (persistAndAnnounce) {
      if (fontStatusEl) {
        fontStatusEl.textContent = `Dimensione testo: ${current.label}`;
      }
      try {
        window.localStorage.setItem(FONT_STORAGE_KEY, String(currentFontLevel));
      } catch (_) {
        void 0;
      }
    }

    updateScrollOffset();
    requestProgressUpdate();
    if (typeof window.__syncTimelineLayout === 'function') {
      window.__syncTimelineLayout();
    }
  };

  if (fontDecreaseBtn && fontIncreaseBtn) {
    fontDecreaseBtn.addEventListener('click', () => applyFontLevel(currentFontLevel - 1, true));
    fontIncreaseBtn.addEventListener('click', () => applyFontLevel(currentFontLevel + 1, true));
  }
  applyFontLevel(currentFontLevel, false);

  const themeButtons = Array.from(document.querySelectorAll('.theme-option[data-theme-choice]'));
  const themeStatusEl = document.getElementById('theme-status');
  const themeLabels = {
    'luna-blue': 'Luna Blu',
    'olive-green': 'Verde Oliva',
    silver: 'Argento',
    'high-contrast': 'Alto Contrasto'
  };

  const applyTheme = (themeName, persistAndAnnounce) => {
    const validTheme = ALLOWED_THEMES.includes(themeName) ? themeName : 'luna-blue';
    document.documentElement.dataset.theme = validTheme;

    themeButtons.forEach((btn) => {
      const isSelected = btn.dataset.themeChoice === validTheme;
      btn.setAttribute('aria-pressed', String(isSelected));
    });

    if (persistAndAnnounce) {
      if (themeStatusEl) {
        themeStatusEl.textContent = `Tema attivo: ${themeLabels[validTheme] || validTheme}`;
      }
      try {
        window.localStorage.setItem(THEME_STORAGE_KEY, validTheme);
      } catch (_) {
        void 0;
      }
    }

    updateScrollOffset();
    requestProgressUpdate();
    if (typeof window.__syncTimelineLayout === 'function') {
      window.__syncTimelineLayout();
    }
  };

  themeButtons.forEach((btn) => {
    btn.addEventListener('click', () => applyTheme(btn.dataset.themeChoice, true));
  });
  applyTheme(initialTheme, false);

  const animatedFrames = document.querySelectorAll('.win-animate');
  if (animatedFrames.length > 0) {
    if (prefersReducedMotion.matches || !('IntersectionObserver' in window)) {
      animatedFrames.forEach((win) => win.classList.add('is-entered'));
    } else {
      const winObserver = new IntersectionObserver(
        (entries, obs) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) {
              return;
            }
            window.requestAnimationFrame(() => {
              entry.target.classList.add('is-entered');
            });
            obs.unobserve(entry.target);
          });
        },
        { threshold: 0.08 }
      );

      animatedFrames.forEach((win) => {
        const rect = win.getBoundingClientRect();
        if (rect.top < window.innerHeight * 0.95) {
          win.classList.add('is-ready');
          void win.offsetWidth;
          window.requestAnimationFrame(() => {
            win.classList.add('is-entered');
          });
        } else {
          win.classList.add('is-ready');
          winObserver.observe(win);
        }
      });
    }
  }

  const digitalPass = document.getElementById('digital-pass');
  const passButtons = document.querySelectorAll('.pass-switch-btn');
  const passBefore = document.getElementById('pass-before');
  const passAfter = document.getElementById('pass-after');
  const passProgressBlocks = Array.from(document.querySelectorAll('#pass-progress-track .ui-led-block'));

  if (digitalPass && passButtons.length > 0 && passBefore && passAfter) {
    const passTabs = Array.from(passButtons);
    let passProgressTimer = null;

    const updatePassProgress = (targetState, animateSweep) => {
      if (passProgressBlocks.length === 0) {
        return;
      }
      window.clearTimeout(passProgressTimer);
      const targetLitCount = targetState === 'after' ? passProgressBlocks.length : 4;

      if (!animateSweep || prefersReducedMotion.matches) {
        passProgressBlocks.forEach((block, idx) => {
          block.classList.toggle('is-lit', idx < targetLitCount);
        });
        return;
      }

      if (targetState === 'before') {
        passProgressBlocks.forEach((block, idx) => {
          block.classList.toggle('is-lit', idx < targetLitCount);
        });
        return;
      }

      passProgressBlocks.forEach((block, idx) => {
        block.classList.toggle('is-lit', idx < 4);
      });
      let stepIndex = 4;
      const tickLed = () => {
        if (stepIndex >= targetLitCount) {
          return;
        }
        passProgressBlocks[stepIndex].classList.add('is-lit');
        stepIndex += 1;
        passProgressTimer = window.setTimeout(tickLed, 45);
      };
      passProgressTimer = window.setTimeout(tickLed, 45);
    };

    updatePassProgress(digitalPass.dataset.state || 'before', false);

    const activatePassTab = (targetBtn, shouldFocus) => {
      const target = targetBtn.dataset.passTarget === 'after' ? 'after' : 'before';
      const changed = digitalPass.dataset.state !== target;

      digitalPass.dataset.state = target;
      passTabs.forEach((button) => {
        const isActive = button === targetBtn;
        button.classList.toggle('is-active', isActive);
        button.setAttribute('aria-selected', String(isActive));
        button.setAttribute('tabindex', isActive ? '0' : '-1');
      });

      passBefore.hidden = target !== 'before';
      passAfter.hidden = target !== 'after';

      if (shouldFocus) {
        targetBtn.focus();
      }

      if (changed) {
        updatePassProgress(target, true);
        fadeIn(target === 'before' ? passBefore : passAfter);
        requestProgressUpdate();
      }
    };

    passTabs.forEach((btn, index) => {
      btn.addEventListener('click', () => activatePassTab(btn, false));

      btn.addEventListener('keydown', (event) => {
        let nextIndex = null;
        if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
          nextIndex = (index + 1) % passTabs.length;
        } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
          nextIndex = (index - 1 + passTabs.length) % passTabs.length;
        } else if (event.key === 'Home') {
          nextIndex = 0;
        } else if (event.key === 'End') {
          nextIndex = passTabs.length - 1;
        } else if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          activatePassTab(btn, true);
          return;
        }

        if (nextIndex !== null) {
          event.preventDefault();
          activatePassTab(passTabs[nextIndex], true);
        }
      });
    });
  }

  const timelineTrack = document.getElementById('timeline-track');
  const timelineRail = document.getElementById('timeline-rail');
  const timelineLineFill = document.getElementById('timeline-line-fill');
  const timelineItems = document.querySelectorAll('#timeline-track .timeline-item');

  if (timelineTrack && timelineRail && timelineLineFill && timelineItems.length > 0) {
    const firstNode = timelineItems[0].querySelector('.timeline-node');
    const lastNode = timelineItems[timelineItems.length - 1].querySelector('.timeline-node');

    const syncTimelineBounds = () => {
      if (!firstNode || !lastNode) {
        return;
      }
      const trackRect = timelineTrack.getBoundingClientRect();
      const firstRect = firstNode.getBoundingClientRect();
      const lastRect = lastNode.getBoundingClientRect();
      const startTop = firstRect.top - trackRect.top + firstRect.height / 2;
      const endTop = lastRect.top - trackRect.top + lastRect.height / 2;
      const railHeight = Math.max(0, endTop - startTop);

      timelineRail.style.top = `${startTop.toFixed(1)}px`;
      timelineRail.style.height = `${railHeight.toFixed(1)}px`;
    };

    if (prefersReducedMotion.matches) {
      syncTimelineBounds();
      timelineLineFill.style.clipPath = 'none';
      timelineItems.forEach((item) => item.classList.add('is-visible'));
    } else {
      timelineTrack.classList.add('is-enhanced');
      let timelineObserver = null;
      let timelineTicking = false;

      const revealItem = (item) => {
        if (!item.classList.contains('is-visible')) {
          item.classList.add('is-visible');
        }
        if (timelineObserver) {
          timelineObserver.unobserve(item);
        }
      };

      const revealVisibleTimelineItems = () => {
        const triggerLine = window.innerHeight * 0.88;
        timelineItems.forEach((item) => {
          if (!item.classList.contains('is-visible')) {
            const rect = item.getBoundingClientRect();
            if (rect.top <= triggerLine) {
              revealItem(item);
            }
          }
        });
      };

      const updateTimelineLine = () => {
        timelineTicking = false;
        if (!firstNode || !lastNode || timelineTrack.offsetHeight === 0) {
          return;
        }
        const firstRect = firstNode.getBoundingClientRect();
        const lastRect = lastNode.getBoundingClientRect();
        const startY = firstRect.top + firstRect.height / 2;
        const endY = lastRect.top + lastRect.height / 2;
        const span = Math.max(1, endY - startY);
        const focusY = window.innerHeight * 0.62;
        const progress = Math.min(1, Math.max(0, (focusY - startY) / span));

        timelineLineFill.style.clipPath = `inset(0 0 ${((1 - progress) * 100).toFixed(2)}% 0)`;
        revealVisibleTimelineItems();
      };

      const requestTimelineUpdate = () => {
        if (!timelineTicking) {
          timelineTicking = true;
          window.requestAnimationFrame(updateTimelineLine);
        }
      };

      if ('IntersectionObserver' in window) {
        timelineObserver = new IntersectionObserver(
          (entries) => {
            entries.forEach((entry) => {
              if (entry.isIntersecting) {
                revealItem(entry.target);
              }
            });
          },
          { threshold: 0.2 }
        );

        timelineItems.forEach((item) => timelineObserver.observe(item));
      } else {
        timelineItems.forEach((item) => item.classList.add('is-visible'));
      }

      const handleTimelineLayout = () => {
        syncTimelineBounds();
        updateTimelineLine();
      };

      window.__syncTimelineLayout = handleTimelineLayout;

      window.addEventListener('scroll', requestTimelineUpdate, { passive: true });
      window.addEventListener('resize', handleTimelineLayout, { passive: true });
      window.addEventListener('orientationchange', handleTimelineLayout, { passive: true });
      window.addEventListener('hashchange', () => {
        handleTimelineLayout();
        window.setTimeout(handleTimelineLayout, 150);
      });

      document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
        anchor.addEventListener('click', () => {
          window.setTimeout(handleTimelineLayout, 120);
          window.setTimeout(handleTimelineLayout, 450);
        });
      });

      handleTimelineLayout();
    }
  }

  const syncDisclosureButton = (button, isExpanded) => {
    button.setAttribute('aria-expanded', String(isExpanded));
    const labelEl = button.querySelector('.disclosure-label');
    const arrowEl = button.querySelector('.disclosure-arrow');
    const closedLabel = button.dataset.labelClosed;
    const openLabel = button.dataset.labelOpen;

    if (labelEl && closedLabel && openLabel) {
      labelEl.textContent = isExpanded ? openLabel : closedLabel;
    }
    if (arrowEl) {
      arrowEl.textContent = isExpanded ? '▴' : '▾';
    }
  };

  const filterButtons = document.querySelectorAll('.filter-btn');
  const comparisonGrid = document.getElementById('comparison-grid');
  const comparisonCards = document.querySelectorAll('#comparison-grid .comparison-card');
  const exampleToggles = document.querySelectorAll('.example-toggle');

  if (filterButtons.length > 0 && comparisonGrid && comparisonCards.length > 0) {
    const applyComparisonFilter = (filter, shouldAnimate) => {
      const activeFilter = filter || 'all';
      comparisonGrid.dataset.activeFilter = activeFilter;

      filterButtons.forEach((b) => {
        const isActive = b.dataset.filter === activeFilter;
        b.classList.toggle('is-active', isActive);
        b.setAttribute('aria-pressed', String(isActive));
      });

      comparisonCards.forEach((card) => {
        const match = activeFilter === 'all' || card.dataset.category === activeFilter;
        card.hidden = !match;
        card.classList.toggle('is-hidden', !match);

        if (match && shouldAnimate) {
          fadeIn(card);
        }

        if (!match) {
          const cardToggle = card.querySelector('.example-toggle');
          const cardBox = card.querySelector('.example-box');
          if (cardToggle && cardBox && !cardBox.hidden) {
            if (typeof cardBox.getAnimations === 'function') {
              cardBox.getAnimations().forEach((animation) => animation.cancel());
            }
            cardBox.style.overflow = '';
            cardBox.hidden = true;
            syncDisclosureButton(cardToggle, false);
          }
        }
      });
    };

    filterButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        applyComparisonFilter(btn.dataset.filter || 'all', true);
        requestProgressUpdate();
      });
    });

    const initialActive = document.querySelector('.filter-btn.is-active');
    applyComparisonFilter(initialActive ? initialActive.dataset.filter : 'all', false);
  }

  exampleToggles.forEach((toggle) => {
    toggle.addEventListener('click', () => {
      const targetId = toggle.getAttribute('aria-controls');
      const target = targetId ? document.getElementById(targetId) : null;
      if (!target) {
        return;
      }
      const nextExpanded = toggle.getAttribute('aria-expanded') !== 'true';
      syncDisclosureButton(toggle, nextExpanded);
      slideToggle(target, nextExpanded, requestProgressUpdate);
    });
  });

  const mythToggles = document.querySelectorAll('.myth-toggle');
  const mythCloses = document.querySelectorAll('.myth-close');

  mythToggles.forEach((btn) => {
    btn.addEventListener('click', () => {
      const panelId = btn.getAttribute('aria-controls');
      const panel = panelId ? document.getElementById(panelId) : null;
      const card = btn.closest('.myth-card');
      const front = card ? card.querySelector('.myth-front') : null;
      const closeBtn = panel ? panel.querySelector('.myth-close') : null;
      if (!panel || !front) {
        return;
      }

      front.hidden = true;
      panel.hidden = false;
      btn.setAttribute('aria-expanded', 'true');

      fadeIn(panel);

      if (closeBtn) {
        closeBtn.focus();
      }

      requestProgressUpdate();
    });
  });

  mythCloses.forEach((btn) => {
    btn.addEventListener('click', () => {
      const panel = btn.closest('.myth-panel');
      const card = btn.closest('.myth-card');
      const front = card ? card.querySelector('.myth-front') : null;
      const toggle = card ? card.querySelector('.myth-toggle') : null;
      if (!panel || !front || !toggle) {
        return;
      }

      panel.hidden = true;
      front.hidden = false;
      toggle.setAttribute('aria-expanded', 'false');

      fadeIn(front);

      toggle.focus();
      requestProgressUpdate();
    });
  });

  const backToTopBtn = document.getElementById('back-to-top');
  if (backToTopBtn) {
    backToTopBtn.addEventListener('click', () => {
      if (frameManager) {
        frameManager.show('hero');
      }
      window.scrollTo({
        top: 0,
        behavior: prefersReducedMotion.matches ? 'auto' : 'smooth'
      });
    });
  }

  const readMoreToggles = document.querySelectorAll('.read-more-toggle');
  readMoreToggles.forEach((toggle) => {
    toggle.addEventListener('click', () => {
      const targetId = toggle.getAttribute('aria-controls');
      const target = targetId ? document.getElementById(targetId) : null;
      if (!target) {
        return;
      }

      const nextExpanded = toggle.getAttribute('aria-expanded') !== 'true';
      syncDisclosureButton(toggle, nextExpanded);
      slideToggle(target, nextExpanded, () => {
        if (typeof window.__syncTimelineLayout === 'function') {
          window.__syncTimelineLayout();
        }
        requestProgressUpdate();
      });
    });
  });

  // ---- Finestre: riduci a icona, ingrandisci/ripristina, chiudi ----
  const framesById = new Map();

  const afterWindowChange = () => {
    resolveActiveByPosition();
    requestProgressUpdate();
    if (typeof window.__syncTimelineLayout === 'function') {
      window.__syncTimelineLayout();
    }
  };

  const taskbarRect = (id) => {
    const link = document.querySelector(`#taskbar-tabs a[data-section="${id}"]`);
    return link ? link.getBoundingClientRect() : null;
  };

  // Il "fantasma" della barra del titolo che vola da/verso la taskbar
  const zoom = (from, to, done) => {
    if (prefersReducedMotion.matches || !from || !to || typeof document.body.animate !== 'function') {
      if (done) {
        done();
      }
      return;
    }
    const ghost = document.createElement('div');
    ghost.className = 'ui-zoom-ghost';
    ghost.setAttribute('aria-hidden', 'true');
    document.body.appendChild(ghost);
    const frame = (r) => ({
      left: `${r.left}px`,
      top: `${r.top}px`,
      width: `${r.width}px`,
      height: `${r.height}px`
    });
    const animation = ghost.animate([frame(from), frame(to)], { duration: 220, easing: 'linear', fill: 'forwards' });
    animation.onfinish = () => {
      ghost.remove();
      if (done) {
        done();
      }
    };
  };

  const clampToViewport = (r) => ({
    left: r.left,
    top: Math.min(Math.max(r.top, 0), window.innerHeight - r.height),
    width: r.width,
    height: r.height
  });

  const hideWindow = (entry) => {
    entry.win.hidden = true;
    entry.win.style.visibility = '';
    afterWindowChange();
  };

  frameManager = {
    isVisible(id) {
      const entry = framesById.get(id);
      return Boolean(entry) && !entry.win.hidden;
    },
    minimize(id) {
      const entry = framesById.get(id);
      if (!entry || entry.win.hidden) {
        return;
      }
      const from = clampToViewport(entry.bar.getBoundingClientRect());
      hideWindow(entry);
      zoom(from, taskbarRect(id));
    },
    show(id) {
      const entry = framesById.get(id);
      if (!entry || !entry.win.hidden) {
        return;
      }
      const { win, bar } = entry;
      win.hidden = false;
      win.classList.add('is-entered');
      win.style.visibility = 'hidden';
      const barRect = bar.getBoundingClientRect();
      zoom(taskbarRect(id), { left: barRect.left, top: 0, width: barRect.width, height: barRect.height }, () => {
        win.style.visibility = '';
        afterWindowChange();
      });
    }
  };

  const closeWindow = (id) => {
    const entry = framesById.get(id);
    if (!entry) {
      return;
    }
    const done = () => {
      hideWindow(entry);
      const link = document.querySelector(`#taskbar-tabs a[data-section="${id}"]`);
      if (link) {
        link.focus({ preventScroll: true });
      }
    };
    if (!canAnimate(entry.win)) {
      done();
      return;
    }
    entry.win.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 150, easing: 'linear' }).onfinish = done;
  };

  const createWindowButton = (kind, label) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `win-btn win-btn-${kind}`;
    button.setAttribute('aria-label', label);
    button.title = label;
    const glyph = document.createElement('span');
    glyph.className = `ui-glyph ui-glyph-${kind}`;
    glyph.setAttribute('aria-hidden', 'true');
    button.appendChild(glyph);
    return button;
  };

  document.querySelectorAll('.ui-section-wrap > .frame').forEach((win) => {
    const section = win.closest('section');
    const bar = win.querySelector('.frame-titlebar');
    if (!section || !bar) {
      return;
    }
    const id = section.id;
    framesById.set(id, { win, bar });

    const controls = document.createElement('div');
    controls.className = 'frame-controls';
    const minButton = createWindowButton('min', 'Riduci a icona');
    const maxButton = createWindowButton('restore', 'Ripristina giù');
    const closeButton = createWindowButton('close', 'Chiudi finestra');
    controls.append(minButton, maxButton, closeButton);
    bar.appendChild(controls);

    const toggleSize = () => {
      const from = clampToViewport(bar.getBoundingClientRect());
      const restored = win.classList.toggle('is-restored');
      const label = restored ? 'Ingrandisci' : 'Ripristina giù';
      maxButton.setAttribute('aria-label', label);
      maxButton.title = label;
      maxButton.firstElementChild.className = `ui-glyph ui-glyph-${restored ? 'max' : 'restore'}`;
      zoom(from, clampToViewport(bar.getBoundingClientRect()));
      afterWindowChange();
    };

    minButton.addEventListener('click', () => {
      frameManager.minimize(id);
      const link = document.querySelector(`#taskbar-tabs a[data-section="${id}"]`);
      if (link) {
        link.focus({ preventScroll: true });
      }
    });
    maxButton.addEventListener('click', toggleSize);
    closeButton.addEventListener('click', () => closeWindow(id));
    bar.addEventListener('dblclick', (event) => {
      if (!event.target.closest('button')) {
        toggleSize();
      }
    });
  });

  // ---- Orologio dell'area di notifica ----
  const clock = document.getElementById('taskbar-clock');
  if (clock) {
    const tick = () => {
      const time = new Date().toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
      clock.textContent = time;
      clock.setAttribute('datetime', time);
    };
    tick();
    window.setInterval(tick, 15000);
  }
  updateScrollOffset();
});
