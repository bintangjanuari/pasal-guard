export const CONTRACT_ANALYSIS_QUEUE = 'contract-analysis';
export const CONTRACT_VERSION_STATUS_EVENT = 'contract.version.status';

export interface AnalysisJobPayload {
  contractVersionId: string;
  contractId: string;
  workspaceId: string;
  fileStorageKey: string;
  fileType: 'PDF' | 'DOCX';
  userRoleContext: 'VENDOR' | 'CLIENT' | 'PARTNER';
}

export interface VersionStatusEvent {
  contractVersionId: string;
  status: 'PENDING' | 'PROCESSING' | 'DONE' | 'FAILED';
  errorMessage?: string | null;
}

