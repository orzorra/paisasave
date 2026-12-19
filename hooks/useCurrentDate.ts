'use client';

import { useSyncExternalStore } from 'react';

const DETERMINISTIC_EPOCH = new Date(0);
const CLIENT_NOW = new Date();

function subscribe() {
  return () => {};
}

function getClientSnapshot(): Date {
  return CLIENT_NOW;
}

function getServerSnapshot(): Date {
  return DETERMINISTIC_EPOCH;
}

export function useCurrentDate(): { now: Date; isMounted: boolean } {
  const now = useSyncExternalStore(
    subscribe,
    getClientSnapshot,
    getServerSnapshot
  );

  return {
    now,
    isMounted: now !== DETERMINISTIC_EPOCH,
  };
}
