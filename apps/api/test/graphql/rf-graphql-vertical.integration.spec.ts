import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { randomUUID } from 'node:crypto';

import { AppModule } from '../../src/app.module';
import { PrismaService } from '../../src/prisma/prisma.service';

type GraphqlError = {
  extensions?: { code?: string };
  message: string;
};

type GraphqlResponse<TData> = {
  data?: TData;
  errors?: GraphqlError[];
};

type GraphqlRequestBody = {
  query: string;
  variables?: Record<string, unknown>;
};

async function createApp(): Promise<INestApplication> {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  const app = moduleRef.createNestApplication();
  await app.init();
  await app.listen(0);
  return app;
}

async function postGraphql<TData>(
  app: INestApplication,
  path: '/graphql' | '/rf-graphql',
  body: GraphqlRequestBody,
): Promise<GraphqlResponse<TData>> {
  const baseUrl = await app.getUrl();
  const response = await fetch(`${baseUrl}${path}`, {
    body: JSON.stringify(body),
    headers: { 'content-type': 'application/json' },
    method: 'POST',
  });
  return (await response.json()) as GraphqlResponse<TData>;
}

describe('RF GraphQL vertical path (#174)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  const suffix = randomUUID();
  const productId = `product-rf-spike-${suffix}`;
  const flashSaleId = `sale-rf-spike-${suffix}`;
  const startsAt = new Date('2026-08-11T00:00:00.000Z');
  const endsAt = new Date('2026-08-11T12:00:00.000Z');
  const totalStock = 100;
  const remainingStock = 42;

  beforeAll(async () => {
    app = await createApp();
    prisma = app.get(PrismaService);
    const now = new Date('2026-08-11T06:00:00.000Z');
    await prisma.product.create({
      data: {
        id: productId,
        name: 'RF Spike Product',
        updatedAt: now,
      },
    });
    await prisma.flashSale.create({
      data: {
        id: flashSaleId,
        productId,
        createdAt: now,
        endsAt,
        remainingStock,
        startsAt,
        totalStock,
        updatedAt: now,
      },
    });
  });

  afterAll(async () => {
    await prisma.flashSale.deleteMany({ where: { id: flashSaleId } });
    await prisma.product.deleteMany({ where: { id: productId } });
    await app.close();
  });

  it('exposes fsFlashSale_byId as non-null String on /rf-graphql', async () => {
    const result = await postGraphql<{
      __type: {
        fields: Array<{
          name: string;
          type: {
            kind: string;
            name: null | string;
            ofType: { kind: string; name: string } | null;
          };
        }>;
      };
    }>(app, '/rf-graphql', {
      query: `
        {
          __type(name: "Query") {
            fields {
              name
              type {
                kind
                name
                ofType {
                  kind
                  name
                }
              }
            }
          }
        }
      `,
    });

    expect(result.errors).toBeUndefined();
    const field = result.data?.__type.fields.find((entry) => entry.name === 'fsFlashSale_byId');
    expect(field).toBeDefined();
    expect(field!.type.kind).toBe('NON_NULL');
    expect(field!.type.ofType).toEqual({ kind: 'SCALAR', name: 'String' });
  });

  it('returns JSON of six candidate scalars via Operation-bound find-by-id', async () => {
    const result = await postGraphql<{ fsFlashSale_byId: string }>(app, '/rf-graphql', {
      query: `{ fsFlashSale_byId(id: "${flashSaleId}") }`,
    });

    expect(result.errors).toBeUndefined();
    expect(result.data?.fsFlashSale_byId).toBeDefined();
    expect(JSON.parse(result.data!.fsFlashSale_byId)).toEqual({
      id: flashSaleId,
      productId,
      endsAt: endsAt.toISOString(),
      remainingStock,
      startsAt: startsAt.toISOString(),
      totalStock,
    });
  });

  it('keeps existing /graphql flashSale read usable for the same sale', async () => {
    const result = await postGraphql<{
      flashSale: { id: string; remainingStock: number };
    }>(app, '/graphql', {
      query: `{ flashSale(id: "${flashSaleId}") { id remainingStock } }`,
    });

    expect(result.errors).toBeUndefined();
    expect(result.data?.flashSale).toEqual({
      id: flashSaleId,
      remainingStock,
    });
  });
});
