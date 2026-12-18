import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import {
  Bell,
  X,
  AlertTriangle,
  Receipt,
  PackageCheck,
  Wallet,
  Sparkles,
  CheckCheck,
  CheckCircle2,
} from "lucide-react";
import { ROUTES } from "../../../../constants/routes.js";

const INITIAL_NOTIFICATIONS = [
  {
    id: 1,
    group: "Today",
    title: "Bridal Lehenga low stock alert",
    subtitle: "Royal Navy Bridal Zari Lehenga • 2 pcs left",
    time: "11m ago",
    unread: true,
    iconType: "alert",
    actionLabel: "View low stock",
    route: ROUTES.STOCK_LOW,
  },
  {
    id: 2,
    group: "Today",
    title: "GST Invoice #INV-9810 settled",
    subtitle: "₹34,050 paid via UPI QR • Aarti Boutique",
    time: "37m ago",
    unread: false,
    iconType: "invoice",
    route: ROUTES.SALES,
  },
  {
    id: 3,
    group: "Today",
    title: "14 new silk saree variants received",
    subtitle: "Banarasi Weaver GRN • Stock inward verified",
    time: "54m ago",
    unread: true,
    iconType: "batch",
    badgeCount: "+14",
    route: ROUTES.PURCHASE_GOODS_RECEIPTS,
  },
  {
    id: 4,
    group: "Today",
    title: "Customer khata payment reminder",
    subtitle: "Meera Textiles • ₹18,400 due balance",
    time: "5h ago",
    unread: false,
    iconType: "due",
    route: ROUTES.CUSTOMER_DUE,
  },
  {
    id: 5,
    group: "Today",
    title: "Daily POS register reconciliation ready",
    subtitle: "Counter shift summary & cash balance",
    time: "7h ago",
    unread: false,
    iconType: "pos",
    route: ROUTES.POS_SESSIONS,
  },
  {
    id: 6,
    group: "Earlier",
    title: "Festive Kanchipuram collection price updated",
    subtitle: "Catalog Margin & GST Slabs • 8 SKUs synced",
    time: "1d ago",
    unread: false,
    iconType: "catalog",
    actionLabel: "Open catalog",
    route: ROUTES.PRODUCTS,
  },
];

function NotificationIconTile({ iconType, badgeCount }) {
  const iconConfig = {
    alert: {
      Icon: AlertTriangle,
      tone: "text-amber-600 dark:text-amber-400 bg-amber-500/10 border-amber-500/20",
    },
    invoice: {
      Icon: Receipt,
      tone: "text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/20",
    },
    batch: {
      Icon: PackageCheck,
      tone: "text-primary bg-primary/10 border-primary/20",
    },
    due: {
      Icon: Wallet,
      tone: "text-rose-600 dark:text-rose-400 bg-rose-500/10 border-rose-500/20",
    },
    pos: {
      Icon: Sparkles,
      tone: "text-primary bg-primary/10 border-primary/20",
    },
    catalog: {
      Icon: Sparkles,
      tone: "text-sky-600 dark:text-sky-400 bg-sky-500/10 border-sky-500/20",
    },
  };

  const { Icon, tone } = iconConfig[iconType] || iconConfig.pos;

  return (
    <div className="relative shrink-0 mt-0.5">
      <div
        className={`w-10 h-10 rounded-xl border flex items-center justify-center shadow-[0_1px_2px_color-mix(in_oklab,var(--color-base-content)_5%,transparent)] ${tone}`}
      >
        <Icon className="w-4.5 h-4.5 stroke-[1.9]" />
      </div>

      {badgeCount && (
        <span className="absolute -bottom-1 -right-1.5 px-1.5 py-0.5 rounded-md bg-base-100 border border-base-300/90 text-[10px] font-bold text-base-content/80 tabular-nums leading-none shadow-2xs">
          {badgeCount}
        </span>
      )}
    </div>
  );
}

