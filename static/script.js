// PHISHGUARD - INTERACTIONS & BINARY BACKGROUND ANIMATION

function attachLoadingState(formId, buttonId, inputId) {
    const form = document.getElementById(formId);
    const button = document.getElementById(buttonId);
    const input = document.getElementById(inputId);

    if (!form || !button || !input) {
        return;
    }

    form.addEventListener("submit", function () {
        if (!input.value.trim()) {
            return;
        }

        button.disabled = true;
        button.innerHTML = `
            <span class="loader"></span>
            ANALYZING...
        `;
    });
}

function initNavbarScroll() {
    const navbar = document.querySelector(".navbar");
    if (!navbar) {
        return;
    }

    const updateNavbar = () => {
        navbar.classList.toggle("scrolled", window.scrollY > 12);
    };

    updateNavbar();
    window.addEventListener("scroll", updateNavbar, { passive: true });
}

function initRevealAnimations(reducedMotion) {
    const revealEls = document.querySelectorAll(".reveal");
    if (!revealEls.length) {
        return;
    }

    if (reducedMotion || !("IntersectionObserver" in window)) {
        revealEls.forEach((el) => el.classList.add("is-visible"));
        return;
    }

    const observer = new IntersectionObserver(
        (entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    entry.target.classList.add("is-visible");
                    observer.unobserve(entry.target);
                }
            });
        },
        { threshold: 0.12, rootMargin: "0px 0px -30px 0px" }
    );

    revealEls.forEach((el) => observer.observe(el));
}

function initScoreCounters(reducedMotion) {
    if (reducedMotion) {
        return;
    }

    const scoreEls = document.querySelectorAll(".score[data-target]");
    scoreEls.forEach((el) => {
        const target = parseInt(el.dataset.target, 10);
        if (Number.isNaN(target) || target <= 0) {
            return;
        }

        const duration = 700;
        const start = performance.now();

        function tick(now) {
            const progress = Math.min((now - start) / duration, 1);
            const eased = 1 - Math.pow(1 - progress, 3);
            const current = Math.round(target * eased);
            el.innerHTML = `${current}<small>/100</small>`;

            if (progress < 1) {
                requestAnimationFrame(tick);
            }
        }

        requestAnimationFrame(tick);
    });
}

