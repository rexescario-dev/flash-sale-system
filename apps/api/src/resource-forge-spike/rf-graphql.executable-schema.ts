import type { FlashSaleRepository } from '@flash-sale/domain';
import type { Resource } from '@resource-forge/core';

import { translateResources } from '@resource-forge/graphql';
import {
  type GraphQLFieldConfig,
  type GraphQLFieldConfigArgumentMap,
  GraphQLObjectType,
  GraphQLSchema,
} from 'graphql';

import { createFsFlashSaleByIdResolve } from './fs-flash-sale-by-id.resolve';

export function buildRfExecutableSchema(
  resource: Resource,
  flashSales: FlashSaleRepository,
): GraphQLSchema {
  const translated = translateResources([resource]);
  if (!translated.ok) {
    throw new Error(`translateResources failed: ${translated.error.code}`);
  }

  const base = translated.value.schema;
  const query = base.getQueryType();
  if (query == null) {
    throw new Error('RF schema missing Query');
  }

  const byIdBinding = translated.value.resolverBindings.operations.get('fsFlashSale_byId');
  if (byIdBinding === undefined) {
    throw new Error('Missing OperationBinding for fsFlashSale_byId');
  }

  const byIdResolve = createFsFlashSaleByIdResolve(byIdBinding, flashSales);
  const nextFields: Record<string, GraphQLFieldConfig<unknown, unknown>> = {};

  for (const [name, field] of Object.entries(query.getFields())) {
    const args: GraphQLFieldConfigArgumentMap = {};
    for (const arg of field.args) {
      args[arg.name] = {
        defaultValue: arg.defaultValue,
        deprecationReason: arg.deprecationReason ?? undefined,
        description: arg.description ?? undefined,
        type: arg.type,
      };
    }

    nextFields[name] = {
      args,
      deprecationReason: field.deprecationReason ?? undefined,
      description: field.description ?? undefined,
      resolve: name === 'fsFlashSale_byId' ? byIdResolve : field.resolve,
      type: field.type,
    };
  }

  return new GraphQLSchema({
    query: new GraphQLObjectType({
      fields: nextFields,
      name: 'Query',
    }),
    types: Object.values(base.getTypeMap()).filter(
      (type) => type.name !== 'Query' && !type.name.startsWith('__'),
    ),
  });
}
