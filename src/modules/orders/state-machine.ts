import {
  CLIENT_CANCELLABLE_STATUSES,
  ORDER_ALLOWED_TRANSITIONS,
  type OrderStatus,
} from "@/core/config/constants";

export function canTransitionOrderStatus(
  from: OrderStatus,
  to: OrderStatus
): boolean {
  return ORDER_ALLOWED_TRANSITIONS[from].includes(to);
}

export function canClientCancelOrder(status: OrderStatus): boolean {
  return CLIENT_CANCELLABLE_STATUSES.includes(status);
}

export function getAllowedNextStatuses(current: OrderStatus): readonly OrderStatus[] {
  return ORDER_ALLOWED_TRANSITIONS[current];
}