function initBinaryBackground(reducedMotion) {
    const canvas = document.getElementById("binaryCanvas");
    if (!canvas) {
        return;
    }

    const ctx = canvas.getContext("2d");
    if (!ctx) {
        return;
    }

    let width = 0;
    let height = 0;
    let streams = [];
    let animationFrameId = null;
    let lastTime = performance.now();

    const mouse = {
        x: -9999,
        y: -9999,
        active: false
    };

    const columnSpacing = 24;

    function createStream(colIndex, randomizeY) {
        const depth = Math.random(); // 0 = far/subtle, 1 = near/bright
        const fontSize = Math.round(12 + depth * 5);
        const speed = 28 + depth * 72; // px per second
        const length = Math.floor(8 + Math.random() * 14);
        const isMint = Math.random() < 0.24;

        const digits = Array.from({ length }, () => (Math.random() < 0.5 ? "0" : "1"));

        return {
            x: colIndex * columnSpacing + columnSpacing * 0.5 + (Math.random() - 0.5) * 6,
            y: randomizeY
                ? Math.random() * (height + length * fontSize) - length * fontSize * 0.5
                : -Math.random() * height * 0.6,
            depth,
            fontSize,
            lineHeight: fontSize * 1.35,
            speed,
            length,
            isMint,
            digits,
            flipTimer: Math.random() * 0.4
        };
    }

    function setupCanvas() {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        width = window.innerWidth;
        height = window.innerHeight;

        canvas.width = Math.floor(width * dpr);
        canvas.height = Math.floor(height * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        const colCount = Math.ceil(width / columnSpacing);
        streams = [];
        for (let i = 0; i < colCount; i++) {
            streams.push(createStream(i, true));
            if (Math.random() < 0.45) {
                const second = createStream(i, true);
                second.y -= height * 0.5;
                streams.push(second);
            }
        }
    }

    function drawFrame(dt) {
        ctx.clearRect(0, 0, width, height);
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";

        for (let i = 0; i < streams.length; i++) {
            const s = streams[i];

            if (!reducedMotion) {
                s.y += s.speed * dt;
                s.flipTimer += dt;

                if (s.flipTimer > 0.14) {
                    s.flipTimer = 0;
                    const idx = Math.floor(Math.random() * s.digits.length);
                    s.digits[idx] = s.digits[idx] === "0" ? "1" : "0";
                }

                const totalHeight = s.length * s.lineHeight;
                if (s.y - totalHeight > height + 20) {
                    const colIndex = Math.floor(s.x / columnSpacing);
                    streams[i] = createStream(colIndex, false);
                    continue;
                }
            }

            ctx.font = `600 ${s.fontSize}px "Consolas", "Courier New", monospace`;

            for (let j = 0; j < s.length; j++) {
                const charY = s.y - j * s.lineHeight;
                if (charY < -s.lineHeight || charY > height + s.lineHeight) {
                    continue;
                }

                const trailFade = 1 - j / s.length;
                let alpha = (0.06 + s.depth * 0.22) * Math.pow(trailFade, 1.35);

                // Interactive proximity glow near cursor
                let mouseBoost = 0;
                if (mouse.active) {
                    const dx = s.x - mouse.x;
                    const dy = charY - mouse.y;
                    const distSq = dx * dx + dy * dy;
                    const radius = 160;
                    if (distSq < radius * radius) {
                        mouseBoost = (1 - Math.sqrt(distSq) / radius) * 0.45;
                        alpha = Math.min(0.85, alpha + mouseBoost);
                    }
                }

                if (j === 0) {
                    // Bright leading digit
                    const headAlpha = Math.min(0.9, 0.28 + s.depth * 0.42 + mouseBoost);
                    ctx.shadowBlur = 10 + s.depth * 8;
                    ctx.shadowColor = s.isMint
                        ? `rgba(0, 229, 160, ${headAlpha})`
                        : `rgba(0, 212, 255, ${headAlpha})`;
                    ctx.fillStyle = s.isMint
                        ? `rgba(170, 255, 225, ${headAlpha})`
                        : `rgba(185, 244, 255, ${headAlpha})`;
                } else {
                    ctx.shadowBlur = 0;
                    ctx.fillStyle = s.isMint
                        ? `rgba(0, 229, 160, ${alpha})`
                        : `rgba(0, 212, 255, ${alpha})`;
                }

                ctx.fillText(s.digits[j], s.x, charY);
            }
        }

        ctx.shadowBlur = 0;
    }

    function loop(now) {
        const dt = Math.min((now - lastTime) / 1000, 0.05);
        lastTime = now;
        drawFrame(dt);
        animationFrameId = requestAnimationFrame(loop);
    }

    setupCanvas();

    if (reducedMotion) {
        drawFrame(0);
    } else {
        lastTime = performance.now();
        animationFrameId = requestAnimationFrame(loop);
    }

    window.addEventListener("resize", () => {
        setupCanvas();
        if (reducedMotion) {
            drawFrame(0);
        }
    });

    window.addEventListener(
        "mousemove",
        (e) => {
            mouse.x = e.clientX;
            mouse.y = e.clientY;
            mouse.active = true;
        },
        { passive: true }
    );

    window.addEventListener("mouseleave", () => {
        mouse.active = false;
    });

    document.addEventListener("visibilitychange", () => {
        if (reducedMotion) {
            return;
        }
        if (document.hidden) {
            if (animationFrameId) {
                cancelAnimationFrame(animationFrameId);
                animationFrameId = null;
            }
        } else if (!animationFrameId) {
            lastTime = performance.now();
            animationFrameId = requestAnimationFrame(loop);
        }
    });
}

document.addEventListener("DOMContentLoaded", () => {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    attachLoadingState("scanForm", "scanButton", "urlInput");
    attachLoadingState("emailForm", "emailButton", "emailInput");
    initNavbarScroll();
    initRevealAnimations(reducedMotion);
    initScoreCounters(reducedMotion);
    initBinaryBackground(reducedMotion);
});
