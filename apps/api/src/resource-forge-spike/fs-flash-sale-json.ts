import type { FlashSale } from '@flash-sale/domain';

export type FsFlashSaleJson = {
  id: string;
  productId: string;
  endsAt: string;
  remainingStock: number;
  startsAt: string;
  totalStock: number;
};

export function flashSaleToFsJsonString(sale: FlashSale): string {
  const payload: FsFlashSaleJson = {
    id: sale.getId(),
    productId: sale.getProductId(),
    endsAt: sale.getEndsAt().toISOString(),
    remainingStock: sale.getRemainingStock(),
    startsAt: sale.getStartsAt().toISOString(),
    totalStock: sale.getTotalStock(),
  };
  return JSON.stringify(payload);
}
