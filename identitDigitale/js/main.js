const ALLOWED_THEMES = ['luna-blue', 'olive-green', 'silver', 'high-contrast'];
const THEME_STORAGE_KEY = 'chiave_digitale_xp_theme';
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
    const offset = headerHeight + 24;
    document.documentElement.style.setProperty('--taskbar-height', `${headerHeight}px`);
    document.documentElement.style.setProperty('--scroll-offset', `${offset}px`);
    return offset;
  };

  const updateReadingProgress = () => {
    progressTicking = false;
    if (!readingProgressFill) {
      return;
    }
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    const progress = maxScroll > 0 ? Math.min(1, Math.max(0, window.scrollY / maxScroll)) : 0;
    readingProgressFill.style.transform = `scaleX(${progress.toFixed(4)})`;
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
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  const setWhistlerPreview = (previewKey, previewText) => {
    if (!startMenu) {
      return;
    }
    const bgIcons = startMenu.querySelectorAll('.whistler-bg-icon');
    bgIcons.forEach((iconEl) => {
      iconEl.classList.toggle('is-active', iconEl.dataset.previewIcon === previewKey);
    });
    const labelEl = document.getElementById('whistler-preview-label');
    if (labelEl && previewText) {
      labelEl.textContent = previewText;
    }
  };

  const restoreDefaultWhistlerPreview = () => {
    if (!startMenu) {
      return;
    }
    const matchingOpt =
      startMenu.querySelector(`.whistler-option[data-section="${currentActiveSection}"]`) ||
      startMenu.querySelector('.whistler-option[data-preview]');
    if (matchingOpt) {
      setWhistlerPreview(matchingOpt.dataset.preview, matchingOpt.dataset.previewText);
    }
  };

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
    syncBodyScrollLock();
    restoreDefaultWhistlerPreview();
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

    const focusTarget = startMenu.querySelector('.whistler-option') || startClose;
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

    const optionsList = startMenu.querySelector('.whistler-options');
    if (optionsList) {
      optionsList.addEventListener(
        'pointerenter',
        (event) => {
          const opt = event.target.closest('.whistler-option[data-preview]');
          if (opt) {
            setWhistlerPreview(opt.dataset.preview, opt.dataset.previewText);
          }
        },
        true
      );

      optionsList.addEventListener(
        'focus',
        (event) => {
          const opt = event.target.closest('.whistler-option[data-preview]');
          if (opt) {
            setWhistlerPreview(opt.dataset.preview, opt.dataset.previewText);
          }
        },
        true
      );

      optionsList.addEventListener('mouseleave', restoreDefaultWhistlerPreview);
    }

    startMenu.addEventListener('click', (event) => {
      if (!event.target.closest('.whistler-header, .whistler-footer, .whistler-options-wrap')) {
        closeStartMenu(true);
      }
    });

    startMenu.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeStartMenu(true);
        return;
      }
      trapFocus(event, startMenu);
    });
  }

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

    settingsDialog.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeSettings(true);
        return;
      }
      trapFocus(event, settingsDialog);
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
      if (startIsOpen) {
        closeStartMenu(false);
      }

      const headerHeight = siteHeader ? siteHeader.offsetHeight : 0;
      const scrollBehavior = prefersReducedMotion.matches ? 'auto' : 'smooth';

      if (anchor.classList.contains('skip-link')) {
        const mainTop = Math.max(0, target.getBoundingClientRect().top + window.scrollY - headerHeight);
        window.scrollTo({ top: mainTop, behavior: scrollBehavior });
        target.focus({ preventScroll: true });
        return;
      }

      const targetTop =
        targetId === 'hero'
          ? 0
          : Math.max(0, target.getBoundingClientRect().top + window.scrollY - headerHeight - 24);

      window.scrollTo({ top: targetTop, behavior: scrollBehavior });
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
    'law-focus': 'comparison',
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
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 32) {
      setActiveNav('takeaways');
      return;
    }
    const headerHeight = siteHeader ? siteHeader.offsetHeight : 0;
    const probeY = headerHeight + window.innerHeight * 0.28;
    let currentKey = 'hero';

    trackedSections.forEach((sec) => {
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

  const animatedWindows = document.querySelectorAll('.xp-win-animate');
  if (animatedWindows.length > 0) {
    if (prefersReducedMotion.matches || !('IntersectionObserver' in window)) {
      animatedWindows.forEach((win) => win.classList.add('is-entered'));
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

      animatedWindows.forEach((win) => {
        const rect = win.getBoundingClientRect();
        if (rect.top < window.innerHeight * 0.95) {
          win.classList.add('is-ready');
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
  const passProgressBlocks = Array.from(document.querySelectorAll('#pass-progress-track .xp-led-block'));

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
        const activePanel = target === 'before' ? passBefore : passAfter;
        if (!prefersReducedMotion.matches && typeof activePanel.animate === 'function') {
          activePanel.animate(
            [
              { opacity: 0, transform: 'translateY(6px)' },
              { opacity: 1, transform: 'translateY(0)' }
            ],
            { duration: 200, easing: 'ease-out' }
          );
        }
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
      timelineLineFill.style.transform = 'scaleY(1)';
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
        if (!firstNode || !lastNode) {
          return;
        }
        const firstRect = firstNode.getBoundingClientRect();
        const lastRect = lastNode.getBoundingClientRect();
        const startY = firstRect.top + firstRect.height / 2;
        const endY = lastRect.top + lastRect.height / 2;
        const span = Math.max(1, endY - startY);
        const focusY = window.innerHeight * 0.62;
        const progress = Math.min(1, Math.max(0, (focusY - startY) / span));

        timelineLineFill.style.transform = `scaleY(${progress.toFixed(4)})`;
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

        if (match && shouldAnimate && !prefersReducedMotion.matches && typeof card.animate === 'function') {
          card.animate(
            [
              { opacity: 0, transform: 'translateY(8px)' },
              { opacity: 1, transform: 'translateY(0)' }
            ],
            { duration: 200, easing: 'ease-out' }
          );
        }

        if (!match) {
          const cardToggle = card.querySelector('.example-toggle');
          const cardBox = card.querySelector('.example-box');
          if (cardToggle && cardBox && !cardBox.hidden) {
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
      target.hidden = !nextExpanded;
      if (nextExpanded && !prefersReducedMotion.matches && typeof target.animate === 'function') {
        target.animate(
          [
            { opacity: 0, transform: 'translateY(6px)' },
            { opacity: 1, transform: 'translateY(0)' }
          ],
          { duration: 180, easing: 'ease-out' }
        );
      }
      requestProgressUpdate();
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

      if (!prefersReducedMotion.matches && typeof panel.animate === 'function') {
        panel.animate(
          [
            { opacity: 0, transform: 'translateY(8px)' },
            { opacity: 1, transform: 'translateY(0)' }
          ],
          { duration: 220, easing: 'ease-out' }
        );
      }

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

      if (!prefersReducedMotion.matches && typeof front.animate === 'function') {
        front.animate(
          [
            { opacity: 0, transform: 'translateY(8px)' },
            { opacity: 1, transform: 'translateY(0)' }
          ],
          { duration: 200, easing: 'ease-out' }
        );
      }

      toggle.focus();
      requestProgressUpdate();
    });
  });

  const backToTopBtn = document.getElementById('back-to-top');
  if (backToTopBtn) {
    backToTopBtn.addEventListener('click', () => {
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
      target.hidden = !nextExpanded;

      if (nextExpanded && !prefersReducedMotion.matches && typeof target.animate === 'function') {
        target.animate(
          [
            { opacity: 0, transform: 'translateY(6px)' },
            { opacity: 1, transform: 'translateY(0)' }
          ],
          { duration: 180, easing: 'ease-out' }
        );
      }

      if (typeof window.__syncTimelineLayout === 'function') {
        window.__syncTimelineLayout();
      }
      requestProgressUpdate();
    });
  });
});
