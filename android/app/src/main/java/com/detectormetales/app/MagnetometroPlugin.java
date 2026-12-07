package com.detectormetales.app;

import android.content.Context;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.os.Build;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.os.VibratorManager;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

// Lee el magnetómetro del teléfono (µT) y lo manda a la página como evento «lectura».
// La web no tiene acceso al magnetómetro en el WebView de Android, por eso este plugin propio.
@CapacitorPlugin(name = "Magnetometro")
public class MagnetometroPlugin extends Plugin implements SensorEventListener {

    private SensorManager sm;
    private Sensor sensor;
    private boolean activo = false;
    private boolean pausadoPorApp = false;
    private int precision = SensorManager.SENSOR_STATUS_ACCURACY_HIGH;

    @Override
    public void load() {
        sm = (SensorManager) getContext().getSystemService(Context.SENSOR_SERVICE);
        sensor = sm == null ? null : sm.getDefaultSensor(Sensor.TYPE_MAGNETIC_FIELD);
    }

    @PluginMethod
    public void info(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("disponible", sensor != null);
        if (sensor != null) {
            ret.put("nombre", sensor.getName());
            ret.put("fabricante", sensor.getVendor());
            ret.put("resolucion", sensor.getResolution());
            ret.put("rangoMax", sensor.getMaximumRange());
        }
        call.resolve(ret);
    }

    @PluginMethod
    public void iniciar(PluginCall call) {
        if (sensor == null) { call.reject("Este teléfono no tiene magnetómetro"); return; }
        activo = true;
        registrar();
        call.resolve();
    }

    @PluginMethod
    public void detener(PluginCall call) {
        activo = false;
        if (sm != null) sm.unregisterListener(this);
        call.resolve();
    }

    // Vibración con fuerza (1-255) y duración; la de Capacitor no deja elegir la fuerza.
    @PluginMethod
    public void vibrar(PluginCall call) {
        int ms = call.getInt("ms", 40);
        int fuerza = Math.max(1, Math.min(255, call.getInt("fuerza", 128)));
        Vibrator v;
        if (Build.VERSION.SDK_INT >= 31) {
            VibratorManager vm = (VibratorManager) getContext().getSystemService(Context.VIBRATOR_MANAGER_SERVICE);
            v = vm == null ? null : vm.getDefaultVibrator();
        } else {
            v = (Vibrator) getContext().getSystemService(Context.VIBRATOR_SERVICE);
        }
        if (v != null && v.hasVibrator()) {
            int amp = v.hasAmplitudeControl() ? fuerza : VibrationEffect.DEFAULT_AMPLITUDE;
            v.vibrate(VibrationEffect.createOneShot(ms, amp));
        }
        call.resolve();
    }

    private void registrar() {
        if (sm != null && sensor != null) sm.registerListener(this, sensor, SensorManager.SENSOR_DELAY_GAME);
    }

    // El sensor se apaga cuando la app pasa a segundo plano (no gasta batería) y vuelve al regresar.
    @Override
    protected void handleOnPause() {
        if (activo && sm != null) { sm.unregisterListener(this); pausadoPorApp = true; }
    }

    @Override
    protected void handleOnResume() {
        if (activo && pausadoPorApp) { registrar(); pausadoPorApp = false; }
    }

    @Override
    public void onSensorChanged(SensorEvent e) {
        JSObject d = new JSObject();
        d.put("x", e.values[0]);
        d.put("y", e.values[1]);
        d.put("z", e.values[2]);
        d.put("precision", precision);
        notifyListeners("lectura", d);
    }

    @Override
    public void onAccuracyChanged(Sensor s, int accuracy) {
        precision = accuracy;
    }
}
