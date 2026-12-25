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
