document.addEventListener('DOMContentLoaded', () => {
    const header = document.querySelector('header');
    const nav = header?.querySelector('nav');
    const menuToggle = document.querySelector('.menu-toggle');
    const themeToggle = document.querySelector('.theme-toggle');
    const body = document.body;
    const root = document.documentElement;
    const storageKey = 'bay-theme';
    const mobileQuery =
        window.matchMedia?.('(max-width: 900px)') ??
        { matches: false, addEventListener: () => {}, addListener: () => {} };
    const storedTheme = (() => {
        try {
            return window.localStorage.getItem(storageKey);
        } catch {
            return null;
        }
    })();
    const prefersDark =
        window.matchMedia?.('(prefers-color-scheme: dark)') ??
        { matches: false, addEventListener: () => {}, addListener: () => {} };

    const updateThemeToggle = (theme) => {
        if (!themeToggle) {
            return;
        }
        const isDark = theme === 'dark';
        const label = themeToggle.querySelector('.theme-toggle__label');
        themeToggle.setAttribute('aria-pressed', String(isDark));
        themeToggle.setAttribute('aria-label', isDark ? 'Activate light mode' : 'Activate dark mode');
        if (label) {
            label.textContent = isDark ? 'Light mode' : 'Dark mode';
        }
    };

    const applyTheme = (theme, { remember = true } = {}) => {
        const normalized = theme === 'dark' ? 'dark' : 'light';
        body.dataset.theme = normalized;
        updateThemeToggle(normalized);
        if (remember) {
            try {
                window.localStorage.setItem(storageKey, normalized);
            } catch {
                // Ignore storage errors (e.g. private browsing)
            }
        }
    };

    const initialTheme = storedTheme ?? (prefersDark.matches ? 'dark' : 'light');
    applyTheme(initialTheme, { remember: Boolean(storedTheme) });

    if (!storedTheme) {
        const handlePreferenceChange = (event) => {
            const isDarkPreferred = event?.matches ?? prefersDark.matches;
            applyTheme(isDarkPreferred ? 'dark' : 'light', { remember: false });
        };

        if (typeof prefersDark.addEventListener === 'function') {
            prefersDark.addEventListener('change', handlePreferenceChange);
        } else if (typeof prefersDark.addListener === 'function') {
            prefersDark.addListener(handlePreferenceChange);
        }
    }

    if (themeToggle) {
        themeToggle.addEventListener('click', () => {
            const nextTheme = body.dataset.theme === 'dark' ? 'light' : 'dark';
            applyTheme(nextTheme);
        });
    }

    if (menuToggle && nav) {
        const syncNavAria = () => {
            if (mobileQuery.matches) {
                const isOpen = nav.classList.contains('open');
                nav.setAttribute('aria-hidden', String(!isOpen));
                body.classList.toggle('nav-open', isOpen);
            } else {
                nav.removeAttribute('aria-hidden');
                menuToggle.setAttribute('aria-expanded', 'false');
                body.classList.remove('nav-open');
            }
        };

        const setMenuState = (isOpen) => {
            nav.classList.toggle('open', isOpen);
            menuToggle.setAttribute('aria-expanded', String(isOpen));
            syncNavAria();
        };

        setMenuState(false);

        menuToggle.addEventListener('click', () => {
            const willOpen = !nav.classList.contains('open');
            setMenuState(willOpen);
        });

        nav.addEventListener('click', (event) => {
            if (event.target instanceof HTMLAnchorElement) {
                setMenuState(false);
            }
        });

        document.addEventListener('keyup', (event) => {
            if (event.key === 'Escape') {
                setMenuState(false);
            }
        });

        const handleViewportChange = (event) => {
            if (!event.matches) {
                nav.classList.remove('open');
            }
            syncNavAria();
        };

        if (typeof mobileQuery.addEventListener === 'function') {
            mobileQuery.addEventListener('change', handleViewportChange);
        } else if (typeof mobileQuery.addListener === 'function') {
            mobileQuery.addListener(handleViewportChange);
        }

        syncNavAria();
    }

    if (header) {
        const applyHeaderOffset = () => {
            const rect = header.getBoundingClientRect?.();
            const offset = rect?.height ?? header.offsetHeight;
            if (Number.isFinite(offset) && offset > 0) {
                root.style.setProperty('--header-offset', `${offset}px`);
            }
        };

        const scheduleHeaderOffset = () => {
            const raf = window.requestAnimationFrame?.bind(window);
            if (raf) {
                raf(applyHeaderOffset);
            } else {
                window.setTimeout(applyHeaderOffset, 16);
            }
        };

        applyHeaderOffset();
        scheduleHeaderOffset();
        window.addEventListener('resize', scheduleHeaderOffset, { passive: true });
        window.addEventListener('load', scheduleHeaderOffset, { passive: true });

        if (typeof ResizeObserver === 'function') {
            const resizeObserver = new ResizeObserver(scheduleHeaderOffset);
            resizeObserver.observe(header);
        }

        const updateHeaderState = () => {
            if (window.scrollY > 24) {
                header.classList.add('is-scrolled');
            } else {
                header.classList.remove('is-scrolled');
            }
        };

        updateHeaderState();
        window.addEventListener('scroll', updateHeaderState, { passive: true });
    }

    // Reveal-on-scroll animations
    const isReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const sections = Array.from(document.querySelectorAll('section'));
    const allReveals = Array.from(document.querySelectorAll('.reveal'));

    // Assign staggered delays per section for clearer effect
    sections.forEach(section => {
        const items = Array.from(section.querySelectorAll('.reveal'));
        items.forEach((el, idx) => {
            const custom = el.getAttribute('data-reveal-delay');
            const delay = custom ? parseInt(custom, 10) : (160 * idx);
            el.style.setProperty('--reveal-delay', `${Math.max(0, delay)}ms`);
        });
    });

    if (allReveals.length) {
        if (isReduced || !('IntersectionObserver' in window)) {
            allReveals.forEach(el => el.classList.add('reveal--visible'));
        } else {
            const io = new IntersectionObserver((entries) => {
                entries.forEach(entry => {
                    if (entry.isIntersecting) {
                        entry.target.classList.add('reveal--visible');
                    } else {
                        // Hide again when scrolling out for repeated reveals
                        entry.target.classList.remove('reveal--visible');
                    }
                });
            }, {
                root: null,
                rootMargin: '0px 0px -15% 0px',
                threshold: 0.15
            });

            allReveals.forEach(el => io.observe(el));
        }
    }
});
