import type { AdminAccess } from "@/application/admin/get-admin-access";

export type GetAdminAccess = (userId: string) => Promise<AdminAccess>;
export type RandomInt = (maxExclusive: number) => number;
