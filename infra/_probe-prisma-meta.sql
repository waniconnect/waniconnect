-- staging/prod recovery probes
SELECT current_database(), current_schema();
SELECT schemaname, tablename FROM pg_tables WHERE tablename ILIKE '%prisma%' OR tablename = 'users' ORDER BY 1,2;
SELECT e.enumlabel
FROM pg_enum e
JOIN pg_type t ON e.enumtypid = t.oid
WHERE t.typname = 'AdminAuditEntityType'
ORDER BY e.enumsortorder;
