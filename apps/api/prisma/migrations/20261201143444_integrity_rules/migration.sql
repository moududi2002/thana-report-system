-- apps/api/prisma/migrations/<timestamp>_integrity_rules/migration.sql

-- থানা অ্যাডমিনের অবশ্যই থানা থাকতে হবে
ALTER TABLE "users" ADD CONSTRAINT "users_thana_admin_requires_thana"
  CHECK ("role" <> 'THANA_ADMIN' OR "thanaId" IS NOT NULL);

-- মাসের মান ১–১২
ALTER TABLE "reports" ADD CONSTRAINT "reports_month_range" CHECK ("month" BETWEEN 1 AND 12);
ALTER TABLE "report_deadlines" ADD CONSTRAINT "deadlines_month_range" CHECK ("month" BETWEEN 1 AND 12);

-- ইতিহাস অপরিবর্তনীয়: UPDATE ও DELETE নিষিদ্ধ
CREATE OR REPLACE FUNCTION forbid_append_only_change() RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION '% is append-only', TG_TABLE_NAME;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER report_snapshots_append_only
  BEFORE UPDATE OR DELETE ON "report_snapshots"
  FOR EACH ROW EXECUTE FUNCTION forbid_append_only_change();

CREATE TRIGGER audit_logs_append_only
  BEFORE UPDATE OR DELETE ON "audit_logs"
  FOR EACH ROW EXECUTE FUNCTION forbid_append_only_change();

CREATE TRIGGER report_reviews_append_only
  BEFORE UPDATE OR DELETE ON "report_reviews"
  FOR EACH ROW EXECUTE FUNCTION forbid_append_only_change();