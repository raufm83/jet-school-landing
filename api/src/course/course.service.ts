import { adminFilters, AdminListQuery, filteredPage, orderedRows } from 'src/utils/admin-list-filters';
import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from 'src/prisma.service';
import { Prisma } from '@prisma/client';
import { CreateCourseDto } from './dto/create-course.dto';
import { UpdateCourseDto } from './dto/update-course.dto';

@Injectable()
export class CourseService {
  constructor(private prisma: PrismaService) {}

  private processMultilingualFields(dto: any) {
    const multilingualFields = [
      'title',
      'description',
      'shortDescription',
      'slug',
      'level',
      'newTags',
      'metaTitle',
      'metaDescription',
      'metaKeywords',
    ];
    const processedData: any = { ...dto };
    const result: any = {};

    multilingualFields.forEach((field) => {
      if (dto[`${field}[az]`] || dto[`${field}[ru]`]) {
        result[field] = {
          az: dto[`${field}[az]`],
          ru: dto[`${field}[ru]`],
        };
        delete processedData[`${field}[az]`];
        delete processedData[`${field}[ru]`];
      }
    });

    if (processedData.duration) {
      processedData.duration = parseInt(processedData.duration.toString(), 10);
    }

    if (
      processedData.order !== undefined &&
      processedData.order !== null &&
      processedData.order !== ''
    ) {
      const parsedOrder = parseInt(processedData.order.toString(), 10);
      processedData.order = Number.isFinite(parsedOrder) ? parsedOrder : 0;
    } else {
      delete processedData.order;
    }

    if (processedData.published !== undefined) {
      processedData.published = processedData.published === 'true' || processedData.published === true;
    }

    return { ...processedData, ...result };
  }

  private readonly includeRelations = {
    modules: {
      include: {
        module: true,
      },
      orderBy: {
        order: Prisma.SortOrder.asc,
      },
    },
    teachers: {
      include: {
        teacher: true,
        courseTeacher: true,
      },
    },
    eligibility: {
      include: {
        eligibility: true,
      },
      orderBy: {
        order: Prisma.SortOrder.asc,
      },
    },
  };

  async create(createCourseDto: CreateCourseDto) {
    try {
      const processedData = this.processMultilingualFields(createCourseDto);

      return await this.prisma.course.create({
        data: processedData,
        include: this.includeRelations,
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        throw new Error(`Failed to create course: ${error.message}`);
      }
      throw error;
    }
  }

  async findAll(page = 1, limit = 10, includeUnpublished = false, sort?: string, filters: AdminListQuery = {}) {
    const clauses = adminFilters.courses(filters);
    const filtered = await filteredPage(this.prisma.course, clauses, { [sort === 'newest' ? 'createdAt' : 'order']: sort === 'order-asc' ? 1 : -1, createdAt: -1 }, page, limit, includeUnpublished ? [] : [{ published: true }]);
    try {
      const skip = (page - 1) * limit;
      const whereClause = includeUnpublished ? {} : { published: true };
      // `order` böyük rəqəm = siyahıda üst (admin tələbi). `newest` yalnız yaradılma tarixi.
      const orderBy =
        sort === 'newest'
          ? ([{ createdAt: 'desc' as const }] as const)
          : sort === 'order-asc'
            ? ([
                { order: 'asc' as const },
                { createdAt: 'desc' as const },
              ] as const)
            : ([
                { order: 'desc' as const },
                { createdAt: 'desc' as const },
              ] as const);

      const [total, items] = await Promise.all([
        filtered ? Promise.resolve(filtered.total) : this.prisma.course.count({
          where: whereClause,
        }),
        this.prisma.course.findMany({
          where: filtered ? { ...whereClause, id: { in: filtered.ids } } : whereClause,
          skip: filtered ? 0 : skip,
          take: limit,
          orderBy: orderBy as any,
          include: this.includeRelations,
        }),
      ]);

      return {
        items: orderedRows(items, filtered),
        meta: {
          total,
          page,
          limit,
          totalPages: Math.ceil(total / limit),
        },
      };
    } catch (error) {
      if (filtered) throw error;
      console.error('Database query failed:', error);
      return {
        items: [],
        meta: {
          total: 0,
          page,
          limit,
          totalPages: 0,
        },
      };
    }
  }

  async findAllBrief(limit = 10, includeUnpublished = false, page = 1, sort?: string) {
    try {
      const skip = (page - 1) * limit;
      const whereClause = includeUnpublished ? {} : { published: true };
      const orderBy =
        sort === 'newest'
          ? ([{ createdAt: 'desc' as const }] as const)
          : sort === 'order-asc'
            ? ([
                { order: 'asc' as const },
                { createdAt: 'desc' as const },
              ] as const)
            : ([
                { order: 'desc' as const },
                { createdAt: 'desc' as const },
              ] as const);

      const [total, items] = await Promise.all([
        this.prisma.course.count({
          where: whereClause,
        }),
        this.prisma.course.findMany({
          where: whereClause,
          skip,
          take: limit,
          orderBy: orderBy as any,
          select: {
            id: true,
            title: true,
            slug: true,
            level: true,
            duration: true,
            icon: true,
            published: true,
            imageUrl: true,
            ageRange: true,
            newTags: true,
            tag: true,
            order: true,
            totalHours: true,
            classesPerWeek: true,
            durationMonths: true,

          },
        }),
      ]);

      return {
        items,
        meta: {
          total,
          page,
          limit,
          totalPages: Math.ceil(total / limit),
        },
      };
    } catch (error) {
      console.error('Database query failed:', error);
      return {
        items: [],
        meta: {
          total: 0,
          page,
          limit,
          totalPages: 0,
        },
      };
    }
  }

  async findOne(id: string) {
    const course = await this.prisma.course.findUnique({
      where: { id },
      include: this.includeRelations,
    });

    if (!course) {
      throw new NotFoundException(`Course with ID ${id} not found`);
    }

    return course;
  }

  async update(id: string, updateCourseDto: UpdateCourseDto) {
    try {
      const existingCourse = await this.findOne(id);
      const processedData = this.processMultilingualFields(updateCourseDto);

      ['title', 'description', 'shortDescription', 'slug', 'level', 'newTags'].forEach((field) => {
        if (processedData[field]) {
          processedData[field] = {
            ...(existingCourse[field] as any),
            ...processedData[field],
          };
        }
      });

      return await this.prisma.course.update({
        where: { id },
        data: processedData,
        include: this.includeRelations,
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        throw new Error(`Failed to update course: ${error.message}`);
      }
      throw error;
    }
  }

  async remove(id: string) {
    try {
      await this.findOne(id);
      await this.prisma.course.delete({ where: { id } });
      return { id };
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        throw new Error(`Failed to delete course: ${error.message}`);
      }
      throw error;
    }
  }

  async findBySlug(slug: string) {
    try {
      const courses = await this.prisma.course.findMany({
        include: this.includeRelations,
      });

      const course = courses.find((course) => {
        const slugData = course.slug as any;
        return slugData?.az === slug || slugData?.ru === slug;
      });

      if (!course) {
        throw new NotFoundException(`Course with slug ${slug} not found`);
      }

      return course;
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      throw new Error(`Failed to find course by slug: ${error.message}`);
    }
  }
}