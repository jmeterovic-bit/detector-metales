import {
  MODOS, MUESTRAS_CALIBRACION, aguja, calibrar, diferencia, estado, magnitud, nivel, pitido, suavizar,
  umbralSugerido
} from './detector.js';
import { esNativo, escuchar, infoSensor, pantallaEncendida, simularMetal, vibrar } from './sensor.js';
import { activarAudio, pitar } from './audio.js';

const $ = (id) => document.getElementById(id);

// Ajustes guardados en el teléfono (solo esto; nada sale del teléfono).
const guardado = JSON.parse(localStorage.getItem('ajustes') || '{}');
const ajustes = {
  umbral: guardado.umbral ?? null, // null = usar el sugerido tras calibrar
  sonido: guardado.sonido ?? true,
  vibracion: guardado.vibracion ?? true,
  modo: guardado.modo ?? MODOS.estable
};
const guardar = () => localStorage.setItem('ajustes', JSON.stringify(ajustes));

let base = null;
let muestras = null; // lecturas juntadas mientras calibra
let ultima = null; // última lectura cruda
let delta = 0; // diferencia suavizada en µT
let maximo = 0;
let precision = 3;
let rangoMax = 2000;
let ultimoPitido = 0;

// ---------- Medidor ----------
const C = { x: 100, y: 105, r: 85 };
function punto(f, r = C.r) {
  const a = Math.PI * (1 - f);
  return [C.x + r * Math.cos(a), C.y - r * Math.sin(a)];
}
function arco(f) {
  const [x0, y0] = punto(0);
  const [x1, y1] = punto(Math.max(0.0001, f));
  return `M${x0} ${y0} A${C.r} ${C.r} 0 0 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
}
function marca(el, f) {
  const [x0, y0] = punto(f, C.r - 13);
  const [x1, y1] = punto(f, C.r + 13);
  el.setAttribute('x1', x0); el.setAttribute('y1', y0);
  el.setAttribute('x2', x1); el.setAttribute('y2', y1);
}
$('pista').setAttribute('d', arco(1));

function umbral() {
  return ajustes.umbral ?? (base ? umbralSugerido(base.ruido) : 4);
}

function pintar() {
  const u = umbral();
  const f = aguja(delta);
  const n = nivel(delta, u);
  const e = base ? estado(n) : { clave: 'nada', texto: 'Calibrando… aleja el teléfono del metal' };
  const enMaximo = base && n >= 1 && maximo > 0 && delta >= maximo * 0.92;

  $('relleno').setAttribute('d', arco(f));
  const [ax, ay] = punto(f, C.r - 10);
  $('aguja').setAttribute('x2', ax); $('aguja').setAttribute('y2', ay);
  marca($('marca-umbral'), aguja(u));
  marca($('marca-max'), aguja(maximo));
  $('marca-max').style.opacity = maximo > 0 ? 1 : 0;

  $('medidor').dataset.estado = e.clave;
  $('delta').textContent = delta >= 100 ? Math.round(delta) : delta.toFixed(1);
  $('estado').textContent = enMaximo ? '¡Aquí! (máximo)' : e.texto;
  $('maximo').textContent = `Máx ${maximo.toFixed(1)} µT · toca para borrar`;

  const total = ultima ? magnitud(ultima) : 0;
  $('pie').textContent = base
    ? `Campo ${total.toFixed(1)} µT · calibrado ${base.magnitud.toFixed(1)} µT · ruido ±${base.ruido.toFixed(1)} µT`
    : '';
  $('pie').textContent += `${base ? ' · ' : ''}v${__APP_VERSION__}`;

  let aviso = '';
  if (ultima && total > rangoMax * 0.9) aviso = 'Sensor saturado: hay un imán o mucho metal muy cerca.';
  else if (precision <= 1) aviso = 'La brújula está descalibrada: mueve el teléfono en forma de 8 unos segundos y vuelve a calibrar.';
  $('aviso').hidden = !aviso;
  $('aviso').textContent = aviso;

  $('umbral').value = u;
  $('umbral-txt').textContent = `${u} µT${ajustes.umbral == null ? ' (auto)' : ''}`;
}

// ---------- Sonido y vibración ----------
function sonar(ahora) {
  if (!base) return;
  const p = pitido(nivel(delta, umbral()));
  if (!p || ahora - ultimoPitido < p.cadaMs) return;
  ultimoPitido = ahora;
  if (ajustes.sonido) pitar(p.hz);
  if (ajustes.vibracion) vibrar(p.vibraMs, p.fuerza);
}

// ---------- Lecturas ----------
function alRecibir(l) {
  ultima = l;
  precision = l.precision ?? 3;
  if (muestras) {
    muestras.push(l);
    if (muestras.length >= MUESTRAS_CALIBRACION) {
      base = calibrar(muestras);
      muestras = null;
      delta = 0;
      maximo = 0;
    }
    return;
  }
  if (!base) return;
  delta = suavizar(delta, diferencia(l, base, ajustes.modo));
  if (delta > maximo) maximo = delta;
}

function empezarCalibracion() {
  base = null;
  muestras = [];
  delta = 0;
  maximo = 0;
}

function bucle(t) {
  sonar(t);
  pintar();
  requestAnimationFrame(bucle);
}

// ---------- Controles ----------
function pintarControles() {
  $('sonido').classList.toggle('activo', ajustes.sonido);
  $('vibracion').classList.toggle('activo', ajustes.vibracion);
  document.querySelectorAll('.modo').forEach((b) => b.classList.toggle('activo', b.dataset.modo === ajustes.modo));
  $('modo-nota').textContent = ajustes.modo === MODOS.sensible
    ? 'Sensible: no gires el teléfono, o suena aunque no haya metal.'
    : 'Estable: puedes girar un poco el teléfono sin que suene.';
}

document.addEventListener('pointerdown', activarAudio, { once: true });
$('calibrar').addEventListener('click', () => { activarAudio(); empezarCalibracion(); });
$('medidor').addEventListener('click', () => { maximo = delta; });
$('umbral').addEventListener('input', (ev) => { ajustes.umbral = Number(ev.target.value); guardar(); });
$('umbral-txt').addEventListener('click', () => { ajustes.umbral = null; guardar(); });
$('sonido').addEventListener('click', () => { ajustes.sonido = !ajustes.sonido; guardar(); pintarControles(); });
$('vibracion').addEventListener('click', () => { ajustes.vibracion = !ajustes.vibracion; guardar(); pintarControles(); });
document.querySelectorAll('.modo').forEach((b) => b.addEventListener('click', () => {
  ajustes.modo = b.dataset.modo;
  guardar();
  pintarControles();
  empezarCalibracion(); // cambiar de modo cambia lo que se compara: mejor recalibrar
}));
$('ayuda').addEventListener('click', () => { $('hoja-ayuda').hidden = false; });
let primeraAyuda = false; // la primera vez se calibra al cerrar la ayuda, con el teléfono ya preparado
function cerrarAyuda() {
  $('hoja-ayuda').hidden = true;
  if (primeraAyuda) { primeraAyuda = false; empezarCalibracion(); }
}
$('cerrar-ayuda').addEventListener('click', cerrarAyuda);
$('hoja-ayuda').addEventListener('click', (ev) => { if (ev.target.id === 'hoja-ayuda') cerrarAyuda(); });

if (!esNativo) {
  $('sim').hidden = false;
  $('sim-rango').addEventListener('input', (ev) => {
    simularMetal(Number(ev.target.value));
    $('sim-txt').textContent = `${ev.target.value} µT`;
  });
}

async function iniciar() {
  pintarControles();
  const info = await infoSensor();
  if (!info.disponible) {
    $('estado').textContent = 'Este teléfono no tiene magnetómetro';
    return;
  }
  rangoMax = info.rangoMax || rangoMax;
  if (!localStorage.getItem('vioAyuda')) {
    localStorage.setItem('vioAyuda', '1');
    $('hoja-ayuda').hidden = false;
    primeraAyuda = true;
  }
  await pantallaEncendida();
  empezarCalibracion();
  await escuchar(alRecibir);
  requestAnimationFrame(bucle);
}

iniciar().catch((e) => { $('estado').textContent = `Error: ${e.message || e}`; });
