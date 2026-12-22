/**
 * Kitchen board ordering: higher priority first, then oldest ticket first.
 */

export interface KitchenSortable {
  id: number;
  priority: string;
  createdAt: string;
}

const PRIORITY_RANK: Record<string, number> = {
  URGENT: 0,
  HIGH: 1,
  NORMAL: 2,
};

export function sortKitchenOrders<T extends KitchenSortable>(orders: T[]): T[] {
  return [...orders].sort((left, right) => {
    const priorityDifference =
      (PRIORITY_RANK[left.priority] ?? 2) - (PRIORITY_RANK[right.priority] ?? 2);
    if (priorityDifference !== 0) {
      return priorityDifference;
    }
    return new Date(left.createdAt).getTime() - new Date(right.createdAt).getTime();
  });
}
