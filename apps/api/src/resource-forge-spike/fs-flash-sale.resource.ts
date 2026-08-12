import {
  createResourceIdentity,
  emptyAnnotations,
  type Resource,
  validateResource,
} from '@resource-forge/core';

export function buildFsFlashSaleResource(): Resource {
  const identity = createResourceIdentity('fs', 'FlashSale');
  if (!identity.ok) {
    throw new Error(`createResourceIdentity failed: ${identity.error.code}`);
  }

  const validated = validateResource({
    annotations: emptyAnnotations,
    identity: identity.value,
    schema: {
      constraints: [],
      fields: [
        { name: 'id', nullable: false, optional: false, type: 'string' },
        { name: 'productId', nullable: false, optional: false, type: 'string' },
        { name: 'startsAt', nullable: false, optional: false, type: 'string' },
        { name: 'endsAt', nullable: false, optional: false, type: 'string' },
        { name: 'totalStock', nullable: false, optional: false, type: 'number' },
        {
          name: 'remainingStock',
          nullable: false,
          optional: false,
          type: 'number',
        },
      ],
      operations: [
        {
          kind: 'query',
          name: 'byId',
          params: [{ name: 'id', nullable: false, optional: false, type: 'string' }],
          result: 'string',
        },
      ],
      relations: [],
    },
  });

  if (!validated.ok) {
    throw new Error(`validateResource failed: ${validated.error.code}`);
  }

  return validated.value;
}
