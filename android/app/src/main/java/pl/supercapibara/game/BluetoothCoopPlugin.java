package pl.supercapibara.game;

import android.Manifest;
import android.app.Activity;
import android.bluetooth.BluetoothAdapter;
import android.bluetooth.BluetoothDevice;
import android.bluetooth.BluetoothServerSocket;
import android.bluetooth.BluetoothSocket;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.os.Build;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

import java.io.BufferedReader;
import java.io.BufferedWriter;
import java.io.IOException;
import java.io.InputStreamReader;
import java.io.OutputStreamWriter;
import java.nio.charset.StandardCharsets;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

@CapacitorPlugin(
    name = "BluetoothCoop",
    permissions = {
        @Permission(
            alias = "host",
            strings = {
                Manifest.permission.BLUETOOTH_CONNECT,
                Manifest.permission.BLUETOOTH_ADVERTISE
            }
        ),
        @Permission(
            alias = "scan",
            strings = {
                Manifest.permission.BLUETOOTH_SCAN,
                Manifest.permission.BLUETOOTH_CONNECT
            }
        ),
        @Permission(
            alias = "connect",
            strings = { Manifest.permission.BLUETOOTH_CONNECT }
        ),
        @Permission(
            alias = "location",
            strings = { Manifest.permission.ACCESS_FINE_LOCATION }
        )
    }
)
public class BluetoothCoopPlugin extends Plugin {
    private static final String SERVICE_NAME = "Super Capibara Co-op";
    private static final UUID SERVICE_UUID = UUID.fromString("f27b53ad-6f4a-4a2d-b6f7-56a47d9f4d11");
    private static final int DISCOVERABLE_SECONDS = 300;

    private final ExecutorService connectionExecutor = Executors.newCachedThreadPool();
    private final ExecutorService writeExecutor = Executors.newSingleThreadExecutor();
    private final Object socketLock = new Object();

    private BluetoothAdapter adapter;
    private BluetoothServerSocket serverSocket;
    private BluetoothSocket connectedSocket;
    private BufferedWriter writer;
    private volatile boolean serverRunning = false;
    private boolean receiverRegistered = false;
    private BroadcastReceiver discoveryReceiver;

    @Override
    public void load() {
        adapter = BluetoothAdapter.getDefaultAdapter();
    }

    @PluginMethod
    public void requestHostPermissions(PluginCall call) {
        requestAliasIfNeeded("host", call, "hostPermissionsResult");
    }

