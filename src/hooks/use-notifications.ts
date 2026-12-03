"use client";

import { useCallback, useEffect, useState } from "react";
import {
  disableNotifications,
  enableNotifications,
  notificationDeviceState,
  notificationPermission,
  pushPublicKey,
  sendTestNotification,
  type NotificationMode,
  type NotificationPermissionState,
} from "@/lib/notifications/client";
import { useToast } from "@/components/providers/toast-provider";

interface NotificationAccessState {
  supported: boolean;
  permission: NotificationPermissionState;
  subscribed: boolean;
  mode: NotificationMode | null;
  pushConfigured: boolean;
  busy: boolean;
}

const INITIAL: NotificationAccessState = {
  supported: false,
  permission: "default",
  subscribed: false,
  mode: null,
  pushConfigured: false,
  busy: false,
};

/**
 * Shared notification permission + device subscription controller used by the
 * widgets page and the Settings card. It keeps UI state in sync with the real
 * browser permission instead of assuming the last click succeeded.
 */
export function useNotificationAccess() {
  const toast = useToast();
  const [state, setState] = useState<NotificationAccessState>(INITIAL);

  const refresh = useCallback(async () => {
    const device = await notificationDeviceState();
    setState((current) => ({
      ...current,
      supported: device.supported,
      permission: device.permission,
      subscribed: device.subscribed,
      mode: device.mode,
      pushConfigured: Boolean(pushPublicKey()),
    }));
  }, []);

  useEffect(() => {
    void refresh();
    const onChange = () => void refresh();
    window.addEventListener("focus", onChange);
    return () => window.removeEventListener("focus", onChange);
  }, [refresh]);

  const enable = useCallback(async () => {
    setState((current) => ({ ...current, busy: true }));
    const result = await enableNotifications();
    await refresh();
    setState((current) => ({ ...current, busy: false }));
    if (!result.ok) {
      toast.error("Notifications not enabled", result.error);
      return;
    }
    if (result.mode === "push") {
      toast.success("Push notifications enabled", "This device can now receive CampusOS alerts.");
    } else {
      toast.success(
        "Notifications enabled",
        "This device can show alerts while CampusOS is open. Sign in to also enable background push.",
      );
    }
  }, [refresh, toast]);

  const disable = useCallback(async () => {
    setState((current) => ({ ...current, busy: true }));
    await disableNotifications();
    await refresh();
    setState((current) => ({ ...current, busy: false }));
    toast.info("Notifications disabled", "This device will no longer receive CampusOS alerts.");
  }, [refresh, toast]);

  const test = useCallback(async () => {
    setState((current) => ({ ...current, busy: true }));
    const result = await sendTestNotification();
    await refresh();
    setState((current) => ({ ...current, busy: false }));
    if (!result.ok) {
      toast.error("Test notification failed", result.error);
      return;
    }
    toast.success(
      "Test notification sent",
      result.mode === "push"
        ? "Check your notification center."
        : "Check your notification center on this device.",
    );
  }, [refresh, toast]);

  // Keep permission accurate if the user changes it in browser settings.
  const permission = state.supported ? notificationPermission() : "unsupported";

  return { ...state, permission, enable, disable, test, refresh };
}
