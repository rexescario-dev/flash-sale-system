import type { Resource } from '@resource-forge/core';

import { Injectable } from '@nestjs/common';
import { DiscoverableResource, type ResourceDeclarationProvider } from '@resource-forge/nest';

import { buildFsFlashSaleResource } from './fs-flash-sale.resource';

@Injectable()
@DiscoverableResource()
export class FsFlashSaleResourceProvider implements ResourceDeclarationProvider {
  private readonly resource: Resource = buildFsFlashSaleResource();

  provideResource(): Resource {
    return this.resource;
  }
}
