import type { OperationHandlerProvider } from '@resource-forge/core';
import type { GraphQLResolveInfo } from 'graphql';

import {
  type FlashSaleId,
  FlashSaleNotFoundError,
  type FlashSaleRepository,
} from '@flash-sale/domain';
import { createOperationResolver, type OperationBinding } from '@resource-forge/graphql';

import { flashSaleToFsJsonString } from './fs-flash-sale-json';

export function createFsFlashSaleByIdResolve(
  binding: OperationBinding,
  flashSales: FlashSaleRepository,
) {
  const rfResolve = createOperationResolver(binding);

  return async (
    parent: unknown,
    args: { id?: unknown },
    _context: unknown,
    info?: GraphQLResolveInfo,
  ): Promise<unknown> => {
    const id = String(args.id ?? '');
    const sale = await flashSales.findById(id as FlashSaleId);
    if (sale === null) {
      throw new FlashSaleNotFoundError();
    }

    const operationHandlerProvider: OperationHandlerProvider = (_resource, operationName) => {
      if (operationName !== 'byId') {
        return undefined;
      }
      return () => ({
        outcome: 'value' as const,
        value: flashSaleToFsJsonString(sale),
      });
    };

    return rfResolve(parent, args, { operationHandlerProvider }, info as GraphQLResolveInfo);
  };
}
