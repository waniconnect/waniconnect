import { Controller, Get, Patch, Delete, Param, UseGuards } from '@nestjs/common';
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

  // PATCH /admin/users/:id/flag
  @Patch('users/:id/flag')
  flagUser(@Param('id') id: string) {
    return this.adminService.flagUser(id);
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
}
