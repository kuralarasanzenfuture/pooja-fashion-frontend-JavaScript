import { useState } from "react";
import {
  Printer,
  RefreshCw,
  Wifi,
  Usb,
  Monitor,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Loader2,
  Star,
  Settings2,
  PlugZap,
  TestTube2,
  KeyRound,
  Plus,
  Trash2,
  X,
  HelpCircle,
} from "lucide-react";
import { useModalAnimation } from "../../../../common/hooks/useModalAnimation.js";
import { Button } from "../../../../common/components/ui/buttons/index.js";
import { toast } from "../../../../common/components/toast/index.js";
import {
  DEFAULT_LOCAL_PRINT_SERVICE_URL,
  addNetworkLanPrinter,
  getStoredPrintServiceConfig,
  removeNetworkLanPrinter,
  saveStoredPrintServiceConfig,
  sendLocalTestPrint,
  setLocalDefaultPrinter,
  testLocalPrinterConnection,
  verifyPrintServicePairing,
} from "../services/localPrintService.js";

const STATUS_STYLE = {
  Connected: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30",
  Ready: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30",
  Busy: "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30",
  Printing: "bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-indigo-500/30",
  "Paper Out": "bg-orange-500/15 text-orange-700 dark:text-orange-300 border-orange-500/30",
  "Printer Error": "bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30",
  Disconnected: "bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30",
  "Service Offline": "bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30",
};

const CONNECTION_ICON = {
  USB: Usb,
  LAN: Wifi,
  WIFI: Wifi,
  VIRTUAL: Monitor,
  WINDOWS_QUEUE: Printer,
};

