import { Injectable } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { createResourceIdentity, type ResourceRegistry } from '@resource-forge/core';
import {
  DiscoverableResource,
  RESOURCE_REGISTRY,
  type ResourceDeclarationProvider,
  ResourceForgeModule,
} from '@resource-forge/nest';

import { buildFsFlashSaleResource } from './fs-flash-sale.resource';

@Injectable()
@DiscoverableResource()
class TestFsFlashSaleProvider implements ResourceDeclarationProvider {
  provideResource() {
    return buildFsFlashSaleResource();
  }
}

describe('ResourceForgeSpikeModule hosting', () => {
  it('registers fs/FlashSale metadata in RESOURCE_REGISTRY', async () => {
    // Registry hit proves Nest discovery registered projected metadata, not that the
    // registry stores the Resource instance used for translateResources (provider retains it).
    const moduleRef = await Test.createTestingModule({
      imports: [ResourceForgeModule.forRoot()],
      providers: [TestFsFlashSaleProvider],
    }).compile();
    await moduleRef.init();

    try {
      const registry = moduleRef.get<ResourceRegistry>(RESOURCE_REGISTRY);
      const identity = createResourceIdentity('fs', 'FlashSale');
      expect(identity.ok).toBe(true);
      if (!identity.ok) {
        return;
      }
      expect(registry.lookup(identity.value).status).toBe('hit');
    } finally {
      await moduleRef.close();
    }
  });
});
