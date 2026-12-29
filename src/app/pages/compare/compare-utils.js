// Helpers shared by the compare page's alternative (non-table) designs.
// Everything here is neutral: it states what is the same or different and
// never ranks or scores a listing.

const CATEGORY_NAMES = {
  a: 'Clinical',
  b: 'Care coordination',
  c: 'Clinical quality measures',
  d: 'Privacy and security',
  e: 'Patient engagement',
  f: 'Public health',
  g: 'Design and performance',
  h: 'Health IT transport',
};

// 'met' | 'not-met' | 'not-attested' for one listing and one criterion
const getCriterionStatus = (listing, criterion) => {
  const result = listing.certificationResults.find((cr) => cr.criterion.id === criterion.id);
  if (!result) { return 'not-attested'; }
  return result.success ? 'met' : 'not-met';
};

const getCategory = (criterion) => {
  const match = /\((\w)\)/.exec(criterion.number ?? '');
  const key = match ? match[1].toLowerCase() : 'other';
  return { key, name: CATEGORY_NAMES[key] ?? 'Other' };
};

// 'all' | 'some' | 'none': how many of the listings meet the criterion
const getCoverage = (listings, criterion) => {
  const met = listings.filter((l) => getCriterionStatus(l, criterion) === 'met').length;
  if (met === listings.length) { return 'all'; }
  return met === 0 ? 'none' : 'some';
};

// Criteria grouped by category, in the order the criteria are already sorted
const groupCriteria = (criteria) => criteria.reduce((groups, criterion) => {
  const { key, name } = getCategory(criterion);
  let group = groups.find((g) => g.key === key);
  if (!group) {
    group = { key, name, criteria: [] };
    groups.push(group);
  }
  group.criteria.push(criterion);
  return groups;
}, []);

const getCqmKey = (cqm) => cqm.cmsId ?? `NQF-${cqm.nqfNumber}`;

const getCqmStatus = (listing, cqm) => {
  const result = cqm.cmsId
    ? listing.cqmResults.find((c) => c.cmsId === cqm.cmsId)
    : listing.cqmResults.find((c) => c.nqfNumber === cqm.nqfNumber && !c.cmsId);
  if (!result) { return 'not-attested'; }
  return result.success ? 'met' : 'not-met';
};

// The basic facts, each as { label, values: [string per listing] }
const getFacts = (listings, formatDate) => [
  { label: 'Developer', get: (l) => l.developer.name },
  { label: 'Version', get: (l) => l.version.version },
  { label: 'Certification status', get: (l) => l.currentStatus.status.name },
  { label: 'Certifying body', get: (l) => l.certifyingBody.name },
  { label: 'Certification date', get: (l) => formatDate(l.certificationDay) },
  { label: 'Inactive/decertified date', get: (l) => formatDate(l.decertificationDay) },
  { label: 'Open non-conformities', get: (l) => `${l.countOpenNonconformities}` },
  { label: 'Certification criteria met', get: (l) => `${l.countCerts}` },
  { label: 'Clinical quality measures met', get: (l) => `${l.countCqms}` },
].map(({ label, get }) => {
  const values = listings.map((l) => `${get(l) ?? ''}`);
  return { label, values, differs: new Set(values).size > 1 };
});

// A summary of what differs, with no judgement about which value is better
const getDifferences = (listings, criteria, cqms, formatDate) => {
  const facts = getFacts(listings, formatDate).filter((f) => f.differs);
  const criteriaDiffering = criteria.filter((c) => {
    const coverage = getCoverage(listings, c);
    return coverage === 'some';
  });
  const cqmsDiffering = cqms.filter((c) => new Set(listings.map((l) => getCqmStatus(l, c))).size > 1);
  return { facts, criteriaDiffering, cqmsDiffering };
};

const csvEscape = (value) => `"${`${value ?? ''}`.replace(/"/g, '""')}"`;

const STATUS_TEXT = { met: 'Met', 'not-met': 'Not met', 'not-attested': 'Not attested' };

const buildCsv = (listings, criteria, cqms, formatDate) => {
  const rows = [
    ['Data item', ...listings.map((l) => `${l.product.name} (${l.chplProductNumber})`)],
    ['CHPL Product Number', ...listings.map((l) => l.chplProductNumber)],
    ...getFacts(listings, formatDate).map((f) => [f.label, ...f.values]),
    ...criteria.map((c) => [`${c.number}: ${c.title}`, ...listings.map((l) => STATUS_TEXT[getCriterionStatus(l, c)])]),
    ...cqms.map((c) => [`${getCqmKey(c)}: ${c.title}`, ...listings.map((l) => STATUS_TEXT[getCqmStatus(l, c)])]),
  ];
  return rows.map((r) => r.map(csvEscape).join(',')).join('\r\n');
};

export {
  buildCsv,
  getCategory,
  getCoverage,
  getCqmKey,
  getCqmStatus,
  getCriterionStatus,
  getDifferences,
  getFacts,
  groupCriteria,
  STATUS_TEXT,
};
