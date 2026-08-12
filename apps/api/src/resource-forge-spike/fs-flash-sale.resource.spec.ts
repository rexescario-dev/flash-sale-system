import { rootFieldNameForOperation, translateResources } from '@resource-forge/graphql';

import { buildFsFlashSaleResource } from './fs-flash-sale.resource';

describe('buildFsFlashSaleResource', () => {
  it('uses identity fs/FlashSale with locked fields and byId string query', () => {
    const resource = buildFsFlashSaleResource();
    expect(resource.identity).toEqual({ name: 'FlashSale', namespace: 'fs' });
    expect(resource.schema.fields.map((field) => field.name)).toEqual([
      'id',
      'productId',
      'startsAt',
      'endsAt',
      'totalStock',
      'remainingStock',
    ]);
    expect(resource.schema.fields.find((field) => field.name === 'startsAt')?.type).toBe('string');
    expect(resource.schema.operations).toEqual([
      {
        kind: 'query',
        name: 'byId',
        params: [{ name: 'id', nullable: false, optional: false, type: 'string' }],
        result: 'string',
      },
    ]);
  });

  it('translates with Query field fsFlashSale_byId returning String!', () => {
    const resource = buildFsFlashSaleResource();
    expect(rootFieldNameForOperation(resource.identity, 'byId')).toBe('fsFlashSale_byId');

    const translated = translateResources([resource]);
    expect(translated.ok).toBe(true);
    if (!translated.ok) {
      return;
    }

    const field = translated.value.schema.getQueryType()?.getFields().fsFlashSale_byId;
    expect(field).toBeDefined();
    expect(String(field!.type)).toBe('String!');
  });
});
