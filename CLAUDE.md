# Detector de metales (repo `detector-metales`)

App Android personal de Jose para encontrar clavos, tornillos y montantes metálicos con el magnetómetro de su Samsung Galaxy S23. Capacitor 7 + Vite, JS sin framework, interfaz en español.

**Antes de cambiar algo, lee [docs/DECISIONES.md](docs/DECISIONES.md).**

## Reglas que no se rompen
- Ser honesto con lo que detecta: solo hierro y acero (ferromagnéticos), a pocos cm. Nunca prometer aluminio, cobre, madera ni cables con corriente.
- La app no envía nada a ningún servicio; solo guarda los ajustes en el teléfono.

## Compilar
- `npm test` y `npm run lint`. GitHub Actions los corre y compila el APK en cada push y PR (secreto `DEBUG_KEYSTORE_BASE64`, el mismo de Rutina Gym y Bingo del Vinilo). Al mezclar a `main` con una versión nueva, Actions crea la etiqueta `v<versión>` y publica el Release.
- La versión solo se cambia en `package.json`.
- PC: `npm install` y `npm run dev` (el sensor se simula con el control «Simular metal»).

## Al terminar un cambio
Agrega una fila a la bitácora de `docs/DECISIONES.md` y una sección en `CHANGELOG.md`.
