/** UI models (docs/07 §3). camelCase; built from the API DTOs by the mappers in api/. */

/** The signed-in staff member (docs/07 §1 Adjudicator). */
export interface User {
  readonly id: string;
  readonly name: string;
  readonly initials: string;
  readonly email: string;
  readonly roles: readonly string[];
  readonly timeZone: string;
}
