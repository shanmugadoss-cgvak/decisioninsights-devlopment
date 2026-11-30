import type { AdjudicatorDto } from '@/types/api/auth';
import type { User } from '@/types/models';

/** API → UI model (docs/07 §4). The only place that knows the DTO field names. */
export function toUser(dto: AdjudicatorDto): User {
  return {
    id: dto.id,
    name: dto.name,
    initials: dto.initials,
    email: dto.email,
    roles: dto.roles,
    timeZone: dto.time_zone,
  };
}
