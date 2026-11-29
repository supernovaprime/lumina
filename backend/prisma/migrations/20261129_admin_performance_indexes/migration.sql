CREATE INDEX IF NOT EXISTS "Review_businessId_createdAt_idx" ON "Review"("businessId", "createdAt" DESC);
CREATE INDEX IF NOT EXISTS "Review_createdAt_idx" ON "Review"("createdAt" DESC);
CREATE INDEX IF NOT EXISTS "AuditLog_entityType_action_createdAt_idx" ON "AuditLog"("entityType", "action", "createdAt" DESC);
CREATE INDEX IF NOT EXISTS "AuditLog_actorId_createdAt_idx" ON "AuditLog"("actorId", "createdAt" DESC);
CREATE INDEX IF NOT EXISTS "ReportJob_createdAt_idx" ON "ReportJob"("createdAt" DESC);
CREATE INDEX IF NOT EXISTS "ReportJob_status_createdAt_idx" ON "ReportJob"("status", "createdAt" DESC);
CREATE INDEX IF NOT EXISTS "Payment_status_createdAt_bookingId_idx" ON "Payment"("status", "createdAt" DESC, "bookingId");
