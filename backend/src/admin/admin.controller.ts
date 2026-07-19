import { Controller, Get, Post, Patch, Delete, Param, Body, Query, UseGuards, Request } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { Role } from '../auth/roles.enum';
import { AdminService } from './admin.service';

/**
 * All admin routes require ADMIN role.
 * RolesGuard automatically allows ADMIN to pass any role check.
 */
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.ADMIN)
@Controller('admin')
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  // GET /admin/users
  @Get('users')
  listUsers() {
    return this.adminService.listUsers();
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

  // GET /admin/audit-logs
  @Get('audit-logs')
  getAuditLogs() {
    return this.adminService.getAuditLogs();
  }

  // GET /admin/chat/flagged-messages
  @Get('chat/flagged-messages')
  getFlaggedMessages() {
    return this.adminService.getFlaggedChatMessages();
  }

  // GET /admin/profile-reports
  @Get('profile-reports')
  getProfileReports() {
    return this.adminService.getProfileReports();
  }

  // PATCH /admin/profile-reports/:id/resolve
  @Patch('profile-reports/:id/resolve')
  resolveProfileReport(@Param('id') id: string, @Request() req: { user: { userId: string } }) {
    return this.adminService.resolveProfileReport(id, req.user.userId);
  }

  // PATCH /admin/chat/messages/:id/review
  @Patch('chat/messages/:id/review')
  reviewFlaggedMessage(@Param('id') id: string, @Request() req: { user: { userId: string } }) {
    return this.adminService.reviewFlaggedMessage(id, req.user.userId);
  }

  // PATCH /admin/chat/messages/:id/hide
  @Patch('chat/messages/:id/hide')
  hideFlaggedMessage(@Param('id') id: string, @Request() req: { user: { userId: string } }) {
    return this.adminService.hideFlaggedMessage(id, req.user.userId);
  }

  // POST /admin/community-managers
  @Post('community-managers')
  createCommunityManager(@Body() body: any) {
    return this.adminService.createCommunityManager(body);
  }

  // GET /admin/community-managers
  @Get('community-managers')
  listCommunityManagers() {
    return this.adminService.listCommunityManagers();
  }

  // PATCH /admin/community-managers/:id
  @Patch('community-managers/:id')
  updateCommunityManager(@Param('id') id: string, @Body() body: any) {
    return this.adminService.updateCommunityManager(id, body);
  }

  // DELETE /admin/community-managers/:id
  @Delete('community-managers/:id')
  deactivateCommunityManager(@Param('id') id: string) {
    return this.adminService.deactivateCommunityManager(id);
  }

  // GET /admin/community-networks
  @Get('community-networks')
  listCommunityNetworks() {
    return this.adminService.listCommunityNetworks();
  }

  // POST /admin/community-networks
  @Post('community-networks')
  createCommunityNetwork(@Body() body: { name: string; description?: string }) {
    return this.adminService.createCommunityNetwork(body);
  }

  // PATCH /admin/community-networks/:id
  @Patch('community-networks/:id')
  updateCommunityNetwork(
    @Param('id') id: string,
    @Body() body: { name?: string; description?: string; isActive?: boolean },
  ) {
    return this.adminService.updateCommunityNetwork(id, body);
  }

  // POST /admin/community-networks/:id/members
  @Post('community-networks/:id/members')
  addCommunityNetworkMember(
    @Param('id') id: string,
    @Body() body: { communityManagerId: string },
  ) {
    return this.adminService.addCommunityNetworkMember(id, body.communityManagerId);
  }

  // DELETE /admin/community-networks/:id/members/:managerId
  @Delete('community-networks/:id/members/:managerId')
  removeCommunityNetworkMember(
    @Param('id') id: string,
    @Param('managerId') managerId: string,
  ) {
    return this.adminService.removeCommunityNetworkMember(id, managerId);
  }

  // GET /admin/community-crm-metrics
  @Get('community-crm-metrics')
  getCommunityCrmMetrics() {
    return this.adminService.getCommunityCrmMetrics();
  }

  // GET /admin/community-referrals (super-admin god view)
  @Get('community-referrals')
  listAllCommunityReferrals(
    @Query('search') search?: string,
    @Query('limit') limit?: string,
  ) {
    return this.adminService.listAllCommunityReferrals({
      search,
      limit: limit ? Number(limit) : undefined,
    });
  }
}