function ServiceSettingsModal({ isOpen, onClose, onSaved }) {
  const stored = getStoredPrintServiceConfig();
  const [serviceUrl, setServiceUrl] = useState(stored.url || DEFAULT_LOCAL_PRINT_SERVICE_URL);
  const [pairingToken, setPairingToken] = useState(stored.token || "");
  const [testing, setTesting] = useState(false);

  const { isRendered, handleClose, backdropClasses, cardClasses } = useModalAnimation(
    isOpen,
    onClose
  );

  if (!isRendered) return null;

  const handleSaveAndVerify = async (e) => {
    e.preventDefault();
    const cleanedUrl = String(serviceUrl || DEFAULT_LOCAL_PRINT_SERVICE_URL)
      .trim()
      .replace(/\/+$/, "");
    const cleanedToken = String(pairingToken || "").trim();

    if (!cleanedToken) {
      toast.error("Paste the Pairing Token printed by the Local Print Service.");
      return;
    }

    setTesting(true);
    try {
      await verifyPrintServicePairing(cleanedToken, cleanedUrl);
      saveStoredPrintServiceConfig({ url: cleanedUrl, token: cleanedToken });
      toast.success("Paired cleanly with Pooja Fashion Local Print Service.");
      onSaved?.({ url: cleanedUrl, token: cleanedToken });
      handleClose();
    } catch (err) {
      saveStoredPrintServiceConfig({ url: cleanedUrl, token: cleanedToken });
      toast.error(err?.message || "Could not verify pairing with Local Print Service.");
      onSaved?.({ url: cleanedUrl, token: cleanedToken });
    } finally {
      setTesting(false);
    }
  };

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 ${backdropClasses}`}
      onClick={handleClose}
    >
      <div
        className={`w-full max-w-lg rounded-3xl bg-base-100 border border-base-300 shadow-2xl overflow-hidden ${cardClasses}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 bg-base-200/60 border-b border-base-300 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-primary/10 text-primary">
              <KeyRound className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-black text-base-content">
                Local Print Service Connection &amp; Pairing
              </h3>
              <p className="text-[11px] text-base-content/55">
                Pairs this ERP browser securely with the Windows print service.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="btn btn-ghost btn-xs btn-circle"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSaveAndVerify} className="p-6 space-y-4 text-xs">
          <div>
            <label className="font-bold text-base-content block mb-1">
              Local Service Endpoint URL
            </label>
            <input
              type="url"
              required
              value={serviceUrl}
              onChange={(e) => setServiceUrl(e.target.value)}
              placeholder="http://127.0.0.1:17890"
              className="input input-sm input-bordered w-full rounded-xl font-mono font-semibold"
            />
            <p className="text-[11px] text-base-content/55 mt-1">
              Keep <code className="font-mono">http://127.0.0.1:17890</code> on this shop PC (works offline).
            </p>
          </div>

          <div>
            <label className="font-bold text-base-content block mb-1">
              Pairing Token <span className="text-error">*</span>
            </label>
            <input
              type="text"
              required
              value={pairingToken}
              onChange={(e) => setPairingToken(e.target.value)}
              placeholder="48-character token from data/service-config.json or installer console"
              className="input input-sm input-bordered w-full rounded-xl font-mono text-[11px]"
            />
          </div>

          <div className="p-3.5 rounded-2xl bg-base-200/50 border border-base-300 space-y-1.5 text-[11px] text-base-content/75">
            <p className="font-bold text-base-content flex items-center gap-1.5">
              <HelpCircle className="w-3.5 h-3.5 text-primary" />
              First-Time Shop PC Setup
            </p>
            <p>
              1. Open <code className="font-mono">pooja-fashion-local-print-service</code> on Windows.
            </p>
            <p>
              2. Run <code className="font-mono">.\scripts\install-startup.ps1</code> in PowerShell (auto-starts at Windows login).
            </p>
            <p>3. Copy the displayed Pairing Token above and click Verify &amp; Pair.</p>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-base-200">
            <Button type="button" variant="ghost" size="sm" onClick={handleClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant="clip-six"
              size="sm"
              loading={testing}
              icon={PlugZap}
            >
              Verify &amp; Pair
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

function AddLanPrinterModal({ isOpen, onClose, onAdded }) {
  const [printerName, setPrinterName] = useState("");
  const [ipAddress, setIpAddress] = useState("");
  const [port, setPort] = useState(9100);
  const [commandLanguage, setCommandLanguage] = useState("TSPL");
  const [manufacturer, setManufacturer] = useState("TSC");
  const [modelName, setModelName] = useState("");
  const [dpi, setDpi] = useState(203);
  const [setDefault, setSetDefault] = useState(true);
  const [saving, setSaving] = useState(false);

  const { isRendered, handleClose, backdropClasses, cardClasses } = useModalAnimation(
    isOpen,
    onClose
  );

  if (!isRendered) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await addNetworkLanPrinter({
        printerName,
        ipAddress,
        port: Number(port) || 9100,
        commandLanguage,
        manufacturer,
        modelName,
        dpi: Number(dpi) || 203,
        setDefault,
      });
      toast.success(
        `Registered LAN printer '${printerName}' (${res?.printer?.status || "Connected"}).`
      );
      onAdded?.(res?.printer);
      handleClose();
    } catch (err) {
      toast.error(err?.message || "Failed to register LAN thermal printer.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 ${backdropClasses}`}
      onClick={handleClose}
    >
      <div
        className={`w-full max-w-lg rounded-3xl bg-base-100 border border-base-300 shadow-2xl overflow-hidden ${cardClasses}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 bg-base-200/60 border-b border-base-300 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-primary/10 text-primary">
              <Wifi className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-black text-base-content">Add LAN / Network Printer</h3>
              <p className="text-[11px] text-base-content/55">
                Direct raw TCP/9100 socket for Ethernet or Wi-Fi thermal labelers.
              </p>
            </div>
          </div>
          <button type="button" onClick={handleClose} className="btn btn-ghost btn-xs btn-circle">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-3.5 text-xs">
          <div>
            <label className="font-bold text-base-content block mb-1">
              Printer Name <span className="text-error">*</span>
            </label>
            <input
              type="text"
              required
              value={printerName}
              onChange={(e) => setPrinterName(e.target.value)}
              placeholder="e.g. Billing Desk TSC TE210"
              className="input input-sm input-bordered w-full rounded-xl"
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <label className="font-bold text-base-content block mb-1">
                IP Address <span className="text-error">*</span>
              </label>
              <input
                type="text"
                required
                value={ipAddress}
                onChange={(e) => setIpAddress(e.target.value)}
                placeholder="192.168.1.120"
                className="input input-sm input-bordered w-full rounded-xl font-mono font-bold"
              />
            </div>
            <div>
              <label className="font-bold text-base-content block mb-1">Port</label>
              <input
                type="number"
                min={1}
                max={65535}
                value={port}
                onChange={(e) => setPort(e.target.value)}
                className="input input-sm input-bordered w-full rounded-xl font-mono font-bold"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-bold text-base-content block mb-1">Command Language</label>
              <select
                value={commandLanguage}
                onChange={(e) => setCommandLanguage(e.target.value)}
                className="select select-sm select-bordered w-full rounded-xl font-bold"
              >
                <option value="TSPL">TSPL (TSC / TVS / Xprinter Label)</option>
                <option value="ZPL">ZPL II (Zebra Thermal)</option>
                <option value="ESCPOS">ESC/POS (Receipt Strip)</option>
              </select>
            </div>
            <div>
              <label className="font-bold text-base-content block mb-1">Print Resolution (DPI)</label>
              <select
                value={dpi}
                onChange={(e) => setDpi(Number(e.target.value))}
                className="select select-sm select-bordered w-full rounded-xl font-bold"
              >
                <option value={203}>203 DPI</option>
                <option value={300}>300 DPI</option>
                <option value={600}>600 DPI</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-bold text-base-content block mb-1">Brand</label>
              <input
                type="text"
                value={manufacturer}
                onChange={(e) => setManufacturer(e.target.value)}
                placeholder="TSC / Zebra / TVS"
                className="input input-sm input-bordered w-full rounded-xl"
              />
            </div>
            <div>
              <label className="font-bold text-base-content block mb-1">Model</label>
              <input
                type="text"
                value={modelName}
                onChange={(e) => setModelName(e.target.value)}
                placeholder="TE210 / ZD220"
                className="input input-sm input-bordered w-full rounded-xl"
              />
            </div>
          </div>

          <label className="flex items-center gap-2 cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={setDefault}
              onChange={(e) => setSetDefault(e.target.checked)}
              className="checkbox checkbox-xs checkbox-primary"
            />
            <span className="font-semibold">Set as default direct barcode printer</span>
          </label>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-base-200">
            <Button type="button" variant="ghost" size="sm" onClick={handleClose}>
              Cancel
            </Button>
            <Button type="submit" variant="clip-six" size="sm" loading={saving} icon={Plus}>
              Save &amp; Probe Printer
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function PrinterConnectionCard({
  serviceOnline = false,
  serviceAuthenticated = false,
  serviceError = null,
  printers = [],
  selectedPrinterId = "",
  selectedPrinter = null,
  isDiscovering = false,
  selectedLanguageOverride = "AUTO",
  onSelectPrinter,
  onLanguageOverrideChange,
  onRefreshPrinters,
  onServiceConfigChanged,
  onPrinterUpdated,
  selectedLabelText = "50 × 30 mm",
  labelLayoutConfig = {},
  onSetDefaultPrinterBackend,
}) {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [addLanOpen, setAddLanOpen] = useState(false);
  const [busyAction, setBusyAction] = useState("");

  const effectiveStatus = !serviceOnline
    ? "Service Offline"
    : !serviceAuthenticated
    ? "Disconnected"
    : selectedPrinter?.status || "Connected";

  const statusBadgeCls =
    STATUS_STYLE[effectiveStatus] ||
    "bg-base-200 text-base-content/75 border-base-300";

  const ConnIcon =
    CONNECTION_ICON[selectedPrinter?.connectionType] ||
    (selectedPrinter?.ipAddress ? Wifi : Printer);

  const handleSetDefault = async () => {
    if (!selectedPrinter) return;
    setBusyAction("default");
    try {
      await setLocalDefaultPrinter(selectedPrinter.id);
      saveStoredPrintServiceConfig({ defaultPrinterId: selectedPrinter.id });
      await onSetDefaultPrinterBackend?.(selectedPrinter);
      toast.success(`'${selectedPrinter.printerName}' set as default barcode printer.`);
      onPrinterUpdated?.();
    } catch (err) {
      toast.error(err?.message || "Failed to update default printer.");
    } finally {
      setBusyAction("");
    }
  };

  const handleTestConnection = async () => {
    if (!selectedPrinter) return;
    setBusyAction("test");
    try {
      const res = await testLocalPrinterConnection(selectedPrinter.id);
      if (res?.ok) {
        toast.success(res.message || `Printer '${selectedPrinter.printerName}' is ready.`);
      } else {
        toast.error(
          res?.message ||
            `Printer '${selectedPrinter.printerName}' reported ${res?.printer?.status || "Disconnected"}.`
        );
      }
      onPrinterUpdated?.();
    } catch (err) {
      toast.error(err?.message || "Printer connection test failed.");
    } finally {
      setBusyAction("");
    }
  };

  const handleTestPrint = async () => {
    if (!selectedPrinter) return;
    setBusyAction("test-print");
    try {
      const res = await sendLocalTestPrint(selectedPrinter.id, {
        ...labelLayoutConfig,
        commandLanguage:
          selectedLanguageOverride && selectedLanguageOverride !== "AUTO"
            ? selectedLanguageOverride
            : selectedPrinter.commandLanguage,
      });
      toast.success(
        res?.message ||
          `Test print sent to '${selectedPrinter.printerName}' (${res?.result?.language || "Spooler"}).`
      );
      onPrinterUpdated?.();
    } catch (err) {
      toast.error(err?.message || "Test print failed.");
    } finally {
      setBusyAction("");
    }
  };

  const handleRemoveLan = async () => {
    if (!selectedPrinter || selectedPrinter.source !== "Configured LAN") return;
    setBusyAction("remove-lan");
    try {
      await removeNetworkLanPrinter(selectedPrinter.id);
      toast.success(`Removed LAN printer '${selectedPrinter.printerName}'.`);
      onPrinterUpdated?.();
    } catch (err) {
      toast.error(err?.message || "Could not remove LAN printer.");
    } finally {
      setBusyAction("");
    }
  };

  return (
    <>
      <div className="rounded-3xl bg-base-100 border border-base-300 shadow-xs p-5 space-y-4">
        {/* Top Row: Title + Print Service Status */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${
                serviceOnline && serviceAuthenticated
                  ? "bg-emerald-500/15 text-emerald-600"
                  : "bg-rose-500/15 text-rose-600"
              }`}
            >
              <ConnIcon className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-sm sm:text-base font-extrabold text-base-content">
                  Printer Connection
                </h2>
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${statusBadgeCls}`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      effectiveStatus === "Ready" || effectiveStatus === "Connected"
                        ? "bg-emerald-500 animate-pulse"
                        : effectiveStatus === "Printing"
                        ? "bg-indigo-500 animate-ping"
                        : "bg-current"
                    }`}
                  />
                  {effectiveStatus}
                </span>
                {selectedPrinter?.isDefault && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-primary/10 text-primary border border-primary/25">
                    <Star className="w-2.5 h-2.5 fill-current" />
                    Default Printer
                  </span>
                )}
              </div>
              <p className="text-[11px] text-base-content/55 mt-0.5">
                Local Print Service:{" "}
                <span
                  className={`font-bold ${
                    serviceOnline
                      ? serviceAuthenticated
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-amber-600"
                      : "text-rose-600"
                  }`}
                >
                  {serviceOnline
                    ? serviceAuthenticated
                      ? "Online · Offline-Ready"
                      : "Online · Pairing Token Required"
                    : "Offline (Fallback PDF / Browser active)"}
                </span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="tooltip tooltip-top" data-tip="Refresh connected USB, LAN & Windows printers">
              <Button
                type="button"
                variant="outline"
                size="xs"
                icon={RefreshCw}
                loading={isDiscovering}
                onClick={onRefreshPrinters}
              >
                Refresh Printers
              </Button>
            </div>
            <div className="tooltip tooltip-top" data-tip="Add a raw TCP/9100 Ethernet or Wi-Fi thermal printer by IP">
              <Button
                type="button"
                variant="outline"
                size="xs"
                icon={Wifi}
                disabled={!serviceOnline || !serviceAuthenticated}
                onClick={() => setAddLanOpen(true)}
              >
                Add LAN Printer
              </Button>
            </div>
            <div className="tooltip tooltip-top" data-tip="Configure Local Print Service URL and security pairing token">
              <Button
                type="button"
                variant="outline"
                size="xs"
                icon={Settings2}
                onClick={() => setSettingsOpen(true)}
              >
                Printer Settings
              </Button>
            </div>
          </div>
        </div>

        {/* Service Offline or Unpaired Banner */}
        {(!serviceOnline || !serviceAuthenticated) && (
          <div className="p-3.5 rounded-2xl border border-amber-500/35 bg-amber-500/10 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-start gap-2.5 text-amber-900 dark:text-amber-200">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
              <div className="space-y-0.5">
                <p className="font-bold">
                  {!serviceOnline
                    ? "Local Print Service is not running. Please start the service."
                    : serviceError ||
                      "Local Print Service requires pairing. Open Printer Settings and enter the Pairing Token."}
                </p>
                <p className="text-[11px] opacity-80">
                  Browser printing and PDF fallback buttons remain available without the local service.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Button
                type="button"
                variant="outline"
                size="xs"
                icon={KeyRound}
                onClick={() => setSettingsOpen(true)}
              >
                {serviceOnline ? "Enter Pairing Token" : "Configure Service"}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="xs"
                icon={RefreshCw}
                loading={isDiscovering}
                onClick={onRefreshPrinters}
              >
                Retry
              </Button>
            </div>
          </div>
        )}

        {/* Printer Selector + Direct Printer Actions */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-end">
          <div className="lg:col-span-5">
            <label className="text-[11px] font-bold text-base-content/70 block mb-1">
              Connected Printer ({printers.length} discovered)
            </label>
            <select
              value={selectedPrinterId}
              disabled={!serviceOnline || !serviceAuthenticated || printers.length === 0}
              onChange={(e) => onSelectPrinter?.(e.target.value)}
              className="select select-sm select-bordered w-full rounded-xl font-semibold text-xs bg-base-100"
            >
              {printers.length === 0 ? (
                <option value="">
                  {serviceOnline && serviceAuthenticated
                    ? "No printers detected — click Refresh Printers"
                    : "Start Local Print Service to load Windows printers"}
                </option>
              ) : (
                printers.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.printerName} [{p.connectionType} · {p.commandLanguage}]
                    {p.isDefault ? " ★ Default" : ""}
                  </option>
                ))
              )}
            </select>
          </div>

          <div className="lg:col-span-3">
            <label className="text-[11px] font-bold text-base-content/70 block mb-1">
              Command Mode
            </label>
            <select
              value={selectedLanguageOverride}
              disabled={!selectedPrinter}
              onChange={(e) => onLanguageOverrideChange?.(e.target.value)}
              className="select select-sm select-bordered w-full rounded-xl font-mono font-bold text-xs bg-base-100"
            >
              <option value="AUTO">
                AUTO ({selectedPrinter?.detectedLanguage || "Auto-Detect"})
              </option>
              <option value="TSPL">TSPL (TSC / TVS / Xprinter Label)</option>
              <option value="ZPL">ZPL (Zebra ZPL II)</option>
              <option value="GDI_A4">Windows Spooler (A4 / Sheet / GDI)</option>
              <option value="ESCPOS">ESC/POS (Continuous Roll)</option>
            </select>
          </div>

          <div className="lg:col-span-4 flex flex-wrap items-center gap-2 lg:justify-end">
            <div className="tooltip tooltip-top" data-tip="Verify live connection and readiness with printer">
              <Button
                type="button"
                variant="outline"
                size="xs"
                icon={PlugZap}
                disabled={!selectedPrinter || !serviceOnline || !serviceAuthenticated}
                loading={busyAction === "test"}
                onClick={handleTestConnection}
              >
                Test Connection
              </Button>
            </div>
            <div className="tooltip tooltip-top" data-tip={`Send 1 test label (${selectedLabelText}) directly without browser dialog`}>
              <Button
                type="button"
                variant="outline"
                size="xs"
                icon={TestTube2}
                disabled={!selectedPrinter || !serviceOnline || !serviceAuthenticated}
                loading={busyAction === "test-print"}
                onClick={handleTestPrint}
              >
                Test Print
              </Button>
            </div>
            <div className="tooltip tooltip-top" data-tip="Set this printer as default for Pooja Fashion">
              <Button
                type="button"
                variant="outline"
                size="xs"
                icon={Star}
                disabled={!selectedPrinter || !serviceOnline || !serviceAuthenticated}
                loading={busyAction === "default"}
                onClick={handleSetDefault}
              >
                Set Default
              </Button>
            </div>
            {selectedPrinter?.source === "Configured LAN" && (
              <div className="tooltip tooltip-top tooltip-error" data-tip="Remove configured LAN printer">
                <button
                  type="button"
                  disabled={busyAction === "remove-lan"}
                  onClick={handleRemoveLan}
                  className="btn btn-xs btn-ghost text-error hover:bg-error/10 rounded-xl"
                >
                  {busyAction === "remove-lan" ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Trash2 className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Telemetry Readout Strip */}
        {selectedPrinter && (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 pt-2 border-t border-base-200 text-[11px]">
            <div
              className="p-2.5 rounded-2xl bg-base-200/40 border border-base-300/60 tooltip tooltip-top text-left"
              data-tip={selectedPrinter.driverName || selectedPrinter.printerName}
            >
              <span className="text-base-content/50 block font-semibold">Printer</span>
              <span className="font-bold text-base-content truncate block">
                {selectedPrinter.printerName}
              </span>
            </div>

            <div className="p-2.5 rounded-2xl bg-base-200/40 border border-base-300/60">
              <span className="text-base-content/50 block font-semibold">Connection</span>
              <span className="font-mono font-bold text-base-content block truncate">
                {selectedPrinter.connectionType}
                {selectedPrinter.ipAddress ? ` (${selectedPrinter.ipAddress})` : ""}
              </span>
            </div>

            <div className="p-2.5 rounded-2xl bg-base-200/40 border border-base-300/60">
              <span className="text-base-content/50 block font-semibold">Readiness</span>
              <span className="font-bold text-base-content flex items-center gap-1 truncate">
                {effectiveStatus === "Ready" || effectiveStatus === "Connected" ? (
                  <CheckCircle2 className="w-3 h-3 text-emerald-500 shrink-0" />
                ) : (
                  <XCircle className="w-3 h-3 text-rose-500 shrink-0" />
                )}
                {selectedPrinter.readiness || effectiveStatus}
              </span>
            </div>

            <div className="p-2.5 rounded-2xl bg-base-200/40 border border-base-300/60">
              <span className="text-base-content/50 block font-semibold">Paper / Label Sensor</span>
              <span className="font-bold text-base-content block truncate">
                {selectedPrinter.paperStatus || "Unknown / Not Supported"}
              </span>
            </div>

            <div className="p-2.5 rounded-2xl bg-base-200/40 border border-base-300/60">
              <span className="text-base-content/50 block font-semibold">Label Size</span>
              <span className="font-mono font-bold text-primary block truncate">
                {selectedLabelText}
              </span>
            </div>

            <div className="p-2.5 rounded-2xl bg-base-200/40 border border-base-300/60">
              <span className="text-base-content/50 block font-semibold">Driver Language</span>
              <span className="font-mono font-bold text-base-content block truncate">
                {selectedPrinter.detectedLanguage}
                {selectedPrinter.driverName ? ` · ${selectedPrinter.driverName.slice(0, 14)}` : ""}
              </span>
            </div>
          </div>
        )}

        {selectedPrinter?.capabilityNote && (
          <p className="text-[11px] text-base-content/60 bg-base-200/35 px-3 py-2 rounded-xl border border-base-200">
            <span className="font-bold text-base-content/80">Driver Verification:</span>{" "}
            {selectedPrinter.capabilityNote}
          </p>
        )}
      </div>

      <ServiceSettingsModal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        onSaved={(cfg) => {
          onServiceConfigChanged?.(cfg);
          onRefreshPrinters?.();
        }}
      />

      <AddLanPrinterModal
        isOpen={addLanOpen}
        onClose={() => setAddLanOpen(false)}
        onAdded={(p) => {
          onPrinterUpdated?.(p?.id);
        }}
      />
    </>
  );
}
