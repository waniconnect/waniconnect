import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  Query,
  UseGuards,
  Request,
  Header,
  Res,
} from '@nestjs/common';
import { Response } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { Role } from '../auth/roles.enum';
import { AuthenticatedUser } from '../auth/jwt.strategy';
import { AdminService } from './admin.service';
import { CommunityCrmFeature } from '../community-manager/community-crm-feature.decorator';
import { CommunityCrmFeatureGuard } from '../community-manager/community-crm-feature.guard';
import { getCommunityCrmFlags } from '../community-manager/community-crm-flags';
import {
  BulkDecideVerificationDocumentsDto,
  DecideVerificationDocumentDto,
} from '../verification/dto/verification-document.dto';
import {
  AddCommunityNetworkMemberDto,
  AddCommunityTeamMemberDto,
  CommunityReferralsQueryDto,
  CreateCommunityManagerDto,
  CreateCommunityNetworkDto,
  UpdateCommunityManagerDto,
  UpdateCommunityNetworkDto,
  CommunityOversightQueryDto,
  ReassignCommunityReferralDto,
  AdminPatchCrmStatusDto,
} from './dto/community-admin.dto';

/**
 * All admin routes require ADMIN role.
 * RolesGuard automatically allows ADMIN to pass any role check.
 */
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.ADMIN)
@Controller('admin')
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  // GET /admin/users/stats
  @Get('users/stats')
  getUserStats() {
    return this.adminService.getUserStats();
  }

  // GET /admin/users/export
  @Get('users/export')
  @Header('Content-Type', 'text/csv; charset=utf-8')
  async exportUsers(
    @Query('search') search?: string,
    @Query('role') role?: string,
    @Query('status') status?: string,
    @Query('verified') verified?: string,
    @Res() res?: Response,
  ) {
    const csv = await this.adminService.exportUsersCsv({ search, role, status, verified });
    res!.setHeader('Content-Disposition', 'attachment; filename="waniconnect-users.csv"');
    res!.send(csv);
  }

  // GET /admin/users
  @Get('users')
  listUsers(
    @Query('search') search?: string,
    @Query('role') role?: string,
    @Query('status') status?: string,
    @Query('verified') verified?: string,
    @Query('verificationStatus') verificationStatus?: string,
    @Query('lastSeen') lastSeen?: string,
    @Query('gender') gender?: string,
    @Query('joinedIn') joinedIn?: string,
    @Query('orderBy') orderBy?: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ) {
    return this.adminService.listUsers({
      search,
      role,
      status,
      verified,
      verificationStatus,
      lastSeen,
      gender,
      joinedIn,
      orderBy,
      page: page ? Number(page) : undefined,
      pageSize: pageSize ? Number(pageSize) : undefined,
    });
  }

  // GET /admin/users/:id
  @Get('users/:id')
  getUserDetail(@Param('id') id: string) {
    return this.adminService.getUserDetail(id);
  }

  @Get('staff-directory')
  listStaffDirectory() {
    return this.adminService.listStaffDirectory();
  }

  @Get('staff/:id/activity')
  getStaffActivity(@Param('id') id: string) {
    return this.adminService.getStaffActivity(id);
  }

  @Post('users/:id/reset-password')
  resetStaffPassword(
    @Param('id') id: string,
    @Request() req: { user: { userId: string } },
    @Body() body?: { temporaryPassword?: string },
  ) {
    return this.adminService.resetStaffPassword(id, req.user.userId, body?.temporaryPassword);
  }

  // PATCH /admin/users/:id/notes
  @Patch('users/:id/notes')
  patchUserAdminNotes(
    @Param('id') id: string,
    @Body('notes') notes: string,
  ) {
    return this.adminService.patchUserAdminNotes(id, notes);
  }

  // PATCH /admin/users/:id/suspend  — set/clear verification hold
  @Patch('users/:id/suspend')
  suspendUser(
    @Param('id') id: string,
    @Body('daysFromNow') daysFromNow: number,
  ) {
    return this.adminService.suspendUser(id, daysFromNow);
  }

  // PATCH /admin/users/:id/unsuspend
  @Patch('users/:id/unsuspend')
  unsuspendUser(@Param('id') id: string) {
    return this.adminService.suspendUser(id, 0);
  }

  // PATCH /admin/users/:id/crm
  @Patch('users/:id/crm')
  patchUserCrm(
    @Request() req: { user: AuthenticatedUser },
    @Param('id') id: string,
    @Body() body: AdminPatchCrmStatusDto,
  ) {
    return this.adminService.patchUserCrmStatus(id, body.status, req.user.userId);
  }

  // PATCH /admin/users/:id/ban
  @Patch('users/:id/ban')
  banUser(@Param('id') id: string) {
    return this.adminService.banUser(id);
  }

  // PATCH /admin/users/:id/unban
  @Patch('users/:id/unban')
  unbanUser(@Param('id') id: string) {
    return this.adminService.unbanUser(id);
  }

  // PATCH /admin/users/:id/flag
  @Patch('users/:id/flag')
  flagUser(@Param('id') id: string) {
    return this.adminService.flagUser(id);
  }

  // PATCH /admin/users/:id/unflag
  @Patch('users/:id/unflag')
  unflagUser(@Param('id') id: string) {
    return this.adminService.unflagUser(id);
  }

  // DELETE /admin/users/:id
  @Delete('users/:id')
  deleteUser(@Param('id') id: string) {
    return this.adminService.deleteUser(id);
  }

  // DELETE /admin/profiles/:id
  @Delete('profiles/:id')
  deleteProfile(@Param('id') id: string) {
    return this.adminService.softDeleteProfile(id);
  }

  // GET /admin/audit-logs/export
  @Get('audit-logs/export')
  @Header('Content-Type', 'text/csv; charset=utf-8')
  async exportAuditLogs(
    @Query('search') search?: string,
    @Query('action') action?: string,
    @Query('entityType') entityType?: string,
    @Res() res?: Response,
  ) {
    const csv = await this.adminService.exportAuditLogsCsv({ search, action, entityType });
    res!.setHeader('Content-Disposition', 'attachment; filename="waniconnect-audit-logs.csv"');
    res!.send(csv);
  }

  // GET /admin/audit-logs
  @Get('audit-logs')
  getAuditLogs(
    @Query('search') search?: string,
    @Query('action') action?: string,
    @Query('entityType') entityType?: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ) {
    return this.adminService.getAuditLogs({
      search,
      action,
      entityType,
      page: page ? Number(page) : undefined,
      pageSize: pageSize ? Number(pageSize) : undefined,
    });
  }

  @Get('profile-verifications/export')
  @Header('Content-Type', 'text/csv; charset=utf-8')
  async exportProfileVerifications(
    @Query('status') status?: string,
    @Res() res?: Response,
  ) {
    const csv = await this.adminService.exportVerificationsCsv({ status });
    res!.setHeader('Content-Disposition', 'attachment; filename="waniconnect-verifications.csv"');
    res!.send(csv);
  }

  @Get('profile-verifications')
  listPendingProfileVerifications(
    @Query('status') status?: string,
    @Query('sort') sort?: 'oldest' | 'newest',
    @Query('search') search?: string,
  ) {
    return this.adminService.listPendingProfileVerifications({ status, sort, search });
  }

  @Get('profile-verifications/:id/view-url')
  getVerificationDocumentViewUrl(
    @Param('id') id: string,
    @Request() req: { user: { userId: string } },
  ) {
    return this.adminService.getVerificationDocumentViewUrl(id, req.user.userId);
  }

  @Patch('profile-verifications/:id/decision')
  decideProfileVerification(
    @Param('id') id: string,
    @Request() req: { user: { userId: string } },
    @Body() dto: DecideVerificationDocumentDto,
  ) {
    return this.adminService.decideProfileVerification(id, req.user.userId, dto);
  }

  @Post('profile-verifications/bulk-decision')
  bulkDecideProfileVerifications(
    @Request() req: { user: { userId: string } },
    @Body() dto: BulkDecideVerificationDocumentsDto,
  ) {
    return this.adminService.bulkDecideProfileVerifications(req.user.userId, dto);
  }

  // GET /admin/chat/flagged-messages
  @Get('chat/flagged-messages')
  getFlaggedMessages() {
    return this.adminService.getFlaggedChatMessages();
  }

  // GET /admin/profile-reports
  @Get('profile-reports')
  getProfileReports(
    @Query('status') status?: string,
    @Query('assignedTo') assignedTo?: string,
    @Query('search') search?: string,
  ) {
    return this.adminService.getProfileReports({ status, assignedTo, search });
  }

  // PATCH /admin/profile-reports/:id
  @Patch('profile-reports/:id')
  updateProfileReport(
    @Param('id') id: string,
    @Request() req: { user: { userId: string } },
    @Body() body: { assignedToUserId?: string | null; adminNotes?: string },
  ) {
    return this.adminService.updateProfileReport(id, req.user.userId, body);
  }

  // PATCH /admin/profile-reports/:id/resolve
  @Patch('profile-reports/:id/resolve')
  resolveProfileReport(
    @Param('id') id: string,
    @Request() req: { user: { userId: string } },
    @Body() body?: { adminNotes?: string },
  ) {
    return this.adminService.resolveProfileReport(id, req.user.userId, body);
  }

  // GET /admin/bug-reports
  @Get('bug-reports')
  getBugReports(
    @Query('status') status?: string,
    @Query('category') category?: string,
    @Query('assignedTo') assignedTo?: string,
    @Query('search') search?: string,
  ) {
    return this.adminService.getBugReports({ status, category, assignedTo, search });
  }

  // GET /admin/bug-reports/:id
  @Get('bug-reports/:id')
  getBugReport(@Param('id') id: string) {
    return this.adminService.getBugReport(id);
  }

  // PATCH /admin/bug-reports/:id
  @Patch('bug-reports/:id')
  updateBugReport(
    @Param('id') id: string,
    @Request() req: { user: { userId: string } },
    @Body()
    body: {
      assignedToUserId?: string | null;
      adminNotes?: string;
      status?: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED';
    },
  ) {
    return this.adminService.updateBugReport(id, req.user.userId, body);
  }

  // PATCH /admin/bug-reports/:id/resolve
  @Patch('bug-reports/:id/resolve')
  resolveBugReport(
    @Param('id') id: string,
    @Request() req: { user: { userId: string } },
    @Body() body?: { adminNotes?: string; status?: 'RESOLVED' | 'CLOSED' },
  ) {
    return this.adminService.resolveBugReport(id, req.user.userId, body);
  }

  // GET /admin/product-feedback
  @Get('product-feedback')
  getProductFeedback(
    @Query('status') status?: string,
    @Query('category') category?: string,
    @Query('rating') rating?: string,
    @Query('assignedTo') assignedTo?: string,
    @Query('search') search?: string,
  ) {
    return this.adminService.getProductFeedback({
      status,
      category,
      rating,
      assignedTo,
      search,
    });
  }

  // PATCH /admin/product-feedback/:id
  @Patch('product-feedback/:id')
  updateProductFeedback(
    @Param('id') id: string,
    @Request() req: { user: { userId: string } },
    @Body()
    body: {
      assignedToUserId?: string | null;
      adminNotes?: string;
      status?: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED';
    },
  ) {
    return this.adminService.updateProductFeedback(id, req.user.userId, body);
  }

  // PATCH /admin/product-feedback/:id/resolve
  @Patch('product-feedback/:id/resolve')
  resolveProductFeedback(
    @Param('id') id: string,
    @Request() req: { user: { userId: string } },
    @Body() body?: { adminNotes?: string; status?: 'RESOLVED' | 'CLOSED' },
  ) {
    return this.adminService.resolveProductFeedback(id, req.user.userId, body);
  }

  @Get('moderation/staff')
  listAssignableStaff() {
    return this.adminService.listAssignableStaff();
  }

  @Get('metrics')
  getPlatformMetrics() {
    return this.adminService.getPlatformMetrics();
  }

  @Get('report-analytics')
  getReportAnalytics() {
    return this.adminService.getReportAnalytics();
  }

  @Get('invites')
  listInvites(
    @Query('status') status?: string,
    @Query('search') search?: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ) {
    return this.adminService.listInvites({
      status,
      search,
      page: page ? Number(page) : undefined,
      pageSize: pageSize ? Number(pageSize) : undefined,
    });
  }

  @Patch('invites/:id/expire')
  expireInvite(
    @Param('id') id: string,
    @Request() req: { user: { userId: string } },
  ) {
    return this.adminService.expireInvite(id, req.user.userId);
  }

  @Patch('invites/:id/extend')
  extendInvite(
    @Param('id') id: string,
    @Request() req: { user: { userId: string } },
    @Body() body?: { days?: number },
  ) {
    return this.adminService.extendInvite(id, req.user.userId, body?.days ?? 7);
  }

  @Post('invites/:id/resend')
  resendInvite(
    @Param('id') id: string,
    @Request() req: { user: { userId: string } },
  ) {
    return this.adminService.resendInviteDelivery(id, req.user.userId);
  }

  @Get('verification-retention')
  listVerificationRetention(@Query('view') view?: string) {
    return this.adminService.listVerificationRetention({ view });
  }

  // PATCH /admin/chat/messages/:id/review
  @Patch('chat/messages/:id/review')
  reviewFlaggedMessage(
    @Param('id') id: string,
    @Request() req: { user: { userId: string } },
  ) {
    return this.adminService.reviewFlaggedMessage(id, req.user.userId);
  }

  // PATCH /admin/chat/messages/:id/hide
  @Patch('chat/messages/:id/hide')
  hideFlaggedMessage(
    @Param('id') id: string,
    @Request() req: { user: { userId: string } },
  ) {
    return this.adminService.hideFlaggedMessage(id, req.user.userId);
  }

  // ──── Community managers ────

  @Get('community-managers')
  listCommunityManagers() {
    return this.adminService.listCommunityManagers();
  }

  @Post('community-managers')
  createCommunityManager(
    @Body() body: CreateCommunityManagerDto,
  ) {
    return this.adminService.createCommunityManager(body);
  }

  @Patch('community-managers/:id')
  updateCommunityManager(
    @Param('id') id: string,
    @Body() body: UpdateCommunityManagerDto,
  ) {
    return this.adminService.updateCommunityManager(id, body);
  }

  @Delete('community-managers/:id')
  deactivateCommunityManager(@Param('id') id: string) {
    return this.adminService.deactivateCommunityManager(id);
  }

  @Get('community-managers/:id/team')
  listCommunityManagerTeam(@Param('id') id: string) {
    return this.adminService.listCommunityManagerTeam(id);
  }

  @Post('community-managers/:id/team')
  addCommunityManagerTeamMember(
    @Param('id') id: string,
    @Body() body: AddCommunityTeamMemberDto,
  ) {
    return this.adminService.addCommunityManagerTeamMember(id, body);
  }

  @Get('community-networks')
  listCommunityNetworks() {
    return this.adminService.listCommunityNetworks();
  }

  @Post('community-networks')
  createCommunityNetwork(@Body() body: CreateCommunityNetworkDto) {
    return this.adminService.createCommunityNetwork(body);
  }

  @Patch('community-networks/:id')
  updateCommunityNetwork(
    @Param('id') id: string,
    @Body() body: UpdateCommunityNetworkDto,
  ) {
    return this.adminService.updateCommunityNetwork(id, body);
  }

  @Post('community-networks/:id/members')
  addCommunityNetworkMember(
    @Param('id') id: string,
    @Body() body: AddCommunityNetworkMemberDto,
  ) {
    return this.adminService.addCommunityNetworkMember(id, body.communityManagerId);
  }

  @Delete('community-networks/:id/members/:managerId')
  removeCommunityNetworkMember(
    @Param('id') id: string,
    @Param('managerId') managerId: string,
  ) {
    return this.adminService.removeCommunityNetworkMember(id, managerId);
  }

  @Get('community-crm-metrics')
  getCommunityCrmMetrics() {
    return this.adminService.getCommunityCrmMetrics();
  }

  @Get('community-crm-features')
  getCommunityCrmFeatures() {
    return getCommunityCrmFlags();
  }

  @Get('community-oversight')
  @UseGuards(CommunityCrmFeatureGuard)
  @CommunityCrmFeature('adminOversight')
  getCommunityOversight(@Query() query: CommunityOversightQueryDto) {
    return this.adminService.getCommunityOversight(query.days ?? 30);
  }

  @Patch('community-referrals/:userId/attribution')
  @UseGuards(CommunityCrmFeatureGuard)
  @CommunityCrmFeature('adminReassign')
  reassignCommunityReferral(
    @Request() req: { user: AuthenticatedUser },
    @Param('userId') userId: string,
    @Body() body: ReassignCommunityReferralDto,
  ) {
    return this.adminService.reassignCommunityReferral(
      req.user.userId,
      userId,
      body.communityManagerId,
    );
  }

  @Get('community-referrals/export')
  @Header('Content-Type', 'text/csv; charset=utf-8')
  async exportCommunityReferrals(
    @Query('search') search?: string,
    @Res() res?: Response,
  ) {
    const csv = await this.adminService.exportReferralsCsv({ search });
    res!.setHeader('Content-Disposition', 'attachment; filename="waniconnect-referrals.csv"');
    res!.send(csv);
  }

  @Get('community-referrals')
  listAllCommunityReferrals(
    @Query() query: CommunityReferralsQueryDto,
  ) {
    return this.adminService.listAllCommunityReferrals({
      search: query.search,
      page: query.page,
      pageSize: query.pageSize ?? query.limit,
    });
  }

  @Get('play-early-access')
  listPlayEarlyAccess(
    @Query('status') status?: string,
    @Query('search') search?: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ) {
    return this.adminService.listPlayEarlyAccess({
      status,
      search,
      page: page ? Number(page) : undefined,
      pageSize: pageSize ? Number(pageSize) : undefined,
    });
  }

  @Patch('play-early-access/:id')
  updatePlayEarlyAccess(
    @Param('id') id: string,
    @Request() req: { user: { userId: string } },
    @Body()
    body?: {
      status?: 'PENDING' | 'INVITED' | 'DECLINED';
      adminNotes?: string;
    },
  ) {
    return this.adminService.updatePlayEarlyAccess(id, req.user.userId, body);
  }
}
