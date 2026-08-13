SELECT p.id,
       left(p."candidateFullName", 40) AS name,
       ph.url IS NOT NULL AS has_url,
       left(coalesce(ph.url, ''), 120) AS url_prefix,
       left(coalesce(ph."storageKey", ''), 60) AS storage
FROM profiles p
LEFT JOIN LATERAL (
  SELECT url, "storageKey"
  FROM profile_photos ph
  WHERE ph."profileId" = p.id
  ORDER BY ph."isPrimary" DESC, ph."sortOrder" ASC
  LIMIT 1
) ph ON true
WHERE p."candidateFullName" ILIKE '%Atharva%'
   OR p."candidateFullName" ILIKE '%Snehal%'
   OR p."candidateFullName" ILIKE '%Wani%'
LIMIT 30;
