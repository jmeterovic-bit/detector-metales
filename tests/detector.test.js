import { describe, expect, it } from 'vitest';
import {
  MODOS, aguja, calibrar, diferencia, estado, magnitud, nivel, pitido, suavizar, umbralSugerido
} from '../src/detector.js';

const tierra = { x: 10, y: 20, z: -45 }; // ~50 µT

describe('calibración', () => {
  it('promedia y mide el ruido', () => {
    const base = calibrar([
      { x: 10, y: 20, z: -44 }, { x: 10, y: 20, z: -46 }, { x: 10, y: 20, z: -45 }
    ]);
    expect(base.vector.z).toBeCloseTo(-45);
    expect(base.magnitud).toBeCloseTo(magnitud(tierra), 1);
    expect(base.ruido).toBeGreaterThan(0);
    expect(base.ruido).toBeLessThan(1);
  });
  it('falla sin lecturas', () => {
    expect(() => calibrar([])).toThrow();
  });
});

describe('diferencia', () => {
  const base = calibrar([tierra]);
  it('es cero en el punto de calibración', () => {
    expect(diferencia(tierra, base)).toBeCloseTo(0);
    expect(diferencia(tierra, base, MODOS.sensible)).toBeCloseTo(0);
  });
  it('modo estable: girar el teléfono no cuenta como metal', () => {
    const girado = { x: -20, y: 10, z: -45 }; // misma intensidad, otra dirección
    expect(diferencia(girado, base)).toBeCloseTo(0);
    expect(diferencia(girado, base, MODOS.sensible)).toBeGreaterThan(30);
  });
  it('un clavo cerca cambia la lectura', () => {
    const clavo = { x: 10, y: 20, z: -60 };
    expect(diferencia(clavo, base)).toBeGreaterThan(10);
  });
});

describe('señal', () => {
  it('suaviza hacia el valor nuevo', () => {
    expect(suavizar(null, 5)).toBe(5);
    expect(suavizar(0, 10, 0.3)).toBeCloseTo(3);
  });
  it('nivel y estado según el umbral', () => {
    expect(nivel(2, 4)).toBe(0.5);
    expect(nivel(5, 0)).toBe(0);
    expect(estado(0.1).clave).toBe('nada');
    expect(estado(0.6).clave).toBe('algo');
    expect(estado(1).clave).toBe('cerca');
    expect(estado(5).clave).toBe('muy-cerca');
  });
  it('pitido: silencio bajo el umbral, más rápido y agudo con más metal', () => {
    expect(pitido(0.9)).toBeNull();
    const debil = pitido(1);
    const fuerte = pitido(10);
    expect(debil.cadaMs).toBe(600);
    expect(fuerte.cadaMs).toBeLessThan(debil.cadaMs);
    expect(fuerte.hz).toBeGreaterThan(debil.hz);
    expect(fuerte.fuerza).toBeLessThanOrEqual(255);
    expect(fuerte.vibraMs).toBeGreaterThan(debil.vibraMs);
  });
  it('aguja entre 0 y 1', () => {
    expect(aguja(0)).toBe(0);
    expect(aguja(25)).toBeCloseTo(0.5);
    expect(aguja(500)).toBe(1);
  });
  it('umbral sugerido sobre el ruido, mínimo 2 µT', () => {
    expect(umbralSugerido(0.1)).toBe(2);
    expect(umbralSugerido(1)).toBe(6);
  });
});
