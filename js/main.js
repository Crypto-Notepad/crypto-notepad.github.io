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
        const count = figures.length;
        const previous = carousel.querySelector('.previous');
        const next = carousel.querySelector('.next');
        const dots = carousel.querySelector('.dots');
        const smooth = !matchMedia('(prefers-reduced-motion: reduce)').matches;

        // It goes around: a copy of the last picture is before the first one, and a copy of the first is after the last
        const copy = (figure) => {
            const clone = figure.cloneNode(true);
            clone.ariaHidden = 'true';
            return clone;
        };
        const all = [copy(figures[count - 1]), ...figures, copy(figures[0])];
        slides.prepend(all[0]);
        slides.append(all[count + 1]);
        let position = 1;
        let isGoing = false; // to the position selected with a button
        let timer;

        const getStep = () => all[1].offsetLeft - all[0].offsetLeft;
        const jump = () => slides.scrollTo({ left: position * getStep(), behavior: 'instant' });

        const select = (value) => {
            position = value;
            const current = (position - 1 + count) % count;
            [...dots.children].forEach((dot, i) => dot.toggleAttribute('aria-current', i === current));
            // The next pictures are loaded before they are needed
            all.slice(Math.max(0, position - 1), position + 3).forEach((figure) => { figure.querySelector('img').loading = 'eager'; });
        };

        // From a copy to the same place at the real picture, nobody sees it
        const leaveCopy = () => {
            const shift = position === 0 ? count : position === count + 1 ? -count : 0;
            if (shift) {
                slides.scrollTo({ left: slides.scrollLeft + shift * getStep(), behavior: 'instant' });
                select(position + shift);
            }
        };

        const go = (value) => {
            select(value);
            isGoing = true;
            slides.scrollTo({ left: position * getStep(), behavior: smooth ? 'smooth' : 'instant' });
        };

        const move = (step) => {
            leaveCopy();
            go(position + step);
        };

        figures.forEach((figure, index) => {
            const dot = document.createElement('button');
            dot.type = 'button';
            dot.ariaLabel = `${index + 1} of ${count}: ${figure.querySelector('figcaption').textContent}`;
            dot.addEventListener('click', () => {
                leaveCopy();
                go(index + 1);
            });
            dots.append(dot);
        });

        const update = () => {
            // The next click stops the previous scrolling, that is not the end yet
            if (isGoing && Math.abs(slides.scrollLeft - position * getStep()) > 2) {
                return;
            }
            isGoing = false;
            select(Math.round(slides.scrollLeft / getStep()));
            leaveCopy();
        };

        previous.addEventListener('click', () => move(-1));
        next.addEventListener('click', () => move(1));
        // After the scrolling, because it passes other pictures on the way to the selected one
        if ('onscrollend' in window) {
            slides.addEventListener('scrollend', update);
        } else {
            slides.addEventListener('scroll', () => {
                clearTimeout(timer);
                timer = setTimeout(update, 150);
            }, { passive: true });
        }
        ['pointerdown', 'wheel'].forEach((name) => slides.addEventListener(name, () => { isGoing = false; }, { passive: true }));
        slides.addEventListener('keydown', (event) => {
            const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
            if (step) {
                event.preventDefault();
                move(step);
            }
        });
        [previous, next, dots].forEach((element) => { element.hidden = false; });
        // Also shows the first picture at the start
        new ResizeObserver(jump).observe(slides);
        // Not before the pictures are near, otherwise all of them would be loaded with the page
        new IntersectionObserver((entries, observer) => {
            if (entries.some((entry) => entry.isIntersecting)) {
                observer.disconnect();
                select(position);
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
