import {useEffect, useRef} from "react";

const DURATION = 500;
const EASING = "cubic-bezier(.32, .72, 0, 1)"; // --ease in App.css
const DISTANCE = "20px";
// Between neighbors in a row
const STAGGER = 50;

// Blocks that have been on the screen since the site was opened, by their data-rise
const seenBlocks = new Set();

/**
 * Makes the blocks inside an element rise into place when they scroll into view for the first time. Returns a ref for
 * the element; each block needs a unique `data-rise`. What is on the screen when the page opens stays in place, and so
 * does everything seen before, which keeps Back and the opening animation of a post calm.
 */
function useRisingBlocks() {
    const ref = useRef(null);

    useEffect(() => {
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

        const observer = new IntersectionObserver(entries => {
            const rows = new Map();
            for (const {target, isIntersecting, boundingClientRect: {top}} of entries) {
                // Below the screen, or above it after going back to a scrolled page
                if (!isIntersecting) {
                    if (top > 0) target.dataset.waiting = "";
                    continue;
                }

                observer.unobserve(target);
                seenBlocks.add(target.dataset.rise);
                if (!("waiting" in target.dataset)) continue;

                delete target.dataset.waiting;
                const column = rows.get(top) ?? 0;
                rows.set(top, column + 1);
                // `translate` leaves `transform` to the hover effect of the cards
                target.animate([{opacity: 0, translate: `0 ${DISTANCE}`}, {opacity: 1, translate: "0 0"}],
                    {duration: DURATION, easing: EASING, delay: column * STAGGER, fill: "backwards"});
            }
        });

        const blocks = [...ref.current.querySelectorAll("[data-rise]")].filter(({dataset}) => !seenBlocks.has(dataset.rise));
        blocks.forEach(block => observer.observe(block));

        return () => {
            observer.disconnect();
            blocks.forEach(block => delete block.dataset.waiting);
        };
    }, []);

    return ref;
}

export default useRisingBlocks;
