(() => {
    const siteUrl = 'https://crypto-notepad.github.io/';
    const cacheKey = 'crypto-notepad-release';
    const cacheTime = 60 * 60 * 1000;

    const show = (id, text) => {
        const element = document.getElementById(id);
        element.textContent = text;
        element.closest('li').hidden = false;
    };

    const showRelease = ({ version, size, downloads }) => {
        show('version', version);
        show('size', `${(size / 1024 / 1024).toFixed(1)} MB`);
        show('downloads', `${downloads.toLocaleString('en-US')} downloads`);
    };

    const readCache = () => {
        try {
            return JSON.parse(localStorage.getItem(cacheKey));
        } catch {
            return null;
        }
    };

    const loadRelease = async () => {
        const cached = readCache();
        if (cached) {
            showRelease(cached);
            if (Date.now() - cached.time < cacheTime) {
                return;
            }
        }
        const response = await fetch('https://api.github.com/repos/Crypto-Notepad/Crypto-Notepad/releases?per_page=100');
        if (!response.ok) {
            return;
        }
        const releases = await response.json();
        const latest = releases.find((release) => !release.draft && !release.prerelease);
        const release = {
            version: latest.tag_name,
            size: latest.assets.find((asset) => asset.name === 'Crypto.Notepad.zip').size,
            downloads: releases.flatMap((item) => item.assets).reduce((sum, asset) => sum + asset.download_count, 0),
            time: Date.now()
        };
        showRelease(release);
        try {
            localStorage.setItem(cacheKey, JSON.stringify(release));
        } catch {
            // The page works without the cache
        }
    };

    // The details are optional, so the page just doesn't show them if GitHub is not available
    loadRelease().catch(() => {});

    // Without the script the pictures can still be scrolled
    const startCarousel = (carousel) => {
        const slides = carousel.querySelector('.slides');
        const figures = [...slides.children];
        const previous = carousel.querySelector('.previous');
        const next = carousel.querySelector('.next');
        const dots = carousel.querySelector('.dots');
        const smooth = !matchMedia('(prefers-reduced-motion: reduce)').matches;
        let current = 0;
        let timer;

        const select = (index) => {
            current = Math.max(0, Math.min(figures.length - 1, index));
            previous.disabled = current === 0;
            next.disabled = current === figures.length - 1;
            [...dots.children].forEach((dot, i) => dot.toggleAttribute('aria-current', i === current));
            // The next pictures are loaded before they are needed
            figures.slice(current, current + 3).forEach((figure) => { figure.querySelector('img').loading = 'eager'; });
        };

        const go = (index) => {
            select(index);
            slides.scrollTo({ left: figures[current].offsetLeft - figures[0].offsetLeft, behavior: smooth ? 'smooth' : 'auto' });
        };

        figures.forEach((figure, index) => {
            const dot = document.createElement('button');
            dot.type = 'button';
            dot.ariaLabel = `${index + 1} of ${figures.length}: ${figure.querySelector('figcaption').textContent}`;
            dot.addEventListener('click', () => go(index));
            dots.append(dot);
        });

        const update = () => select(Math.round(slides.scrollLeft / (figures[1].offsetLeft - figures[0].offsetLeft)));

        previous.addEventListener('click', () => go(current - 1));
        next.addEventListener('click', () => go(current + 1));
        // After the scrolling, because it passes other pictures on the way to the selected one
        if ('onscrollend' in window) {
            slides.addEventListener('scrollend', update);
        } else {
            slides.addEventListener('scroll', () => {
                clearTimeout(timer);
                timer = setTimeout(update, 150);
            }, { passive: true });
        }
        slides.addEventListener('keydown', (event) => {
            const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
            if (step) {
                event.preventDefault();
                go(current + step);
            }
        });
        [previous, next, dots].forEach((element) => { element.hidden = false; });
        previous.disabled = true;
        // Not before the pictures are near, otherwise all of them would be loaded with the page
        new IntersectionObserver((entries, observer) => {
            if (entries.some((entry) => entry.isIntersecting)) {
                observer.disconnect();
                select(current);
            }
        }, { rootMargin: '300px' }).observe(carousel);
    };

    document.querySelectorAll('.carousel').forEach(startCarousel);

    // Without this function the buttons open a new email with the link
    if (navigator.share) {
        document.querySelectorAll('.send').forEach((button) => {
            button.addEventListener('click', (event) => {
                event.preventDefault();
                navigator.share({ title: 'Crypto Notepad', url: siteUrl }).catch(() => {});
            });
        });
    }
})();
