import { FlashSale, type FlashSaleId, type ProductId } from '@flash-sale/domain';

import { flashSaleToFsJsonString } from './fs-flash-sale-json';

describe('flashSaleToFsJsonString', () => {
  it('encodes six scalars with ISO-8601 dates', () => {
    const sale = FlashSale.create({
      id: 'sale-1' as FlashSaleId,
      productId: 'prod-1' as ProductId,
      endsAt: new Date('2026-08-11T12:00:00.000Z'),
      startsAt: new Date('2026-08-11T00:00:00.000Z'),
      totalStock: 100,
    });

    expect(JSON.parse(flashSaleToFsJsonString(sale))).toEqual({
      id: 'sale-1',
      productId: 'prod-1',
      endsAt: '2026-08-11T12:00:00.000Z',
      remainingStock: 100,
      startsAt: '2026-08-11T00:00:00.000Z',
      totalStock: 100,
    });
  });
});
