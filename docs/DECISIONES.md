# Decisiones

## Concepto
Jose (2026-12-07) pidió una app simple para su S23 que encuentre clavos metálicos en madera y los soportes metálicos de los muros. El teléfono no tiene un detector de metales (bobina): se usa el magnetómetro (la brújula), que nota cómo el hierro y el acero desvían el campo magnético de la Tierra.

## Decisiones
| Tema | Decisión | Motivo |
|---|---|---|
| Plataforma | Capacitor + Vite, como Rutina Gym y Bingo del Vinilo | Jose ya usa ese flujo y el APK lo compila GitHub. |
| Sensor | Plugin propio `MagnetometroPlugin.java` con `TYPE_MAGNETIC_FIELD` (calibrado por Android), `SENSOR_DELAY_GAME` (~50 lecturas/s) | El WebView de Android no da acceso al magnetómetro. El calibrado quita el sesgo propio del teléfono, así la intensidad no cambia al girarlo. |
| Señal | Diferencia con la calibración (40 lecturas lejos del metal), suavizada (promedio móvil 0,3). Modo «Estable»: solo intensidad; «Sensible»: vector completo. | Estable tolera giros chicos; Sensible nota más pero girar cuenta como señal. |
| Umbral | Automático = 6 × ruido de la calibración (mín. 2 µT), o a mano de 1 a 30 µT | El ruido cambia según el teléfono y el lugar. |
| Aviso | Pitido Web Audio tipo Geiger (600 → 80 ms, 600 → 1500 Hz) y vibración con fuerza variable (plugin propio) | Se busca sin mirar la pantalla. La vibración de Capacitor no deja elegir la fuerza. |
| Medidor | Escala de raíz cuadrada hasta 100 µT, marca del umbral y del máximo | Los cambios chicos se ven y el máximo ayuda a ubicar el centro. |
| Ubicación del sensor | Parte de arriba del S23, cerca de la cámara frontal; la ayuda explica cómo comprobarlo con un tornillo | Samsung no publica la posición exacta. |
| Firma | debug.keystore de Jose (secreto `DEBUG_KEYSTORE_BASE64`) | Igual que las otras apps. |
| Release | Actions crea la etiqueta `v<versión>` y publica el Release solo al mezclar a `main` | Regla de Jose (2026-11-18) para todo proyecto. |

## Limitaciones (decirlas siempre)
- Solo hierro y acero. No detecta aluminio, cobre, latón, acero inoxidable austenítico ni madera.
- Alcance corto: un clavo a 1-2 cm, un montante de acero a unos 3-5 cm.
- No sirve para saber si hay cables con corriente.
- Fundas con imán o placa metálica lo arruinan.

## Pendiente
- Que Jose la pruebe en el S23: alcance real con clavos y montantes, si el umbral automático es bueno y si el sensor está donde dice la ayuda.

## Rechazado

## Bitácora
| Fecha | Versión | Cambio |
|---|---|---|
| 2026-12-07 | 1.0.0 | Primera versión (pedido de Jose). |
