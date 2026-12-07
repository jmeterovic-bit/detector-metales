// Lógica del detector, sin interfaz ni sensores (se prueba con `npm test`).
//
// El magnetómetro mide el campo magnético en µT (x, y, z). Lejos de todo metal solo mide el de la
// Tierra (~50 µT en Montreal). El hierro y el acero cercanos lo desvían: esa diferencia con la
// calibración es la señal. Aluminio, cobre, latón y madera no cambian el campo.

export const MODOS = {
  // Compara solo la intensidad total: girar el teléfono casi no la cambia.
  estable: 'estable',
  // Compara el vector completo: nota más cosas, pero girar el teléfono también cuenta como señal.
  sensible: 'sensible'
};

export const MUESTRAS_CALIBRACION = 40; // ~0,8 s a 50 lecturas por segundo
export const SUAVIZADO = 0.3; // peso de la lectura nueva en el promedio móvil

export function magnitud({ x, y, z }) {
  return Math.sqrt(x * x + y * y + z * z);
}

// Promedio y ruido (desviación de la intensidad) de las muestras tomadas lejos del metal.
export function calibrar(muestras) {
  if (!muestras.length) throw new Error('Sin lecturas del sensor');
  const n = muestras.length;
  const v = { x: 0, y: 0, z: 0 };
  for (const m of muestras) { v.x += m.x; v.y += m.y; v.z += m.z; }
  v.x /= n; v.y /= n; v.z /= n;
  const mags = muestras.map(magnitud);
  const media = mags.reduce((a, b) => a + b, 0) / n;
  const varianza = mags.reduce((a, b) => a + (b - media) ** 2, 0) / n;
  return { vector: v, magnitud: media, ruido: Math.sqrt(varianza) };
}

// Diferencia en µT entre la lectura y la calibración, según el modo.
export function diferencia(lectura, base, modo = MODOS.estable) {
  if (modo === MODOS.sensible) {
    return magnitud({ x: lectura.x - base.vector.x, y: lectura.y - base.vector.y, z: lectura.z - base.vector.z });
  }
  return Math.abs(magnitud(lectura) - base.magnitud);
}

// Promedio móvil exponencial: quita el temblor del sensor sin retrasar mucho la señal.
export function suavizar(anterior, nuevo, alfa = SUAVIZADO) {
  if (anterior == null || !Number.isFinite(anterior)) return nuevo;
  return anterior + alfa * (nuevo - anterior);
}

// Nivel relativo al umbral: 0 = nada, 1 = justo en el umbral, >1 = más fuerte.
export function nivel(delta, umbral) {
  if (!(umbral > 0)) return 0;
  return Math.max(0, delta / umbral);
}

export function estado(nivelActual) {
  if (nivelActual >= 4) return { clave: 'muy-cerca', texto: '¡Metal muy cerca!' };
  if (nivelActual >= 1) return { clave: 'cerca', texto: 'Metal cerca' };
  if (nivelActual >= 0.5) return { clave: 'algo', texto: 'Algo hay…' };
  return { clave: 'nada', texto: 'Sin metal' };
}

// Pitido tipo contador Geiger: bajo el umbral no suena; más fuerte = más rápido y más agudo.
// Devuelve null (silencio) o { cadaMs, hz, vibraMs, fuerza } (fuerza de vibración 1-255).
export function pitido(nivelActual) {
  if (nivelActual < 1) return null;
  const t = Math.min(1, (nivelActual - 1) / 5); // 0 en el umbral, 1 a seis veces el umbral
  return {
    cadaMs: Math.round(600 - 520 * t),
    hz: Math.round(600 + 900 * t),
    vibraMs: Math.round(25 + 45 * t),
    fuerza: Math.round(70 + 185 * t)
  };
}

// Posición de la aguja (0 a 1). Escala de raíz cuadrada: los cambios chicos se ven y 100 µT llena.
export const ESCALA_UT = 100;
export function aguja(delta, escala = ESCALA_UT) {
  if (!(delta > 0)) return 0;
  return Math.min(1, Math.sqrt(delta / escala));
}

// Umbral sugerido tras calibrar: por encima del ruido del sensor, nunca menos de 2 µT.
export function umbralSugerido(ruido) {
  return Math.max(2, Math.round(ruido * 6 * 2) / 2);
}
