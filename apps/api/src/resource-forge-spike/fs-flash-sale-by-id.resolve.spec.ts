import {
  FlashSale,
  type FlashSaleId,
  type FlashSaleRepository,
  type ProductId,
} from '@flash-sale/domain';
import * as core from '@resource-forge/core';
import { translateResources } from '@resource-forge/graphql';

import { createFsFlashSaleByIdResolve } from './fs-flash-sale-by-id.resolve';
import { flashSaleToFsJsonString } from './fs-flash-sale-json';
import { buildFsFlashSaleResource } from './fs-flash-sale.resource';

describe('createFsFlashSaleByIdResolve', () => {
  it('returns JSON via RF createOperationResolver / invokeOperation', async () => {
    const sale = FlashSale.create({
      id: 'sale-1' as FlashSaleId,
      productId: 'prod-1' as ProductId,
      endsAt: new Date('2026-08-11T12:00:00.000Z'),
      startsAt: new Date('2026-08-11T00:00:00.000Z'),
      totalStock: 100,
    });
    const flashSales: FlashSaleRepository = {
      findById: jest.fn().mockResolvedValue(sale),
      findAllForCatalog: jest.fn(),
      findByIdWithProduct: jest.fn(),
    };

    const resource = buildFsFlashSaleResource();
    const translated = translateResources([resource]);
    expect(translated.ok).toBe(true);
    if (!translated.ok) {
      return;
    }

    const binding = translated.value.resolverBindings.operations.get('fsFlashSale_byId');
    expect(binding).toBeDefined();

    const invokeSpy = jest.spyOn(core, 'invokeOperation');
    const resolve = createFsFlashSaleByIdResolve(binding!, flashSales);
    const result = await resolve(null, { id: 'sale-1' }, {}, undefined);

    expect(result).toBe(flashSaleToFsJsonString(sale));
    expect(flashSales.findById).toHaveBeenCalledWith('sale-1');
    expect(invokeSpy).toHaveBeenCalled();
    invokeSpy.mockRestore();
  });
});
