// Runs before the page is drawn, so the buttons don't change in front of the user.
if (!/Windows/i.test(navigator.userAgent)) {
    document.documentElement.classList.add('other-os');
}


