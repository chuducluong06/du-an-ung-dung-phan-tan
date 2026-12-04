import { USE_MOCK } from './api';
import {
  getOrders,
  updateOrderStatus,
  seedOrdersIfEmpty,
  ORDER_STATUSES
} from './orderService';
import { sampleOrders } from '../data/mockOrders';

export async function getKitchenOrders() {
  if (USE_MOCK) {
    seedOrdersIfEmpty(sampleOrders);
  }
  return await getOrders();
}

export async function acceptAndStartOrder(id) {
  return await updateOrderStatus(id, ORDER_STATUSES.PREPARING);
}

export async function markOrderReady(id) {
  return await updateOrderStatus(id, ORDER_STATUSES.READY);
}

export async function cancelKitchenOrder(id) {
  return await updateOrderStatus(id, ORDER_STATUSES.CANCELLED);
}

export async function changeKitchenOrderStatus(id, nextStatus) {
  return await updateOrderStatus(id, nextStatus);
}
