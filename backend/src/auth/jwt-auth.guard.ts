import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

/**
 * Validates the Bearer JWT on every protected route.
 * Always pair with RolesGuard to enforce role-based access:
 *
 *   @UseGuards(JwtAuthGuard, RolesGuard)
 *   @Roles(Role.ADMIN, Role.STAFF)
 */
@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {}
