/**
 * Minimalne sprężyny w duchu „Designing Fluid Interfaces” (WWDC 2018):
 * - parametry projektowe: tłumienie (damping ratio, 1 = bez odbicia) i „response” (szybkość w sekundach – to nie czas trwania),
 * - animacja zawsze startuje z bieżącej wartości i przejmuje prędkość gestu,
 * - każdą animację można przerwać i przekierować w dowolnej chwili (zwracana funkcja stop).
 * Bez zależności – requestAnimationFrame, tylko transform/opacity po stronie wywołującego.
 */
export interface SpringOptions {
  from: number
  to: number
  /** prędkość początkowa w jednostkach/s (np. px/s z gestu) */
  velocity?: number
  /** 1 = krytycznie tłumiona (domyślnie); < 1 = lekkie odbicie – tylko gdy gest niósł pęd */
  damping?: number
  /** szybkość dojścia do celu w sekundach (Apple: 0.3–0.4) */
  response?: number
  onUpdate: (value: number, velocity: number) => void
  onComplete?: () => void
}

export const prefersReducedMotion = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

export function spring({ from, to, velocity = 0, damping = 1, response = 0.35, onUpdate, onComplete }: SpringOptions): () => void {
  if (prefersReducedMotion()) { onUpdate(to, 0); onComplete?.(); return () => {} }
  const stiffness = (2 * Math.PI / response) ** 2
  const friction = (4 * Math.PI * damping) / response
  let x = from, v = velocity, last = performance.now(), raf = 0, stopped = false
  const step = (t: number) => {
    if (stopped) return
    let dt = Math.min(0.064, (t - last) / 1000); last = t
    // kilka mniejszych kroków dla stabilności przy dużej sztywności
    while (dt > 0) {
      const h = Math.min(dt, 1 / 240)
      const a = -stiffness * (x - to) - friction * v
      v += a * h; x += v * h; dt -= h
    }
    if (Math.abs(x - to) < 0.1 && Math.abs(v) < 2) { onUpdate(to, 0); onComplete?.(); return }
    onUpdate(x, v)
    raf = requestAnimationFrame(step)
  }
  raf = requestAnimationFrame(step)
  return () => { stopped = true; cancelAnimationFrame(raf) }
}

/** Rzut pędu – dokąd „rzucony” element by dojechał (funkcja z przykładowego kodu Apple). */
export const project = (velocity: number, decelerationRate = 0.998) => (velocity / 1000) * decelerationRate / (1 - decelerationRate)

/** Gumowa granica – im dalej za krawędź, tym słabiej element podąża za palcem. */
export const rubberband = (overshoot: number, dimension: number, c = 0.55) => (overshoot * dimension * c) / (dimension + c * Math.abs(overshoot))

/** Historia ruchu wskaźnika → prędkość w px/s z ostatnich ~100 ms. */
export function velocityTracker() {
  let pts: { t: number; v: number }[] = []
  return {
    push(v: number) { const t = performance.now(); pts.push({ t, v }); pts = pts.filter((p) => t - p.t < 100) },
    // tylko świeże próbki: gdy palec się zatrzymał przed puszczeniem, prędkość wynosi 0
    velocity() { const now = performance.now(); const live = pts.filter((p) => now - p.t < 100); if (live.length < 2) return 0; const a = live[0], b = live[live.length - 1]; return b.t === a.t ? 0 : ((b.v - a.v) / (b.t - a.t)) * 1000 },
    reset() { pts = [] },
  }
}
