'use strict';
// Бот
// Умный предиктивный Physics Trajectory Bot
function updateSmartBot() {
    if (!mhState.botEnabled || !player || player.dead || !activeLevel) return;
    const dtSim = 1 / 60;
    const evaluate = (pressNow, holdFuture) => {
        const sim = { ...player };
        const savedDash = dashActive;
        const pts = [];
        if (pressNow) {
            if (sim.mode === 'cube' && sim.onGround) { sim.vy = 14.8 * sim.grav; sim.onGround = false; }
            else if (sim.mode === 'ball' && sim.onGround) { sim.grav *= -1; sim.vy = 2.5 * sim.grav; sim.onGround = false; }
            else if (sim.mode === 'ufo') { sim.vy = 10.5 * sim.grav; }
            else if (sim.mode === 'spider' && sim.onGround) { performSpiderTeleport(sim); }
        }
        for (let s = 0; s < 55; s++) {
            stepEntityPhysics(sim, dtSim, holdFuture, true);
            if (s % 3 === 0) pts.push({ x: sim.x, y: sim.y });
            if (sim.dead) { dashActive = savedDash; return { score: s - 500, pts }; }
        }
        const centerBonus = (sim.mode === 'ship' || sim.mode === 'wave') ? -Math.abs(sim.y - 4.0) * 2 : 0;
        dashActive = savedDash;
        return { score: 100 + centerBonus, pts };
    };

    // Проверка ближайшего орба
    const nearby = getNearbyObjects(player.x);
    for (const obj of nearby) {
        if (obj.type.startsWith('orb_') && !obj.used && Math.abs(player.x - obj.x) < 0.75 && Math.abs(player.y - obj.y) < 1.1) {
            handleActionPress(true);
            isHoldingInput = obj.type === 'orb_dash';
            return;
        }
    }

    const optCoast = evaluate(false, false);
    const optHold = evaluate(false, true);
    const optJump = evaluate(true, false);

    if (optJump.score > optCoast.score && optJump.score >= optHold.score) {
        handleActionPress(true);
        isHoldingInput = false;
        mhState.botTrajectory = optJump.pts;
    } else if (optHold.score > optCoast.score) {
        isHoldingInput = true;
        mhState.botTrajectory = optHold.pts;
    } else {
        isHoldingInput = false;
        mhState.botTrajectory = optCoast.pts;
    }
}