    @PluginMethod
    public void requestScanPermissions(PluginCall call) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            requestAliasIfNeeded("scan", call, "scanPermissionsResult");
        } else {
            requestAliasIfNeeded("location", call, "locationPermissionsResult");
        }
    }

    @PluginMethod
    public void requestConnectPermissions(PluginCall call) {
        requestAliasIfNeeded("connect", call, "connectPermissionsResult");
    }

    private void requestAliasIfNeeded(String alias, PluginCall call, String callbackName) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S && !"location".equals(alias)) {
            call.resolve();
            return;
        }
        if (getPermissionState(alias) == PermissionState.GRANTED) {
            call.resolve();
            return;
        }
        requestPermissionForAlias(alias, call, callbackName);
    }

    @PermissionCallback
    private void hostPermissionsResult(PluginCall call) {
        resolvePermissionResult(call, "host");
    }

    @PermissionCallback
    private void scanPermissionsResult(PluginCall call) {
        resolvePermissionResult(call, "scan");
    }

    @PermissionCallback
    private void connectPermissionsResult(PluginCall call) {
        resolvePermissionResult(call, "connect");
    }

    @PermissionCallback
    private void locationPermissionsResult(PluginCall call) {
        resolvePermissionResult(call, "location");
    }

    private void resolvePermissionResult(PluginCall call, String alias) {
        if (getPermissionState(alias) == PermissionState.GRANTED) {
            call.resolve();
        } else {
            call.reject("Zezwól aplikacji na urządzenia w pobliżu, aby użyć Bluetooth.");
        }
    }

    @PluginMethod
    public void isAvailable(PluginCall call) {
        JSObject result = new JSObject();
        result.put("supported", adapter != null);
        boolean enabled = false;
        if (adapter != null) {
            try {
                enabled = adapter.isEnabled();
            } catch (SecurityException ignored) {
                // The user can grant the requested permission when starting a session.
            }
        }
        result.put("enabled", enabled);
        call.resolve(result);
    }

    @PluginMethod
    public void startHosting(PluginCall call) {
        if (!requireAdapter(call)) return;
        if (!isBluetoothEnabled(call)) return;
        if (serverRunning) {
            call.resolve();
            return;
        }

        BluetoothServerSocket listeningSocket;
        try {
            listeningSocket = adapter.listenUsingRfcommWithServiceRecord(SERVICE_NAME, SERVICE_UUID);
        } catch (IOException | SecurityException exception) {
            call.reject("Nie udało się uruchomić pokoju Bluetooth.", exception);
            return;
        }

        Activity activity = getActivity();
        if (activity == null) {
            try {
                listeningSocket.close();
            } catch (IOException ignored) {
                // Nothing else to clean up.
            }
            call.reject("Nie można otworzyć ustawień widoczności Bluetooth.");
            return;
        }

        try {
            Intent discoverable = new Intent(BluetoothAdapter.ACTION_REQUEST_DISCOVERABLE);
            discoverable.putExtra(BluetoothAdapter.EXTRA_DISCOVERABLE_DURATION, DISCOVERABLE_SECONDS);
            activity.startActivity(discoverable);
        } catch (Exception exception) {
            try {
                listeningSocket.close();
            } catch (IOException ignored) {
                // Nothing else to clean up.
            }
            call.reject("Nie udało się włączyć widoczności Bluetooth.", exception);
            return;
        }

        serverSocket = listeningSocket;
        serverRunning = true;
        connectionExecutor.execute(() -> acceptConnection(listeningSocket));
        call.resolve();
    }

    private void acceptConnection(BluetoothServerSocket listeningSocket) {
        try {
            BluetoothSocket acceptedSocket = listeningSocket.accept();
            serverRunning = false;
            if (serverSocket == listeningSocket) serverSocket = null;
            listeningSocket.close();
            attachSocket(acceptedSocket, "host");
        } catch (IOException | SecurityException exception) {
            boolean wasRunning = serverRunning;
            serverRunning = false;
            if (serverSocket == listeningSocket) closeServerSocket();
            if (wasRunning) notifyError(exception.getMessage());
        }
    }

    @PluginMethod
    public void startDiscovery(PluginCall call) {
        if (!requireAdapter(call)) return;
        if (!isBluetoothEnabled(call)) return;

        try {
            stopDiscoveryInternal();
            registerDiscoveryReceiver();
            JSArray devices = getBondedDevices();
            if (!adapter.startDiscovery()) {
                call.reject("Bluetooth nie rozpoczął wyszukiwania urządzeń.");
                return;
            }
            JSObject result = new JSObject();
            result.put("devices", devices);
            call.resolve(result);
            JSObject status = new JSObject();
            status.put("scanning", true);
            notifyListeners("discovery", status);
        } catch (IOException | SecurityException exception) {
            stopDiscoveryInternal();
            call.reject("Nie udało się wyszukać urządzeń Bluetooth.", exception);
        }
    }

    @PluginMethod
    public void stopDiscovery(PluginCall call) {
        stopDiscoveryInternal();
        call.resolve();
    }

    private void registerDiscoveryReceiver() throws IOException {
        if (receiverRegistered) return;
        discoveryReceiver = new BroadcastReceiver() {
            @Override
            public void onReceive(Context context, Intent intent) {
                if (intent == null || intent.getAction() == null) return;
                if (BluetoothDevice.ACTION_FOUND.equals(intent.getAction())) {
                    BluetoothDevice device = getBluetoothDevice(intent);
                    if (device != null) notifyDevice(device);
                } else if (BluetoothAdapter.ACTION_DISCOVERY_FINISHED.equals(intent.getAction())) {
                    JSObject status = new JSObject();
                    status.put("scanning", false);
                    notifyListeners("discovery", status);
                }
            }
        };

        IntentFilter filter = new IntentFilter();
        filter.addAction(BluetoothDevice.ACTION_FOUND);
        filter.addAction(BluetoothAdapter.ACTION_DISCOVERY_FINISHED);
        Context context = getContext();
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            context.registerReceiver(discoveryReceiver, filter, Context.RECEIVER_NOT_EXPORTED);
        } else {
            context.registerReceiver(discoveryReceiver, filter);
        }
        receiverRegistered = true;
    }

    private BluetoothDevice getBluetoothDevice(Intent intent) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            return intent.getParcelableExtra(BluetoothDevice.EXTRA_DEVICE, BluetoothDevice.class);
        }
        @SuppressWarnings("deprecation")
        BluetoothDevice device = intent.getParcelableExtra(BluetoothDevice.EXTRA_DEVICE);
        return device;
    }

    private JSArray getBondedDevices() {
        JSArray result = new JSArray();
        Set<BluetoothDevice> devices = adapter.getBondedDevices();
        for (BluetoothDevice device : devices) {
            try {
                result.put(deviceToJson(device));
            } catch (org.json.JSONException ignored) {
                // Skip a device that cannot be represented in the bridge payload.
            }
        }
        return result;
    }

    private void notifyDevice(BluetoothDevice device) {
        notifyListeners("deviceFound", deviceToJson(device));
    }

    private JSObject deviceToJson(BluetoothDevice device) {
        JSObject result = new JSObject();
        String name = "Telefon Bluetooth";
        try {
            String deviceName = device.getName();
            if (deviceName != null && !deviceName.trim().isEmpty()) name = deviceName.trim();
        } catch (SecurityException ignored) {
            // The address is enough to identify a device if its name is unavailable.
        }
        result.put("name", name);
        result.put("address", device.getAddress());
        return result;
    }

    @PluginMethod
    public void connect(PluginCall call) {
        if (!requireAdapter(call)) return;
        if (!isBluetoothEnabled(call)) return;
        String address = call.getString("address");
        if (address == null || address.trim().isEmpty()) {
            call.reject("Wybierz telefon, z którym chcesz się połączyć.");
            return;
        }

        try {
            if (adapter.isDiscovering()) adapter.cancelDiscovery();
        } catch (SecurityException ignored) {
            // The actual connect call below will return a permission error if access is missing.
        }

        connectionExecutor.execute(() -> {
            BluetoothSocket socket = null;
            try {
                BluetoothDevice device = adapter.getRemoteDevice(address);
                socket = device.createRfcommSocketToServiceRecord(SERVICE_UUID);
                socket.connect();
                attachSocket(socket, "guest");
                call.resolve();
            } catch (IOException | IllegalArgumentException | SecurityException exception) {
                closeSocket(socket);
                call.reject("Nie udało się połączyć. Sprawdź, czy gospodarz czeka w grze.", exception);
                notifyError(exception.getMessage());
            }
        });
    }

    @PluginMethod
    public void send(PluginCall call) {
        String data = call.getString("data");
        if (data == null) {
            call.reject("Brak danych do wysłania.");
            return;
        }
        writeExecutor.execute(() -> {
            try {
                synchronized (socketLock) {
                    if (writer == null || connectedSocket == null || !connectedSocket.isConnected()) {
                        call.reject("Połączenie Bluetooth jest zamknięte.");
                        return;
                    }
                    writer.write(data);
                    writer.newLine();
                    writer.flush();
                }
                call.resolve();
            } catch (IOException | SecurityException exception) {
                call.reject("Nie udało się wysłać danych przez Bluetooth.", exception);
                closeCurrentSocket();
            }
        });
    }

    @PluginMethod
    public void disconnect(PluginCall call) {
        stopDiscoveryInternal();
        stopHostingInternal();
        closeCurrentSocket();
        call.resolve();
    }

    private void attachSocket(BluetoothSocket socket, String role) throws IOException {
        synchronized (socketLock) {
            connectedSocket = socket;
            writer = new BufferedWriter(new OutputStreamWriter(socket.getOutputStream(), StandardCharsets.UTF_8));
        }
        String peerName = "Telefon";
        try {
            String name = socket.getRemoteDevice().getName();
            if (name != null && !name.trim().isEmpty()) peerName = name.trim();
        } catch (SecurityException ignored) {
            // Keep the generic peer name.
        }
        JSObject event = new JSObject();
        event.put("connected", true);
        event.put("role", role);
        event.put("peerName", peerName);
        notifyListeners("connection", event);
        connectionExecutor.execute(() -> readMessages(socket));
    }

    private void readMessages(BluetoothSocket socket) {
        try (BufferedReader reader = new BufferedReader(new InputStreamReader(socket.getInputStream(), StandardCharsets.UTF_8))) {
            String line;
            while ((line = reader.readLine()) != null) {
                if (line.length() > 262144) continue;
                JSObject event = new JSObject();
                event.put("data", line);
                notifyListeners("message", event);
            }
        } catch (IOException | SecurityException exception) {
            if (connectedSocket == socket) notifyError("Połączenie Bluetooth zostało przerwane.");
        } finally {
            closeSocket(socket);
        }
    }

    private void closeCurrentSocket() {
        BluetoothSocket socket;
        synchronized (socketLock) {
            socket = connectedSocket;
        }
        closeSocket(socket);
    }

    private void closeSocket(BluetoothSocket socket) {
        if (socket == null) return;
        boolean wasCurrent;
        synchronized (socketLock) {
            wasCurrent = connectedSocket == socket;
            if (wasCurrent) {
                connectedSocket = null;
                writer = null;
            }
        }
        try {
            socket.close();
        } catch (IOException ignored) {
            // The socket may already be closed.
        }
        if (wasCurrent) {
            JSObject event = new JSObject();
            event.put("connected", false);
            notifyListeners("connection", event);
        }
    }

    private void stopHostingInternal() {
        serverRunning = false;
        closeServerSocket();
    }

    private void closeServerSocket() {
        BluetoothServerSocket socket = serverSocket;
        serverSocket = null;
        if (socket != null) {
            try {
                socket.close();
            } catch (IOException ignored) {
                // The server socket may already be closed.
            }
        }
    }

    private void stopDiscoveryInternal() {
        if (adapter != null) {
            try {
                if (adapter.isDiscovering()) adapter.cancelDiscovery();
            } catch (SecurityException ignored) {
                // No discovery is active if permission was revoked.
            }
        }
        if (receiverRegistered && discoveryReceiver != null) {
            try {
                getContext().unregisterReceiver(discoveryReceiver);
            } catch (IllegalArgumentException ignored) {
                // Already unregistered.
            }
            receiverRegistered = false;
            discoveryReceiver = null;
        }
    }

    private boolean requireAdapter(PluginCall call) {
        if (adapter == null) {
            call.reject("Ten telefon nie obsługuje Bluetooth.");
            return false;
        }
        return true;
    }

    private boolean isBluetoothEnabled(PluginCall call) {
        try {
            if (adapter != null && adapter.isEnabled()) return true;
            call.reject("Włącz Bluetooth w ustawieniach telefonu i spróbuj ponownie.");
            return false;
        } catch (SecurityException exception) {
            call.reject("Brak uprawnienia do Bluetooth.", exception);
            return false;
        }
    }

    private void notifyError(String message) {
        JSObject event = new JSObject();
        event.put("message", message == null || message.trim().isEmpty() ? "Błąd połączenia Bluetooth." : message);
        notifyListeners("connectionError", event);
    }

    @Override
    protected void handleOnDestroy() {
        stopDiscoveryInternal();
        stopHostingInternal();
        closeCurrentSocket();
        connectionExecutor.shutdownNow();
        writeExecutor.shutdownNow();
        super.handleOnDestroy();
    }
}
