import { Module } from '@nestjs/common';
import { ResourceForgeModule } from '@resource-forge/nest';

import { FlashSaleModule } from '../flash-sale/flash-sale.module';
import { FsFlashSaleResourceProvider } from './fs-flash-sale.resource-provider';
import { RfGraphqlBootstrap } from './rf-graphql.bootstrap';

@Module({
  imports: [FlashSaleModule, ResourceForgeModule.forRoot()],
  providers: [FsFlashSaleResourceProvider, RfGraphqlBootstrap],
})
export class ResourceForgeSpikeModule {}
