// apps/api/src/trip-options/trip-options.service.ts
import { ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import type { TripOptionDto } from "@repo/contracts";
import type { CreateTripOptionInput, UpdateTripOptionInput } from "@repo/validation";
import type { AuthUser } from "../common/types/auth-user";
import { PrismaService } from "../prisma/prisma.service";

const toDto = (o: { id: string; kind: string; label: string; sortOrder: number; isActive: boolean }): TripOptionDto => ({
  id: o.id,
  kind: o.kind as TripOptionDto["kind"],
  label: o.label,
  sortOrder: o.sortOrder,
  isActive: o.isActive,
});

const isUniqueViolation = (e: unknown) => (e as { code?: string }).code === "P2002";

@Injectable()
export class TripOptionsService {
  constructor(private readonly prisma: PrismaService) {}

  /** সক্রিয় অপশন; শাখার সব থানা একই তালিকা দেখে */
  async list(actor: AuthUser): Promise<TripOptionDto[]> {
    const rows = await this.prisma.tripOption.findMany({
      where: { branchId: actor.branchId, isActive: true },
      orderBy: [{ kind: "asc" }, { sortOrder: "asc" }, { label: "asc" }],
    });
    return rows.map(toDto);
  }

  /** যে কোনো থানা নতুন অপশন যোগ করতে পারে; একই নাম আগে থাকলে সেটাই ফেরত আসে (নিষ্ক্রিয় হলে সক্রিয় হয়) */
  async create(actor: AuthUser, input: CreateTripOptionInput): Promise<TripOptionDto> {
    const existing = await this.prisma.tripOption.findUnique({
      where: { branchId_kind_label: { branchId: actor.branchId, kind: input.kind, label: input.label } },
    });
    if (existing) {
      if (existing.isActive) return toDto(existing);
      return toDto(await this.prisma.tripOption.update({ where: { id: existing.id }, data: { isActive: true } }));
    }
    const max = await this.prisma.tripOption.aggregate({
      where: { branchId: actor.branchId, kind: input.kind },
      _max: { sortOrder: true },
    });
    const created = await this.prisma.tripOption.create({
      data: {
        branchId: actor.branchId,
        kind: input.kind,
        label: input.label,
        sortOrder: (max._max.sortOrder ?? -1) + 1,
      },
    });
    return toDto(created);
  }

  /** নাম বদল, নিষ্ক্রিয়করণ ও ক্রম — শুধু শাখার অ্যাডমিন */
  async update(actor: AuthUser, id: string, input: UpdateTripOptionInput): Promise<TripOptionDto> {
    const found = await this.prisma.tripOption.findFirst({ where: { id, branchId: actor.branchId } });
    if (!found) throw new NotFoundException("অপশন পাওয়া যায়নি");
    try {
      return toDto(await this.prisma.tripOption.update({ where: { id }, data: input }));
    } catch (e) {
      if (isUniqueViolation(e)) throw new ConflictException("এই নামে অপশন আগেই আছে");
      throw e;
    }
  }
}
