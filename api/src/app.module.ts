import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ServeStaticModule } from '@nestjs/serve-static';
import { join } from 'path';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthModule } from './auth/auth.module';
import { ContactModule } from './contact/contact.module';
import { GalleryModule } from './gallery/gallery.module';
import { SiteLinksModule } from './site-links/site-links.module';
import { PrismaModule } from './prisma.module';
import { RequestModule } from './request/request.module';
import { StudentProjectModule } from './student-project/student-project.module';
import { StudentReviewModule } from './student-review/student-review.module';
import { TeamModule } from './team/team.module';
import { UserModule } from './user/user.module';
import { CourseModule } from './course/course.module';
import { CourseEligibilityModule } from './course-eligibility/course-eligibility.module';
import { CourseModuleModule } from './course-module/course-module.module';
import { CourseTeacherModule } from './course-teacher/course-teacher.module';
import { PostModule } from './post/post.module';
import { GlossaryModule } from './glossary/glossary.module';
import { PageMetaModule } from './page-meta/page-meta.module';
import { PageSchemaModule } from './page-schema/page-schema.module';
import { FaqModule } from './faq/faq.module';
import { VacancyModule } from './vacancy/vacancy.module';
import { CaptchaModule } from './captcha/captcha.module';
import { HomeHeroModule } from './home-hero/home-hero.module';
import { AboutHeroModule } from './about-hero/about-hero.module';
import { BlogCategoryModule } from './blog-category/blog-category.module';
import { AdvantageModule } from './advantage/advantage.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      envFilePath: `.env`,
      isGlobal: true,
    }),
    PrismaModule,
    SiteLinksModule,
    AuthModule,
    UserModule,
    CaptchaModule,
    RequestModule,
    StudentProjectModule,
    StudentReviewModule,
    TeamModule,
    // ServeStaticModule - CORS headers əlavə edilib
    ServeStaticModule.forRoot({
      rootPath: join(process.cwd(), 'uploads'),
      serveRoot: '/uploads',
      serveStaticOptions: {
        index: false,
        setHeaders: (res, path) => {
          // CORS headers for static files
          res.set('Access-Control-Allow-Origin', '*');
          res.set('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS');
          res.set('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept');
          res.set('Cross-Origin-Resource-Policy', 'cross-origin');
          
          // Cache control for images
          if (path.match(/\.(jpg|jpeg|png|gif|webp|svg|ico)$/)) {
            res.set('Cache-Control', 'public, max-age=31536000, immutable');
          }
          
          // Security headers
          res.set('X-Content-Type-Options', 'nosniff');
          res.set('X-Frame-Options', 'DENY');
          res.set('X-XSS-Protection', '1; mode=block');
        },
      },
    }),
    ContactModule,
    GalleryModule,
    CourseModule,
    CourseEligibilityModule,
    CourseModuleModule,
    CourseTeacherModule,
    PostModule,
    BlogCategoryModule,
    GlossaryModule,
    PageMetaModule,
    PageSchemaModule,
    FaqModule,
    VacancyModule,
    HomeHeroModule,
    AboutHeroModule,
    AdvantageModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}