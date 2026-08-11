import type { RequestHandler } from 'express';

import { ApolloServer } from '@apollo/server';
import { expressMiddleware } from '@as-integrations/express5';
import { FLASH_SALE_REPOSITORY, type FlashSaleRepository } from '@flash-sale/domain';
import { Inject, Injectable, type OnModuleDestroy, type OnModuleInit } from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';
import { createResourceIdentity, type ResourceRegistry } from '@resource-forge/core';
import { RESOURCE_REGISTRY } from '@resource-forge/nest';
import { json as expressJson } from 'express';

import { FsFlashSaleResourceProvider } from './fs-flash-sale.resource-provider';
import { buildRfExecutableSchema } from './rf-graphql.executable-schema';

@Injectable()
export class RfGraphqlBootstrap implements OnModuleDestroy, OnModuleInit {
  private server: ApolloServer | undefined;

  constructor(
    private readonly httpAdapterHost: HttpAdapterHost,
    private readonly resourceProvider: FsFlashSaleResourceProvider,
    @Inject(RESOURCE_REGISTRY) private readonly registry: ResourceRegistry,
    @Inject(FLASH_SALE_REPOSITORY)
    private readonly flashSales: FlashSaleRepository,
  ) {}

  async onModuleDestroy(): Promise<void> {
    if (this.server !== undefined) {
      await this.server.stop();
      this.server = undefined;
    }
  }

  async onModuleInit(): Promise<void> {
    const identity = createResourceIdentity('fs', 'FlashSale');
    if (!identity.ok) {
      throw new Error('fs/FlashSale identity invalid');
    }
    if (this.registry.lookup(identity.value).status !== 'hit') {
      throw new Error('fs/FlashSale not registered in RESOURCE_REGISTRY');
    }

    const schema = buildRfExecutableSchema(
      this.resourceProvider.provideResource(),
      this.flashSales,
    );
    const server = new ApolloServer({ schema });
    await server.start();
    this.server = server;

    const app = this.httpAdapterHost.httpAdapter.getInstance() as {
      use: (...handlers: unknown[]) => unknown;
    };
    app.use('/rf-graphql', expressJson(), expressMiddleware(server) as unknown as RequestHandler);
  }
}
