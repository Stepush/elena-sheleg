/** Exact critically damped spring for a stationary target over this time step. */
export function stepLight(state, target, seconds) {
 const dt = Math.max(0, Math.min(seconds, .05));
 const omega = 9;
 const destination = Math.max(-1, Math.min(1, target));
 const offset = state.value - destination;
 const impulse = (state.velocity + omega * offset) * dt;
 const decay = Math.exp(-omega * dt);
 return {
  value: destination + (offset + impulse) * decay,
  velocity: (state.velocity - omega * impulse) * decay,
 };
}

export function lightSettled(state, target) {
 return Math.abs(state.value - target) < .0001 && Math.abs(state.velocity) < .0005;
}
