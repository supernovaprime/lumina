import {
  BadRequestException, Controller, Get, Post, Put, Delete, Patch, Param, Query, Body, UseGuards, ParseUUIDPipe, UseInterceptors, UploadedFile,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { JwtAuthGuard } from '../libs/common/guards/jwt-auth.guard';
import { RolesGuard } from '../libs/common/guards/roles.guard';
import { Roles } from '../libs/common/decorators/roles.decorator';
import { CurrentUser } from '../libs/common/decorators/current-user.decorator';
import { AdminService } from './admin.service';
import { AdminBookingService } from './admin-booking.service';
import { AdminReviewService } from './admin-review.service';
import { AdminReportService } from './admin-report.service';
import { AdminPaymentService } from './admin-payment.service';
import { ListUsersDto } from './dto/list-users.dto';
import { DeactivateUserDto } from './dto/deactivate-user.dto';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { UpdateAdminProfileDto } from './dto/update-admin-profile.dto';
import { UpdateAdminSettingsDto } from './dto/update-admin-settings.dto';
import { ListBusinessesDto } from './dto/list-businesses.dto';
import { VerifyBusinessDto } from './dto/verify-business.dto';
import { DeactivateBusinessDto } from './dto/deactivate-business.dto';
import { ListBookingsDto } from './dto/list-bookings.dto';
import { CancelBookingDto } from './dto/cancel-booking.dto';
import { ListReviewsDto } from './dto/list-reviews.dto';
import { HideReviewDto } from './dto/hide-review.dto';
import { GenerateReportDto } from './dto/generate-report.dto';
import { ListReportJobsDto } from './dto/list-report-jobs.dto';
import { AuditLogDto } from './dto/audit-log.dto';
import { CreateActivityLogDto } from './dto/create-activity-log.dto';
import { ListActivityLogsDto } from './dto/list-activity-logs.dto';
import { ListAdminPaymentsDto } from './dto/list-admin-payments.dto';

@Controller('admin')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
export class AdminController {
  constructor(
    private readonly adminService: AdminService,
    private readonly bookingService: AdminBookingService,
    private readonly reviewService: AdminReviewService,
    private readonly reportService: AdminReportService,
    private readonly paymentService: AdminPaymentService,
  ) {}

  // ─── Dashboard ──────────────────────────────────────────────

  @Get('dashboard')
  async getDashboard() {
    return this.adminService.getDashboardMetrics();
  }

  @Get('settings')
  async getSettings(@CurrentUser('id') adminId: string) {
    return this.adminService.getAdminSettings(adminId);
  }

  @Patch('settings')
  async updateSettings(
    @CurrentUser('id') adminId: string,
    @Body() body: UpdateAdminSettingsDto,
  ) {
    return this.adminService.updateAdminSettings(adminId, body);
  }

  // ─── Notifications ──────────────────────────────────────────

  @Get('notifications/unread')
  async listUnreadNotifications(@CurrentUser('id') adminId: string) {
    return this.adminService.listUnreadNotifications(adminId);
  }

  @Patch('notifications/read-all')
  async markAllNotificationsRead(@CurrentUser('id') adminId: string) {
    return this.adminService.markAllNotificationsRead(adminId);
  }

  @Patch('notifications/:id/read')
  async markNotificationRead(
    @CurrentUser('id') adminId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.adminService.markNotificationRead(adminId, id);
  }

  // ─── Activity ledger ────────────────────────────────────────

  @Get('activity')
  async listActivity(@Query() query: ListActivityLogsDto) {
    return this.adminService.listActivityLogs(query);
  }

  @Post('activity')
  async createActivity(
    @CurrentUser('id') adminId: string,
    @Body() body: CreateActivityLogDto,
  ) {
    return this.adminService.createActivityLog(adminId, body);
  }

  // ─── Payments ────────────────────────────────────────────────

  @Get('payments')
  async listPayments(@Query() query: ListAdminPaymentsDto) {
    return this.paymentService.listPayments(query);
  }

  @Get('payments/:id')
  async getPayment(@Param('id', ParseUUIDPipe) id: string) {
    return this.paymentService.getPayment(id);
  }

  // ─── User Management ────────────────────────────────────────

  @Get('users')
  async listUsers(@Query() query: ListUsersDto) {
    return this.adminService.listUsers(query);
  }

  @Get('users/:id')
  async getUser(@Param('id', ParseUUIDPipe) id: string) {
    return this.adminService.getUserDetail(id);
  }

  @Put('users/:id/activate')
  async activateUser(@Param('id', ParseUUIDPipe) id: string) {
    return this.adminService.activateUser(id);
  }

  @Put('users/:id/deactivate')
  async deactivateUser(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: DeactivateUserDto,
  ) {
    return this.adminService.deactivateUser(id, body.reason);
  }

  @Post('users')
  async createUser(
    @Body() body: CreateUserDto,
    @CurrentUser('id') adminId: string,
  ) {
    return this.adminService.createUser(body, adminId);
  }

  @Patch('users/:id')
  async updateUser(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: UpdateUserDto,
    @CurrentUser('id') adminId: string,
  ) {
    return this.adminService.updateUser(id, body, adminId);
  }

  // ─── Admin Profile ────────────────────────────────────────────

  @Get('profile')
  async getProfile(@CurrentUser('id') adminId: string) {
    return this.adminService.getAdminProfile(adminId);
  }

  @Patch('profile')
  async updateProfile(
    @Body() body: UpdateAdminProfileDto,
    @CurrentUser('id') adminId: string,
  ) {
    return this.adminService.updateAdminProfile(adminId, body);
  }

  @Post('profile/avatar')
  @UseInterceptors(FileInterceptor('avatar', {
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: (_request, file, callback) => {
      const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
      if (!allowed.includes(file.mimetype)) {
        callback(new BadRequestException('Only JPG, PNG, WEBP, or GIF images are allowed'), false);
        return;
      }
      callback(null, true);
    },
  }))
  async uploadAvatar(
    @UploadedFile() file: Express.Multer.File,
    @CurrentUser('id') adminId: string,
  ) {
    return this.adminService.uploadAdminAvatar(adminId, file);
  }

  // ─── Business Management ────────────────────────────────────

  @Get('businesses')
  async listBusinesses(@Query() query: ListBusinessesDto) {
    return this.adminService.listBusinesses(query);
  }

  @Get('businesses/:id')
  async getBusiness(@Param('id', ParseUUIDPipe) id: string) {
    return this.adminService.getBusinessDetail(id);
  }

  @Put('businesses/:id/verify')
  async verifyBusiness(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: VerifyBusinessDto,
    @CurrentUser('id') adminId: string,
  ) {
    return this.adminService.verifyBusiness(id, body, adminId);
  }

  @Put('businesses/:id/deactivate')
  async deactivateBusiness(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: DeactivateBusinessDto,
    @CurrentUser('id') adminId: string,
  ) {
    return this.adminService.deactivateBusiness(id, body.reason, adminId);
  }

  // ─── Booking Management ─────────────────────────────────────

  @Get('bookings')
  async listBookings(@Query() query: ListBookingsDto) {
    return this.bookingService.listBookings(query);
  }

  @Get('bookings/:id')
  async getBooking(@Param('id', ParseUUIDPipe) id: string) {
    return this.bookingService.getBookingDetail(id);
  }

  @Delete('bookings/:id')
  async cancelBooking(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: CancelBookingDto,
    @CurrentUser('id') adminId: string,
  ) {
    return this.bookingService.cancelBooking(id, body.reason, adminId);
  }

  // ─── Reviews Moderation ─────────────────────────────────────

  @Get('reviews')
  async listReviews(@Query() query: ListReviewsDto) {
    return this.reviewService.listReviews(query);
  }

  @Patch('reviews/:id/hide')
  async hideReview(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: HideReviewDto,
    @CurrentUser('id') adminId: string,
  ) {
    return this.reviewService.hideReview(id, body.reason, adminId);
  }

  @Patch('reviews/:id/unhide')
  async unhideReview(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('id') adminId: string,
  ) {
    return this.reviewService.unhideReview(id, adminId);
  }

  // ─── Reports & Audit ────────────────────────────────────────

  @Get('reports')
  async generateReport(
    @Query() query: GenerateReportDto,
    @CurrentUser('id') adminId: string,
  ) {
    return this.reportService.generateReport(query, adminId);
  }

  @Get('reports/jobs')
  async listReportJobs(@Query() query: ListReportJobsDto) {
    return this.reportService.listReportJobs(query);
  }

  @Get('reports/:jobId')
  async getReportStatus(@Param('jobId', ParseUUIDPipe) jobId: string) {
    return this.reportService.getReportStatus(jobId);
  }

  @Get('audit')
  async getAuditLog(@Query() query: AuditLogDto) {
    return this.reportService.getAuditLog(query);
  }
}
