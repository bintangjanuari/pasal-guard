'use client';

import { useRef, useState } from 'react';
import { UploadCloud } from 'lucide-react';
import type { UserRoleContext } from '@/lib/types';
import { NeuButton } from '../ui/NeuButton';
import { NeuCard } from '../ui/NeuCard';

export interface ContractUploadPayload {
  file: File;
  title: string;
  counterpartyName: string;
  userRoleContext: UserRoleContext;
}

interface ContractDropzoneProps {
  isUploading?: boolean;
  error?: string | null;
  onSubmit: (payload: ContractUploadPayload) => void;
}

const MAX_BYTES = 15 * 1024 * 1024;

export function ContractDropzone({
  isUploading = false,
  error,
  onSubmit,
}: ContractDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState('');
  const [counterpartyName, setCounterpartyName] = useState('');
  const [userRoleContext, setUserRoleContext] = useState<UserRoleContext>('VENDOR');
  const [localError, setLocalError] = useState<string | null>(null);

  const pickFile = (candidate: File | undefined) => {
    if (!candidate) return;
    const ext = candidate.name.split('.').pop()?.toLowerCase();
    if (ext !== 'pdf' && ext !== 'docx') {
      setLocalError('Only .pdf or .docx contracts are supported.');
      return;
    }
    if (candidate.size > MAX_BYTES) {
      setLocalError('File exceeds the 15 MB limit.');
      return;
    }
    setLocalError(null);
    setFile(candidate);
    if (!title) {
      setTitle(candidate.name.replace(/\.(pdf|docx)$/i, ''));
    }
  };

  const handleAnalyze = () => {
    if (!file) {
      inputRef.current?.click();
      return;
    }
    onSubmit({
      file,
      title: title.trim() || file.name,
      counterpartyName: counterpartyName.trim(),
      userRoleContext,
    });
  };

  const displayError = localError || error;

  return (
    <NeuCard
      variant="raised"
      padding="xl"
      className="flex flex-col justify-between gap-lg h-full"
    >
      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          pickFile(e.dataTransfer.files[0]);
        }}
        className="rounded bg-light-surface p-xl neu-inset border-2 border-dashed border-light-outline flex flex-col items-center text-center gap-md"
      >
        <input
          ref={inputRef}
          type="file"
          accept=".pdf,.docx"
          className="hidden"
          onChange={(e) => pickFile(e.target.files?.[0])}
        />

        <div className="w-14 h-14 rounded-full bg-light-surface neu-raised-sm flex items-center justify-center text-light-primary">
          <UploadCloud className="w-7 h-7" aria-hidden="true" />
        </div>

        <div className="flex flex-col gap-xs">
          <h2 className="font-headline text-headline-sm text-light-on-surface">
            {file ? file.name : 'Drop PDF or DOCX Contract Here'}
          </h2>
          <p className="font-body text-body-sm text-light-on-surface-variant">
            Supports digital PDF, scanned PDF (OCR), and Word DOCX up to 15 MB ·
            Uses 1 Credit
          </p>
        </div>

        {file ? (
          <div className="w-full max-w-md grid grid-cols-1 sm:grid-cols-2 gap-sm text-left pt-xs">
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Contract title"
              className="bg-light-surface text-light-on-surface rounded-sm border-0 px-md py-sm neu-raised-sm font-body text-body-sm focus:ring-2 focus:ring-accent focus:outline-none"
            />
            <input
              type="text"
              value={counterpartyName}
              onChange={(e) => setCounterpartyName(e.target.value)}
              placeholder="Counterparty (optional)"
              className="bg-light-surface text-light-on-surface rounded-sm border-0 px-md py-sm neu-raised-sm font-body text-body-sm focus:ring-2 focus:ring-accent focus:outline-none"
            />
          </div>
        ) : null}

        <div className="flex flex-wrap items-center justify-center gap-md pt-sm">
          <label className="flex items-center gap-sm font-label text-label-sm text-light-on-surface">
            <span>Your Role:</span>
            <select
              value={userRoleContext}
              onChange={(e) => setUserRoleContext(e.target.value as UserRoleContext)}
              className="bg-light-surface text-light-on-surface rounded-sm border-0 px-md py-sm neu-raised-sm font-label text-label-sm focus:ring-2 focus:ring-accent"
            >
              <option value="VENDOR">Vendor / Agency</option>
              <option value="CLIENT">Client / Buyer</option>
              <option value="PARTNER">Mutual Partner</option>
            </select>
          </label>

          <NeuButton
            variant="primary"
            size="sm"
            disabled={isUploading}
            onClick={handleAnalyze}
          >
            {isUploading
              ? 'Uploading & Analyzing...'
              : file
                ? 'Analyze Contract'
                : 'Browse & Analyze'}
          </NeuButton>
        </div>

        {displayError ? (
          <p className="font-body text-body-sm text-light-primary">{displayError}</p>
        ) : null}
      </div>
    </NeuCard>
  );
}

