// Runs before the page is drawn, so the buttons don't change in front of the user.
// iPadOS introduces itself as a Mac, but no Mac has a touch screen.
if (/Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)) {
    document.documentElement.classList.add('phone');
} else if (!/Windows/i.test(navigator.userAgent)) {
    document.documentElement.classList.add('other-os');
}

