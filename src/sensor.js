// Magnetómetro: en el teléfono, plugin propio (android/.../MagnetometroPlugin.java).
// En la PC (npm run dev) se simula: campo de la Tierra + un control «Simular metal».
import { Capacitor, registerPlugin } from '@capacitor/core';
import { KeepAwake } from '@capacitor-community/keep-awake';

export const esNativo = Capacitor.isNativePlatform();
const Magnetometro = registerPlugin('Magnetometro');

let simulado = 0; // µT de «metal» simulado en la PC
export function simularMetal(ut) { simulado = ut; }

export async function infoSensor() {
  if (!esNativo) return { disponible: true, nombre: 'Simulado (PC)', rangoMax: 2000, resolucion: 0.1 };
  return Magnetometro.info();
}

// Llama a alRecibir({x, y, z, precision}) unas 50 veces por segundo. Devuelve una función para parar.
export async function escuchar(alRecibir) {
  if (!esNativo) {
    const id = setInterval(() => {
      const ruido = () => (Math.random() - 0.5) * 0.6;
      alRecibir({ x: 12 + ruido(), y: 18 + ruido(), z: -46 - simulado + ruido(), precision: 3 });
    }, 20);
    return async () => clearInterval(id);
  }
  const h = await Magnetometro.addListener('lectura', alRecibir);
  await Magnetometro.iniciar();
  return async () => {
    await h.remove();
    await Magnetometro.detener();
  };
}

export async function vibrar(ms, fuerza) {
  if (!esNativo) return;
  try { await Magnetometro.vibrar({ ms, fuerza }); } catch {}
}

export async function pantallaEncendida() {
  if (!esNativo) return;
  try { await KeepAwake.keepAwake(); } catch {}
}
