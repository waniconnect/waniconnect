/** Digits only — parent mobiles may be stored as national or with country code. */
export function parentMobileDigits(value) {
  return String(value || '').replace(/\D/g, '');
}

/** True when a saved parent mobile looks usable (at least 10 digits). */
export function hasUsableParentMobile(mobile) {
  return parentMobileDigits(mobile).length >= 10;
}

/**
 * One parent is complete when name is present and mobile is present
 * (unless marked deceased — phone not required then).
 */
export function isParentDetailsComplete({ name, mobile, isDeceased } = {}) {
  if (!String(name || '').trim()) return false;
  if (isDeceased) return true;
  return hasUsableParentMobile(mobile);
}

/**
 * Family section completion gate: both father and mother must be complete.
 * Deceased → name required, mobile waived.
 */
export function areParentsCompleteForFamily(profile) {
  if (!profile) return false;
  return (
    isParentDetailsComplete({
      name: profile.fatherName,
      mobile: profile.fatherMobile,
      isDeceased: profile.fatherIsDeceased,
    })
    && isParentDetailsComplete({
      name: profile.motherName,
      mobile: profile.motherMobile,
      isDeceased: profile.motherIsDeceased,
    })
  );
}
