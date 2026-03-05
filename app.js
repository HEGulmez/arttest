document.addEventListener("DOMContentLoaded", function () {
    const sidebarList = document.getElementById("step-list");
    const canvas = document.getElementById("art-canvas");
    const ctx = canvas.getContext("2d", { alpha: false });
    const stepCounter = document.getElementById("step-counter");

    const btnPlay = document.getElementById("btn-play");
    const btnPrev = document.getElementById("btn-prev");
    const btnNext = document.getElementById("btn-next");
    const iconPlay = document.getElementById("icon-play");
    const iconPause = document.getElementById("icon-pause");
    const speedSelect = document.getElementById("speed-select");

    let playing = false;
    let playInterval = null;
    let currentStep = 0;

    // Static Vercel version: Load data from explicitly imported data.js
    const path = window.stringArtStaticPath || [];
    if (path.length === 0) {
        alert("No static path found in data.js! Please check your file.");
        return;
    }
    const totalSteps = path.length - 1;

    // Setup Canvas
    const canvasSize = 800; // Fixed internal resolution, auto scales via CSS
    canvas.width = canvasSize;
    canvas.height = canvasSize;

    // Mathematically generate the same 240 pegs for the 800x800 canvas
    function generatePegs() {
        const numPegs = 240;
        const radius = 398;   // Canvas radius is 400, leaving 2px padding for dots
        const cx = 400;       // Canvas center X
        const cy = 400;       // Canvas center Y

        const outPegs = [];
        const v = (2 * Math.PI) / numPegs;
        let m = 0;

        for (let i = 0; i < numPegs; i++) {
            outPegs.push({
                x: cx + radius * Math.cos(m),
                y: cy + radius * Math.sin(m)
            });
            m -= v; // Counter-clockwise math from the main generator
        }
        return outPegs;
    }

    const pegs = generatePegs();
    const scale = 1; // It's already generated for 800x800, no scaling needed.

    // Helper: Filo-Arte Quadrant Naming (A, B, C, D)
    function getPegName(idx) {
        if (idx < 0) return "N/A";
        // Mathematics dictate m -= v so pegs generate CCW starting at 3:00.
        // 0-59: Top-Right (B), 60-119: Top-Left (A), 120-179: Bottom-Left (D), 180-239: Bottom-Right (C)
        const qNames = ["B", "A", "D", "C"];
        const qIdx = Math.floor(idx / 60);
        // (60 - (idx % 60)) reverses the CCW enumeration, making the numbers increase Clockwise
        return qNames[qIdx] + (60 - (idx % 60));
    }

    const centralLabel = document.getElementById("central-step-label");

    // Populate Sidebar
    let stepElements = [];
    if (path.length > 0) {
        for (let i = 0; i < path.length; i++) {
            const pegIdx = path[i];
            const pegName = getPegName(pegIdx);

            const div = document.createElement("div");
            div.className = "step-item";
            div.innerText = `${i} - ${pegName}`;
            div.dataset.index = i;

            div.addEventListener("click", () => {
                pause();
                currentStep = i;
                render();
            });

            sidebarList.appendChild(div);
            stepElements.push(div);
        }
    }

    // Render logic
    function render() {
        if (currentStep < 0) currentStep = 0;
        if (currentStep > totalSteps) currentStep = totalSteps;

        // Background
        ctx.fillStyle = "#000000";
        ctx.fillRect(0, 0, canvasSize, canvasSize);

        // Draw Pegs very faintly
        ctx.fillStyle = "#333333";
        for (let i = 0; i < pegs.length; i++) {
            ctx.beginPath();
            ctx.arc(pegs[i].x * scale, pegs[i].y * scale, 1.5, 0, Math.PI * 2);
            ctx.fill();
        }

        // Draw Past Lines (faint white)
        ctx.strokeStyle = "rgba(255, 255, 255, 0.15)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let i = 0; i < currentStep; i++) {
            const p1 = pegs[path[i]];
            const p2 = pegs[path[i + 1]];
            if (p1 && p2) {
                ctx.moveTo(p1.x * scale, p1.y * scale);
                ctx.lineTo(p2.x * scale, p2.y * scale);
            }
        }
        ctx.stroke();

        // Draw The Current/Latest Line (solid blue/cyan to match Filo Arte pointer style)
        if (currentStep > 0) {
            const p1 = pegs[path[currentStep - 1]];
            const p2 = pegs[path[currentStep]];
            if (p1 && p2) {
                ctx.strokeStyle = "#00aaff";
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(p1.x * scale, p1.y * scale);
                ctx.lineTo(p2.x * scale, p2.y * scale);
                ctx.stroke();

                // Draw Blue Arrowhead pointing to p2
                const dx = p2.x - p1.x;
                const dy = p2.y - p1.y;
                const angle = Math.atan2(dy, dx);
                const headLen = 14;
                ctx.fillStyle = "#00aaff";
                ctx.beginPath();
                ctx.moveTo(p2.x * scale, p2.y * scale);
                ctx.lineTo(p2.x * scale - headLen * Math.cos(angle - Math.PI / 6), p2.y * scale - headLen * Math.sin(angle - Math.PI / 6));
                ctx.lineTo(p2.x * scale - headLen * Math.cos(angle + Math.PI / 6), p2.y * scale - headLen * Math.sin(angle + Math.PI / 6));
                ctx.fill();

                // Target Dot (Red)
                ctx.fillStyle = "#ff0000";
                ctx.beginPath();
                ctx.arc(p2.x * scale, p2.y * scale, 5, 0, Math.PI * 2);
                ctx.fill();

                // Update central huge label
                centralLabel.innerText = getPegName(path[currentStep]);
            }
        } else {
            centralLabel.innerText = "START";
        }

        // Update UI
        stepCounter.innerText = `${currentStep} / ${totalSteps}`;

        // Update Sidebar highlighting
        stepElements.forEach(el => el.classList.remove("active"));
        if (stepElements[currentStep]) {
            stepElements[currentStep].classList.add("active");
            // Auto scroll sidebar
            stepElements[currentStep].scrollIntoView({ behavior: "smooth", block: "center" });
        }
    }

    function play() {
        if (currentStep >= totalSteps) currentStep = 0;
        playing = true;
        iconPlay.style.display = "none";
        iconPause.style.display = "block";

        const speedMs = parseInt(speedSelect.value) || 50;

        playInterval = setInterval(() => {
            if (!playing) return;
            currentStep++;
            render();
            if (currentStep >= totalSteps) pause();
        }, speedMs);
    }

    function pause() {
        playing = false;
        iconPlay.style.display = "block";
        iconPause.style.display = "none";
        clearInterval(playInterval);
    }

    // Controls
    btnPlay.addEventListener("click", () => {
        if (playing) pause(); else play();
    });

    btnPrev.addEventListener("click", () => {
        pause();
        currentStep--;
        render();
    });

    btnNext.addEventListener("click", () => {
        pause();
        currentStep++;
        if (currentStep > totalSteps) currentStep = totalSteps;
        render();
    });

    speedSelect.addEventListener("change", () => {
        if (playing) {
            pause();
            play();
        }
    });

    // Initial render
    currentStep = totalSteps; // Start at the end
    render();
});
