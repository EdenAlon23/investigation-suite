// Mirrors InvestigationSuite.Core enums (stored as strings in the DB and serialized as strings by the API).
export const CASE_STATUSES = ['Open', 'Active', 'Suspended', 'Closed', 'Archived'] as const
export type CaseStatus = (typeof CASE_STATUSES)[number]

export const CASE_CLASSIFICATIONS = ['Internal', 'Restricted', 'Secret'] as const
export type CaseClassification = (typeof CASE_CLASSIFICATIONS)[number]
