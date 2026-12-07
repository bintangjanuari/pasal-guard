export type UserRoleContext = 'VENDOR' | 'CLIENT' | 'PARTNER';
export type FileType = 'PDF' | 'DOCX';
export type ProcessingStatus = 'PENDING' | 'PROCESSING' | 'DONE' | 'FAILED';
export type RiskLevel = 'HIGH' | 'MEDIUM' | 'LOW';
export type ClauseCategory =
  | 'PAYMENT'
  | 'IP_RIGHTS'
  | 'TERMINATION'
  | 'LIABILITY'
  | 'CONFIDENTIALITY'
  | 'OTHER';

export interface WorkspaceSummary {
  id: string;
  name: string;
  planTier: 'FREE' | 'PRO' | 'AGENCY';
  creditBalance: number;
  role?: 'OWNER' | 'ADMIN' | 'MEMBER';
}

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  avatarUrl: string | null;
  memberships: Array<{
    role: 'OWNER' | 'ADMIN' | 'MEMBER';
    workspace: WorkspaceSummary;
  }>;
}

export interface ClauseFinding {
  id: string;
  clauseTitle: string;
  category: ClauseCategory;
  riskLevel: RiskLevel;
  originalText: string;
  riskExplanation: string;
  suggestedRevisionModerate: string;
  suggestedRevisionStrict: string;
  pageNumber: number;
}

export interface AnalysisReport {
  id: string;
  overallRiskScore: number;
  executiveSummary: string;
  missingClauses: string[];
  negotiationDraft: string | null;
  llmModelUsed: string;
  processingTimeMs: number;
  findings: ClauseFinding[];
}

export interface ContractVersion {
  id: string;
  versionNumber: number;
  fileStorageKey: string;
  fileType: FileType;
  extractedRawText: string | null;
  processingStatus: ProcessingStatus;
  errorMessage: string | null;
  createdAt: string;
  report?: AnalysisReport | null;
}

export interface ContractDetail {
  id: string;
  workspaceId: string;
  title: string;
  counterpartyName: string | null;
  userRoleContext: UserRoleContext;
  status: 'DRAFT' | 'IN_REVIEW' | 'COMPLETED';
  createdAt: string;
  updatedAt: string;
  versions: ContractVersion[];
}

export interface ContractListItem {
  id: string;
  title: string;
  counterpartyName: string | null;
  userRoleContext: UserRoleContext;
  status: 'DRAFT' | 'IN_REVIEW' | 'COMPLETED';
  updatedAt: string;
  versions: Array<{
    id: string;
    versionNumber: number;
    fileType: FileType;
    processingStatus: ProcessingStatus;
    createdAt: string;
    report: { overallRiskScore: number } | null;
  }>;
}

export interface CreditTransaction {
  id: string;
  amount: number;
  type: 'TOPUP' | 'MONTHLY_GRANT' | 'ANALYSIS_USAGE' | 'REFUND';
  referenceId: string | null;
  createdAt: string;
}

export interface CreditPack {
  id: 'STARTER_10' | 'PRO_50' | 'AGENCY_200';
  credits: number;
  amountIdr: number;
  label: string;
}

export interface DiffResponse {
  contractId: string;
  fromVersion: number;
  toVersion: number;
  diff: {
    segments: Array<{ type: 'EQUAL' | 'INSERT' | 'DELETE'; text: string }>;
    stats: { addedChars: number; removedChars: number; unchangedChars: number };
  };
}