export default function HeaderNotifications() {
  const navigate = useNavigate();
  const [isRendered, setIsRendered] = useState(false);
  const [isVisible, setIsVisible] = useState(false);
  const [notifications, setNotifications] = useState(INITIAL_NOTIFICATIONS);
  const closeTimerRef = useRef(null);
  const rafRef = useRef(null);

  const unreadCount = useMemo(
    () => notifications.filter((n) => n.unread).length,
    [notifications]
  );

  const groupedNotifications = useMemo(() => {
    const groups = [];
    const seen = new Map();
    for (const item of notifications) {
      if (!seen.has(item.group)) {
        const entry = { label: item.group, items: [] };
        seen.set(item.group, entry);
        groups.push(entry);
      }
      seen.get(item.group).items.push(item);
    }
    return groups;
  }, [notifications]);

  const handleOpen = useCallback(() => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    setIsRendered(true);
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = requestAnimationFrame(() => {
        setIsVisible(true);
        rafRef.current = null;
      });
    });
  }, []);

  const handleClose = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    setIsVisible(false);
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    closeTimerRef.current = setTimeout(() => {
      setIsRendered(false);
      closeTimerRef.current = null;
    }, 350);
  }, []);

  const handleToggle = useCallback(() => {
    if (isVisible) {
      handleClose();
    } else {
      handleOpen();
    }
  }, [isVisible, handleClose, handleOpen]);

  // Clean up any pending animation timers on unmount
  useEffect(() => {
    return () => {
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  // Lock body scroll & close on Escape while drawer is mounted
  useEffect(() => {
    if (!isRendered) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        handleClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isRendered, handleClose]);

  const markAllRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
  };

  const handleRowClick = (item) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === item.id ? { ...n, unread: false } : n))
    );
  };

  const handleActionClick = (e, item) => {
    e.stopPropagation();
    handleRowClick(item);
    handleClose();
    if (item.route) {
      navigate(item.route);
    }
  };

  return (
    <>
      {/* Header Bell Trigger */}
      <button
        type="button"
        onClick={handleToggle}
        aria-expanded={isVisible}
        aria-haspopup="dialog"
        className={`h-9 w-9 sm:h-10 sm:w-10 rounded-xl flex items-center justify-center border transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/35 relative group ${
          isVisible
            ? "bg-primary/10 text-primary border-primary/40 ring-2 ring-primary/15 shadow-xs"
            : "bg-base-100/90 hover:bg-base-200/75 text-base-content/75 hover:text-base-content border-base-300/80 hover:border-base-content/15 shadow-[0_1px_2px_color-mix(in_oklab,var(--color-base-content)_5%,transparent)]"
        }`}
        title={unreadCount > 0 ? `Notifications (${unreadCount} unread)` : "Notifications"}
        aria-label={unreadCount > 0 ? `Notifications, ${unreadCount} unread` : "Notifications"}
      >
        <Bell className="w-4 h-4 stroke-[1.85] transition-transform duration-200 group-hover:-rotate-6" />
        {unreadCount > 0 && (
          <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-rose-500 ring-2 ring-base-100">
            <span className="absolute inset-0 rounded-full bg-rose-400 animate-ping opacity-75" />
          </span>
        )}
      </button>

      {/* Full-Viewport Right Slide-Over Notification Modal */}
      {isRendered &&
        createPortal(
          <div
            className={`fixed inset-0 z-50 flex justify-end ${
              isVisible ? "pointer-events-auto" : "pointer-events-none"
            }`}
            role="dialog"
            aria-modal="true"
            aria-labelledby="notifications-drawer-title"
          >
            {/* Backdrop (crystal-clear unblurred overlay matching app modals) */}
            <div
              onClick={handleClose}
              className={`fixed inset-0 bg-black/35 transition-opacity duration-[340ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                isVisible ? "opacity-100" : "opacity-0"
              }`}
              aria-hidden="true"
            />

            {/* Slide-Over Panel */}
            <aside
              className={`relative z-10 w-[calc(100%-2rem)] sm:w-full max-w-[430px] h-dvh bg-base-100 text-base-content rounded-l-2xl sm:rounded-l-3xl border-l border-base-300 shadow-[-24px_0_60px_-15px_color-mix(in_oklab,var(--color-base-content)_18%,transparent)] flex flex-col overflow-hidden will-change-transform transition-transform duration-[340ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                isVisible ? "translate-x-0" : "translate-x-full"
              }`}
            >
              {/* Drawer Header */}
              <div className="px-6 pt-5 pb-4 flex items-center justify-between gap-3 bg-gradient-to-r from-primary/8 via-base-200/50 to-base-100 border-b border-base-200 shrink-0">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-xl bg-primary/12 border border-primary/20 text-primary flex items-center justify-center shrink-0">
                    <Bell className="w-4 h-4 stroke-[1.9]" />
                  </div>
                  <h2
                    id="notifications-drawer-title"
                    className="text-lg sm:text-xl font-bold tracking-[-0.02em] text-base-content font-display"
                  >
                    Notifications
                  </h2>
                  {unreadCount > 0 && (
                    <span className="px-2 py-0.5 text-[11px] font-bold tabular-nums rounded-full bg-primary/10 text-primary border border-primary/20">
                      {unreadCount} new
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={markAllRead}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold text-primary hover:bg-primary/10 transition-colors cursor-pointer"
                    >
                      <CheckCheck className="w-3.5 h-3.5 stroke-[2]" />
                      <span>Mark all read</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleClose}
                    className="w-9 h-9 rounded-xl flex items-center justify-center text-base-content/50 hover:text-base-content hover:bg-base-200/80 active:scale-95 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/35"
                    aria-label="Close notifications"
                    title="Close (Esc)"
                  >
                    <X className="w-5 h-5 stroke-[1.6]" />
                  </button>
                </div>
              </div>

              {/* Scrollable Grouped Feed */}
              <div className="flex-1 overflow-y-auto scrollbar-thin bg-base-100">
                {groupedNotifications.map((group) => (
                  <section key={group.label} aria-label={group.label}>
                    <div className="px-6 py-2 bg-base-200/50 border-y border-base-200/80 first:border-t-0">
                      <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-base-content/55">
                        {group.label}
                      </span>
                    </div>

                    <div className="divide-y divide-base-200/80">
                      {group.items.map((item) => (
                        <div
                          key={item.id}
                          onClick={() => handleRowClick(item)}
                          className={`px-6 py-4 flex items-start gap-3.5 transition-colors duration-150 cursor-pointer ${
                            item.unread
                              ? "bg-primary/8 hover:bg-primary/12"
                              : "bg-base-100 hover:bg-base-200/55"
                          }`}
                        >
                          <NotificationIconTile
                            iconType={item.iconType}
                            badgeCount={item.badgeCount}
                          />

                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-2">
                              <p
                                className={`text-[13.5px] leading-snug ${
                                  item.unread
                                    ? "font-semibold text-base-content"
                                    : "font-medium text-base-content/90"
                                }`}
                              >
                                {item.title}
                              </p>
                              {item.unread && (
                                <span
                                  className="w-2 h-2 rounded-full bg-primary shrink-0 mt-1.5"
                                  aria-label="Unread"
                                />
                              )}
                            </div>

                            {item.actionLabel ? (
                              <>
                                <p className="text-xs text-base-content/60 mt-1 leading-relaxed">
                                  {item.subtitle}
                                </p>
                                <div className="mt-2.5 flex items-end justify-between gap-3">
                                  <button
                                    type="button"
                                    onClick={(e) => handleActionClick(e, item)}
                                    className="inline-flex items-center px-3.5 py-1.5 rounded-full text-xs font-semibold border border-primary/30 bg-primary/10 text-primary hover:bg-primary hover:text-primary-content hover:border-primary active:scale-[0.97] transition-all duration-150 cursor-pointer"
                                  >
                                    {item.actionLabel}
                                  </button>
                                  <span className="text-[11px] font-medium text-base-content/50 whitespace-nowrap tabular-nums shrink-0">
                                    {item.time}
                                  </span>
                                </div>
                              </>
                            ) : (
                              <div className="mt-1 flex items-end justify-between gap-3">
                                <p className="text-xs text-base-content/60 leading-relaxed min-w-0">
                                  {item.subtitle}
                                </p>
                                <span className="text-[11px] font-medium text-base-content/50 whitespace-nowrap tabular-nums shrink-0">
                                  {item.time}
                                </span>
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>
                ))}
              </div>

              {/* Drawer Footer */}
              <div className="px-6 py-3 border-t border-base-200 bg-base-200/45 flex items-center justify-between text-[11px] text-base-content/60 shrink-0">
                <span className="font-medium flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                  Store alerts synced
                </span>
                <span className="font-mono text-[10px] text-base-content/50">
                  Esc to close
                </span>
              </div>
            </aside>
          </div>,
          document.body
        )}
    </>
  );
}
