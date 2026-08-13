SELECT 'users' AS k, count(*)::text AS v FROM users
UNION ALL
SELECT 'profiles', count(*)::text FROM profiles
UNION ALL
SELECT 'FeedbackCategory', CASE WHEN EXISTS (SELECT 1 FROM pg_type WHERE typname = 'FeedbackCategory') THEN 'yes' ELSE 'no' END
UNION ALL
SELECT 'FeedbackStatus', CASE WHEN EXISTS (SELECT 1 FROM pg_type WHERE typname = 'FeedbackStatus') THEN 'yes' ELSE 'no' END
UNION ALL
SELECT 'product_feedback', COALESCE(to_regclass('public.product_feedback')::text, 'missing');

SELECT migration_name, finished_at IS NOT NULL AS done
FROM _prisma_migrations
WHERE migration_name LIKE '%feedback%'
   OR migration_name LIKE '%20260805%'
   OR migration_name LIKE '%complexion%'
ORDER BY started_at;
