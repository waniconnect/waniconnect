import { SetMetadata } from '@nestjs/common';
import { Role } from './roles.enum';

export const ROLES_KEY = 'roles';

/**
 * Attach required roles to a route or controller.
 * Usage: @Roles(Role.ADMIN, Role.STAFF)
 */
export const Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles);
