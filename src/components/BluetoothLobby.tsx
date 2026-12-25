import { Bluetooth, CheckCircle2, Loader2, Search, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { PluginListenerHandle } from '@capacitor/core';
import { BluetoothCoop, isAndroidApp, type BluetoothPeer, type BluetoothRole } from '../game/bluetooth';

interface BluetoothLobbyProps {
  connected: boolean;
  role: BluetoothRole | null;
  peerName: string;
  onClose: () => void;
}

export function BluetoothLobby({ connected, role, peerName, onClose }: BluetoothLobbyProps) {
  const [androidSupported] = useState(isAndroidApp);
  const [selectedRole, setSelectedRole] = useState<BluetoothRole | null>(null);
  const [devices, setDevices] = useState<BluetoothPeer[]>([]);
  const [working, setWorking] = useState(false);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!androidSupported) return;
    let cancelled = false;
    let handles: PluginListenerHandle[] = [];

    void Promise.all([
      BluetoothCoop.addListener('deviceFound', (device) => {
        if (cancelled) return;
        setDevices((current) => {
          const next = current.filter((entry) => entry.address !== device.address);
          return [...next, device];
        });
      }),
      BluetoothCoop.addListener('connectionError', ({ message }) => {
        if (cancelled) return;
        setWorking(false);
        setError(message || 'Nie udało się połączyć przez Bluetooth.');
      }),
      BluetoothCoop.addListener('discovery', ({ scanning }) => {
        if (!cancelled && !scanning) setStatus('Wyszukiwanie zakończone. Możesz wyszukać ponownie.');
      }),
    ]).then((registered) => {
      if (cancelled) registered.forEach((handle) => void handle.remove());
      else handles = registered;
    });

    return () => {
      cancelled = true;
      handles.forEach((handle) => void handle.remove());
    };
  }, [androidSupported]);

  const close = () => {
    if (!connected) void BluetoothCoop.disconnect().catch(() => undefined);
    onClose();
  };

  const startHosting = async () => {
    setWorking(true);
    setError('');
    try {
      await BluetoothCoop.requestHostPermissions();
      await BluetoothCoop.startHosting();
      setSelectedRole('host');
      setStatus('Telefon będzie widoczny przez 5 minut. Drugi gracz może teraz wyszukać ten telefon.');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
    } finally {
      setWorking(false);
    }
  };

  const findHost = async () => {
    setWorking(true);
    setError('');
    setDevices([]);
    try {
      await BluetoothCoop.requestScanPermissions();
      setSelectedRole('guest');
      const result = await BluetoothCoop.startDiscovery();
      setDevices(result.devices ?? []);
      setStatus('Wyszukuję telefony czekające na gracza…');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
    } finally {
      setWorking(false);
    }
  };

  const connect = async (device: BluetoothPeer) => {
    setWorking(true);
    setError('');
    setStatus(`Łączę z ${device.name}…`);
    try {
      await BluetoothCoop.requestConnectPermissions();
      await BluetoothCoop.connect({ address: device.address });
      setStatus('Połączono. Możesz zamknąć to okno.');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
      setStatus('');
    } finally {
      setWorking(false);
    }
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#17182dcc] p-4">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="bluetooth-lobby-title"
        className="card-ink relative w-full max-w-lg rounded-2xl bg-[#FBF3D5] p-5 text-[#2C1A12] shadow-2xl sm:p-6"
      >
        <button
          type="button"
          aria-label="Zamknij"
          onClick={close}
          className="absolute right-3 top-3 rounded-lg p-2 hover:bg-[#F2E4B3]"
        >
          <X size={20} />
        </button>

        <div className="mb-4 flex items-center gap-3">
          <div className="rounded-xl bg-[#82BFA8] p-2.5"><Bluetooth size={24} /></div>
          <div>
            <h2 id="bluetooth-lobby-title" className="font-display text-xl font-bold">Co-op przez Bluetooth</h2>
            <p className="text-xs font-semibold text-[#6F5443]">Dwa telefony Android, jeden wspólny świat</p>
          </div>
        </div>

        {!androidSupported ? (
          <p className="rounded-xl bg-[#FFFDF5] p-4 text-sm font-semibold">
            Bluetooth co-op działa w zainstalowanej wersji Android. Otwórz tę funkcję na telefonie z aplikacją Super Capibara.
          </p>
        ) : connected ? (
          <div className="rounded-xl bg-[#FFFDF5] p-4">
            <p className="flex items-center gap-2 font-bold text-[#267052]"><CheckCircle2 size={20} /> Połączono z {peerName || 'drugim telefonem'}</p>
            <p className="mt-2 text-sm">{role === 'host' ? 'Wybierz tryb 2 graczy i rozpocznij poziom.' : 'Na tym telefonie pojawi się podgląd gry. Przyciski sterują graczem 2.'}</p>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <button type="button" onClick={onClose} className="btn-ink rounded-xl bg-[#F48C25] px-3 py-2 font-display font-bold">
                Wróć do gry
              </button>
              <button type="button" onClick={() => void BluetoothCoop.disconnect().catch(() => undefined)} className="btn-ink rounded-xl bg-[#F07D6C] px-3 py-2 font-display font-bold">
                Rozłącz
              </button>
            </div>
          </div>
        ) : (
          <>
            <p className="mb-4 rounded-xl bg-[#FFFDF5] p-3 text-sm leading-relaxed">
              Jeden telefon prowadzi grę, drugi steruje graczem 2 i pokazuje podgląd obrazu przesyłany przez Bluetooth.
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                disabled={working}
                onClick={() => void startHosting()}
                className="btn-ink flex items-center justify-center gap-2 rounded-xl bg-[#82BFA8] px-4 py-3 font-display font-bold disabled:opacity-60"
              >
                <Bluetooth size={18} /> Utwórz pokój
              </button>
              <button
                type="button"
                disabled={working}
                onClick={() => void findHost()}
                className="btn-ink flex items-center justify-center gap-2 rounded-xl bg-[#F7D560] px-4 py-3 font-display font-bold disabled:opacity-60"
              >
                <Search size={18} /> Znajdź grę
              </button>
            </div>

            {working && <p className="mt-3 flex items-center justify-center gap-2 text-sm font-semibold"><Loader2 className="animate-spin" size={16} /> Łączę przez Bluetooth…</p>}
            {status && <p className="mt-3 rounded-xl bg-[#E4F3E9] p-3 text-sm font-semibold">{status}</p>}
            {selectedRole === 'host' && !connected && <p className="mt-2 text-center text-xs font-bold text-[#6F5443]">Czekam na drugiego gracza</p>}
            {selectedRole === 'guest' && !connected && (
              <div className="mt-3 space-y-2">
                {devices.length === 0 ? (
                  <p className="text-center text-sm text-[#6F5443]">Jeśli telefon gospodarza się nie pojawi, sprawdź, czy Bluetooth jest włączony i ekran pokoju jest otwarty.</p>
                ) : devices.map((device) => (
                  <button
                    key={device.address}
                    type="button"
                    disabled={working}
                    onClick={() => void connect(device)}
                    className="flex w-full items-center justify-between rounded-xl bg-[#FFFDF5] px-3 py-2 text-left font-semibold hover:bg-[#F2E4B3] disabled:opacity-60"
                  >
                    <span>{device.name}</span>
                    <span className="text-xs text-[#6F5443]">Połącz</span>
                  </button>
                ))}
              </div>
            )}
            {error && <p role="alert" className="mt-3 rounded-xl bg-[#FFE2DE] p-3 text-sm font-semibold text-[#8F3229]">{error}</p>}
          </>
        )}
      </section>
    </div>
  );
}
