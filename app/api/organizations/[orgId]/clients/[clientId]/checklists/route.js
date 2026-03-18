/**
 * GET  /api/organizations/[orgId]/clients/[clientId]/checklists
 * POST /api/organizations/[orgId]/clients/[clientId]/checklists
 */

import prisma from "@/services/db";
import { withOrgAccess } from "@/lib/middleware/auth";
import { PERMISSIONS, can } from "@/services/rbac";
import { ok, created, forbidden, validationError, withErrorHandler, getPagination, paginatedResponse } from "@/lib/shared/utils/api";
import { createLogger } from "@/services/logger";
import { z } from "zod";

const log = createLogger("api/checklists");

const checklistItemSchema = z.object({
  label: z.string().min(1, "Label required"),
  description: z.string().optional(),
  documentTypeId: z.string().optional(),
  isRequired: z.boolean().default(true),
  order: z.number().int().default(0),
});

const createChecklistSchema = z.object({
  title: z.string().min(1, "Title is required"),
  description: z.string().optional(),
  month: z.number().int().min(1).max(12),
  year: z.number().int().min(2020).max(2100),
  dueDate: z.string().datetime().optional(),
  items: z.array(checklistItemSchema).min(1, "At least one item required"),
});

export const GET = withOrgAccess(
  withErrorHandler(async function (request, { params }) {
    const { orgId, clientId } = params;
    const { searchParams } = request.nextUrl;
    const { page, limit, skip } = getPagination(searchParams);
    const status = searchParams.get("status");

    const where = {
      organizationId: orgId,
      clientId,
      deletedAt: null,
      ...(status && { status }),
    };

    const [checklists, total] = await Promise.all([
      prisma.checklist.findMany({
        where,
        skip,
        take: limit,
        orderBy: [{ year: "desc" }, { month: "desc" }],
        include: {
          items: {
            orderBy: { order: "asc" },
            include: {
              documentRequest: {
                include: {
                  documents: {
                    where: { deletedAt: null },
                    orderBy: { uploadedAt: "desc" },
                    take: 1,
                    select: { id: true, fileName: true, status: true, uploadedAt: true },
                  },
                },
              },
              documentType: { select: { id: true, name: true, category: true } },
            },
          },
          _count: { select: { items: true } },
        },
      }),
      prisma.checklist.count({ where }),
    ]);

    // Compute completion stats for each checklist
    const enriched = checklists.map((cl) => {
      const total = cl.items.length;
      const completed = cl.items.filter(
        (item) => item.documentRequest?.status === "UPLOADED" || item.documentRequest?.status === "APPROVED"
      ).length;
      return { ...cl, stats: { total, completed, missing: total - completed } };
    });

    return ok(paginatedResponse(enriched, total, page, limit));
  })
);

export const POST = withOrgAccess(
  withErrorHandler(async function (request, { params }) {
    const { orgId, clientId } = params;
    const user = request.user;

    const effectiveUser = { ...user, role: user.effectiveRole };
    if (!can(effectiveUser, PERMISSIONS.CHECKLIST_CREATE)) {
      return forbidden("Permission denied");
    }

    const body = await request.json();
    const parsed = createChecklistSchema.safeParse(body);
    if (!parsed.success) return validationError(parsed.error.errors);

    const { title, description, month, year, dueDate, items } = parsed.data;

    // Verify client belongs to org
    const client = await prisma.client.findFirst({
      where: { id: clientId, organizationId: orgId, deletedAt: null },
    });
    if (!client) return notFound("Client");

    const checklist = await prisma.checklist.create({
      data: {
        organizationId: orgId,
        clientId,
        title,
        description,
        month,
        year,
        dueDate: dueDate ? new Date(dueDate) : null,
        status: "ACTIVE",
        items: {
          create: items.map((item, index) => ({
            label: item.label,
            description: item.description,
            documentTypeId: item.documentTypeId,
            isRequired: item.isRequired,
            order: item.order || index,
            documentRequest: {
              create: {
                clientId,
                documentTypeId: item.documentTypeId,
                label: item.label,
                isRequired: item.isRequired,
                status: "PENDING",
                dueDate: dueDate ? new Date(dueDate) : null,
              },
            },
          })),
        },
      },
      include: {
        items: {
          orderBy: { order: "asc" },
          include: {
            documentRequest: true,
            documentType: true,
          },
        },
      },
    });

    log.info("Checklist created", { checklistId: checklist.id, clientId, orgId, createdBy: user.id });

    return created(checklist);
  })
);
