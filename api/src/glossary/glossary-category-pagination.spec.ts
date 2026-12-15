import { BadRequestException } from '@nestjs/common';
import { GlossaryService } from './glossary.service';

const categoryId = '000000000000000000000001';
const termId = '000000000000000000000002';
const authorId = '000000000000000000000003';

function setup() {
  const existing = {
    id: termId,
    authorId,
    categoryId,
    term: { az: 'Termin', ru: 'Термин' },
    definition: { az: 'Tərif', ru: 'Описание' },
    slug: { az: 'termin', ru: 'termin-ru' },
  };
  const prisma = {
    glossaryCategory: { findUnique: jest.fn().mockResolvedValue({ id: categoryId }) },
    glossary: {
      create: jest.fn().mockImplementation(({ data }) => Promise.resolve(data)),
      update: jest.fn().mockImplementation(({ data }) => Promise.resolve(data)),
      findUnique: jest.fn().mockResolvedValue(existing),
      findMany: jest.fn().mockResolvedValue([]),
    },
  };
  return { prisma, existing, service: new GlossaryService(prisma as any) };
}

describe('Glossary category association and pagination', () => {
  it('stores the selected category when creating and editing a term, including reopening', async () => {
    const { prisma, existing, service } = setup();
    await expect(service.create({
      'term[az]': 'Termin', 'term[ru]': 'Термин',
      'definition[az]': 'Tərif', 'definition[ru]': 'Описание',
      'slug[az]': 'termin', 'slug[ru]': 'termin-ru', categoryId,
    }, authorId)).resolves.toMatchObject({ categoryId, authorId });
    await expect(service.update(termId, { categoryId })).resolves.toMatchObject({ categoryId });
    expect(prisma.glossary.update).toHaveBeenCalledWith(expect.objectContaining({
      where: { id: termId },
      data: { categoryId },
      include: expect.objectContaining({ category: true }),
    }));
    await expect(service.findOne(existing.id)).resolves.toMatchObject({ categoryId });
  });

  it('preserves an omitted category, clears an explicit null and rejects a nonexistent category', async () => {
    const { prisma, service } = setup();
    await service.update(termId, { published: true });
    expect(prisma.glossary.update.mock.calls[0][0].data).not.toHaveProperty('categoryId');
    await service.update(termId, { categoryId: null });
    expect(prisma.glossary.update.mock.calls[1][0].data).toMatchObject({ categoryId: null });
    prisma.glossaryCategory.findUnique.mockResolvedValue(null);
    await expect(service.update(termId, { categoryId })).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.glossary.update).toHaveBeenCalledTimes(2);
  });

  it.each([0, 24, 25, 49])('calculates identical category totals for %i published terms', async (total) => {
    const { prisma, service } = setup();
    prisma.glossary.findMany.mockResolvedValue(Array.from({ length: total }, (_, i) => ({
      id: String(i), term: { az: String(i).padStart(3, '0') }, categoryId,
    })));
    const filtered = await service.findAll(2, 24, false, '', 'term', undefined, '', categoryId);
    const category = await service.findByCategory(categoryId, 2, 24);
    expect(category).toEqual(filtered);
    expect(category.meta).toEqual({ total, page: 2, limit: 24, totalPages: Math.ceil(total / 24) });
    expect(category.items).toHaveLength(Math.max(0, Math.min(24, total - 24)));
    expect(prisma.glossary.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: { categoryId, published: true },
    }));
  });
});
