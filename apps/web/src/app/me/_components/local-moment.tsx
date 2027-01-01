"use client";

import { useSyncExternalStore } from "react";
import { formatDeviceMoment } from "./device-moment";

const subscribe = () => () => {};

/** `false` en el servidor y en la primera pintura: ahí todavía no se conoce la zona horaria del teléfono. */
export function useDeviceClock(): boolean {
  return useSyncExternalStore(subscribe, () => true, () => false);
}

/** Muestra la hora del teléfono; hasta conocerla deja el texto del servidor, que aclara UTC. */
export function LocalMoment({ dateTime, fallback }: { dateTime: string; fallback: string }) {
  const device = useDeviceClock();
  return <time dateTime={dateTime}>{(device && formatDeviceMoment(dateTime)) || fallback}</time>;
}
